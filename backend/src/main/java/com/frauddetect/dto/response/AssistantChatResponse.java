package com.frauddetect.dto.response;

public record AssistantChatResponse(String reply, Source source) {
    public enum Source { llm, fallback }
}
