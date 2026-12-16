package com.frauddetect.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class HttpAssistantLlmProvider implements AssistantLlmProvider {
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(25);
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String provider;
    private final String apiKey;
    private final String model;

    public HttpAssistantLlmProvider(
            ObjectMapper objectMapper,
            @Value("${app.assistant.provider:gemini}") String provider,
            @Value("${app.assistant.api-key:}") String apiKey,
            @Value("${app.assistant.model:gemini-2.0-flash}") String model) {
        this.objectMapper = objectMapper;
        this.provider = provider == null ? "" : provider.trim().toLowerCase();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null ? "" : model.trim();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    @Override
    public boolean isConfigured() {
        return !apiKey.isBlank() && !model.isBlank()
                && (provider.equals("gemini") || provider.equals("groq"));
    }

    @Override
    public String generate(String systemPrompt, String userPayload) throws Exception {
        if (!isConfigured()) throw new IllegalStateException("Assistant provider is not configured");
        return provider.equals("gemini")
                ? callGemini(systemPrompt, userPayload)
                : callGroq(systemPrompt, userPayload);
    }

    private String callGemini(String systemPrompt, String userPayload) throws Exception {
        if (!model.matches("[A-Za-z0-9._-]+")) throw new IllegalArgumentException("Invalid Gemini model name");
        Map<String, Object> payload = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", userPayload)))),
                "generationConfig", Map.of("temperature", 0.2, "maxOutputTokens", 700));
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent"))
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();
        JsonNode response = send(request);
        return response.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
    }

    private String callGroq(String systemPrompt, String userPayload) throws Exception {
        Map<String, Object> payload = Map.of(
                "model", model,
                "temperature", 0.2,
                "max_tokens", 700,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPayload)));
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://api.groq.com/openai/v1/chat/completions"))
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();
        JsonNode response = send(request);
        return response.path("choices").path(0).path("message").path("content").asText("");
    }

    private JsonNode send(HttpRequest request) throws Exception {
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            // Do not expose provider response bodies, which may contain sensitive diagnostics.
            throw new IllegalStateException("Assistant provider returned HTTP " + response.statusCode());
        }
        return objectMapper.readTree(response.body());
    }
}
