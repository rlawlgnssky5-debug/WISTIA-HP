import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import handler from "../api/meta-contact.js";

const clientCode = readFileSync(new URL("../js/meta-pixel.js", import.meta.url), "utf8");

function createClient(hostname = "www.wistiastudio.com", withPixel = true, existingTracker = undefined, search = "", testDevice = false) {
  const calls = [];
  const initCalls = [];
  const requests = [];
  let click;
  const location = { protocol: "https:", hostname, pathname: "/", search, hash: "", href: `https://${hostname}/${search}` };
  const window = withPixel ? { fbq: (...args) => (args[0] === "init" ? initCalls : calls).push(args) } : {};
  window.wistiaTestMode = testDevice;
  if (existingTracker) window.wistiaMeta = existingTracker;
  const document = { addEventListener: (type, listener) => { if (type === "click") click = listener; } };
  runInNewContext(readFileSync(new URL("../js/tracking-common.js", import.meta.url), "utf8"), { window, crypto: { randomUUID: () => "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee" } });
  runInNewContext(clientCode, { window, document, location, crypto: { randomUUID: () => "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee" }, fetch: (...args) => { requests.push(args); return Promise.resolve({ ok: true }); }, URL });
  return { window, location, calls, initCalls, requests, click: link => click({ target: { closest: () => ({ id: "", matches: () => false, ...link }) } }) };
}

const browser = createClient();
assert.equal(browser.initCalls.length, 1);
assert.equal(browser.initCalls[0][2].external_id, browser.window.wistiaVisitorId());
const preservedTracker = createClient("www.wistiastudio.com", true, { customProperty: "preserved" });
assert.equal(preservedTracker.window.wistiaMeta.customProperty, "preserved");
assert.equal(typeof preservedTracker.window.wistiaMeta.trackViewContent, "function");
assert.equal(browser.window.wistiaMeta.trackPageView(), true);
assert.equal(browser.window.wistiaMeta.trackPageView(), false);
browser.location.pathname = "/detail/solo";
assert.equal(browser.window.wistiaMeta.trackPageView(), true);
assert.equal(browser.window.wistiaMeta.trackPageView(), false);
assert.deepEqual(browser.calls.map(call => call[1]), ["PageView", "PageView"]);
const soloView = { content_name: "AR 축가 사전녹음 · 1시간", content_ids: ["solo"], content_type: "product", value: 120000, currency: "KRW" };
assert.equal(browser.window.wistiaMeta.trackViewContent(soloView), true);
assert.equal(browser.window.wistiaMeta.trackViewContent(soloView), false);
assert.deepEqual(JSON.parse(JSON.stringify(browser.calls.at(-1))), ["track", "ViewContent", { ...soloView, visitor_id: browser.window.wistiaVisitorId() }]);
browser.location.pathname = "/";
assert.equal(browser.window.wistiaMeta.trackPageView(), true);
browser.location.pathname = "/detail/solo";
assert.equal(browser.window.wistiaMeta.trackPageView(), true);
assert.equal(browser.window.wistiaMeta.trackViewContent(soloView), true);
browser.location.pathname = "/detail/duo";
assert.equal(browser.window.wistiaMeta.trackPageView(), true);
assert.equal(browser.window.wistiaMeta.trackViewContent({ ...soloView, content_name: "AR 축가 사전녹음 · 2시간", content_ids: ["duo"], value: 160000 }), true);
assert.equal(browser.window.wistiaMeta.trackScrollDepth(25), true);
assert.equal(browser.window.wistiaMeta.trackScrollDepth(25), false);
assert.equal(browser.window.wistiaMeta.trackScrollDepth(50), true);
assert.equal(browser.window.wistiaMeta.trackScrollDepth(20), false);
assert.equal(browser.window.wistiaMeta.trackTimeOnPage(30), true);
assert.equal(browser.window.wistiaMeta.trackTimeOnPage(30), false);
assert.equal(browser.window.wistiaMeta.trackTimeOnPage(60), true);
assert.equal(browser.window.wistiaMeta.trackTimeOnPage(10), false);
assert.equal(browser.window.wistiaMeta.trackViewPrice(soloView), true);
assert.equal(browser.window.wistiaMeta.trackViewPrice(soloView), false);
assert.deepEqual(browser.calls.slice(-5).map(call => [call[0], call[1]]), [["trackCustom", "ScrollDepth"], ["trackCustom", "ScrollDepth"], ["trackCustom", "TimeOnPage"], ["trackCustom", "TimeOnPage"], ["trackCustom", "ViewPrice"]]);
assert.equal(browser.calls.at(-5)[2].page_path, "/detail/duo");
assert.equal(browser.calls.at(-3)[2].seconds, 30);
assert.equal(browser.calls.at(-1)[2].value, 120000);
browser.location.pathname = "/";
assert.equal(browser.window.wistiaMeta.trackScrollDepth(25), true);
assert.equal(browser.window.wistiaMeta.trackTimeOnPage(30), true);
assert.equal(browser.window.wistiaMeta.trackViewPrice(soloView), true);
const kakaoHref = "https://pf.kakao.com/_GbExjX/chat";
const beforeKakaoClicks = browser.calls.length;
browser.click({ href: kakaoHref });
browser.click({ href: kakaoHref, id: "soloDesktopCtaKakao" });
assert.equal(browser.calls.length, beforeKakaoClicks);
assert.equal(browser.requests.length, 0);
browser.click({ href: kakaoHref, id: "floatingKakaoChat" });
assert.deepEqual(browser.calls.at(-1).slice(0, 2), ["trackCustom", "FloatingKakaoClick"]);
assert.equal(browser.calls.at(-1)[2].page_path, "/");
assert.equal(browser.requests.length, 0);
browser.click({ href: kakaoHref, matches: selector => selector === ".consult-copy-action" });
assert.equal(browser.requests.length, 0);
browser.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
assert.deepEqual(browser.calls.slice(-2).map(call => [call[0], call[1]]), [["track", "Contact"], ["trackCustom", "KakaoTalkClick"]]);
assert.equal(browser.calls.filter(call => call[1] === "FloatingKakaoClick").length, 1);
assert.equal(browser.calls.at(-2)[3].eventID, JSON.parse(browser.requests[0][1].body).event_id);
assert.equal(browser.calls.at(-1)[3].eventID, JSON.parse(browser.requests[0][1].body).event_id);
assert.equal(browser.requests[0][1].keepalive, true);
assert.equal(JSON.parse(browser.requests[0][1].body).external_id, browser.initCalls[0][2].external_id);
browser.click({ href: "https://example.com/" });
assert.equal(browser.requests.length, 1);
const preview = createClient("localhost");
assert.equal(preview.window.wistiaMeta.trackPageView(), false);
assert.equal(preview.window.wistiaMeta.trackViewContent(soloView), false);
assert.equal(preview.window.wistiaMeta.trackScrollDepth(25), false);
assert.equal(preview.window.wistiaMeta.trackTimeOnPage(30), false);
assert.equal(preview.window.wistiaMeta.trackViewPrice(soloView), false);
preview.click({ href: kakaoHref, id: "floatingKakaoChat" });
preview.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
assert.equal(preview.calls.length, 0);
assert.equal(preview.requests.length, 0);
for (const host of ["old-preview.vercel.app", "wistia-preview.pages.dev"]) {
  const forbidden = createClient(host);
  forbidden.window.wistiaMeta.trackFunnel("inquiry_open", {button_location: "menu", button_label: "문의"});
  forbidden.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
  assert.equal(forbidden.initCalls.length, 0);
  assert.equal(forbidden.calls.length, 0);
  assert.equal(forbidden.requests.length, 0);
}
const ordinaryTest = createClient("www.wistiastudio.com", false, undefined, "", true);
ordinaryTest.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
assert.equal(ordinaryTest.requests.length, 0);
const explicitTest = createClient("www.wistiastudio.com", false, undefined, "?meta_test_code=TEST50039", true);
explicitTest.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
const explicitBody = JSON.parse(explicitTest.requests[0][1].body);
assert.equal(explicitBody.test, true);
assert.equal(explicitBody.external_id, explicitTest.window.wistiaVisitorId());
assert.match(explicitBody.event_source_url, /meta_test_code=TEST50039$/);
const blockedPixel = createClient("www.wistiastudio.com", false);
assert.equal(blockedPixel.window.wistiaMeta.trackViewContent(soloView), false);
blockedPixel.click({ href: kakaoHref, id: "floatingKakaoChat" });
assert.equal(blockedPixel.requests.length, 0);
blockedPixel.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
assert.equal(blockedPixel.calls.length, 0);
assert.equal(blockedPixel.requests.length, 1);
const throwingPixel = createClient();
throwingPixel.window.fbq = () => { throw new Error("browser pixel blocked"); };
assert.equal(throwingPixel.window.wistiaMeta.trackPageView(), false);
assert.equal(throwingPixel.window.wistiaMeta.trackViewContent(soloView), false);
throwingPixel.click({ href: kakaoHref, id: "floatingKakaoChat" });
assert.equal(throwingPixel.requests.length, 0);
throwingPixel.click({ href: kakaoHref, matches: selector => selector === ".contact-ok-action" });
assert.equal(throwingPixel.requests.length, 1);
throwingPixel.window.fbq = (...args) => throwingPixel.calls.push(args);
assert.equal(throwingPixel.window.wistiaMeta.trackPageView(), true, "failed PageView can be retried without breaking rendering");
assert.equal(throwingPixel.window.wistiaMeta.trackPageView(), false, "successful retry is still deduplicated");

for (const call of browser.calls) assert.match(call[2].visitor_id, /^wv_[a-f0-9]{16,64}$/);
assert.equal(Object.keys(browser.calls.find(call => call[1] === "Contact")[2]).join(), "visitor_id");
function createResponse() {
  return { statusCode: 200, setHeader() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}
const request = {
  method: "POST",
  headers: {
    origin: "https://www.wistiastudio.com",
    host: "www.wistiastudio.com",
    "user-agent": "WISTIA test",
    "x-forwarded-for": "203.0.113.10",
    cookie: "_fbp=fb.1.123.456; _fbc=fb.1.123.test"
  },
  body: { event_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", event_source_url: "https://www.wistiastudio.com/detail/solo", external_id: browser.window.wistiaVisitorId() }
};
const originalFetch = globalThis.fetch;
const originalToken = process.env.META_CONVERSIONS_ACCESS_TOKEN;
const originalTestCode = process.env.META_TEST_EVENT_CODE;
try {
  delete process.env.META_CONVERSIONS_ACCESS_TOKEN;
  delete process.env.META_TEST_EVENT_CODE;
  assert.equal((await handler(request, createResponse())).statusCode, 503);
  process.env.META_CONVERSIONS_ACCESS_TOKEN = "test-token";
  let outgoing;
  globalThis.fetch = async (...args) => { outgoing = args; return { ok: true, json: async () => ({ events_received: 2 }) }; };
  const result = await handler(request, createResponse());
  assert.equal(result.statusCode, 200);
  assert.equal(outgoing[1].headers.Authorization, "Bearer test-token");
  const normalPayload = JSON.parse(outgoing[1].body);
  assert.equal(normalPayload.test_event_code, undefined);
  const events = normalPayload.data;
  assert.deepEqual(events.map(event => event.event_name), ["Contact", "KakaoTalkClick"]);
  for (const event of events) {
    assert.equal(event.event_id, request.body.event_id);
    assert.equal(event.user_data.external_id, browser.window.wistiaVisitorId());
    assert.equal(event.user_data.fbp, "fb.1.123.456");
    assert.equal(event.user_data.fbc, "fb.1.123.test");
  }
  const testRequest = {
    ...request,
    body: { ...request.body, test: true, event_source_url: "https://www.wistiastudio.com/event/solo?meta_test_code=TEST50039" }
  };
  assert.equal((await handler(testRequest, createResponse())).statusCode, 200);
  assert.equal(JSON.parse(outgoing[1].body).test_event_code, "TEST50039");
  assert.equal(JSON.parse(outgoing[1].body).data[0].event_source_url, "https://www.wistiastudio.com/event/solo");
  const popupRequest = { ...request, body: { ...request.body, kind: "inquiry_submit_popup" } };
  assert.equal((await handler(popupRequest, createResponse())).statusCode, 200);
  const popupEvents = JSON.parse(outgoing[1].body).data;
  assert.deepEqual(popupEvents.map(event => [event.event_name, event.event_id]), [
    ["InquirySubmit", request.body.event_id], ["InquirySubmitPopup", request.body.event_id]
  ]);
  const discarded = await handler({ ...popupRequest, body: { ...popupRequest.body, test: true } }, createResponse());
  assert.deepEqual(discarded.body, { ok: true, skipped: "test" });
  const invalidTestRequest = {
    ...request,
    body: { ...request.body, event_source_url: "https://www.wistiastudio.com/event/solo?meta_test_code=wrong" }
  };
  assert.equal((await handler(invalidTestRequest, createResponse())).statusCode, 400);
  const beforeForbidden = outgoing;
  assert.equal((await handler({ ...request, headers: { ...request.headers, host: "old-preview.vercel.app", origin: "https://old-preview.vercel.app" }, body: { ...request.body, event_source_url: "https://old-preview.vercel.app/" } }, createResponse())).statusCode, 403);
  assert.equal(outgoing, beforeForbidden);
  assert.equal((await handler({ ...request, body: { ...request.body, external_id: "not-an-anonymous-id" } }, createResponse())).statusCode, 200);
  assert.equal(JSON.parse(outgoing[1].body).data[0].user_data.external_id, undefined);
  const damagedCookieRequest = { ...request, headers: { ...request.headers, cookie: "_fbp=%E0%A4%A; _fbc=fb.1.123.valid" } };
  assert.equal((await handler(damagedCookieRequest, createResponse())).statusCode, 200);
  const cookieEvents = JSON.parse(outgoing[1].body).data;
  assert.equal(cookieEvents[0].user_data.fbp, undefined, "damaged optional cookie is omitted");
  assert.equal(cookieEvents[0].user_data.fbc, "fb.1.123.valid", "valid cookie and event still sent");
  assert.equal((await handler({ ...request, headers: { ...request.headers, origin: "https://other.example" } }, createResponse())).statusCode, 403);
} finally {
  globalThis.fetch = originalFetch;
  if (originalToken === undefined) delete process.env.META_CONVERSIONS_ACCESS_TOKEN;
  else process.env.META_CONVERSIONS_ACCESS_TOKEN = originalToken;
  if (originalTestCode === undefined) delete process.env.META_TEST_EVENT_CODE;
  else process.env.META_TEST_EVENT_CODE = originalTestCode;
}
console.log("Meta PageView, ViewContent, engagement events, Contact, KakaoTalkClick, and server deduplication checks passed");
