package com.pixelverse.controller;

import com.pixelverse.dto.CommentDtos.CommentRequest;
import com.pixelverse.dto.CommentDtos.CommentResponse;
import com.pixelverse.dto.PhotoDtos.DownloadResponse;
import com.pixelverse.dto.PhotoDtos.LikeResponse;
import com.pixelverse.dto.PhotoDtos.PageResponse;
import com.pixelverse.dto.PhotoDtos.PhotoCreateRequest;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.dto.PhotoDtos.PhotoUpdateRequest;
import com.pixelverse.security.CurrentUserService;
import com.pixelverse.service.InteractionService;
import com.pixelverse.service.PhotoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/photos")
public class PhotoController {

    private final PhotoService photoService;
    private final InteractionService interactionService;
    private final CurrentUserService currentUserService;

    public PhotoController(PhotoService photoService,
                           InteractionService interactionService,
                           CurrentUserService currentUserService) {
        this.photoService = photoService;
        this.interactionService = interactionService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PhotoResponse create(@Valid @RequestBody PhotoCreateRequest request) {
        return photoService.create(currentUserService.require(), request);
    }

    @GetMapping
    public PageResponse<PhotoResponse> feed(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return photoService.getFeed(category, search, page, size, currentUserService.orNull());
    }

    @GetMapping("/{id}")
    public PhotoResponse get(@PathVariable Long id) {
        return photoService.getById(id, currentUserService.orNull());
    }

    @PatchMapping("/{id}")
    public PhotoResponse update(@PathVariable Long id,
                                @Valid @RequestBody PhotoUpdateRequest request) {
        return photoService.update(currentUserService.require(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        photoService.delete(currentUserService.require(), id);
    }

    @PostMapping("/{id}/like")
    public LikeResponse toggleLike(@PathVariable Long id) {
        return interactionService.toggleLike(currentUserService.require(), id);
    }

    @GetMapping("/{id}/comments")
    public List<CommentResponse> getComments(@PathVariable Long id) {
        return interactionService.getComments(id);
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse addComment(@PathVariable Long id,
                                      @Valid @RequestBody CommentRequest request) {
        return interactionService.addComment(currentUserService.require(), id, request);
    }

    @GetMapping("/{id}/download")
    public DownloadResponse download(@PathVariable Long id) {
        return photoService.getDownloadUrl(currentUserService.require(), id);
    }
}
