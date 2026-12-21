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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MessagingFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void privateConversationFlowTracksUnreadAndAccess() throws Exception {
        String aliceToken = register("msg_alice", "msg_alice@test.com");
        String bobToken = register("msg_bob", "msg_bob@test.com");
        String carolToken = register("msg_carol", "msg_carol@test.com");

        mockMvc.perform(get("/api/messages/conversations"))
                .andExpect(status().isUnauthorized());

        MvcResult started = mockMvc.perform(post("/api/messages/conversations")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", "msg_bob"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.otherUser.username").value("msg_bob"))
                .andExpect(jsonPath("$.unreadCount").value(0))
                .andReturn();
        long conversationId = readJson(started).get("id").asLong();

        MvcResult repeated = mockMvc.perform(post("/api/messages/conversations")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", "msg_alice"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.otherUser.username").value("msg_alice"))
                .andReturn();
        org.junit.jupiter.api.Assertions.assertEquals(
                conversationId, readJson(repeated).get("id").asLong());

        mockMvc.perform(post("/api/messages/conversations")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", "msg_alice"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/messages/conversations/" + conversationId + "/messages")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("content", "Hello Bob!"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sender.username").value("msg_alice"))
                .andExpect(jsonPath("$.content").value("Hello Bob!"));

        mockMvc.perform(post("/api/messages/conversations/" + conversationId + "/messages")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("content", "   "))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/messages/conversations")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].lastMessage").value("Hello Bob!"))
                .andExpect(jsonPath("$[0].unreadCount").value(1));

        mockMvc.perform(get("/api/messages/unread-count")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));

        mockMvc.perform(get("/api/messages/conversations/" + conversationId + "/messages")
                        .header("Authorization", "Bearer " + carolToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/messages/conversations/" + conversationId + "/messages")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].content").value("Hello Bob!"));

        mockMvc.perform(get("/api/messages/conversations")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].unreadCount").value(0));

        mockMvc.perform(get("/api/messages/unread-count")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        mockMvc.perform(post("/api/messages/conversations/" + conversationId + "/messages")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("content", "Hi Alice!"))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/messages/unread-count")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));

        mockMvc.perform(patch("/api/messages/conversations/" + conversationId + "/read")
                        .header("Authorization", "Bearer " + carolToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/messages/conversations/" + conversationId + "/read")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        mockMvc.perform(get("/api/messages/conversations")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].otherUser.username").value("msg_bob"))
                .andExpect(jsonPath("$[0].lastMessage").value("Hi Alice!"))
                .andExpect(jsonPath("$[0].unreadCount").value(0));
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

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}
