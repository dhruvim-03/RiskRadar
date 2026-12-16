package com.frauddetect.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class AssistantRateLimiterTest {
    @Test
    void allowsTwentyRequestsPerUserAndRejectsTheNext() {
        AssistantRateLimiter limiter = new AssistantRateLimiter(
                Clock.fixed(Instant.parse("2026-12-16T10:00:00Z"), ZoneOffset.UTC), 20, Duration.ofMinutes(1));

        for (int request = 0; request < 20; request++) assertTrue(limiter.tryAcquire("analyst-a"));
        assertFalse(limiter.tryAcquire("analyst-a"));
        assertTrue(limiter.tryAcquire("analyst-b"));
    }
}
