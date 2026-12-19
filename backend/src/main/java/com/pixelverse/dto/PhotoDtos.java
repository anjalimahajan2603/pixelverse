package com.pixelverse.dto;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.RatingDtos.RatingSummary;
import com.pixelverse.dto.RatingDtos.UserRatingResponse;
import com.pixelverse.entity.Category;
import com.pixelverse.entity.LicenseType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class PhotoDtos {

    private PhotoDtos() {
    }

    public record PhotoCreateRequest(
            @NotBlank @Size(max = 150) String title,
            @Size(max = 2000) String description,
            @NotNull Category category,
            @Size(max = 500) String tags,
            @NotBlank @Size(max = 1000) String imageUrl,
            @Size(max = 1000) String thumbnailUrl,
            @Min(0) Integer originalSizeKB,
            @Min(0) Integer compressedSizeKB,
            Boolean isForSale,
            @DecimalMin(value = "0.0", inclusive = true) @Digits(integer = 8, fraction = 2) BigDecimal price,
            LicenseType licenseType) {
    }

    public record PhotoUpdateRequest(
            @Size(max = 150) String title,
            @Size(max = 2000) String description,
            Category category,
            @Size(max = 500) String tags,
            Boolean isForSale,
            @DecimalMin(value = "0.0", inclusive = true) @Digits(integer = 8, fraction = 2) BigDecimal price,
            LicenseType licenseType) {
    }

    public record PhotoResponse(
            Long id,
            String title,
            String description,
            String category,
            String tags,
            String imageUrl,
            String thumbnailUrl,
            String previewUrl,
            Integer originalSizeKB,
            Integer compressedSizeKB,
            boolean isForSale,
            BigDecimal price,
            String licenseType,
            UserSummary owner,
            Instant createdAt,
            long likeCount,
            long commentCount,
            boolean liked,
            boolean isOwner,
            boolean canDownload,
            boolean purchased,
            Map<String, Long> reactionCounts,
            long appreciationCount,
            String userReaction,
            boolean bookmarked,
            RatingSummary ratingSummary,
            UserRatingResponse myRating) {
    }

    public record PageResponse<T>(
            List<T> content,
            int page,
            int size,
            long totalElements,
            int totalPages,
            boolean last) {
    }

    public record LikeResponse(long likeCount, boolean liked) {
    }

    public record DownloadResponse(String url) {
    }
}
