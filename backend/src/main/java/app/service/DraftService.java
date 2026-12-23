package app.service;

import static org.springframework.http.HttpStatus.*;

import app.client.GmsClient;
import app.dto.DraftRequest;
import app.dto.Profile;

import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.*;

@Service
public class DraftService {
    private static final String[] GROUPS = {"대학교", "수상 경력", "자격증", "어학", "교육 이수", "경험", "근무 경력"};
    private static final String[][] FIELDS = {
        {"학교명", "전공명", "총 학점", "전공 학점", "총 이수학점", "전공 이수학점", "편입 여부", "총 학점 만점", "전공 학점 만점"},
        {"수상명", "수상 등급", "수상 기관", "수상 일자"},
        {"자격증명", "자격증 등급", "수여 기관", "합격 일자"},
        {"언어명", "시험명", "시험 일자", "점수"},
        {"교육명", "교육기관", "시작일", "종료일", "교육 내용"},
        {"경험명", "역할", "시작일", "종료일", "경험 및 성과"},
        {"근무처 명", "고용 유형", "시작일", "종료일", "직급", "근무 부서", "직무", "근무 내용"}
    };
    private final ProfileService profiles;
    private final GmsClient gms;

    public DraftService(ProfileService profiles, GmsClient gms) {
        this.profiles = profiles;
        this.gms = gms;
    }

    private record Entry(int group, Map<String, String> fields, Set<String> tokens) {}

    private Set<String> terms(String input) {
        Set<String> result = new HashSet<>();
        for (String word : input.toLowerCase(Locale.ROOT).split("[^가-힣a-z0-9+#]+")) {
            if (word.isEmpty()) continue;
            result.add(word);
            for (int i = 1; i < word.length(); i++) result.add(word.substring(i - 1, i + 1));
        }
        return result;
    }

    List<Map<String, String>> retrieve(Profile profile, String query) {
        var docs = new ArrayList<Entry>();
        var frequency = new HashMap<String, Integer>();
        for (int g = 0; g < profile.rows().size(); g++) {
            for (var row : profile.rows().get(g)) {
                Map<String, String> fields = new LinkedHashMap<>();
                fields.put("항목", row.size() == 1 ? "고등학교" : GROUPS[g]);
                for (int i = 0; i < row.size(); i++) fields.put(FIELDS[g][i], row.get(i));
                Set<String> tokens = terms(fields.toString());
                tokens.forEach(t -> frequency.merge(t, 1, Integer::sum));
                docs.add(new Entry(g, fields, tokens));
            }
        }
        if (docs.isEmpty()) throw new ResponseStatusException(BAD_REQUEST, "먼저 이력이나 경험을 등록해 주세요.");
        Set<String> keywords = terms(query);
        var byScore =
                Comparator.comparingDouble(
                        (Entry e) ->
                                e.tokens.stream()
                                        .filter(keywords::contains)
                                        .mapToDouble(
                                                t ->
                                                        1
                                                                + Math.log(
                                                                        (docs.size() + 1.0)
                                                                                / (frequency.get(t)
                                                                                        + 1)))
                                        .sum());
        return docs.stream()
                .sorted(byScore.thenComparingInt(Entry::group).reversed())
                .limit(3)
                .map(Entry::fields)
                .toList();
    }

    public String generate(long id, DraftRequest request) {
        var q = request.questions().get(0);
        Map<String, Object> context = new LinkedHashMap<>();
        context.put("기업명", request.company());
        context.put("직무명", request.jobTitle());
        context.put("직무내용", request.jobDescription());
        context.put("질문", q.q());
        context.put("제한글자수", q.limit());
        if (request.url() != null && !request.url().isBlank())
            context.put("기업도메인", URI.create(request.url()).getHost());
        String query = String.join(" ", q.q(), request.jobTitle(), request.jobDescription());
        var revision = request.revision();
        if (revision != null) {
            context.put("현재답변", revision.answer());
            context.put("이전피드백", revision.history());
            context.put("수정요청", revision.feedback());
            query += " " + revision.feedback() + " " + revision.answer();
        }
        context.put("이력", retrieve(profiles.get(id), query));
        return gms.complete(context, q.limit());
    }
}
