package app.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

public record DraftRequest(
        @NotBlank String company,
        @NotBlank String jobTitle,
        @NotBlank String jobDescription,
        String url,
        @NotNull @Size(min = 1, max = 1) List<@NotNull @Valid Question> questions,
        @Valid Revision revision) {
    public record Revision(
            @NotNull String answer,
            @NotBlank String feedback,
            @Size(max = 6) List<String> history) {}

    public record Question(@NotBlank String q, @Min(1) @Max(10000) int limit) {}
}
