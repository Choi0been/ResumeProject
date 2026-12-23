package app.controller;

import app.dto.Profile;
import app.service.ProfileService;

import jakarta.validation.Valid;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    Profile get(@AuthenticationPrincipal Jwt jwt) {
        return profiles.get(Long.parseLong(jwt.getSubject()));
    }

    @PutMapping
    Profile save(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Profile profile) {
        return profiles.save(Long.parseLong(jwt.getSubject()), profile);
    }
}
