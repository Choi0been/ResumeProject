package app.service;

import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import java.util.*;
import app.client.GmsClient;
import app.dto.*;

class DraftServiceTest {
    @Test
    @SuppressWarnings("unchecked")
    void selectsFromAuthenticatedProfileAndKeepsFeedback() {
        var profiles=mock(ProfileService.class);
        var client=mock(GmsClient.class);
        var service=new DraftService(profiles,client);
        var profile=new Profile("사용자","","","","",List.of(),
          List.of(List.of(List.of("고등학교")), List.of(List.of("수상")),
          List.of(List.of("정보처리기사","기사","기관","2026-01-01")), List.of(List.of("영어")), List.of(),List.of()));
        when(profiles.get(7L)).thenReturn(profile);
        var req=new DraftRequest("기업","개발","개발 업무","",List.of(new DraftRequest.Question("정보처리기사 취득",500)),
          new DraftRequest.Revision("편집한 답변","간결하게", List.of("역할 강조")));
        service.generate(7L,req);
        var context=ArgumentCaptor.forClass(Map.class);
        verify(client).complete(context.capture(),eq(500));
        var data=context.getValue();
        assertEquals("간결하게",data.get("수정요청"));
        assertEquals("편집한 답변",data.get("현재답변"));
        var records=(List<Map<String,String>>)data.get("이력");
        assertEquals(3,records.size());
        assertEquals("정보처리기사",records.get(0).get("자격증명"));
    }
}
