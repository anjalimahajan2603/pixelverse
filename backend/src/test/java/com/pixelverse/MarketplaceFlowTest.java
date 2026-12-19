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
import java.util.HashMap;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MarketplaceFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullCommunityAndMarketplaceFlow() throws Exception {
        String creatorToken = register("creator", "creator@test.com");
        String buyerToken = register("buyer", "buyer@test.com");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", "creator",
                                "email", "other@test.com",
                                "password", "secret123"))))
                .andExpect(status().isConflict());

        Map<String, Object> paidBody = new HashMap<>();
        paidBody.put("title", "Misty Peaks");
        paidBody.put("description", "Mountain dawn");
        paidBody.put("category", "Nature");
        paidBody.put("tags", "mountain,dawn");
        paidBody.put("imageUrl", "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg");
        paidBody.put("originalSizeKB", 5400);
        paidBody.put("compressedSizeKB", 520);
        paidBody.put("isForSale", true);
        paidBody.put("price", 49);
        paidBody.put("licenseType", "PAID");

        MvcResult paidResult = mockMvc.perform(post("/api/photos")
                        .header("Authorization", "Bearer " + creatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(paidBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.canDownload").value(true))
                .andExpect(jsonPath("$.isOwner").value(true))
                .andExpect(jsonPath("$.licenseType").value("PAID"))
                .andExpect(jsonPath("$.price").value(49))
                .andReturn();
        long paidPhotoId = readJson(paidResult).get("id").asLong();

        mockMvc.perform(get("/api/photos/" + paidPhotoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canDownload").value(false))
                .andExpect(jsonPath("$.isOwner").value(false))
                .andExpect(jsonPath("$.imageUrl", containsString("l_text:")))
                .andExpect(jsonPath("$.thumbnailUrl", containsString("l_text:")))
                .andExpect(jsonPath("$.owner.username").value("creator"));

        mockMvc.perform(get("/api/photos").param("category", "Nature").param("search", "mist"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].imageUrl", containsString("l_text:")))
                .andExpect(jsonPath("$.content[0].likeCount").value(0));

        mockMvc.perform(post("/api/photos/" + paidPhotoId + "/like")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likeCount").value(1))
                .andExpect(jsonPath("$.liked").value(true));

        mockMvc.perform(post("/api/photos/" + paidPhotoId + "/like")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likeCount").value(0))
                .andExpect(jsonPath("$.liked").value(false));

        mockMvc.perform(post("/api/photos/" + paidPhotoId + "/like")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likeCount").value(1));

        mockMvc.perform(post("/api/photos/" + paidPhotoId + "/like"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/photos/" + paidPhotoId + "/comments")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("text", "Beautiful light!"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.text").value("Beautiful light!"))
                .andExpect(jsonPath("$.author.username").value("buyer"));

        mockMvc.perform(get("/api/photos/" + paidPhotoId + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/photos/" + paidPhotoId + "/download")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/photos/" + paidPhotoId + "/download"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/photos/" + paidPhotoId + "/download")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", containsString("fl_attachment")));

        MvcResult checkoutResult = mockMvc.perform(post("/api/orders/checkout")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("photoId", paidPhotoId))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.amount").value(49))
                .andReturn();
        long orderId = readJson(checkoutResult).get("id").asLong();

        mockMvc.perform(post("/api/orders/" + orderId + "/confirm")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/orders/" + orderId + "/confirm")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(get("/api/photos/" + paidPhotoId)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canDownload").value(true))
                .andExpect(jsonPath("$.purchased").value(true))
                .andExpect(jsonPath("$.liked").value(true));

        mockMvc.perform(get("/api/photos/" + paidPhotoId + "/download")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", containsString("fl_attachment")));

        mockMvc.perform(get("/api/orders/my-purchases")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].downloadUrl", containsString("fl_attachment")));

        mockMvc.perform(get("/api/dashboard/creator")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUploads").value(1))
                .andExpect(jsonPath("$.totalLikes").value(1))
                .andExpect(jsonPath("$.storageSavedKB").value(4880))
                .andExpect(jsonPath("$.totalSales").value(1))
                .andExpect(jsonPath("$.totalEarnings").value(49))
                .andExpect(jsonPath("$.recentSales", hasSize(1)))
                .andExpect(jsonPath("$.photos", hasSize(1)));

        mockMvc.perform(patch("/api/photos/" + paidPhotoId)
                        .header("Authorization", "Bearer " + creatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("price", 79))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(79));

        mockMvc.perform(delete("/api/photos/" + paidPhotoId)
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/users/creator"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("creator"))
                .andExpect(jsonPath("$.photoCount").value(1));

        Map<String, Object> freeBody = new HashMap<>();
        freeBody.put("title", "Free Street");
        freeBody.put("category", "Street");
        freeBody.put("imageUrl", "https://res.cloudinary.com/demo/image/upload/v1/street.jpg");
        freeBody.put("originalSizeKB", 2000);
        freeBody.put("compressedSizeKB", 300);

        MvcResult freeResult = mockMvc.perform(post("/api/photos")
                        .header("Authorization", "Bearer " + creatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(freeBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.licenseType").value("FREE"))
                .andExpect(jsonPath("$.price").value(0))
                .andReturn();
        long freePhotoId = readJson(freeResult).get("id").asLong();

        mockMvc.perform(get("/api/photos/" + freePhotoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canDownload").value(true));

        mockMvc.perform(get("/api/photos/" + freePhotoId + "/download")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", containsString("fl_attachment")));

        mockMvc.perform(delete("/api/photos/" + freePhotoId)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/photos/" + freePhotoId)
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isNoContent());
    }

    private String register(String username, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", username,
                                "email", email,
                                "password", "secret123"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.username").value(username))
                .andReturn();
        return readJson(result).get("token").asText();
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}
