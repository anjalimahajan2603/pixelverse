package com.pixelverse.dto;

public final class BookmarkDtos {

    private BookmarkDtos() {
    }

    public record BookmarkResponse(boolean bookmarked) {
    }
}
