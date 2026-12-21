package com.pixelverse.dto;

import com.pixelverse.dto.AuthDtos.UserSummary;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class MessageDtos {

    private MessageDtos() {
    }

    public record StartConversationRequest(
            @NotBlank @Size(max = 50) String username) {
    }

    public record SendMessageRequest(
            @NotBlank @Size(max = 2000) String content) {
    }

    public record ConversationResponse(
            Long id,
            UserSummary otherUser,
            String lastMessage,
            Instant lastMessageAt,
            long unreadCount) {
    }

    public record MessageResponse(
            Long id,
            Long conversationId,
            UserSummary sender,
            String content,
            Instant createdAt) {
    }

    public record UnreadCountResponse(long unreadCount) {
    }
}
