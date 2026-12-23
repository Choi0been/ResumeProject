package app.mapper;

import org.apache.ibatis.annotations.*;

@Mapper
public interface MemberMapper {
    record Member(long id, String email, String passwordHash, String name) {}

    @Insert("INSERT INTO members(email,password_hash,name) VALUES(#{email},#{hash},#{name})")
    void create(String email, String hash, String name);

    @Select("SELECT id,email,password_hash,name FROM members WHERE email=#{email}")
    Member find(String email);

    @Select("SELECT name FROM members WHERE id=#{id}")
    String name(long id);

    @Update("UPDATE members SET name=#{name} WHERE id=#{id}")
    void rename(long id, String name);

    @Insert(
            "INSERT INTO login_sessions(token_id,member_id,expires_at)"
                + " VALUES(#{token},#{id},#{expires})")
    void start(String token, long id, long expires);

    @Select(
            "SELECT EXISTS(SELECT 1 FROM login_sessions WHERE token_id=#{token} AND member_id=#{id}"
                + " AND expires_at>UNIX_TIMESTAMP())")
    boolean active(String token, long id);

    @Delete("DELETE FROM login_sessions WHERE token_id=#{token}")
    void end(String token);

    @Delete("DELETE FROM login_sessions WHERE member_id=#{id} AND expires_at<=UNIX_TIMESTAMP()")
    void clean(long id);
}
