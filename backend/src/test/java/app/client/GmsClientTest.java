package app.client;

import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
import java.net.http.*;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class GmsClientTest {
    @Test
    @SuppressWarnings("unchecked")
    void usesResponsesAndRetriesOnceWhenTooLong() throws Exception {
        var http=mock(HttpClient.class);
        HttpResponse<String> response=mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("{\"output_text\":\"분량을 초과한 답변입니다\"}",
          """
          {"output":[{"role":"assistant","content":[{"type":"output_text","text":"한글 답변"}]}]}
          """);
        when(http.send(any(),any(HttpResponse.BodyHandler.class))).thenReturn(response);
        var client=new GmsClient(new ObjectMapper(),"test-only",http);
        assertEquals("한글 답변",client.complete(Map.of("질문","지원 동기"),6));
        var request=ArgumentCaptor.forClass(HttpRequest.class);
        verify(http,times(2)).send(request.capture(),any());
        assertEquals("gms.ssafy.io",request.getValue().uri().getHost());
        assertEquals("Bearer test-only",request.getValue().headers().firstValue("Authorization").orElseThrow());
    }
}
