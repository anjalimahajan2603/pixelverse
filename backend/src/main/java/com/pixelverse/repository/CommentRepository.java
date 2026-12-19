package com.pixelverse.repository;

import com.pixelverse.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByPhotoIdOrderByCreatedAtAsc(Long photoId);

    long countByPhotoId(Long photoId);
}
