import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5173");
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await click("서울대학교");
  await p.locator(".tools button").first().click();
  await p.locator(".inputs input").first().fill("테스트대학교");
  await click("저장");
  await p.waitForSelector(".toast");
  await p.reload();
  await click("테스트대학교");
  await click("자기소개서");
  await p.locator("input").first().fill("https://example.org");
  await p.locator("textarea").first().fill("지원 동기");
  const answer = p.getByLabel(/^답변/);
  assert.equal(await answer.count(), 0);
  const draft = p.waitForRequest("**/api/draft");
  await click("초안 생성");
  assert.deepEqual(
    Object.keys((await draft).postDataJSON().questions[0]).sort(),
    ["limit", "q"],
  );
  await p.waitForSelector(".toast");
  await answer.waitFor();
  assert.ok(await answer.inputValue());
  await answer.fill("");
  await answer.fill("수정한 답변");
  await click("문항 추가");
  assert.equal(await answer.count(), 1);
  await click("포트폴리오");
  const dl = p.waitForEvent("download");
  await click("PDF 다운로드");
  console.log((await dl).suggestedFilename());
  await click("이력 관리");
  await p.setViewportSize({ width: 375, height: 800 });
  console.log(await p.evaluate(() => document.documentElement.scrollWidth));
} finally {
  await b.close();
}
