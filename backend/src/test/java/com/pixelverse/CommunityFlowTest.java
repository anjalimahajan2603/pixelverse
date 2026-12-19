package com.pixelverse;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class CommunityFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void communityFeedbackAndRatingFlow() throws Exception {
        String creatorToken = register("ccreator", "ccreator@test.com");
        String viewerToken = register("cviewer", "cviewer@test.com");
        String otherToken = register("cother", "cother@test.com");

        long photoA = createPhoto(creatorToken, "Community Frame",
                "https://res.cloudinary.com/demo/image/upload/v1/community.jpg");
        long photoB = createPhoto(creatorToken, "Second Frame",
                "https://res.cloudinary.com/demo/image/upload/v1/second.jpg");

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "FIRE"))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "FIRE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.FIRE").value(1))
                .andExpect(jsonPath("$.counts.LIKE").value(0))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.userReaction").value("FIRE"));

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "LOVE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.FIRE").value(1))
                .andExpect(jsonPath("$.counts.LOVE").value(1))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.userReaction").value("LOVE"));

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "CLAP"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.FIRE").value(0))
                .andExpect(jsonPath("$.counts.CLAP").value(1))
                .andExpect(jsonPath("$.counts.LOVE").value(1))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.userReaction").value("CLAP"));

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "CLAP"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.CLAP").value(0))
                .andExpect(jsonPath("$.counts.LOVE").value(1))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.userReaction").value(nullValue()));

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "LOVE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.LOVE").value(2))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.userReaction").value("LOVE"));

        mockMvc.perform(get("/api/photos/" + photoA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appreciationCount").value(2))
                .andExpect(jsonPath("$.reactionCounts.LOVE").value(2))
                .andExpect(jsonPath("$.userReaction").value(nullValue()))
                .andExpect(jsonPath("$.bookmarked").value(false));

        mockMvc.perform(post("/api/photos/" + photoA + "/reaction")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("type", "WOW"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/photos/" + photoA + "/bookmark")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(true));

        mockMvc.perform(post("/api/photos/" + photoA + "/bookmark")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(false));

        mockMvc.perform(post("/api/photos/" + photoA + "/bookmark")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(true));

        mockMvc.perform(get("/api/users/me/bookmarks")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(photoA))
                .andExpect(jsonPath("$[0].bookmarked").value(true));

        mockMvc.perform(get("/api/users/me/bookmarks"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/photos/" + photoA)
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(true))
                .andExpect(jsonPath("$.userReaction").value("LOVE"));

        mockMvc.perform(get("/api/photos/" + photoA)
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(false));

        MvcResult commentResult = mockMvc.perform(post("/api/photos/" + photoA + "/comments")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("content", "Love this @ccreator shot!"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Love this @ccreator shot!"))
                .andExpect(jsonPath("$.text").value("Love this @ccreator shot!"))
                .andExpect(jsonPath("$.parentCommentId").value(nullValue()))
                .andExpect(jsonPath("$.author.username").value("cviewer"))
                .andExpect(jsonPath("$.isPinned").value(false))
                .andExpect(jsonPath("$.isReported").value(false))
                .andExpect(jsonPath("$.likesCount").value(0))
                .andExpect(jsonPath("$.likedByMe").value(false))
                .andExpect(jsonPath("$.replies", hasSize(0)))
                .andReturn();
        long commentId = readJson(commentResult).get("id").asLong();

        MvcResult replyResult = mockMvc.perform(post("/api/photos/" + photoA + "/comments")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "content", "Agreed!",
                                "parentCommentId", commentId))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.parentCommentId").value(commentId))
                .andExpect(jsonPath("$.author.username").value("cother"))
                .andReturn();
        long replyId = readJson(replyResult).get("id").asLong();

        mockMvc.perform(post("/api/photos/" + photoA + "/comments")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "content", "Nested reply",
                                "parentCommentId", replyId))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/photos/" + photoA + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(commentId))
                .andExpect(jsonPath("$[0].content").value("Love this @ccreator shot!"))
                .andExpect(jsonPath("$[0].likedByMe").value(false))
                .andExpect(jsonPath("$[0].replies", hasSize(1)))
                .andExpect(jsonPath("$[0].replies[0].id").value(replyId))
                .andExpect(jsonPath("$[0].replies[0].parentCommentId").value(commentId))
                .andExpect(jsonPath("$[0].replies[0].author.username").value("cother"));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/like")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(1))
                .andExpect(jsonPath("$.liked").value(true));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/like")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(0))
                .andExpect(jsonPath("$.liked").value(false));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/like")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(1))
                .andExpect(jsonPath("$.liked").value(true));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + replyId + "/like")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(1));

        mockMvc.perform(get("/api/photos/" + photoA + "/comments")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].likedByMe").value(true))
                .andExpect(jsonPath("$[0].likesCount").value(1))
                .andExpect(jsonPath("$[0].replies[0].likedByMe").value(false))
                .andExpect(jsonPath("$[0].replies[0].likesCount").value(1));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/pin")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/pin")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned").value(true));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + replyId + "/pin")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/photos/" + photoA + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isPinned").value(true));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/pin")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned").value(false));

        mockMvc.perform(get("/api/photos/" + photoA + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isPinned").value(false));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + commentId + "/pin")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned").value(true));

        mockMvc.perform(post("/api/photos/" + photoA + "/comments/" + replyId + "/report")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reported").value(true));

        mockMvc.perform(get("/api/photos/" + photoA + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].replies[0].isReported").value(true));

        mockMvc.perform(post("/api/users/ccreator/follow")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.following").value(true))
                .andExpect(jsonPath("$.followersCount").value(1))
                .andExpect(jsonPath("$.followingCount").value(0));

        mockMvc.perform(post("/api/users/ccreator/follow")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.following").value(true))
                .andExpect(jsonPath("$.followersCount").value(2))
                .andExpect(jsonPath("$.followingCount").value(0));

        mockMvc.perform(post("/api/users/cviewer/follow")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/users/ccreator"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.followersCount").value(2))
                .andExpect(jsonPath("$.followingCount").value(0))
                .andExpect(jsonPath("$.isFollowing").value(false));

        mockMvc.perform(get("/api/users/ccreator")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.followersCount").value(2))
                .andExpect(jsonPath("$.followingCount").value(0))
                .andExpect(jsonPath("$.isFollowing").value(true));

        mockMvc.perform(post("/api/users/cviewer/follow")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.following").value(true))
                .andExpect(jsonPath("$.followersCount").value(1))
                .andExpect(jsonPath("$.followingCount").value(1));

        mockMvc.perform(post("/api/users/ccreator/follow")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.following").value(false))
                .andExpect(jsonPath("$.followersCount").value(1))
                .andExpect(jsonPath("$.followingCount").value(1));

        mockMvc.perform(get("/api/users/ccreator")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.followersCount").value(1))
                .andExpect(jsonPath("$.followingCount").value(1))
                .andExpect(jsonPath("$.isFollowing").value(false));

        Map<String, Object> ownerRating = Map.of(
                "creativity", 5,
                "composition", 5,
                "lighting", 5,
                "visualQuality", 5,
                "overall", 5);

        mockMvc.perform(post("/api/photos/" + photoA + "/ratings")
                        .header("Authorization", "Bearer " + creatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ownerRating)))
                .andExpect(status().isForbidden());

        Map<String, Object> viewerRating = Map.of(
                "creativity", 5,
                "composition", 4,
                "lighting", 5,
                "visualQuality", 4,
                "overall", 5,
                "feedbackNote", "Great eye");

        mockMvc.perform(post("/api/photos/" + photoA + "/ratings")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(viewerRating)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(1))
                .andExpect(jsonPath("$.summary.creativity").value(5.0))
                .andExpect(jsonPath("$.summary.overall").value(5.0))
                .andExpect(jsonPath("$.myRating.overall").value(5))
                .andExpect(jsonPath("$.myRating.feedbackNote").value("Great eye"));

        Map<String, Object> otherRating = Map.of(
                "creativity", 3,
                "composition", 3,
                "lighting", 3,
                "visualQuality", 3,
                "overall", 4);

        mockMvc.perform(post("/api/photos/" + photoA + "/ratings")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(otherRating)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(2))
                .andExpect(jsonPath("$.summary.creativity").value(4.0))
                .andExpect(jsonPath("$.summary.composition").value(3.5))
                .andExpect(jsonPath("$.summary.lighting").value(4.0))
                .andExpect(jsonPath("$.summary.visualQuality").value(3.5))
                .andExpect(jsonPath("$.summary.overall").value(4.5));

        mockMvc.perform(get("/api/photos/" + photoA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ratingSummary.count").value(2))
                .andExpect(jsonPath("$.ratingSummary.overall").value(4.5))
                .andExpect(jsonPath("$.myRating").value(nullValue()));

        mockMvc.perform(get("/api/photos/" + photoA)
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ratingSummary.count").value(2))
                .andExpect(jsonPath("$.ratingSummary.overall").value(4.5))
                .andExpect(jsonPath("$.myRating.overall").value(5))
                .andExpect(jsonPath("$.myRating.feedbackNote").value("Great eye"));

        mockMvc.perform(get("/api/photos/" + photoA + "/ratings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(2))
                .andExpect(jsonPath("$.myRating").value(nullValue()));

        mockMvc.perform(get("/api/photos/" + photoA + "/ratings")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(2))
                .andExpect(jsonPath("$.myRating.creativity").value(5));

        Map<String, Object> updatedViewerRating = Map.of(
                "creativity", 3,
                "composition", 4,
                "lighting", 4,
                "visualQuality", 4,
                "overall", 4,
                "feedbackNote", "   ");

        mockMvc.perform(post("/api/photos/" + photoA + "/ratings")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatedViewerRating)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(2))
                .andExpect(jsonPath("$.summary.creativity").value(3.0))
                .andExpect(jsonPath("$.summary.composition").value(3.5))
                .andExpect(jsonPath("$.summary.lighting").value(3.5))
                .andExpect(jsonPath("$.summary.visualQuality").value(3.5))
                .andExpect(jsonPath("$.summary.overall").value(4.0))
                .andExpect(jsonPath("$.myRating.overall").value(4))
                .andExpect(jsonPath("$.myRating.feedbackNote").value(nullValue()));

        Map<String, Object> invalidRating = Map.of(
                "creativity", 6,
                "composition", 4,
                "lighting", 4,
                "visualQuality", 4,
                "overall", 4);

        mockMvc.perform(post("/api/photos/" + photoA + "/ratings")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRating)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/photos")
                        .param("sort", "most_appreciated")
                        .param("search", "Frame"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.content[0].id").value(photoA))
                .andExpect(jsonPath("$.content[0].appreciationCount").value(2))
                .andExpect(jsonPath("$.content[0].reactionCounts.LOVE").value(2))
                .andExpect(jsonPath("$.content[1].id").value(photoB))
                .andExpect(jsonPath("$.content[1].appreciationCount").value(0));

        mockMvc.perform(post("/api/photos/" + photoA + "/like")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likeCount").value(1));

        mockMvc.perform(delete("/api/photos/" + photoA)
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/photos/" + photoA))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/photos/" + photoA + "/comments"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/users/me/bookmarks")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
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
        return readJson(result).get("token").asText();
    }

    private long createPhoto(String token, String title, String imageUrl) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/photos")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", title,
                                "description", "Community test frame",
                                "category", "Street",
                                "tags", "community,test",
                                "imageUrl", imageUrl,
                                "originalSizeKB", 2000,
                                "compressedSizeKB", 400))))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result).get("id").asLong();
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}
