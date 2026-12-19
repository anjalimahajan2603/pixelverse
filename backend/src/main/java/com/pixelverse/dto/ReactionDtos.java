package com.pixelverse.dto;

import com.pixelverse.entity.ReactionType;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public final class ReactionDtos {

    private ReactionDtos() {
    }

    public record ReactionRequest(@NotNull ReactionType type) {
    }

    public record ReactionResponse(Map<String, Long> counts, long total, String userReaction) {
    }
}
