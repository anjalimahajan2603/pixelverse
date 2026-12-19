package com.pixelverse.repository;

import com.pixelverse.entity.CommentLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.Set;

public interface CommentLikeRepository extends JpaRepository<CommentLike, Long> {

    Optional<CommentLike> findByCommentIdAndUserId(Long commentId, Long userId);

    long countByCommentId(Long commentId);

    @Query("""
            select cl.comment.id from CommentLike cl
            where cl.user.id = :userId and cl.comment.photo.id = :photoId
            """)
    Set<Long> findLikedCommentIds(@Param("userId") Long userId, @Param("photoId") Long photoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from CommentLike cl where cl.comment.photo.id = :photoId")
    int deleteByPhotoId(@Param("photoId") Long photoId);
}
