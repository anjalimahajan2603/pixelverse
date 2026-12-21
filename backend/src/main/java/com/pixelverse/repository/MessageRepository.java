package com.pixelverse.repository;

import com.pixelverse.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("""
            select m from Message m
            join fetch m.sender
            where m.conversation.id = :conversationId
            order by m.createdAt asc, m.id asc
            """)
    List<Message> findByConversationIdWithSender(@Param("conversationId") Long conversationId);

    Optional<Message> findFirstByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId);

    long countByConversationIdAndSenderIdNotAndReadFalse(Long conversationId, Long senderId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Message m set m.read = true
            where m.conversation.id = :conversationId
              and m.sender.id <> :userId
              and m.read = false
            """)
    int markRead(@Param("conversationId") Long conversationId, @Param("userId") Long userId);
}
