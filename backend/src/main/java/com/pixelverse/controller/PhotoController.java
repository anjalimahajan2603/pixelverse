package com.pixelverse.controller;

import com.pixelverse.dto.BookmarkDtos.BookmarkResponse;
import com.pixelverse.dto.CommentDtos.CommentLikeResponse;
import com.pixelverse.dto.CommentDtos.CommentRequest;
import com.pixelverse.dto.CommentDtos.CommentResponse;
import com.pixelverse.dto.CommentDtos.PinResponse;
import com.pixelverse.dto.CommentDtos.ReportResponse;
import com.pixelverse.dto.PhotoDtos.DownloadResponse;
import com.pixelverse.dto.PhotoDtos.LikeResponse;
import com.pixelverse.dto.PhotoDtos.PageResponse;
import com.pixelverse.dto.PhotoDtos.PhotoCreateRequest;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.dto.PhotoDtos.PhotoUpdateRequest;
import com.pixelverse.dto.RatingDtos.PhotoRatingRequest;
import com.pixelverse.dto.RatingDtos.RatingResponse;
import com.pixelverse.dto.ReactionDtos.ReactionRequest;
import com.pixelverse.dto.ReactionDtos.ReactionResponse;
import com.pixelverse.security.CurrentUserService;
import com.pixelverse.service.BookmarkService;
import com.pixelverse.service.CommentService;
import com.pixelverse.service.InteractionService;
import com.pixelverse.service.PhotoService;
import com.pixelverse.service.RatingService;
import com.pixelverse.service.ReactionService;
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
    private final ReactionService reactionService;
    private final BookmarkService bookmarkService;
    private final CommentService commentService;
    private final RatingService ratingService;
    private final CurrentUserService currentUserService;

    public PhotoController(PhotoService photoService,
                           InteractionService interactionService,
                           ReactionService reactionService,
                           BookmarkService bookmarkService,
                           CommentService commentService,
                           RatingService ratingService,
                           CurrentUserService currentUserService) {
        this.photoService = photoService;
        this.interactionService = interactionService;
        this.reactionService = reactionService;
        this.bookmarkService = bookmarkService;
        this.commentService = commentService;
        this.ratingService = ratingService;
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
            @RequestParam(defaultValue = "latest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return photoService.getFeed(category, search, page, size, sort, currentUserService.orNull());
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

    @PostMapping("/{id}/reaction")
    public ReactionResponse react(@PathVariable Long id,
                                  @Valid @RequestBody ReactionRequest request) {
        return reactionService.toggleReaction(currentUserService.require(), id, request.type());
    }

    @PostMapping("/{id}/bookmark")
    public BookmarkResponse toggleBookmark(@PathVariable Long id) {
        return bookmarkService.toggleBookmark(currentUserService.require(), id);
    }

    @GetMapping("/{id}/comments")
    public List<CommentResponse> getComments(@PathVariable Long id) {
        return commentService.getComments(id, currentUserService.orNull());
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse addComment(@PathVariable Long id,
                                      @Valid @RequestBody CommentRequest request) {
        return commentService.addComment(currentUserService.require(), id, request);
    }

    @PostMapping("/{id}/comments/{commentId}/pin")
    public PinResponse togglePin(@PathVariable Long id, @PathVariable Long commentId) {
        return commentService.togglePin(currentUserService.require(), id, commentId);
    }

    @PostMapping("/{id}/comments/{commentId}/like")
    public CommentLikeResponse toggleCommentLike(@PathVariable Long id, @PathVariable Long commentId) {
        return commentService.toggleLike(currentUserService.require(), id, commentId);
    }

    @PostMapping("/{id}/comments/{commentId}/report")
    public ReportResponse reportComment(@PathVariable Long id, @PathVariable Long commentId) {
        return commentService.reportComment(currentUserService.require(), id, commentId);
    }

    @GetMapping("/{id}/ratings")
    public RatingResponse getRatings(@PathVariable Long id) {
        return ratingService.getRatings(id, currentUserService.orNull());
    }

    @PostMapping("/{id}/ratings")
    public RatingResponse rate(@PathVariable Long id,
                               @Valid @RequestBody PhotoRatingRequest request) {
        return ratingService.rate(currentUserService.require(), id, request);
    }

    @GetMapping("/{id}/download")
    public DownloadResponse download(@PathVariable Long id) {
        return photoService.getDownloadUrl(currentUserService.require(), id);
    }
}
