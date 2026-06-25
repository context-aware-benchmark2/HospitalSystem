package com.hospitalsystem.auth;

import com.hospitalsystem.domain.UserAccount;
import com.hospitalsystem.service.UserStore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserStore userStore;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UserStore userStore, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userStore = userStore;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        UserAccount user = userStore.findByUsername(request.username());
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "invalid_credentials"));
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "invalid_credentials"));
        }

        JwtService.TokenInfo token = jwtService.issueToken(user);
        return ResponseEntity.ok(new AuthResponse(
                new UserPublic(user.getId(), user.getUsername(), user.getEmail(), user.getRole(), user.getCreatedAt().toString()),
                token.token(),
                token.expiresAtEpochSeconds()
        ));
    }

    public record LoginRequest(
            @NotBlank @Size(min = 3, max = 64) String username,
            @NotBlank @Size(min = 1, max = 200) String password
    ) {
    }

    public record UserPublic(Long id, String username, String email, String role, String createdAt) {
    }

    public record AuthResponse(UserPublic user, String token, long expiresAtEpochSeconds) {
    }
}
