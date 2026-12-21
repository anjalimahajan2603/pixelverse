package com.pixelverse.service;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.MessageDtos.ConversationResponse;
import com.pixelverse.dto.MessageDtos.MessageResponse;
import com.pixelverse.dto.MessageDtos.SendMessageRequest;
import com.pixelverse.dto.MessageDtos.StartConversationRequest;
import com.pixelverse.dto.MessageDtos.UnreadCountResponse;
import com.pixelverse.entity.Conversation;
import com.pixelverse.entity.Message;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.ConversationRepository;
import com.pixelverse.repository.MessageRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class MessageService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    public MessageService(ConversationRepository conversationRepository,
                          MessageRepository messageRepository,
                          UserRepository userRepository) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> getConversations(User current) {
        return conversationRepository.findAllForUser(current.getId()).stream()
                .map(conversation -> toConversationResponse(conversation, current))
                .toList();
    }

    @Transactional
    public ConversationResponse startConversation(User current, StartConversationRequest request) {
        String username = request.username().trim();
        User other = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.notFound("Creator not found"));
        if (other.getId().equals(current.getId())) {
            throw ApiException.badRequest("You cannot start a conversation with yourself");
        }

        User userOne = current.getId() < other.getId() ? current : other;
        User userTwo = current.getId() < other.getId() ? other : current;

        Conversation conversation = conversationRepository
                .findByUserOneIdAndUserTwoId(userOne.getId(), userTwo.getId())
                .orElseGet(() -> {
                    Conversation created = new Conversation();
                    created.setUserOne(userOne);
                    created.setUserTwo(userTwo);
                    return conversationRepository.save(created);
                });
        return toConversationResponse(conversation, current);
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse getUnreadCount(User current) {
        return new UnreadCountResponse(messageRepository.countUnreadForUser(current.getId()));
    }

    @Transactional
    public UnreadCountResponse markConversationRead(User current, Long conversationId) {
        Conversation conversation = requireConversationForUser(current, conversationId);
        messageRepository.markRead(conversation.getId(), current.getId(), Instant.now());
        return getUnreadCount(current);
    }

    @Transactional
    public List<MessageResponse> getMessages(User current, Long conversationId) {
        Conversation conversation = requireConversationForUser(current, conversationId);
        messageRepository.markRead(conversation.getId(), current.getId(), Instant.now());
        return messageRepository.findByConversationIdWithSender(conversation.getId()).stream()
                .map(this::toMessageResponse)
                .toList();
    }

    @Transactional
    public MessageResponse sendMessage(User current, Long conversationId, SendMessageRequest request) {
        Conversation conversation = requireConversationForUser(current, conversationId);
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw ApiException.badRequest("Message cannot be empty");
        }
        if (content.length() > 2000) {
            throw ApiException.badRequest("Message must be at most 2000 characters");
        }

        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(userRepository.getReferenceById(current.getId()));
        message.setContent(content);
        message.setRead(false);
        Message saved = messageRepository.save(message);
        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);
        return toMessageResponse(saved);
    }

    private Conversation requireConversationForUser(User user, Long conversationId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> ApiException.notFound("Conversation not found"));
        if (!conversation.includes(user)) {
            throw ApiException.forbidden("You do not have access to this conversation");
        }
        return conversation;
    }

    private ConversationResponse toConversationResponse(Conversation conversation, User viewer) {
        User other = conversation.otherParticipant(viewer);
        Message last = messageRepository
                .findFirstByConversationIdOrderByCreatedAtDescIdDesc(conversation.getId())
                .orElse(null);
        long unread = messageRepository
                .countByConversationIdAndSenderIdNotAndReadFalse(conversation.getId(), viewer.getId());
        return new ConversationResponse(
                conversation.getId(),
                toUserSummary(other),
                last == null ? null : last.getContent(),
                last == null ? conversation.getUpdatedAt() : last.getCreatedAt(),
                unread);
    }

    private MessageResponse toMessageResponse(Message message) {
        return new MessageResponse(
                message.getId(),
                message.getConversation().getId(),
                toUserSummary(message.getSender()),
                message.getContent(),
                message.getCreatedAt());
    }

    private UserSummary toUserSummary(User user) {
        return new UserSummary(user.getId(), user.getUsername(), user.getDisplayName(), user.getBio(),
                user.getLocation(), user.getSpecialty(), user.getWebsiteUrl(), user.getInstagramHandle(),
                user.getAvatarUrl(), user.getCoverUrl(), user.getCreatedAt());
    }
}
