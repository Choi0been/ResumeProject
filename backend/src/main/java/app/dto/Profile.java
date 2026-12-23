package app.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

public record Profile(
        @NotBlank @Size(max = 20) String name,
        @NotNull String company,
        @NotNull String jobTitle,
        @NotNull String jobDescription,
        @NotNull String url,
        @NotNull @Size(min = 1) List<@NotNull @Valid Question> questions,
        @NotNull @Size(min = 6, max = 7)
                List<@NotNull List<@NotNull List<@NotBlank String>>> rows) {
    public record Question(
            @NotNull String q,
            @Min(1) @Max(10000) int limit,
            @NotNull String answer,
            boolean generated,
            List<@NotNull @Valid Turn> chat) {
        public Question {
            if (chat == null) chat = List.of();
        }
    }

    public record Turn(@NotNull String feedback, @NotNull String answer) {}
}
