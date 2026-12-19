package com.pixelverse.dto;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;

import java.util.List;

public final class UserDtos {

    private UserDtos() {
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
