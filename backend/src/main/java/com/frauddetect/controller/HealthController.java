package com.frauddetect.controller;

import com.frauddetect.service.MlClient;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DataAccessException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class HealthController {

    private final JdbcTemplate jdbcTemplate;
    private final MlClient mlClient;

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            boolean mlUp = mlClient.isHealthy();
            return ResponseEntity.ok(Map.of(
                    "status", mlUp ? "UP" : "DEGRADED",
                    "database", "UP",
                    "mlService", mlUp ? "UP" : "DOWN"));
        } catch (DataAccessException exception) {
            return ResponseEntity.status(503).body(Map.of("status", "DOWN", "database", "DOWN", "mlService", "UNKNOWN"));
        }
    }
}
