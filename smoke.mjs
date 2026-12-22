import { chromium } from "playwright";
import assert from "node:assert/strict";

import { createServer as vite } from "vite";
const calls = [];
process.env.GMS_KEY = "test-only";
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://gms.ssafy.io/gmsapi/api.openai.com/v1/responses");
  assert.equal(options.method, "POST");
  assert.equal(options.headers.Authorization, "Bearer test-only");
  const body = JSON.parse(options.body);
  assert.equal(body.model, "gpt-6-astra");
  assert.ok(body.instructions);
  const context = JSON.parse(body.input);
  calls.push(context);
  const text = context.수정요청 ? "피드백 반영 결과" : context.질문 + " 초안";
  return Response.json({
    status: "completed",
    output: [
      { type: "reasoning" },
      {
        type: "message",
        role: "assistant",
        content: [{ type: "output_text", text }],
      },
    ],
  });
};
const server = await vite({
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
  const offline = await b.newPage();
  offline.setDefaultTimeout(5000);
  await offline.route("**/api/profile", (route) =>
    route.fulfill({ status: 404, body: "Not found" }),
  );
  await offline.goto(server.resolvedUrls.local[0]);
  await offline.getByText("이력은 이 브라우저에만", { exact: false }).waitFor();
  await offline.getByRole("button", { name: "학력 추가" }).click();
  await offline.getByLabel("학교 구분").selectOption({ label: "고등학교" });
  await offline.getByLabel("학교명").fill("테스트고등학교");
  await offline.getByRole("button", { name: "저장" }).click();
  await offline.getByText("테스트고등학교").waitFor();
  await offline.reload();
  await offline.getByText("테스트고등학교").waitFor();
  await offline.close();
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
  assert.equal(calls[1].이력[0].자격증명, "정보처리기사");
  assert.equal(calls[1].이력.length, 2);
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
  assert.equal(calls.length, 5);
  await click("초안 다시 쓰기");
  await p.waitForFunction(
    () =>
      document.querySelector('textarea[rows="6"]')?.value === "협업 경험 초안",
  );
  assert.equal(calls.length, 7);
  assert.equal(calls[3].제한글자수, 50);
  for (const context of calls.slice(3)) {
    assert.equal(context.기업명, "새 기업");
    assert.equal(context.현재답변, undefined);
    assert.equal(context.이전피드백, undefined);
    assert.equal(context.수정요청, undefined);
  }
  assert.equal(await answer.last().inputValue(), "직무 역량 초안");
  assert.equal(await p.locator(".feedback p").count(), 0);
  await click("포트폴리오");
  const dl = p.waitForEvent("download");
  await click("PDF 다운로드");
  console.log((await dl).suggestedFilename());
  await click("이력 관리");
  await p.setViewportSize({ width: 375, height: 800 });
  console.log(await p.evaluate(() => document.documentElement.scrollWidth));
} finally {
  await b.close();
  await server.close();
  globalThis.fetch = originalFetch;
}
