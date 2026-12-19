package com.pixelverse.service;

import com.pixelverse.dto.BookmarkDtos.BookmarkResponse;
import com.pixelverse.entity.Bookmark;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.BookmarkRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class BookmarkService {

    private final BookmarkRepository bookmarkRepository;
    private final PhotoRepository photoRepository;
    private final UserRepository userRepository;

    public BookmarkService(BookmarkRepository bookmarkRepository,
                           PhotoRepository photoRepository,
                           UserRepository userRepository) {
        this.bookmarkRepository = bookmarkRepository;
        this.photoRepository = photoRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BookmarkResponse toggleBookmark(User user, Long photoId) {
        Photo photo = photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
        Optional<Bookmark> existing = bookmarkRepository.findByUserIdAndPhotoId(user.getId(), photoId);
        boolean bookmarked;
        if (existing.isPresent()) {
            bookmarkRepository.delete(existing.get());
            bookmarked = false;
        } else {
            Bookmark bookmark = new Bookmark();
            bookmark.setUser(userRepository.getReferenceById(user.getId()));
            bookmark.setPhoto(photo);
            bookmarkRepository.save(bookmark);
            bookmarked = true;
        }
        return new BookmarkResponse(bookmarked);
    }
}
