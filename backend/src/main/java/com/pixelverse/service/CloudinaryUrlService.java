package com.pixelverse.service;

import org.springframework.stereotype.Service;

@Service
public class CloudinaryUrlService {

    public String thumbnail(String url) {
        return transform(url, "c_limit,w_600,q_auto,f_auto");
    }

    public String watermarked(String url) {
        return transform(url,
                "c_limit,w_1200,q_auto,f_auto/l_text:Arial_52:PixelVerse%20Preview,co_white,o_65,g_center");
    }

    public String watermarkedThumbnail(String url) {
        return transform(url,
                "c_limit,w_600,q_auto,f_auto/l_text:Arial_36:PixelVerse,co_white,o_65,g_center");
    }

    public String attachment(String url) {
        return transform(url, "fl_attachment,q_auto");
    }

    private String transform(String url, String transformation) {
        if (url == null || url.isBlank()) {
            return url;
        }
        String marker = "/upload/";
        int index = url.indexOf(marker);
        if (index < 0) {
            return url;
        }
        String prefix = url.substring(0, index + marker.length());
        String suffix = url.substring(index + marker.length());
        if (suffix.startsWith(transformation + "/")) {
            return url;
        }
        return prefix + transformation + "/" + suffix;
    }
}
