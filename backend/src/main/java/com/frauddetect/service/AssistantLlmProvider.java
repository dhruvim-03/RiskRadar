package com.frauddetect.service;

public interface AssistantLlmProvider {
    boolean isConfigured();

    String generate(String systemPrompt, String userPayload) throws Exception;
}
