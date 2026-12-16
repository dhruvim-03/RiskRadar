package com.frauddetect.exception;

public class AssistantRateLimitException extends RuntimeException {
    public AssistantRateLimitException() {
        super("You have reached the assistant limit of 20 messages per minute. Please try again shortly.");
    }
}
