package com.pixelverse.controller;

import com.pixelverse.dto.OrderDtos.CheckoutRequest;
import com.pixelverse.dto.OrderDtos.OrderResponse;
import com.pixelverse.dto.OrderDtos.PurchaseResponse;
import com.pixelverse.security.CurrentUserService;
import com.pixelverse.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final CurrentUserService currentUserService;

    public OrderController(OrderService orderService, CurrentUserService currentUserService) {
        this.orderService = orderService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse checkout(@Valid @RequestBody CheckoutRequest request) {
        return orderService.checkout(currentUserService.require(), request.photoId());
    }

    @PostMapping("/{id}/confirm")
    public OrderResponse confirm(@PathVariable Long id) {
        return orderService.confirm(currentUserService.require(), id);
    }

    @GetMapping("/my-purchases")
    public List<PurchaseResponse> myPurchases() {
        return orderService.myPurchases(currentUserService.require());
    }
}
