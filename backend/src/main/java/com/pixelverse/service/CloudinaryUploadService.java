package com.pixelverse.service;

import com.pixelverse.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;

@Service
public class CloudinaryUploadService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryUploadService.class);

    private final RestClient restClient;
    private final String cloudName;
    private final String uploadPreset;

    public CloudinaryUploadService(@Value("${cloudinary.cloud-name:}") String cloudName,
                                   @Value("${cloudinary.upload-preset:}") String uploadPreset) {
        this.restClient = RestClient.builder().build();
        this.cloudName = cloudName == null ? "" : cloudName.trim();
        this.uploadPreset = uploadPreset == null ? "" : uploadPreset.trim();
    }

    public String uploadImage(byte[] bytes, String filename) {
        if (cloudName.isEmpty() || uploadPreset.isEmpty()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Image uploads are not configured");
        }

        ByteArrayResource resource = new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        };
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", resource);
        body.add("upload_preset", uploadPreset);

        try {
            Map<String, Object> response = restClient.post()
                    .uri("https://api.cloudinary.com/v1_1/{cloudName}/image/upload", cloudName)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
            Object secureUrl = response == null ? null : response.get("secure_url");
            if (secureUrl instanceof String url && !url.isBlank()) {
                return url;
            }
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Cloudinary did not return an uploaded image URL");
        } catch (ApiException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("Cloudinary upload failed with HTTP {}", ex.getStatusCode().value());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not upload that image. Please try again.");
        } catch (Exception ex) {
            log.warn("Cloudinary upload failed: {}", ex.getClass().getSimpleName());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not upload that image. Please try again.");
        }
    }
}
