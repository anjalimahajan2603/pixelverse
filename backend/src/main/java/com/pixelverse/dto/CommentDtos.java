package com.pixelverse.dto;

import com.pixelverse.dto.AuthDtos.UserSummary;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class CommentDtos {

    private CommentDtos() {
    }

    public record CommentRequest(@NotBlank @Size(max = 1000) String text) {
    }

    public record CommentResponse(Long id, String text, UserSummary author, Instant createdAt) {
    }
}
