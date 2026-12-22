import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createServer as vite } from "vite";
const calls = [];
const mock = createServer(async (req, res) => {
  let body = "";
  req.setEncoding("utf8");
  for await (const chunk of req) body += chunk;
  const context = JSON.parse(JSON.parse(body).messages[1].content);
  calls.push(context);
  const content = context.수정요청
    ? "피드백 반영 결과"
    : context.질문 + " 초안";
  res.end(JSON.stringify({ choices: [{ message: { content } }] }));
});
await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
process.env.LLM_ENDPOINT =
  "http://127.0.0.1:" + mock.address().port + "/chat/completions";
process.env.LLM_MODEL = "mock";
process.env.LLM_API_KEY = "test-only";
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
  await click("서울대학교");
  await p.locator(".tools button").first().click();
  await p.locator(".inputs input").first().fill("테스트대학교");
  await click("저장");
  await p.waitForSelector(".toast");
  await p.reload();
  await click("테스트대학교");
  await click("자기소개서");
  const link = p.getByLabel("기업 인재상 링크 (선택)");
  assert.equal(await link.inputValue(), "");
  await p.locator("textarea").first().fill("지원 동기");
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
  assert.equal(calls[1].이력.length, 3);
  assert.equal(calls[0].기업도메인, undefined);
  await link.fill("https://example.org");
  await answer.first().fill("직접 수정");
  await p.getByLabel("문항 1 피드백").fill("협업 강조");
  await click("수정 요청");
  await p.locator(".feedback p").last().waitFor();
  assert.equal(calls.length, 3);
  assert.equal(calls[2].현재답변, "직접 수정");
  assert.equal(calls[2].수정요청, "협업 강조");
  assert.equal(calls[2].기업도메인, "example.org");
  await p.reload();
  assert.equal(await answer.first().inputValue(), "피드백 반영 결과");
  assert.equal(await answer.last().inputValue(), "정보처리기사 취득 경험 초안");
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
  mock.close();
}
