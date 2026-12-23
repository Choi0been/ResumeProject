package app.controller;

import app.dto.DraftRequest;
import app.service.DraftService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/draft")
public class DraftController {
    private final DraftService service;

    public DraftController(DraftService service) {
        this.service = service;
    }

    @PostMapping
    List<String> draft(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody DraftRequest request) {
        return List.of(service.generate(Long.parseLong(jwt.getSubject()), request));
    }
}
