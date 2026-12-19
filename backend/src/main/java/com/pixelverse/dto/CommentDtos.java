package com.pixelverse.dto;

import com.pixelverse.dto.AuthDtos.UserSummary;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class CommentDtos {

    private CommentDtos() {
    }

    public record CommentRequest(
            @Size(max = 1000) String content,
            @Size(max = 1000) String text,
            Long parentCommentId) {

        public String resolvedContent() {
            return content != null ? content : text;
        }
    }

    public record CommentResponse(
            Long id,
            Long photoId,
            Long parentCommentId,
            String content,
            String text,
            UserSummary author,
            boolean isPinned,
            boolean isReported,
            long likesCount,
            boolean likedByMe,
            Instant createdAt,
            List<CommentResponse> replies) {
    }

    public record CommentLikeResponse(long likesCount, boolean liked) {
    }

    public record PinResponse(boolean pinned) {
    }

    public record ReportResponse(boolean reported) {
    }
}
