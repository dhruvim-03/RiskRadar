package com.frauddetect.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;

import java.util.List;

public record AssistantChatRequest(
        @NotBlank(message = "message is required")
        @Size(max = 1500, message = "message must be at most 1500 characters")
        String message,

        @Size(max = 10, message = "history may contain at most 10 messages")
        List<@Valid HistoryMessage> history,

        @Valid AssistantContext context
) {
    public enum MessageRole { user, assistant }

    public record HistoryMessage(
            @NotNull(message = "history role is required") MessageRole role,
            @NotBlank(message = "history content is required")
            @Size(max = 1500, message = "history content must be at most 1500 characters")
            String content
    ) { }

    public record AssistantContext(
            @Size(max = 200, message = "route must be at most 200 characters") String route,
            @Size(max = 20, message = "role must be at most 20 characters") String role,
            @Valid TransactionContext transaction
    ) { }

    public record TransactionContext(
            @Size(max = 40, message = "riskTier must be at most 40 characters") String riskTier,
            @DecimalMin(value = "0.0", message = "fraudProbability must be between 0 and 1")
            @DecimalMax(value = "1.0", message = "fraudProbability must be between 0 and 1")
            Double fraudProbability,
            @Size(max = 10, message = "at most 10 SHAP features may be supplied")
            List<@Valid ShapFeatureContext> shapTopFeatures
    ) { }

    public record ShapFeatureContext(
            @Size(max = 100, message = "feature must be at most 100 characters") String feature,
            Double value,
            Double contribution
    ) { }
}
