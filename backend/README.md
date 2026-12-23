# 알잘닭 REST API

Java 17 이상, Spring Boot 3.5, 내장 Tomcat, Spring Security, MyBatis, MySQL 8을 사용합니다. Gradle의 application 플러그인으로 Spring Boot 진입점인 [Application](src/main/java/app/Application.java)을 실행합니다.

## 1. MySQL 준비

MySQL Workbench에서 관리 권한이 있는 계정으로 아래 예시를 실행합니다. 전용 데이터베이스와 계정이 이미 있다면 해당 연결 정보를 사용하세요. 아래 비밀번호는 고유한 값으로 교체합니다.

```sql
CREATE DATABASE aljaldak CHARACTER SET utf8mb4;
CREATE USER 'aljaldak'@'localhost' IDENTIFIED BY '여기에_새_비밀번호를_입력';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES
  ON aljaldak.* TO 'aljaldak'@'localhost';
```

Spring Boot 시작 시 [schema.sql](src/main/resources/schema.sql)이 없는 테이블을 생성합니다. 기존 테이블을 삭제하지 않습니다. 운영 환경에서 스키마를 별도로 관리하면 `SPRING_SQL_INIT_MODE=never`로 두고 애플리케이션 계정에 데이터 조회 및 변경 권한만 부여하세요.

## 2. 환경변수 설정

[.env.example](../.env.example)을 참고해 **저장소 루트**의 `.env.local`에 DB 연결 정보와 JWT 서명 키를 설정합니다. 기존 `.env`와 시스템 환경변수도 읽습니다. 같은 키를 두 파일에 쓰면 `.env.local`이 우선합니다. 비어 있는 키도 기존 값을 덮어씁니다. 환경변수는 백엔드 재시작 시 반영됩니다.

| 이름 | 용도 |
| --- | --- |
| DB_HOST, DB_PORT | 기본값 127.0.0.1, 3306 |
| DB_NAME, DB_USER, DB_PASSWORD | 데이터베이스 이름, MySQL 사용자, 비밀번호 |
| JWT_SECRET | 32바이트 이상의 무작위 서명 키. 서버에서만 관리 |
| GMS_KEY | 자기소개서 생성 및 피드백에 사용하는 SSAFY GMS 키 |
| PORT, SERVER_PORT | 호스팅 환경의 PORT가 우선하며 기본값은 8080 |
| FRONTEND_ORIGIN | 직접 교차 출처 요청을 허용할 프론트엔드 주소. 기본값 http://localhost:5173 |

서명 키 생성 예시입니다. 출력값을 JWT_SECRET에 붙여 넣고 외부에 공개하지 마세요.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## 3. 실행

Windows PowerShell에서 저장소 루트를 기준으로 실행합니다.

```powershell
cd backend
.\gradlew.bat run
```

macOS와 Linux에서는 backend에서 `sh gradlew run`을 사용합니다. STS에서는 backend를 Existing Gradle Project로 가져와 Application.java를 실행합니다. 프론트엔드는 별도 터미널에서 `frontend/`로 이동해 `npm ci`, `npm run dev` 순으로 실행합니다.

## 4. 요청 흐름

| 기능 | Controller | Service | 데이터 접근 및 외부 연동 |
| --- | --- | --- | --- |
| 회원가입, 로그인, 로그아웃 | AuthController | AuthService | MemberMapper |
| 이력, 공고, 자기소개서 저장 | ProfileController | ProfileService | MemberMapper, ProfileMapper |
| 초안 작성 및 수정 | DraftController | DraftService → ProfileService | MyBatis로 현재 회원 이력 조회, GmsClient로 생성 요청 |

- [인증 설정](src/main/java/app/config/SecurityConfig.java)에서 회원가입과 로그인만 익명 POST 요청을 허용합니다. 나머지 요청은 `Authorization: Bearer <JWT>`가 필요합니다.
- 회원가입과 로그인은 성공 시 `{"token":"..."}`을 반환합니다. 비밀번호는 BCrypt로 해시하고 토큰 원문은 DB에 저장하지 않습니다. JWT는 발급 후 1시간 동안 유효합니다. 로그아웃하면 해당 세션 ID를 삭제합니다.
- 이력의 소유자는 JWT의 subject로 결정됩니다. 프로필 저장은 한 트랜잭션에서 회원 이름, 전체 이력, 현재 공고와 문항을 갱신합니다. 같은 계정을 여러 탭에서 동시에 변경하면 마지막 저장이 반영됩니다.
- 생성 요청은 한 문항씩 처리합니다. [작성 지침](src/main/resources/instructions.txt)은 서버에서 읽으며 GMS에 검색된 이력 최대 3건과 공고, 질문, 수정 시 답변과 피드백을 전달합니다. 인재상 링크에서는 호스트명만 추출합니다. 외부 사이트 본문을 검색하지 않습니다.

## 데이터 관계

```mermaid
erDiagram
    members ||--o{ login_sessions : authenticates
    members ||--o{ schools : has
    members ||--o{ awards : has
    members ||--o{ certificates : has
    members ||--o{ languages : has
    members ||--o{ training : has
    members ||--o{ experience : has
    members ||--o{ employment : has
    members ||--o| postings : edits
    postings ||--o{ questions : contains
    questions ||--o{ revisions : tracks
```

근무 경력은 employment 테이블에 저장하며 end_on이 NULL이면 근무 중입니다. 스키마 자동 초기화를 비활성화한 경우 배포 전에 schema.sql의 employment 테이블 생성문을 실행하세요.

이메일은 고유합니다. 이력은 회원 ID와 분류별 순번으로 식별하고, 문항의 수정 대화는 회원 ID, 문항 번호, 대화 순번으로 구분합니다. 현재 화면과 동일하게 회원당 편집 중인 공고 한 건을 관리합니다.

## 검증

- backend에서 `.\gradlew.bat test`로 GMS 모의 응답, 분량 초과 재시도, 이력 검색과 피드백 전달을 검증합니다.
- **별도 테스트 DB를 연결한 서버**에서만 저장소 루트의 `node backend/check.mjs`와 `npm --prefix frontend test`를 실행하세요. 테스트용 계정과 이력이 남습니다. 첫 테스트는 회원가입, 중복 이메일, 비밀번호, 로그아웃, 계정별 격리와 트랜잭션 롤백을 검증합니다. 두 번째 테스트는 Edge에서 Vue와 실제 계정·저장 API를 연결하되 AI 응답만 모의 처리합니다.
- 기본 테스트 API 주소는 http://127.0.0.1:8080/api 입니다. 포트가 다르면 직접 API 테스트에 TEST_API를, Vite 프록시에는 API_PROXY_TARGET을 지정하세요. 예를 들어 각각 http://127.0.0.1:18083/api 와 http://127.0.0.1:18083 을 사용합니다.
