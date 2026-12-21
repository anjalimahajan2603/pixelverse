package com.pixelverse.dto;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class UserDtos {

    private UserDtos() {
    }

    public record ProfileUpdateRequest(
            @NotBlank @Size(max = 100) String displayName,
            @Size(max = 500) String bio,
            @Size(max = 120) String location,
            @Size(max = 120) String specialty,
            @Size(max = 500) String websiteUrl,
            @Size(max = 100) String instagramHandle) {
    }

    public record UserProfileResponse(
            UserSummary user,
            long photoCount,
            long totalLikes,
            long followersCount,
            long followingCount,
            boolean isFollowing,
            List<PhotoResponse> photos) {
    }
}
