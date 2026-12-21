package com.pixelverse;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pixelverse.service.CloudinaryUploadService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProfileFlowTest {

    private static final byte[] JPEG_BYTES = new byte[]{
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 0x4A, 0x46
    };

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CloudinaryUploadService cloudinaryUploadService;

    @Test
    void profileUpdateNormalizesFieldsAndKeepsPrivateDataHidden() throws Exception {
        String token = register("profile_alice", "profile_alice@test.com");

        mockMvc.perform(put("/api/users/me/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Alice Frames",
                                "bio", "  Street and landscape photographer.  ",
                                "location", " Pune, India ",
                                "specialty", " Urban landscapes ",
                                "websiteUrl", "aliceframes.example.com",
                                "instagramHandle", "https://instagram.com/@alice.frames/"))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/users/me/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Alice Frames",
                                "bio", "  Street and landscape photographer.  ",
                                "location", " Pune, India ",
                                "specialty", " Urban landscapes ",
                                "websiteUrl", "aliceframes.example.com",
                                "instagramHandle", "https://instagram.com/@alice.frames/"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("profile_alice"))
                .andExpect(jsonPath("$.displayName").value("Alice Frames"))
                .andExpect(jsonPath("$.bio").value("Street and landscape photographer."))
                .andExpect(jsonPath("$.location").value("Pune, India"))
                .andExpect(jsonPath("$.specialty").value("Urban landscapes"))
                .andExpect(jsonPath("$.websiteUrl").value("https://aliceframes.example.com"))
                .andExpect(jsonPath("$.instagramHandle").value("alice.frames"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Alice Frames"))
                .andExpect(jsonPath("$.websiteUrl").value("https://aliceframes.example.com"))
                .andExpect(jsonPath("$.instagramHandle").value("alice.frames"));

        mockMvc.perform(get("/api/users/profile_alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("profile_alice"))
                .andExpect(jsonPath("$.user.displayName").value("Alice Frames"))
                .andExpect(jsonPath("$.user.location").value("Pune, India"))
                .andExpect(jsonPath("$.user.specialty").value("Urban landscapes"))
                .andExpect(jsonPath("$.user.websiteUrl").value("https://aliceframes.example.com"))
                .andExpect(jsonPath("$.user.instagramHandle").value("alice.frames"))
                .andExpect(jsonPath("$.user.email").doesNotExist())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void profileUpdateRejectsInvalidFields() throws Exception {
        String token = register("profile_validation", "profile_validation@test.com");

        mockMvc.perform(put("/api/users/me/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("displayName", "   "))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/users/me/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Valid Name",
                                "websiteUrl", "not a valid url"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/users/me/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Valid Name",
                                "instagramHandle", "bad handle!"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void avatarAndCoverUploadsReplaceStoredUrls() throws Exception {
        String token = register("profile_upload", "profile_upload@test.com");
        String avatarUrl = "https://res.cloudinary.com/demo/image/upload/avatar.jpg";
        String coverUrl = "https://res.cloudinary.com/demo/image/upload/cover.jpg";
        when(cloudinaryUploadService.uploadImage(any(byte[].class), anyString()))
                .thenReturn(avatarUrl, coverUrl);

        mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "avatar.jpg", "image/jpeg", JPEG_BYTES)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "avatar.jpg", "image/jpeg", JPEG_BYTES))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(avatarUrl))
                .andExpect(jsonPath("$.coverUrl").doesNotExist());

        mockMvc.perform(multipart("/api/users/me/cover")
                        .file(new MockMultipartFile("file", "cover.jpg", "image/jpeg", JPEG_BYTES))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(avatarUrl))
                .andExpect(jsonPath("$.coverUrl").value(coverUrl));

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(avatarUrl))
                .andExpect(jsonPath("$.coverUrl").value(coverUrl));
    }

    @Test
    void uploadsRejectInvalidTypeSignatureAndOversizedFiles() throws Exception {
        String token = register("profile_bad_upload", "profile_bad_upload@test.com");

        mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "note.txt", "text/plain", "hello".getBytes(StandardCharsets.UTF_8)))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "fake.jpg", "image/jpeg", "not-an-image".getBytes(StandardCharsets.UTF_8)))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        byte[] tooLarge = new byte[5 * 1024 * 1024 + 1];
        System.arraycopy(JPEG_BYTES, 0, tooLarge, 0, JPEG_BYTES.length);
        mockMvc.perform(multipart("/api/users/me/cover")
                        .file(new MockMultipartFile("file", "cover.jpg", "image/jpeg", tooLarge))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        mockMvc.perform(multipart("/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "empty.jpg", "image/jpeg", new byte[0]))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    private String register(String username, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", username,
                                "email", email,
                                "password", "secret123"))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
        return json.get("token").asText();
    }
}
