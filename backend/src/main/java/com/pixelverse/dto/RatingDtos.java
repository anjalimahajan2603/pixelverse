package com.pixelverse.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class RatingDtos {

    private RatingDtos() {
    }

    public record PhotoRatingRequest(
            @NotNull @Min(1) @Max(5) Integer creativity,
            @NotNull @Min(1) @Max(5) Integer composition,
            @NotNull @Min(1) @Max(5) Integer lighting,
            @NotNull @Min(1) @Max(5) Integer visualQuality,
            @NotNull @Min(1) @Max(5) Integer overall,
            @Size(max = 1000) String feedbackNote) {
    }

    public record RatingSummary(
            long count,
            double creativity,
            double composition,
            double lighting,
            double visualQuality,
            double overall) {
    }

    public record UserRatingResponse(
            Long id,
            int creativity,
            int composition,
            int lighting,
            int visualQuality,
            int overall,
            String feedbackNote,
            Instant createdAt) {
    }

    public record RatingResponse(RatingSummary summary, UserRatingResponse myRating) {
    }
}
