package com.pixelverse.dto;

import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;

public final class OrderDtos {

    private OrderDtos() {
    }

    public record CheckoutRequest(@NotNull Long photoId) {
    }

    public record OrderResponse(
            Long id,
            Long photoId,
            String photoTitle,
            String thumbnailUrl,
            String seller,
            BigDecimal amount,
            String status,
            String paymentRef,
            Instant createdAt) {
    }

    public record PurchaseResponse(
            Long orderId,
            BigDecimal amount,
            Instant purchasedAt,
            PhotoResponse photo,
            String downloadUrl) {
    }
}
