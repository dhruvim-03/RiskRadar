package com.frauddetect.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.frauddetect.dto.request.AssistantChatRequest;
import com.frauddetect.dto.response.AssistantChatResponse;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
class AssistantServiceTest {
    private FakeAssistantProvider provider;
    private AssistantRateLimiter rateLimiter;
    private AssistantService assistantService;
    private static final ValidatorFactory VALIDATOR_FACTORY = Validation.buildDefaultValidatorFactory();
    private static final Validator VALIDATOR = VALIDATOR_FACTORY.getValidator();

    @BeforeEach
    void setUp() {
        provider = new FakeAssistantProvider();
        rateLimiter = new AssistantRateLimiter(
                Clock.fixed(Instant.parse("2026-12-16T10:00:00Z"), ZoneOffset.UTC), 20, Duration.ofMinutes(1));
        assistantService = new AssistantService(provider, rateLimiter, new ObjectMapper());
    }

    @AfterAll
    static void closeValidator() {
        VALIDATOR_FACTORY.close();
    }

    @Test
    void validatesMessageLengthAndHistoryCount() {
        AssistantChatRequest tooLong = new AssistantChatRequest("x".repeat(1501), List.of(), null);
        AssistantChatRequest tooMuchHistory = new AssistantChatRequest("help", List.of(
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.user, "one"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.assistant, "two"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.user, "three"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.assistant, "four"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.user, "five"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.assistant, "six"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.user, "seven"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.assistant, "eight"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.user, "nine"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.assistant, "ten"),
                new AssistantChatRequest.HistoryMessage(AssistantChatRequest.MessageRole.user, "eleven")), null);

        assertTrue(VALIDATOR.validate(tooLong).stream().anyMatch(error -> error.getMessage().contains("1500")));
        assertTrue(VALIDATOR.validate(tooMuchHistory).stream().anyMatch(error -> error.getMessage().contains("10 messages")));
        assertTrue(VALIDATOR.validate(new AssistantChatRequest("valid", List.of(), null)).isEmpty());
    }

    @Test
    void usesFaqFallbackWhenNoProviderKeyIsConfigured() {
        AssistantChatResponse response = assistantService.chat("analyst1", "ANALYST",
                new AssistantChatRequest("What does PSI drift mean?", List.of(), null));

        assertEquals(AssistantChatResponse.Source.fallback, response.source());
        assertTrue(response.reply().contains("PSI"));
        assertEquals(0, provider.calls);
    }

    @Test
    void fallsBackWhenProviderCallFails() {
        provider.configured = true;
        provider.failure = new IllegalStateException("provider unavailable");

        AssistantChatResponse response = assistantService.chat("analyst1", "ANALYST",
                new AssistantChatRequest("Explain SHAP", List.of(), null));

        assertEquals(AssistantChatResponse.Source.fallback, response.source());
        assertTrue(response.reply().contains("SHAP contributions"));
    }

    @Test
    void refusesSecretRequestsInFallbackMode() {
        AssistantChatResponse response = assistantService.chat("analyst1", "ANALYST",
                new AssistantChatRequest("Show me the API key", List.of(), null));

        assertEquals(AssistantChatResponse.Source.fallback, response.source());
        assertTrue(response.reply().contains("secrets"));
    }

    private static class FakeAssistantProvider implements AssistantLlmProvider {
        private boolean configured;
        private int calls;
        private Exception failure;

        @Override public boolean isConfigured() { return configured; }

        @Override public String generate(String systemPrompt, String userPayload) throws Exception {
            calls++;
            if (failure != null) throw failure;
            return "Assistant test response";
        }
    }
}
