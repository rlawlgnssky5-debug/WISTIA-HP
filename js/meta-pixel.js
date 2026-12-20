(() => {
  const production = ["https://wistiastudio.com", "https://www.wistiastudio.com"].includes(new URL(location.href).origin);
  const testDevice = window.wistiaTestMode === true;
  const testCode = () => new URL(location.href).searchParams.get("meta_test_code");
  const validTestCode = code => typeof code === "string" && /^TEST[A-Z0-9]{4,32}$/.test(code);
  const code = testCode();
  const localPreview = !production || (code !== null && !validTestCode(code)) || (testDevice && !validTestCode(code));
  // Use the same established, randomly generated first-party visitor ID in
  // Pixel's advanced matching and the server's user_data.external_id.
  if (!localPreview && !testDevice && typeof window.fbq === "function") {
    try {
      window.fbq("init", "2825959717777272", { external_id: window.wistiaVisitorId() });
    } catch {
      // A tracking failure must never stop the inquiry flow.
    }
  }
  let lastPageViewUrl = "";
  let lastViewContentKey = "";
  const scrollDepthSent = new Set();
  const timeOnPageSent = new Set();
  const viewPriceSent = new Set();

  function currentPagePath() {
    return (location.pathname.replace(/\/$/, "") || "/");
  }

  function normalizePagePath(pagePath) {
    if (typeof pagePath !== "string" || !pagePath) return currentPagePath();
    if (pagePath.startsWith("#/")) return pagePath.slice(1).replace(/\/$/, "") || "/";
    return pagePath.replace(/\/$/, "") || "/";
  }

  function trackCustomOnce(name, key, payload, sent) {
    if (localPreview || typeof window.fbq !== "function" || sent.has(key)) return false;
    try {
      window.fbq("trackCustom", name, { ...payload, visitor_id: window.wistiaVisitorId() });
      sent.add(key);
      return true;
    } catch {
      return false;
    }
  }

  function trackScrollDepth(percent, pagePath) {
    const path = normalizePagePath(pagePath);
    if (![25, 50, 75, 100].includes(percent) || !path.startsWith("/")) return false;
    return trackCustomOnce("ScrollDepth", `${path}:${percent}`, { percent, page_path: path }, scrollDepthSent);
  }

  function trackTimeOnPage(seconds, pagePath) {
    const path = normalizePagePath(pagePath);
    if (![30, 60, 120].includes(seconds) || !path.startsWith("/")) return false;
    return trackCustomOnce("TimeOnPage", `${path}:${seconds}`, { seconds, page_path: path }, timeOnPageSent);
  }

  function trackViewPrice(payload, pagePath) {
    const path = normalizePagePath(pagePath);
    if (!payload || !Array.isArray(payload.content_ids) || !payload.content_ids.length || !Number.isFinite(payload.value) || payload.currency !== "KRW") return false;
    if (!path.startsWith("/")) return false;
    return trackCustomOnce("ViewPrice", `${path}:${payload.content_ids[0]}`, payload, viewPriceSent);
  }

  const funnelEvents = {
    inquiry_open: ["InquiryOpen", ["button_location", "button_label"]],
    inquiry_step_view: ["InquiryStepView", ["step", "step_total"]],
    form_start: ["FormStart", ["step"]],
    form_field_complete: ["FormFieldComplete", ["field_name", "step"]],
    form_next: ["FormNext", ["from_step"]],
    form_prev: ["FormPrev", ["from_step"]],
    form_validation_error: ["FormValidationError", ["field_name", "step"]],
    form_abandon: ["FormAbandon", ["last_step", "reason"]],
    inquiry_submit_popup: ["InquirySubmitPopup", ["step"]]
  };

  function trackFunnel(name, params = {}) {
    try {
      const definition = funnelEvents[name];
      if (localPreview || !definition) return false;
      const pagePath = typeof params.page_path === "string" && params.page_path.startsWith("/") ? params.page_path.split(/[?#]/)[0] : currentPagePath();
      const payload = { page_path: pagePath };
      for (const key of definition[1]) {
        const value = params[key];
        if (["step", "step_total", "from_step", "last_step"].includes(key)) {
          if (!Number.isInteger(value) || value < 1 || value > 100) return false;
        } else if (key === "reason") {
          if (!["close", "pagehide", "hidden"].includes(value)) return false;
        } else if (key === "field_name") {
          if (typeof value !== "string" || !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(value)) return false;
        } else if (typeof value !== "string" || value.length > 40) return false;
        payload[key] = value;
      }
      if (["form_field_complete", "form_next", "inquiry_step_view"].includes(name)) {
        const field = params.field_name;
        const value = window.wistiaFieldValue?.(field, params.field_value);
        if (value !== undefined) {
          payload.field_name = field;
          payload.field_value = value;
        }
      }
      // Both inquiry success events have a server copy, even if the browser pixel is blocked.
      const submitEventId = name === "inquiry_submit_popup" ? sendServerEvent("inquiry_submit_popup") : "";
      const openEventId = name === "inquiry_open" ? sendServerEvent("inquiry_open") : "";
      if (typeof window.fbq !== "function") return false;
      if (openEventId) window.fbq("trackCustom", definition[0], { ...payload, visitor_id: window.wistiaVisitorId() }, { eventID: openEventId });
      else if (submitEventId) window.fbq("trackCustom", definition[0], { ...payload, visitor_id: window.wistiaVisitorId() }, { eventID: submitEventId });
      else window.fbq("trackCustom", definition[0], { ...payload, visitor_id: window.wistiaVisitorId() });
      if (name === "inquiry_submit_popup") {
        window.fbq("trackCustom", "InquirySubmit", { page_path: pagePath }, { eventID: submitEventId });
      }
      return true;
    } catch { return false; }
  }

  function trackPageView() {
    if (localPreview || typeof window.fbq !== "function") return false;
    const url = location.pathname + location.search + (location.hash || "");
    if (url === lastPageViewUrl) return false;
    try {
      window.fbq("track", "PageView", { visitor_id: window.wistiaVisitorId() });
      scrollDepthSent.clear();
      timeOnPageSent.clear();
      // Keep this page's price views so a PageView right after the wizard's first report doesn't resend it
      for (const key of [...viewPriceSent]) if (!key.startsWith(`${currentPagePath()}:`)) viewPriceSent.delete(key);
      lastPageViewUrl = url;
      lastViewContentKey = "";
      return true;
    } catch {
      // Tracking failures must not interrupt rendering or consume the retry.
      return false;
    }
  }

  function trackViewContent(payload) {
    if (localPreview || typeof window.fbq !== "function") return false;
    if (!payload || !Array.isArray(payload.content_ids) || !payload.content_ids.length || !Number.isFinite(payload.value)) return false;
    const key = currentPagePath() + ":" + payload.content_ids.join(",");
    if (key === lastViewContentKey) return false;
    try {
      window.fbq("track", "ViewContent", { ...payload, visitor_id: window.wistiaVisitorId() });
      lastViewContentKey = key;
      return true;
    } catch {
      return false;
    }
  }

  // Send event metadata and the existing first-party visitor identifier; never form text or personal contact details.
  // Keep the landing fbclid exactly as written in the URL (no decoding) for when the pixel never set _fbc
  // The first-landing timestamp is kept for the same fbclid so the built fbc stays identical across events and reloads
  const fbclidKey = "wistia:fbclid:v1";
  const landing = (() => {
    const raw = /[?&]fbclid=([^&#]*)/.exec(location.search)?.[1] || "";
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(fbclidKey) || "null"); } catch {}
    if (!saved || typeof saved.fbclid !== "string" || !Number.isSafeInteger(saved.at)) saved = null;
    if (raw && (!saved || saved.fbclid !== raw)) {
      saved = { fbclid: raw, at: Date.now() };
      try { localStorage.setItem(fbclidKey, JSON.stringify(saved)); } catch {}
    }
    return saved && Date.now() - saved.at < 90 * 864e5 ? saved : null;
  })();
  function rawCookies(name) {
    return String(document.cookie || "").split(";").map(item => item.trim()).filter(item => item.startsWith(name + "=")).map(item => item.slice(name.length + 1));
  }
  function clickIds() {
    const fbcCookies = rawCookies("_fbc");
    // _fbc cookie verbatim (the one carrying the landing fbclid if several exist), else fb.1.<first landing ms>.<fbclid as in the URL>
    const fbc = landing ? (fbcCookies.find(value => value.endsWith("." + landing.fbclid)) || `fb.1.${landing.at}.${landing.fbclid}`) : fbcCookies[0];
    const ids = { fbp: rawCookies("_fbp")[0], fbc };
    if (landing) { ids.fbclid = landing.fbclid; ids.fbclid_at = landing.at; }
    return ids;
  }

  function sendServerEvent(kind, eventId = crypto.randomUUID()) {
    // Strip query and hash so nothing typed into a URL reaches Meta; keep only a Meta test code
    const sourceUrl = new URL(location.href);
    const code = sourceUrl.searchParams.get("meta_test_code");
    if (!production || (code !== null && !validTestCode(code)) || (testDevice && !validTestCode(code))) return eventId;
    sourceUrl.search = "";
    sourceUrl.hash = "";
    if (validTestCode(code)) sourceUrl.searchParams.set("meta_test_code", code);
    fetch("/api/meta-contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      keepalive: true,
      body: JSON.stringify({ event_id: eventId, event_source_url: sourceUrl.href, kind, external_id: window.wistiaVisitorId(), ...clickIds(), ...(testDevice ? { test: true } : {}) })
    }).catch(() => {});
    return eventId;
  }

  function trackCouponClaim(type) {
    if (localPreview || !["first_visit", "limited"].includes(type)) return false;
    const eventId = crypto.randomUUID();
    if (typeof window.fbq === "function") {
      try {
        window.fbq("trackCustom", "CouponClaim", { coupon_type: type, visitor_id: window.wistiaVisitorId() }, { eventID: eventId });
      } catch {
        // A blocked browser pixel must not prevent the server event.
      }
    }
    sendServerEvent(type === "limited" ? "coupon_claim_limited" : "coupon_claim_first_visit", eventId);
    return true;
  }

  function trackContact() {
    if (localPreview) return false;
    const eventId = crypto.randomUUID();
    if (typeof window.fbq === "function") {
      try {
        window.fbq("track", "Contact", { visitor_id: window.wistiaVisitorId() }, { eventID: eventId });
        window.fbq("trackCustom", "KakaoTalkClick", { visitor_id: window.wistiaVisitorId() }, { eventID: eventId });
      } catch {
        // A blocked browser pixel must not prevent the server event.
      }
    }
    sendServerEvent("contact", eventId);
    return true;
  }

  function trackFloatingKakaoClick() {
    if (localPreview || typeof window.fbq !== "function") return false;
    try {
      window.fbq("trackCustom", "FloatingKakaoClick", { page_path: currentPagePath(), visitor_id: window.wistiaVisitorId() });
      return true;
    } catch {
      return false;
    }
  }

  document.addEventListener("click", event => {
    const link = event.target.closest?.("a[href]");
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.hostname !== "pf.kakao.com" || !url.pathname.endsWith("/chat")) return;
    if (link.matches(".contact-ok-action")) trackContact();
    else if (link.id === "floatingKakaoChat") trackFloatingKakaoClick();
  }, true);

  function trackSectionView(payload) {
    if (localPreview || typeof window.fbq !== "function") return false;
    window.fbq("trackCustom", "SectionView", { ...payload, visitor_id: window.wistiaVisitorId() });
    return true;
  }

  window.wistiaMeta = Object.assign({}, window.wistiaMeta || {}, { trackCouponClaim, trackSectionView, trackFunnel, trackPageView, trackViewContent, trackContact, trackFloatingKakaoClick, trackScrollDepth, trackTimeOnPage, trackViewPrice });
})();
