package app.controller;

import app.service.AuthService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    record Credentials(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @Size(max = 20) String name) {
        @AssertTrue
        public boolean isPasswordSizeValid() {
            return password != null && password.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }

    @PostMapping("/signup")
    Map<String, String> signup(@Valid @RequestBody Credentials c) {
        if (c.name() == null || c.name().isBlank()) throw new IllegalArgumentException();
        return Map.of("token", auth.signup(c.email(), c.password(), c.name()));
    }

    @PostMapping("/login")
    Map<String, String> login(@Valid @RequestBody Credentials c) {
        return Map.of("token", auth.login(c.email(), c.password()));
    }

    @PostMapping("/logout")
    void logout(@AuthenticationPrincipal Jwt jwt) {
        auth.logout(jwt.getId());
    }
}
