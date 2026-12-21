package com.pixelverse.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 30)
            @Pattern(regexp = "^[a-zA-Z0-9_.]+$",
                    message = "Username may only contain letters, numbers, underscores and dots")
            String username,
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 6, max = 100) String password) {
    }

    public record LoginRequest(
            @NotBlank String identifier,
            @NotBlank String password) {
    }

    public record UserSummary(
            Long id,
            String username,
            String displayName,
            String bio,
            String location,
            String specialty,
            String websiteUrl,
            String instagramHandle,
            String avatarUrl,
            String coverUrl,
            Instant createdAt) {
    }

    public record AuthResponse(String token, UserSummary user) {
    }
}
