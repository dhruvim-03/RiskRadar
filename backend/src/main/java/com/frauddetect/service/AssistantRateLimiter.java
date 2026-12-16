package com.frauddetect.service;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
public class AssistantRateLimiter {
    private final ConcurrentHashMap<String, Deque<Instant>> requestTimes = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int maxRequests;
    private final Duration window;

    public AssistantRateLimiter() {
        this(Clock.systemUTC(), 20, Duration.ofMinutes(1));
    }

    AssistantRateLimiter(Clock clock, int maxRequests, Duration window) {
        this.clock = clock;
        this.maxRequests = maxRequests;
        this.window = window;
    }

    public boolean tryAcquire(String userKey) {
        String key = userKey == null || userKey.isBlank() ? "authenticated-user" : userKey;
        Instant now = clock.instant();
        AtomicBoolean allowed = new AtomicBoolean();
        requestTimes.compute(key, (ignored, timestamps) -> {
            Deque<Instant> queue = timestamps == null ? new ArrayDeque<>() : timestamps;
            synchronized (queue) {
                Instant cutoff = now.minus(window);
                while (!queue.isEmpty() && !queue.peekFirst().isAfter(cutoff)) queue.removeFirst();
                if (queue.size() < maxRequests) {
                    queue.addLast(now);
                    allowed.set(true);
                }
            }
            return queue;
        });
        return allowed.get();
    }
}
