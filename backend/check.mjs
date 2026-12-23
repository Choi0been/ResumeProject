import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const base = process.env.TEST_API || "http://127.0.0.1:8080/api";
const call = async (path, token, body, status = 200) => {
  const response = await fetch(base + "/" + path, {
    method: body ? (path === "profile" ? "PUT" : "POST") : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(response.status, status, path + " returned " + response.status);
  return response.json().catch(() => null);
};
const account = () => ({
  email: randomUUID() + "@example.test",
  password: randomUUID(),
  name: "테스트",
});
const a = account(),
  b = account();
await call("profile", null, null, 401);
await call("draft", null, {}, 401);
const { token } = await call("auth/signup", null, a);
await call("auth/signup", null, a, 409);
await call("auth/login", null, { ...a, password: randomUUID() }, 401);
const p = await call("profile", token);
p.rows = [
  [
    ["고등학교"],
    ["대학교", "전공", "3.50", "4.00", "140.0", "80.0", "N", "4.0", "4.5"],
  ],
  [["대회", "대상", "기관", "2025-02-10"]],
  [["자격증", "1급", "기관", "2026-01-01"]],
  [["영어", "시험", "2025-01-01", "IH"]],
  [["교육", "기관", "2026-01-02", "2026-01-03", "내용"]],
  [["경험", "역할", "2026-01-02", "2026-01-03", "성과"]],
  [
    [
      "회사A",
      "인턴",
      "2024-01-02",
      "2025-01-01",
      "인턴",
      "기획팀",
      "기획",
      "업무 내용",
    ],
    [
      "회사B",
      "정규직",
      "2025-01-02",
      "근무 중",
      "사원",
      "개발팀",
      "개발",
      "개발\n테스트",
    ],
  ],
];
p.questions = [
  {
    q: "질문",
    limit: 500,
    generated: true,
    answer: "답변",
    chat: [{ feedback: "수정", answer: "수정 답변" }],
  },
];
p.name = "변경이름";
assert.deepEqual(await call("profile", token, p), p);
assert.deepEqual(
  await call("profile", token, { ...p, rows: p.rows.slice(0, 6) }),
  p,
);
for (const [field, value] of [
  [1, "기타"],
  [3, "2023-01-01"],
  [3, ""],
]) {
  const bad = structuredClone(p);
  bad.rows[6][0][field] = value;
  await call("profile", token, bad, 400);
}
const invalid = structuredClone(p);
invalid.rows[0][1][2] = "5.00";
await call("profile", token, invalid, 400);
assert.deepEqual(await call("profile", token), p);
const other = await call("auth/signup", null, b);
assert.deepEqual((await call("profile", other.token)).rows, [
  [],
  [],
  [],
  [],
  [],
  [],
  [],
]);
await call(
  "draft",
  other.token,
  {
    company: "회사",
    jobTitle: "직무",
    jobDescription: "내용",
    questions: p.questions,
    rows: p.rows,
  },
  400,
);
await call("auth/logout", token, {});
await call("profile", token, null, 401);
const session = await call("auth/login", null, a);
assert.deepEqual(await call("profile", session.token), p);
await call("auth/logout", session.token, {});
await call("auth/logout", other.token, {});
console.log(
  "Authentication, isolation, profile round-trip and rollback passed",
);
