package com.pixelverse.controller;

import com.pixelverse.dto.MessageDtos.ConversationResponse;
import com.pixelverse.dto.MessageDtos.MessageResponse;
import com.pixelverse.dto.MessageDtos.SendMessageRequest;
import com.pixelverse.dto.MessageDtos.StartConversationRequest;
import com.pixelverse.dto.MessageDtos.UnreadCountResponse;
import com.pixelverse.security.CurrentUserService;
import com.pixelverse.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messageService;
    private final CurrentUserService currentUserService;

    public MessageController(MessageService messageService, CurrentUserService currentUserService) {
        this.messageService = messageService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse unreadCount() {
        return messageService.getUnreadCount(currentUserService.require());
    }

    @GetMapping("/conversations")
    public List<ConversationResponse> conversations() {
        return messageService.getConversations(currentUserService.require());
    }

    @PatchMapping("/conversations/{id}/read")
    public UnreadCountResponse markConversationRead(@PathVariable Long id) {
        return messageService.markConversationRead(currentUserService.require(), id);
    }

    @PostMapping("/conversations")
    public ConversationResponse startConversation(@Valid @RequestBody StartConversationRequest request) {
        return messageService.startConversation(currentUserService.require(), request);
    }

    @GetMapping("/conversations/{id}/messages")
    public List<MessageResponse> messages(@PathVariable Long id) {
        return messageService.getMessages(currentUserService.require(), id);
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse sendMessage(@PathVariable Long id,
                                       @Valid @RequestBody SendMessageRequest request) {
        return messageService.sendMessage(currentUserService.require(), id, request);
    }
}
