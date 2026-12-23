package app.client;

import static org.springframework.http.HttpStatus.*;

import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Component
public class GmsClient {
    private final HttpClient client;
    private final ObjectMapper mapper;
    private final String key;
    private final String instructions;

    @org.springframework.beans.factory.annotation.Autowired
    public GmsClient(ObjectMapper mapper, @Value("${GMS_KEY:}") String key) throws IOException {
        this(mapper, key, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build());
    }

    GmsClient(ObjectMapper mapper, String key, HttpClient client) throws IOException {
        this.client = client;
        this.mapper = mapper;
        this.key = key.strip();
        this.instructions =
                new ClassPathResource("instructions.txt")
                        .getContentAsString(StandardCharsets.UTF_8);
    }

    public String complete(Map<String, Object> context, int limit) {
        if (key.isBlank())
            throw new ResponseStatusException(SERVICE_UNAVAILABLE, "서버의 GMS_KEY 설정을 확인해 주세요.");
        long deadline = System.nanoTime() + Duration.ofSeconds(70).toNanos();
        try {
            for (int attempt = 0; attempt < 2; attempt++) {
                String prompt =
                        instructions
                                + (attempt == 0 ? "" : "\n앞선 결과가 너무 깁니다. 핵심만 남겨 분량을 충분히 줄이세요.");
                String body =
                        mapper.writeValueAsString(
                                Map.of(
                                        "model",
                                        "gpt-6-sol",
                                        "input",
                                        mapper.writeValueAsString(context),
                                        "instructions",
                                        prompt));
                var request =
                        HttpRequest.newBuilder(
                                        URI.create(
                                                "https://gms.ssafy.io/gmsapi/api.openai.com/v1/responses"))
                                .header("Authorization", "Bearer " + key)
                                .header("Content-Type", "application/json")
                                .timeout(
                                        Duration.ofNanos(Math.max(1, deadline - System.nanoTime())))
                                .POST(HttpRequest.BodyPublishers.ofString(body))
                                .build();
                var response =
                        client.send(
                                request,
                                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                if (response.statusCode() / 100 != 2)
                    throw new ResponseStatusException(
                            BAD_GATEWAY, "GMS 요청 실패 (" + response.statusCode() + ")");
                var json = mapper.readTree(response.body());
                if (json.hasNonNull("error")
                        || !"completed".equals(json.path("status").asText("completed")))
                    throw new ResponseStatusException(BAD_GATEWAY, "GMS가 답변을 완성하지 못했습니다.");
                var parts = new StringJoiner("\n");
                for (var message : json.path("output")) {
                    if (!"assistant".equals(message.path("role").asText())) continue;
                    for (var part : message.path("content"))
                        if ("output_text".equals(part.path("type").asText()))
                            parts.add(part.path("text").asText());
                }
                String text =
                        (parts.length() == 0
                                        ? json.path("output_text").asText("")
                                        : parts.toString())
                                .strip();
                if (text.isEmpty())
                    throw new ResponseStatusException(BAD_GATEWAY, "모델이 빈 답변을 반환했습니다.");
                if (text.length() <= limit) return text;
            }
            throw new ResponseStatusException(BAD_GATEWAY, "생성 결과가 제한 분량을 넘었습니다. 다시 시도해 주세요.");
        } catch (HttpTimeoutException e) {
            throw new ResponseStatusException(GATEWAY_TIMEOUT, "GMS 응답 시간이 초과되었습니다.");
        } catch (IOException e) {
            throw new ResponseStatusException(BAD_GATEWAY, "GMS 응답을 확인할 수 없습니다.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(SERVICE_UNAVAILABLE, "요청이 중단되었습니다.");
        }
    }
}
