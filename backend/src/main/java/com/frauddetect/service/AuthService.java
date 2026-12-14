package com.frauddetect.service;

import com.frauddetect.dto.request.LoginRequest;
import com.frauddetect.dto.request.RegisterRequest;
import com.frauddetect.dto.response.AuthResponse;
import com.frauddetect.dto.response.RegisterResponse;
import com.frauddetect.entity.User;
import com.frauddetect.exception.DuplicateResourceException;
import com.frauddetect.repository.UserRepository;
import com.frauddetect.security.JwtUtil;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Value("${app.auth.seed-demo-users:false}")
    private boolean seedDemoUsers;

    @Value("${app.auth.bootstrap-admin-username:}")
    private String bootstrapAdminUsername;

    @Value("${app.auth.bootstrap-admin-password:}")
    private String bootstrapAdminPassword;

    @Value("${app.auth.demo-analyst-enabled:false}")
    private boolean demoAnalystEnabled;

    @Value("${app.auth.demo-analyst-username:}")
    private String demoAnalystUsername;

    @Value("${app.auth.demo-analyst-password:}")
    private String demoAnalystPassword;

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("Username '" + request.getUsername() + "' is already taken");
        }

        User user = User.builder()
                .username(request.getUsername())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role("ANALYST")
                .build();

        User saved = userRepository.save(user);
        log.info("Registered new user: username={}, role={}", saved.getUsername(), saved.getRole());

        return RegisterResponse.builder()
                .id(saved.getId())
                .username(saved.getUsername())
                .role(saved.getRole())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password");
        }

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole());
        log.info("User logged in successfully: username={}, role={}", user.getUsername(), user.getRole());

        return AuthResponse.builder()
                .token(token)
                .role(user.getRole())
                .expiresIn(jwtUtil.getExpirationMs() / 1000)
                .build();
    }

    @PostConstruct
    @Transactional
    public void initDefaultUsers() {
        if (demoAnalystEnabled) {
            if (demoAnalystUsername == null || demoAnalystUsername.length() < 3 || demoAnalystUsername.length() > 50
                    || demoAnalystPassword == null || demoAnalystPassword.length() < 12 || demoAnalystPassword.length() > 72) {
                throw new IllegalStateException("Demo Analyst requires a 3-50 character username and 12-72 character password");
            }

            User demoAnalyst = userRepository.findByUsername(demoAnalystUsername).orElseGet(() -> User.builder()
                    .username(demoAnalystUsername)
                    .role("ANALYST")
                    .build());
            if (!"ANALYST".equals(demoAnalyst.getRole())) {
                throw new IllegalStateException("Configured demo Analyst username is already assigned to a non-Analyst account");
            }
            demoAnalyst.setPasswordHash(passwordEncoder.encode(demoAnalystPassword));
            userRepository.save(demoAnalyst);
            log.info("Initialized public demo Analyst account: username={}", demoAnalystUsername);
        }

        if (seedDemoUsers && !userRepository.existsByUsername("analyst1")) {
            userRepository.save(User.builder()
                    .username("analyst1")
                    .passwordHash(passwordEncoder.encode("StrongPass123!"))
                    .role("ANALYST")
                    .build());
            log.info("Initialized default user: analyst1 / StrongPass123!");
        }

        if (seedDemoUsers && !userRepository.existsByUsername("admin1")) {
            userRepository.save(User.builder()
                    .username("admin1")
                    .passwordHash(passwordEncoder.encode("StrongPass123!"))
                    .role("ADMIN")
                    .build());
            log.info("Initialized default user: admin1 / StrongPass123!");
        }

        if (bootstrapAdminUsername != null && !bootstrapAdminUsername.isBlank()
                && bootstrapAdminPassword != null && !bootstrapAdminPassword.isBlank()
                && !userRepository.existsByUsername(bootstrapAdminUsername)) {
            userRepository.save(User.builder()
                    .username(bootstrapAdminUsername)
                    .passwordHash(passwordEncoder.encode(bootstrapAdminPassword))
                    .role("ADMIN")
                    .build());
            log.info("Initialized configured bootstrap administrator");
        }
    }
}
