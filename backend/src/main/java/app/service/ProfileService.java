package app.service;

import app.dto.Profile;
import app.mapper.MemberMapper;
import app.mapper.ProfileMapper;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class ProfileService {
    private static final int EMPLOYMENT = 6;
    private static final Set<String> EMPLOYMENT_TYPES = Set.of("정규직", "계약직", "인턴", "아르바이트");
    private final MemberMapper members;
    private final ProfileMapper db;

    public ProfileService(MemberMapper members, ProfileMapper db) {
        this.members = members;
        this.db = db;
    }

    // The Vue form uses the same field order as each explicit SELECT.
    private List<List<String>> rows(List<LinkedHashMap<String, Object>> entries) {
        return entries.stream()
                .map(entry -> entry.values().stream().map(Object::toString).toList())
                .toList();
    }

    @Transactional(readOnly = true)
    public Profile get(long id) {
        var posting =
                Optional.ofNullable(db.posting(id))
                        .orElse(new ProfileMapper.Posting("", "", "", ""));
        var questions =
                db.prompts(id).stream()
                        .map(
                                q ->
                                        new Profile.Question(
                                                q.q(),
                                                q.size(),
                                                q.answer(),
                                                q.generated(),
                                                db.chat(id, q.position())))
                        .toList();
        if (questions.isEmpty())
            questions = List.of(new Profile.Question("", 500, "", false, List.of()));
        return new Profile(
                members.name(id),
                posting.company(),
                posting.jobTitle(),
                posting.jobDescription(),
                posting.url(),
                questions,
                List.of(
                        rows(db.schools(id)),
                        rows(db.awards(id)),
                        rows(db.certificates(id)),
                        rows(db.languages(id)),
                        rows(db.training(id)),
                        rows(db.experience(id)),
                        rows(db.employment(id))));
    }

    private void validate(int category, List<String> r) {
        if (category == 0 && r.size() == 1) return;
        int[] sizes = {9, 4, 4, 4, 5, 5, 8};
        if (r.size() != sizes[category]) throw new IllegalArgumentException();
        if (category == 0) {
            var scales = Set.of("4.0", "4.3", "4.5");
            for (int i = 2; i <= 5; i++) {
                var value = new BigDecimal(r.get(i));
                if (value.signum() < 0 || value.scale() > (i < 4 ? 2 : 1))
                    throw new IllegalArgumentException();
                if (i < 4
                        && (!scales.contains(r.get(i + 5))
                                || value.compareTo(new BigDecimal(r.get(i + 5))) > 0))
                    throw new IllegalArgumentException();
            }
            if (!Set.of("Y", "N").contains(r.get(6))
                    || new BigDecimal(r.get(5)).compareTo(new BigDecimal(r.get(4))) > 0)
                throw new IllegalArgumentException();
        } else if (category >= 4) {
            var start = LocalDate.parse(r.get(2));
            if (category == EMPLOYMENT) {
                if (!EMPLOYMENT_TYPES.contains(r.get(1))) throw new IllegalArgumentException();
                if ("근무 중".equals(r.get(3))) return;
            }
            if (start.isAfter(LocalDate.parse(r.get(3)))) throw new IllegalArgumentException();
        }
    }

    @FunctionalInterface
    interface Insert {
        void add(long id, int pos, String[] row);
    }

    @Transactional
    public Profile save(long id, Profile p) {
        members.rename(id, p.name().strip());
        Insert[] insert = {
            db::insertSchool,
            db::insertAward,
            db::insertCertificate,
            db::insertLanguage,
            db::insertTraining,
            db::insertExperience,
            db::insertEmployment
        };
        db.clearSchool(id);
        db.clearAward(id);
        db.clearCertificate(id);
        db.clearLanguage(id);
        db.clearTraining(id);
        db.clearExperience(id);
        // 구버전 클라이언트가 보낸 6개 항목을 저장할 때는 기존 근무 경력을 보존한다.
        if (p.rows().size() > EMPLOYMENT) db.clearEmployment(id);
        for (int category = 0; category < p.rows().size(); category++) {
            int pos = 0;
            for (var r : p.rows().get(category)) {
                validate(category, r);
                String[] values = r.toArray(String[]::new);
                if (category == 0 && values.length == 1) values = Arrays.copyOf(values, 9);
                if (category == EMPLOYMENT && "근무 중".equals(values[3])) values[3] = null;
                insert[category].add(id, pos++, values);
            }
        }
        db.deletePosting(id);
        db.addPosting(id, p);
        int pos = 0;
        for (var q : p.questions()) {
            db.addQuestion(id, pos, q);
            int n = 0;
            for (var turn : q.chat()) db.addTurn(id, pos, n++, turn);
            pos++;
        }
        return get(id);
    }
}
