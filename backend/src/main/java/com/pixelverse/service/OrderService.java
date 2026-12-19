package com.pixelverse.service;

import com.pixelverse.dto.OrderDtos.OrderResponse;
import com.pixelverse.dto.OrderDtos.PurchaseResponse;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.entity.LicenseType;
import com.pixelverse.entity.Order;
import com.pixelverse.entity.OrderStatus;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.payment.PaymentResult;
import com.pixelverse.payment.PaymentService;
import com.pixelverse.repository.OrderRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final PhotoRepository photoRepository;
    private final UserRepository userRepository;
    private final PhotoService photoService;
    private final CloudinaryUrlService cloudinaryUrlService;
    private final PaymentService paymentService;

    public OrderService(OrderRepository orderRepository,
                        PhotoRepository photoRepository,
                        UserRepository userRepository,
                        PhotoService photoService,
                        CloudinaryUrlService cloudinaryUrlService,
                        PaymentService paymentService) {
        this.orderRepository = orderRepository;
        this.photoRepository = photoRepository;
        this.userRepository = userRepository;
        this.photoService = photoService;
        this.cloudinaryUrlService = cloudinaryUrlService;
        this.paymentService = paymentService;
    }

    @Transactional
    public OrderResponse checkout(User user, Long photoId) {
        Photo photo = photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));

        if (photo.getOwner().getId().equals(user.getId())) {
            throw ApiException.badRequest("You already own this photo");
        }
        if (photo.getLicenseType() != LicenseType.PAID || !photo.isForSale()) {
            throw ApiException.badRequest("This photo is free to download");
        }
        if (photo.getPrice() == null || photo.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("This photo has no valid price");
        }
        if (orderRepository.existsByBuyerIdAndPhotoIdAndStatus(user.getId(), photoId, OrderStatus.COMPLETED)) {
            throw ApiException.conflict("You have already purchased this photo");
        }

        Order existingPending = orderRepository
                .findFirstByBuyerIdAndPhotoIdAndStatusOrderByCreatedAtDesc(
                        user.getId(), photoId, OrderStatus.PENDING)
                .orElse(null);
        if (existingPending != null) {
            return toResponse(existingPending);
        }

        Order order = new Order();
        order.setBuyer(userRepository.getReferenceById(user.getId()));
        order.setPhoto(photo);
        order.setSeller(photo.getOwner());
        order.setAmount(photo.getPrice().setScale(2, RoundingMode.HALF_UP));
        order.setStatus(OrderStatus.PENDING);

        PaymentResult result = paymentService.initiate(order);
        order.setPaymentRef(result.reference());
        if (!result.success()) {
            throw ApiException.badRequest(result.message() == null
                    ? "Payment could not be initiated" : result.message());
        }
        return toResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse confirm(User user, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> ApiException.notFound("Order not found"));
        if (!order.getBuyer().getId().equals(user.getId())) {
            throw ApiException.forbidden("Only the buyer can confirm this order");
        }
        if (order.getStatus() == OrderStatus.COMPLETED) {
            return toResponse(order);
        }
        if (order.getStatus() == OrderStatus.FAILED) {
            throw ApiException.badRequest("This order has failed. Please start a new checkout.");
        }

        PaymentResult result = paymentService.confirm(order);
        order.setPaymentRef(result.reference());
        if (!result.success()) {
            order.setStatus(OrderStatus.FAILED);
            orderRepository.save(order);
            return toResponse(order);
        }
        order.setStatus(OrderStatus.COMPLETED);
        return toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public List<PurchaseResponse> myPurchases(User user) {
        List<Order> orders = orderRepository
                .findByBuyerIdAndStatusOrderByCreatedAtDesc(user.getId(), OrderStatus.COMPLETED);
        return orders.stream().map(order -> {
            Photo photo = order.getPhoto();
            PhotoResponse photoResponse = photoService.toResponse(photo, user);
            String downloadUrl = cloudinaryUrlService.attachment(photo.getImageUrl());
            return new PurchaseResponse(order.getId(), order.getAmount(), order.getCreatedAt(),
                    photoResponse, downloadUrl);
        }).toList();
    }

    private OrderResponse toResponse(Order order) {
        Photo photo = order.getPhoto();
        String thumbnail = photo.getThumbnailUrl();
        if (thumbnail == null || thumbnail.isBlank()) {
            thumbnail = cloudinaryUrlService.thumbnail(photo.getImageUrl());
        }
        return new OrderResponse(
                order.getId(),
                photo.getId(),
                photo.getTitle(),
                thumbnail,
                order.getSeller().getUsername(),
                order.getAmount(),
                order.getStatus().name(),
                order.getPaymentRef(),
                order.getCreatedAt());
    }
}
