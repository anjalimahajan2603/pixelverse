package com.pixelverse.entity;

import com.pixelverse.exception.ApiException;
import org.springframework.http.HttpStatus;

import java.util.Arrays;
import java.util.Locale;

public enum Category {
    Nature,
    Street,
    Minimal,
    Portraits,
    Architecture,
    Travel,
    Other;

    public static Category from(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        return Arrays.stream(values())
                .filter(category -> category.name().toLowerCase(Locale.ROOT).equals(normalized))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                        "Unknown category '" + value + "'. Allowed: Nature, Street, Minimal, Portraits, Architecture, Travel, Other"));
    }
}
