package com.pixelverse.dto;

public final class FollowDtos {

    private FollowDtos() {
    }

    public record FollowResponse(boolean following, long followersCount, long followingCount) {
    }
}
