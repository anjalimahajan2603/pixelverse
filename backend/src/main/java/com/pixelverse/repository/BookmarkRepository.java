package com.pixelverse.repository;

import com.pixelverse.entity.Bookmark;
import com.pixelverse.entity.Photo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BookmarkRepository extends JpaRepository<Bookmark, Long> {

    Optional<Bookmark> findByUserIdAndPhotoId(Long userId, Long photoId);

    boolean existsByUserIdAndPhotoId(Long userId, Long photoId);

    List<Bookmark> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("""
            select b.photo from Bookmark b
            where b.user.id = :userId
            order by b.createdAt desc
            """)
    List<Photo> findBookmarkedPhotosByUserId(@Param("userId") Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Bookmark b where b.photo.id = :photoId")
    int deleteByPhotoId(@Param("photoId") Long photoId);
}
