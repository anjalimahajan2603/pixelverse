package com.pixelverse.repository;

import com.pixelverse.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @Query("""
            select c from Comment c
            join fetch c.user
            left join fetch c.parentComment
            where c.photo.id = :photoId
            order by c.createdAt asc
            """)
    List<Comment> findByPhotoIdWithDetails(@Param("photoId") Long photoId);

    long countByPhotoId(Long photoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Comment c where c.photo.id = :photoId and c.parentComment is not null")
    int deleteRepliesByPhotoId(@Param("photoId") Long photoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Comment c where c.photo.id = :photoId")
    int deleteByPhotoId(@Param("photoId") Long photoId);
}
