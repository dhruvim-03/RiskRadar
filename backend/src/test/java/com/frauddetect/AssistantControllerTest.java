package com.frauddetect;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.frauddetect.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "app.assistant.api-key=")
@AutoConfigureMockMvc
class AssistantControllerTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private ObjectMapper objectMapper;

    private String token;

    @BeforeEach
    void setUp() {
        token = jwtUtil.generateToken("assistant-test-" + System.nanoTime(), "ANALYST");
    }

    @Test
    void authenticatedRequestUsesFallbackWhenNoKeyIsConfigured() throws Exception {
        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"What does PSI drift mean?\",\"history\":[],\"context\":{\"route\":\"/drift\",\"role\":\"ANALYST\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.source").value("fallback"))
                .andExpect(jsonPath("$.reply").isNotEmpty());
    }

    @Test
    void chatRequiresAuthenticationAndValidRequest() throws Exception {
        mockMvc.perform(post("/api/assistant/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"help\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("message", "x".repeat(1501)))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void rateLimitReturnsFriendly429() throws Exception {
        String body = "{\"message\":\"help with the dashboard\"}";
        for (int request = 0; request < 20; request++) {
            mockMvc.perform(post("/api/assistant/chat")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("20 messages per minute")));
    }
}
