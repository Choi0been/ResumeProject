package app.mapper;

import app.dto.Profile;

import org.apache.ibatis.annotations.*;

import java.util.*;

@Mapper
public interface ProfileMapper {
    @Select(
            "SELECT"
                + " school,major,gpa,major_gpa,credits,major_credits,transfer_flag,gpa_scale,major_scale"
                + " FROM schools WHERE member_id=#{id} ORDER BY position_no")
    List<LinkedHashMap<String, Object>> schools(long id);

    @Delete("DELETE FROM schools WHERE member_id=#{id}")
    void clearSchool(long id);

    @Insert(
            "INSERT INTO"
                + " schools(member_id,position_no,school,major,gpa,major_gpa,credits,major_credits,transfer_flag,gpa_scale,major_scale)"
                + " VALUES(#{id},#{pos},#{row[0]},#{row[1]},#{row[2]},#{row[3]},#{row[4]},#{row[5]},#{row[6]},#{row[7]},#{row[8]})")
    void insertSchool(long id, int pos, String[] row);

    @Select(
            "SELECT title,grade,organization,received_on FROM awards WHERE member_id=#{id} ORDER BY"
                + " position_no")
    List<LinkedHashMap<String, Object>> awards(long id);

    @Delete("DELETE FROM awards WHERE member_id=#{id}")
    void clearAward(long id);

    @Insert(
            "INSERT INTO awards(member_id,position_no,title,grade,organization,received_on) "
                    + "VALUES(#{id},#{pos},#{row[0]},#{row[1]},#{row[2]},#{row[3]})")
    void insertAward(long id, int pos, String[] row);

    @Select(
            "SELECT title,grade,organization,passed_on FROM certificates WHERE member_id=#{id}"
                + " ORDER BY position_no")
    List<LinkedHashMap<String, Object>> certificates(long id);

    @Delete("DELETE FROM certificates WHERE member_id=#{id}")
    void clearCertificate(long id);

    @Insert(
            "INSERT INTO certificates(member_id,position_no,title,grade,organization,passed_on) "
                    + "VALUES(#{id},#{pos},#{row[0]},#{row[1]},#{row[2]},#{row[3]})")
    void insertCertificate(long id, int pos, String[] row);

    @Select(
            "SELECT language_name,exam,tested_on,score FROM languages WHERE member_id=#{id} ORDER"
                + " BY position_no")
    List<LinkedHashMap<String, Object>> languages(long id);

    @Delete("DELETE FROM languages WHERE member_id=#{id}")
    void clearLanguage(long id);

    @Insert(
            "INSERT INTO languages(member_id,position_no,language_name,exam,tested_on,score) "
                    + "VALUES(#{id},#{pos},#{row[0]},#{row[1]},#{row[2]},#{row[3]})")
    void insertLanguage(long id, int pos, String[] row);

    @Select(
            "SELECT title,organization,start_on,end_on,details FROM training WHERE member_id=#{id}"
                + " ORDER BY position_no")
    List<LinkedHashMap<String, Object>> training(long id);

    @Delete("DELETE FROM training WHERE member_id=#{id}")
    void clearTraining(long id);

    @Insert(
            "INSERT INTO training(member_id,position_no,title,organization,start_on,end_on,details)"
                + " VALUES(#{id},#{pos},#{row[0]},#{row[1]},#{row[2]},#{row[3]},#{row[4]})")
    void insertTraining(long id, int pos, String[] row);

    @Select(
            "SELECT title,job_role,start_on,end_on,details FROM experience WHERE member_id=#{id}"
                + " ORDER BY position_no")
    List<LinkedHashMap<String, Object>> experience(long id);

    @Delete("DELETE FROM experience WHERE member_id=#{id}")
    void clearExperience(long id);

    @Insert(
            "INSERT INTO experience(member_id,position_no,title,job_role,start_on,end_on,details) "
                    + "VALUES(#{id},#{pos},#{row[0]},#{row[1]},#{row[2]},#{row[3]},#{row[4]})")
    void insertExperience(long id, int pos, String[] row);

    @Select("""
            SELECT employer, employment_type, start_on,
                   COALESCE(CAST(end_on AS CHAR), '근무 중') AS end_on,
                   job_level, department, job_role, details
            FROM employment WHERE member_id=#{id} ORDER BY position_no
            """)
    List<LinkedHashMap<String, Object>> employment(long id);

    @Delete("DELETE FROM employment WHERE member_id=#{id}")
    void clearEmployment(long id);

    @Insert("""
            INSERT INTO employment(member_id, position_no, employer, employment_type,
                start_on, end_on, job_level, department, job_role, details)
            VALUES(#{id}, #{pos}, #{row[0]}, #{row[1]}, #{row[2]}, #{row[3],jdbcType=DATE},
                #{row[4]}, #{row[5]}, #{row[6]}, #{row[7]})
            """)
    void insertEmployment(long id, int pos, String[] row);

    record Posting(String company, String jobTitle, String jobDescription, String url) {}

    record Prompt(int position, String q, int size, String answer, boolean generated) {}

    @Select("SELECT company,job_title,job_description,url FROM postings WHERE member_id=#{id}")
    Posting posting(long id);

    @Delete("DELETE FROM postings WHERE member_id=#{id}")
    void deletePosting(long id);

    @Insert(
            "INSERT INTO postings(member_id,company,job_title,job_description,url) "
                    + "VALUES(#{id},#{p.company},#{p.jobTitle},#{p.jobDescription},#{p.url})")
    void addPosting(long id, Profile p);

    @Select(
            "SELECT position_no,prompt,char_limit,answer,is_generated FROM questions WHERE"
                + " member_id=#{id} ORDER BY position_no")
    List<Prompt> prompts(long id);

    @Insert(
            "INSERT INTO questions(member_id,position_no,prompt,char_limit,answer,is_generated) "
                    + "VALUES(#{id},#{pos},#{q.q},#{q.limit},#{q.answer},#{q.generated})")
    void addQuestion(long id, int pos, Profile.Question q);

    @Select(
            "SELECT feedback,answer FROM revisions WHERE member_id=#{id} AND question_no=#{pos}"
                + " ORDER BY turn_no")
    List<Profile.Turn> chat(long id, int pos);

    @Insert(
            "INSERT INTO revisions(member_id,question_no,turn_no,feedback,answer) "
                    + "VALUES(#{id},#{pos},#{n},#{turn.feedback},#{turn.answer})")
    void addTurn(long id, int pos, int n, Profile.Turn turn);
}
