SSAFY(삼성 청년 SW·AI 아카데미) 16기 자바 전공자반 1학기 최종 관통 프로젝트 프로토타입

# 알잘닭

한 번 등록한 이력을 여러 기업의 자기소개서와 포트폴리오에 활용하는 취업 준비 서비스입니다. 채용 공고와 자기소개서 문항에 맞는 경험을 찾아 초안을 만들고, 문항별로 직접 편집하거나 AI에 수정을 요청할 수 있습니다.

**Vue 3 SPA와 Spring Boot REST API**로 구성됩니다. 회원가입 후 로그인하면 계정별로 이력과 자기소개서를 MySQL에 저장합니다. 기존 로컬 JSON과 브라우저 데이터는 계정에 자동으로 가져오지 않습니다.

## 디렉토리 구조

```text
frontend/             Vue, Vite, npm
  src/                화면, 라우터, 상태 관리, PDF 출력
  tests/              Playwright 브라우저 테스트
  .env.example        공개 가능한 API 주소 설정 예시
backend/              Spring Boot, Gradle
  src/main/           Java 서버, MyBatis, SQL, GMS 프롬프트
  src/test/           Java 단위 테스트
.env.example          서버 전용 환경변수 예시
netlify.toml          프론트엔드 배포 설정
```

프론트엔드의 공개 설정은 [frontend/.env.example](frontend/.env.example)을 참고해 `frontend/.env.local`에 작성합니다. 로컬 개발에서는 기본적으로 Vite가 `/api` 요청을 8080 포트로 전달합니다.

## 빠른 시작

Java 17 이상, MySQL 8, Node.js 22.12 이상 및 npm을 준비합니다.

1. [백엔드 실행 안내](backend/README.md)에 따라 MySQL 데이터베이스와 계정을 만들고, 저장소 루트의 `.env.local`에 DB 연결 정보와 JWT_SECRET을 설정합니다. 자기소개서 생성에는 GMS_KEY가 추가로 필요합니다.
2. 첫 번째 PowerShell 터미널에서 서버를 시작합니다.

```powershell
cd backend
.\gradlew.bat run
```

3. 두 번째 터미널에서 저장소 루트로 이동해 프론트엔드를 시작합니다.

```bash
cd frontend
npm ci
npm run dev
```

[http://localhost:5173](http://localhost:5173)에서 회원가입을 선택하고 이름, 이메일, 비밀번호(8자 이상, UTF-8 기준 72바이트 이하)를 입력합니다. 가입 직후 자동으로 로그인됩니다. 이메일과 비밀번호로 다시 로그인하면 저장한 이력을 불러옵니다. 프로필 메뉴에서 로그아웃할 수 있습니다.

> DB_PASSWORD, JWT_SECRET, GMS_KEY는 서버 전용입니다. 비밀값에 VITE_ 접두사를 붙이거나 저장소에 커밋하지 마세요. 초안 생성과 수정 시 공고, 질문, 검색된 이력과 피드백 등이 외부 GMS API로 전송됩니다.

## 사용 방법

### 1. 내 이력 관리

학력, 수상 경력, 자격증, 어학, 교육 이수, 근무 경력을 등록하거나 수정·삭제합니다. 여섯 분류 중 한 건 이상 등록한 분류의 비율을 이력 완성도로 표시합니다.

| 분류 | 입력 항목 |
| --- | --- |
| 고등학교 | 학교명 |
| 대학교 | 학교명, 전공명, 총 학점, 전공 학점, 총 이수학점, 전공 이수학점, 편입 여부 |
| 수상 경력 | 수상명, 등급, 수상 기관, 수상 일자 |
| 자격증 | 자격증명, 등급, 수여 기관, 합격 일자 |
| 어학 | 언어명, 시험명, 시험 일자, 점수 |
| 교육 이수 | 교육명, 교육기관, 시작일, 종료일, 교육 내용 |
| 근무 경력 | 근무처 명, 고용 유형(정규직·계약직·인턴·아르바이트), 근무 기간, 근무 중 여부, 직급, 근무 부서, 직무, 근무 내용 |

**근무 중**을 체크하면 종료일 없이 저장합니다. 퇴사 후에는 해당 경력에서 체크를 해제하고 종료일을 입력합니다.

대학교의 총 학점과 전공 학점은 각각 4.0, 4.3, 4.5 중 만점을 선택하며 소수점 둘째 자리까지 저장합니다. 이수학점은 소수점 첫째 자리까지 저장합니다.

### 2. 자기소개서 작성

1. **기업명, 직무명, 직무 내용**을 입력합니다. 기업 인재상 링크는 선택 사항입니다. 링크를 입력하면 도메인만 모델에 전달하며 페이지 본문은 수집하지 않습니다.
2. 문항별 질문과 제한 분량(1~10,000자)을 입력합니다. 질문이 여러 개라면 **문항 추가**를 누릅니다.
3. **초안 생성**을 누르면 문항별 답변 편집창과 피드백 입력창이 나타납니다.
4. 답변을 직접 편집한 뒤 **저장**하거나, 피드백을 입력하고 **수정 요청**을 누릅니다.

| 동작 | 적용 범위 | 기존 답변과 대화 처리 |
| --- | --- | --- |
| 수정 요청 | 해당 문항 | 직접 편집한 현재 답변과 최근 피드백 최대 6건을 반영하고 대화를 이어갑니다. |
| 초안 다시 쓰기 | 모든 문항 | 현재 공고, 문항, 분량, 이력으로 처음부터 생성합니다. 새 초안 저장에 성공하면 기존 답변을 교체하고 대화를 초기화합니다. |

### 3. 포트폴리오와 이력서 출력

**포트폴리오**에서 경험명, 역할, 활동 기간, 경험 및 성과를 등록합니다. 포트폴리오는 경험과 근무 경력을 먼저 보여 주고, **내 이력 관리 → 이력서 미리보기**에서는 학력을 먼저 보여 줍니다.

두 문서 모두 브라우저에서 PDF로 내려받을 수 있습니다. Pretendard 한글 글꼴을 포함한 텍스트 PDF로 출력하므로 내용을 검색하거나 선택해 복사할 수 있습니다.

## 구현 구조

| 영역 | 기술과 역할 |
| --- | --- |
| 화면 | Vue 3 Composition API, Vue Router 해시 라우팅, Pinia 전역 상태 관리 |
| 서버 | Java 17+, Spring Boot, 내장 Tomcat, Spring Security, JWT |
| 데이터 | MyBatis, MySQL 8 |
| 자기소개서 | 키워드 기반 검색 증강 생성(RAG), SSAFY GMS Responses API |
| PDF | jsPDF, Pretendard TTF |
| 브라우저 테스트 | Playwright, Microsoft Edge |

### 이력 검색과 초안 생성

1. [App.vue](frontend/src/App.vue)에서 공고와 문항 데이터를 구성해 [store.js](frontend/src/store.js)의 공통 요청 함수로 전달합니다.
2. [DraftService](backend/src/main/java/app/service/DraftService.java)의 `retrieve()`가 문항, 직무명, 직무 내용을 단어와 두 글자 단위로 나누어 이력과 비교합니다. 수정 시에는 피드백과 현재 답변도 검색에 사용합니다.
3. 여러 이력에 공통으로 등장하는 표현보다 드물게 등장하는 표현에 높은 점수를 부여합니다. 동점이면 근무 경력과 경험을 우선해 최대 3건을 선택합니다.
4. `complete()`가 작성 지침(`instructions`)과 문항별 정보(`input`)를 GMS의 `gpt-6-sol` 모델에 보냅니다. 제한 분량을 초과하면 한 번 더 요청합니다.
5. 각 문항의 결과를 모아 프로필에 저장하고 편집창을 갱신합니다.

### REST API

| 메서드 | 경로 | 기능 |
| --- | --- | --- |
| POST | `/api/auth/signup` | 이름, 이메일, 비밀번호로 가입 후 JWT 발급 |
| POST | `/api/auth/login` | 이메일과 비밀번호 확인 후 JWT 발급 |
| POST | `/api/auth/logout` | 현재 로그인 세션 무효화 |
| GET | `/api/profile` | 로그인한 회원의 이름, 이력, 공고, 자기소개서 조회 |
| PUT | `/api/profile` | 프로필 전체를 트랜잭션으로 저장 |
| POST | `/api/draft` | 로그인한 회원의 이력을 검색해 한 문항의 초안 생성 또는 수정 |

JWT는 현재 탭의 sessionStorage에 유지됩니다. 회원가입과 로그인 이외의 API에는 인증이 필요합니다. 토큰이 만료되거나 무효화되면 로그인 화면으로 돌아갑니다.

## 주요 파일

| 파일 | 역할 |
| --- | --- |
| [main.js](frontend/src/main.js) | Vue 초기화, 페이지 경로와 로그인 상태에 따른 이동 관리 |
| [App.vue](frontend/src/App.vue) | 이력 입력, 자기소개서 작성과 수정, 문서 미리보기 |
| [model.js](frontend/src/model.js) | 이력 분류, 입력 필드, 빈 프로필 기본값 |
| [store.js](frontend/src/store.js) | Pinia 상태와 API 요청 |
| [vite.config.js](frontend/vite.config.js) | 개발 및 미리보기 서버의 /api 프록시 |
| [Login.vue](frontend/src/Login.vue) | 로그인 및 회원가입 |
| [backend](backend/README.md) | 인증, 이력 저장, 검색 및 GMS 연동 |
| [instructions.txt](backend/src/main/resources/instructions.txt) | 자기소개서 프롬프트 |
| [pdf.js](frontend/src/pdf.js) | PDF 페이지 구성 및 다운로드 |
| [Bird.vue](frontend/src/Bird.vue), [style.css](frontend/src/style.css) | 캐릭터와 반응형 화면 디자인 |
| [smoke.mjs](frontend/tests/smoke.mjs) | 브라우저 자동화 테스트 |

## Netlify 배포

GitHub 저장소 하나에서 Vue 앱은 Netlify로, Spring Boot는 Java 또는 Docker를 지원하는 서버로 배포합니다. Spring Boot가 MySQL 및 SSAFY GMS에 접속합니다.

### 1. Spring Boot와 MySQL 준비

1. 배포 서버에서 접근 가능한 MySQL 8 데이터베이스와 전용 계정을 준비합니다. [DB 권한 및 테이블 생성 방법](backend/README.md)을 참고하세요.
2. 서버 배포 서비스에서 이 저장소의 `backend`를 작업 디렉토리와 Docker 빌드 컨텍스트로 선택하고 [Dockerfile](backend/Dockerfile)을 사용합니다. Java 실행 환경에서는 `cd backend` 후 `sh gradlew installDist`로 빌드하고 `build/install/aljaldak/bin/aljaldak`을 실행할 수도 있습니다.
3. 다음 설정을 **백엔드 서비스에만** 등록하고 HTTPS 공개 주소를 발급받습니다.

| 서버 환경변수 | 설정값 |
| --- | --- |
| DB_HOST, DB_PORT, DB_NAME | 서버에서 연결할 수 있는 MySQL 호스트, 포트, 데이터베이스 이름 |
| DB_USER, DB_PASSWORD | MySQL 전용 계정 및 비밀번호 |
| JWT_SECRET | 서버에서 고정해 사용할 32바이트 이상의 무작위 키 |
| GMS_KEY | 자기소개서 생성에 사용하는 SSAFY GMS 키 |
| FRONTEND_ORIGIN | 실제 Netlify 사이트 주소. 예: https://your-site.netlify.app |
| PORT | 호스팅 제공자가 할당하면 자동 사용. 미지정 시 SERVER_PORT 또는 8080 |

### 2. 연동된 Netlify 사이트 설정

[netlify.toml](netlify.toml)에서 기준 디렉토리 `frontend`, 빌드 명령 `npm run build`, 게시 디렉토리 `dist`, Node.js 22를 정합니다. 게시 디렉토리는 기준 디렉토리에서 시작합니다.

Netlify 사이트의 환경변수에 **VITE_API_BASE_URL**을 추가하고 빌드에 적용한 뒤 재배포합니다. 값은 실제 Spring Boot HTTPS 주소입니다. 예를 들어 `https://api.example.com`과 `https://api.example.com/api`는 모두 `https://api.example.com/api`로 연결됩니다. 이 값은 브라우저에 공개되므로 비밀번호나 API 키를 포함하지 마세요.

- Netlify에서 긴 AI 요청은 Spring Boot로 직접 전달합니다. 백엔드 호스팅의 요청 시간 제한이 모델 응답 시간보다 긴지 확인하세요. 현재 GMS 요청 한도는 문항당 70초입니다.
- 환경변수를 비우면 기존 브라우저 전용 모드로 빌드됩니다. 회원 기능과 AI 생성은 사용할 수 없고, 데이터는 해당 브라우저에만 저장됩니다. 서버 모드와 데이터가 자동 동기화되지 않습니다.
- 회원 모드에서는 첫 화면에 로그인 폼이 나타납니다. 회원가입 → 이력 등록 → 로그아웃 → 재로그인 순으로 저장을 확인하세요. CORS 오류가 나면 FRONTEND_ORIGIN이 현재 사이트의 프로토콜과 도메인에 정확히 일치하는지 확인합니다. 사용자 지정 도메인으로 변경할 때도 갱신해야 합니다.
- 테스트는 [백엔드 검증 안내](backend/README.md#검증)를 참고하세요.
