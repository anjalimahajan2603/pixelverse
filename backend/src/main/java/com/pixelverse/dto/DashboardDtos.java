package com.pixelverse.dto;

import com.pixelverse.dto.PhotoDtos.PhotoResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record DashboardResponse(
            long totalUploads,
            long totalLikes,
            long storageSavedKB,
            long totalSales,
            BigDecimal totalEarnings,
            List<SaleRow> recentSales,
            List<PhotoResponse> photos) {
    }

    public record SaleRow(
            Long orderId,
            String photoTitle,
            String thumbnailUrl,
            String buyer,
            BigDecimal amount,
            String status,
            Instant createdAt) {
    }
}
