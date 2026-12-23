import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { createServer as vite } from "vite";
const calls = [];
const server = await vite({
  root: fileURLToPath(new URL("../", import.meta.url)),
  server: { host: "127.0.0.1", port: 5199, open: false },
});
await server.listen();
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  await p.goto(server.resolvedUrls.local[0]);
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const email = crypto.randomUUID() + "@example.test";
  const password = crypto.randomUUID();
  await click("회원가입");
  await p.getByLabel("이름").fill("테스트");
  await p.getByLabel("이메일").fill(email);
  await p.getByLabel("비밀번호").fill(password);
  await p.getByRole("button", { name: "회원가입" }).click();
  await p.route("**/api/draft", async (route) => {
    const data = route.request().postDataJSON();
    assert.ok(route.request().headers().authorization);
    assert.equal(data.rows, undefined);
    const { q, limit } = data.questions[0];
    calls.push({
      기업명: data.company,
      직무명: data.jobTitle,
      직무내용: data.jobDescription,
      기업도메인: data.url ? new URL(data.url).hostname : undefined,
      현재답변: data.revision?.answer,
      수정요청: data.revision?.feedback,
      이전피드백: data.revision?.history,
      제한글자수: limit,
    });
    await route.fulfill({
      json: [data.revision ? "피드백 반영 결과" : q + " 초안"],
    });
  });
  await p.locator(".empty").waitFor();
  assert.equal(await p.locator("article").count(), 0);
  await click("학력 추가");
  await p.getByLabel("학교명").fill("첫대학교");
  await p.getByLabel("전공명").fill("컴퓨터공학과");
  for (const [i, value] of ["4.1", "4.2", "130", "70"].entries())
    await p.locator('.inputs input[type="number"]').nth(i).fill(value);
  await click("저장");
  await click("첫대학교");
  await p.locator(".tabs button").nth(2).click();
  await click("자격증 추가");
  for (const [i, value] of [
    "정보처리기사",
    "기사",
    "한국산업인력공단",
    "2025-06-13",
  ].entries())
    await p.locator(".inputs input").nth(i).fill(value);
  await click("저장");
  await click("정보처리기사");
  await p.locator(".tabs button").first().click();
  await p.locator(".tools button").first().click();
  await p.locator(".inputs input").first().fill("테스트대학교");
  await click("저장");
  await click("테스트대학교");
  await p.reload();
  await click("테스트대학교");
  const workTab = p.locator(".tabs button").filter({ hasText: "근무 경력" });
  await workTab.click();
  await click("근무 경력 추가");
  await p.getByLabel("근무처 명").fill("테스트기업");
  const type = p.getByLabel("고용 유형");
  assert.deepEqual(
    await type.locator("option:not([disabled])").allTextContents(),
    ["정규직", "계약직", "인턴", "아르바이트"],
  );
  await type.selectOption("정규직");
  const current = p.getByRole("checkbox", { name: "근무 중" });
  const end = p.getByLabel("종료일");
  await p.getByLabel("시작일").fill("2024-04-01");
  assert.ok(await end.evaluate((el) => el.validity.valueMissing));
  await end.fill("2024-03-31");
  assert.ok(await end.evaluate((el) => el.validity.rangeUnderflow));
  await current.check();
  assert.equal(await end.count(), 0);
  await p.getByLabel("직급").fill("대리");
  await p.getByLabel("근무 부서").fill("개발팀");
  await p.getByLabel("직무", { exact: true }).fill("웹 개발");
  await p
    .getByLabel("근무 내용")
    .fill("고객 서비스 개발\n" + "테스트 자동화 ".repeat(60));
  await click("저장");
  await click("테스트기업");
  await p.reload();
  await workTab.click();
  await p.locator(".tools button").first().click();
  assert.ok(await current.isChecked());
  assert.equal(await end.count(), 0);
  await current.uncheck();
  await end.fill("2025-03-31");
  await click("저장");
  await p.getByText("2025-03-31", { exact: false }).first().waitFor();
  await click("자기소개서");
  const link = p.getByLabel("기업 인재상 링크 (선택)");
  assert.equal(await link.inputValue(), "");
  await p.getByLabel("질문").first().fill("지원 동기");
  const posting = {
    기업명: "테스트기업",
    직무명: "웹 개발자",
    직무내용: "웹 UI 구현",
  };
  for (const [label, value] of Object.entries(posting)) {
    await click("초안 생성");
    const field = p.getByLabel(label === "직무내용" ? "직무 내용" : label, {
      exact: true,
    });
    assert.ok(await field.evaluate((el) => el.validity.valueMissing));
    await field.fill(value);
  }
  assert.equal(calls.length, 0);
  await click("문항 추가");
  await p.getByLabel("질문").last().fill("정보처리기사 취득 경험");
  const answer = p.getByLabel(/^답변/);
  assert.equal(await answer.count(), 0);
  const draft = p.waitForRequest("**/api/draft");
  await click("초안 생성");
  assert.deepEqual(
    Object.keys((await draft).postDataJSON().questions[0]).sort(),
    ["limit", "q"],
  );
  await p.waitForSelector(".toast");
  await answer.first().waitFor();
  assert.equal(await answer.count(), 2);

  assert.equal(calls[0].기업도메인, undefined);
  await link.fill("https://example.org");
  await answer.first().fill("직접 수정");
  await p.getByLabel("문항 1 피드백").fill("협업 강조");
  await click("수정 요청");
  await p.locator(".feedback p").last().waitFor();
  assert.equal(calls.length, 3);
  for (const context of calls)
    for (const [key, value] of Object.entries(posting))
      assert.equal(context[key], value);
  assert.equal(calls[2].현재답변, "직접 수정");
  assert.equal(calls[2].수정요청, "협업 강조");
  assert.equal(calls[2].기업도메인, "example.org");
  await p.reload();
  assert.equal(await p.getByLabel("직무 내용").inputValue(), posting.직무내용);
  assert.equal(await answer.first().inputValue(), "피드백 반영 결과");
  assert.equal(await answer.last().inputValue(), "정보처리기사 취득 경험 초안");
  await answer.first().fill("기존 답변을 길게 직접 수정했습니다. ".repeat(5));
  await p.getByLabel("제한 분량 (자)").first().fill("50");
  await p.getByLabel("기업명", { exact: true }).fill("새 기업");
  await p.getByLabel("질문").first().fill("협업 경험");
  await p.getByLabel("질문").last().fill("직무 역량");
  // 응답이 오지 않는 생성/저장 요청을 짧은 타이머로 재현한다.
  await p.evaluate(() => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    window.restoreTimeout = () => {
      AbortSignal.timeout = timeout;
    };
    AbortSignal.timeout = (ms) =>
      timeout(ms === 75000 || ms === 10000 ? 350 : ms);
  });
  for (const path of ["draft", "profile"]) {
    await p.route(
      "**/api/" + path,
      async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 700));
        await route.abort().catch(() => {});
      },
      { times: 1 },
    );
    await click("초안 다시 쓰기");
    await p
      .getByRole("alert")
      .filter({
        hasText:
          path === "draft"
            ? "초안 생성 시간이 초과"
            : "저장 서버의 응답 시간이 초과",
      })
      .waitFor();
    assert.ok(
      await p.getByRole("button", { name: "초안 다시 쓰기" }).isEnabled(),
    );
    assert.match(await answer.first().inputValue(), /기존 답변/);
    assert.equal(await p.locator(".feedback p").count(), 2);
  }
  await p.evaluate(() => {
    window.restoreTimeout();
  });
  await p.route(
    "**/api/profile",
    (route) =>
      route.fulfill({
        status: 500,
        json: { error: "저장 실패" },
      }),
    { times: 1 },
  );
  await click("초안 다시 쓰기");
  await p.getByRole("alert").waitFor();
  assert.match(await answer.first().inputValue(), /기존 답변/);
  assert.equal(await p.locator(".feedback p").count(), 2);
  assert.equal(calls.length, 7);
  await click("초안 다시 쓰기");
  await p.waitForFunction(
    () =>
      document.querySelector('textarea[rows="6"]')?.value === "협업 경험 초안",
  );
  assert.equal(calls.length, 9);
  assert.equal(calls[3].제한글자수, 50);
  for (const context of calls.slice(3)) {
    assert.equal(context.기업명, "새 기업");
    assert.equal(context.현재답변, undefined);
    assert.equal(context.이전피드백, undefined);
    assert.equal(context.수정요청, undefined);
  }
  assert.equal(await answer.last().inputValue(), "직무 역량 초안");
  assert.equal(await p.locator(".feedback p").count(), 0);
  p.once("dialog", (dialog) => dialog.dismiss());
  await click("내용 초기화");
  assert.equal(await answer.count(), 2);
  p.once("dialog", (dialog) => dialog.accept());
  await click("내용 초기화");
  await p.getByText("자기소개서 내용을 초기화했습니다.").waitFor();
  await p.reload();
  await p.getByText("초안 생성", { exact: true }).waitFor();
  for (const label of [
    "기업명",
    "직무명",
    "직무 내용",
    "기업 인재상 링크 (선택)",
    "질문",
  ]) {
    assert.equal(await p.getByLabel(label, { exact: true }).inputValue(), "");
  }
  assert.equal(await p.getByLabel("제한 분량 (자)").inputValue(), "500");
  assert.equal(await answer.count(), 0);
  assert.equal(await p.locator(".feedback").count(), 0);
  await p.locator(".account button").first().click();
  await click("로그아웃");
  await p.getByLabel("이메일").fill(email);
  await p.getByLabel("비밀번호").fill(password);
  await p.getByRole("button", { name: "로그인" }).click();
  await click("테스트대학교");
  await click("포트폴리오");
  await p.getByText("테스트기업", { exact: true }).waitFor();
  const dl = p.waitForEvent("download");
  await click("PDF 다운로드");
  console.log((await dl).suggestedFilename());
  await click("이력 관리");
  await p.setViewportSize({ width: 375, height: 800 });
  console.log(await p.evaluate(() => document.documentElement.scrollWidth));
} finally {
  await b.close();
  await server.close();
}
