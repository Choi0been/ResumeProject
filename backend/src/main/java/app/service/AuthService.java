package app.service;

import app.mapper.MemberMapper;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class AuthService {
    private final MemberMapper members;
    private final BCryptPasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final String dummy;

    public AuthService(MemberMapper members, BCryptPasswordEncoder passwords, JwtEncoder encoder) {
        this.members = members;
        this.passwords = passwords;
        this.encoder = encoder;
        dummy = passwords.encode(UUID.randomUUID().toString());
    }

    private String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public String signup(String email, String password, String name) {
        members.create(normalize(email), passwords.encode(password), name.strip());
        return issue(members.find(normalize(email)).id());
    }

    @Transactional
    public String login(String email, String password) {
        var member = members.find(normalize(email));
        if (!passwords.matches(password, member == null ? dummy : member.passwordHash())
                || member == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호를 확인해 주세요.");
        return issue(member.id());
    }

    private String issue(long id) {
        var now = Instant.now();
        var expires = now.plusSeconds(3600);
        var token = UUID.randomUUID().toString();
        var claims =
                JwtClaimsSet.builder()
                        .issuer("aljaldak")
                        .subject(Long.toString(id))
                        .id(token)
                        .issuedAt(now)
                        .expiresAt(expires)
                        .build();
        members.clean(id);
        members.start(token, id, expires.getEpochSecond());
        return encoder.encode(
                        JwtEncoderParameters.from(
                                JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    public void logout(String tokenId) {
        members.end(tokenId);
    }
}
