package com.pixelverse.service;

import com.pixelverse.dto.DashboardDtos.DashboardResponse;
import com.pixelverse.dto.DashboardDtos.SaleRow;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.entity.Order;
import com.pixelverse.entity.OrderStatus;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.User;
import com.pixelverse.repository.OrderRepository;
import com.pixelverse.repository.PhotoLikeRepository;
import com.pixelverse.repository.PhotoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class DashboardService {

    private final PhotoRepository photoRepository;
    private final PhotoLikeRepository photoLikeRepository;
    private final OrderRepository orderRepository;
    private final PhotoService photoService;
    private final CloudinaryUrlService cloudinaryUrlService;

    public DashboardService(PhotoRepository photoRepository,
                            PhotoLikeRepository photoLikeRepository,
                            OrderRepository orderRepository,
                            PhotoService photoService,
                            CloudinaryUrlService cloudinaryUrlService) {
        this.photoRepository = photoRepository;
        this.photoLikeRepository = photoLikeRepository;
        this.orderRepository = orderRepository;
        this.photoService = photoService;
        this.cloudinaryUrlService = cloudinaryUrlService;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getCreatorDashboard(User user) {
        Long ownerId = user.getId();

        long totalUploads = photoRepository.countByOwnerId(ownerId);
        long totalLikes = photoLikeRepository.countByPhotoOwnerId(ownerId);
        long storageSavedKB = photoRepository.sumStorageSavedKBByOwnerId(ownerId);
        long totalSales = orderRepository.countBySellerIdAndStatus(ownerId, OrderStatus.COMPLETED);
        BigDecimal totalEarnings = orderRepository.sumEarnings(ownerId, OrderStatus.COMPLETED);

        List<SaleRow> recentSales = orderRepository
                .findTop10BySellerIdOrderByCreatedAtDesc(ownerId).stream()
                .map(this::toSaleRow)
                .toList();

        List<PhotoResponse> photos = photoRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
                .map(photo -> photoService.toResponse(photo, user))
                .toList();

        return new DashboardResponse(totalUploads, totalLikes, storageSavedKB, totalSales,
                totalEarnings, recentSales, photos);
    }

    private SaleRow toSaleRow(Order order) {
        Photo photo = order.getPhoto();
        String thumbnail = photo.getThumbnailUrl();
        if (thumbnail == null || thumbnail.isBlank()) {
            thumbnail = cloudinaryUrlService.thumbnail(photo.getImageUrl());
        }
        return new SaleRow(
                order.getId(),
                photo.getTitle(),
                thumbnail,
                order.getBuyer().getUsername(),
                order.getAmount(),
                order.getStatus().name(),
                order.getCreatedAt());
    }
}
