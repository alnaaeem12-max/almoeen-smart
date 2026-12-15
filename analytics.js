/* Almoeen Smart: optional, minimal GA4 measurement. Never track account/auth pages. */
(function () {
  "use strict";
  const measurementId = "G-P7RDVBLWW0";
  const key = "almoeen_visit_analytics_v1";
  const base = "/almoeen-smart/";
  const path = location.pathname;
  const guide = path === base + "teacher-guide.html";
  const member = path === base + "member-study.html";
  const home = path === base || path === base + "index.html";
  if (!guide && !member && !home) return;

  // Restrict collection to known URLs. Never send an invitation, auth hash, or arbitrary parameters.
  const params = new URLSearchParams(location.search);
  const lessons = params.getAll("lesson");
  const safeLesson = !guide && lessons.length === 1 && /^[1-9]$/.test(lessons[0]) ? lessons[0] : "";
  const allowedHashes = new Set(["", "#guide", "#s1", "#s2", "#s3", "#s4", "#s5", "#register",
    "#home", "#lessons", "#lesson", "#quiz", "#progress", "#basics", "#opposites", "#single",
    "#identify", "#strength", "#summary", "#results", "#lessonHistory"]);
  const safeURL = () => {
    const currentParams = new URLSearchParams(location.search);
    const values = currentParams.getAll("lesson");
    return [...currentParams.keys()].every(k => k === "lesson") &&
      (values.length === 0 || (!guide && values.length === 1 && /^[1-9]$/.test(values[0]))) &&
      allowedHashes.has(location.hash);
  };
  const pageLocation = location.origin + (guide ? base + "teacher-guide.html" : member ? base + "member-study.html" : base) +
    (safeLesson ? "?lesson=" + safeLesson : "");
  const pageTitle = guide ? "دليل المعلم | المُعين الذكي" :
    (member ? "دروس الأعضاء" : "المُعين الذكي") + (safeLesson ? " | الدرس " + safeLesson : "");
  let pageReferrer = "";
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.protocol === "https:" || ref.protocol === "http:") pageReferrer = ref.origin + "/";
    }
  } catch (_) {}

  let choice = "";
  try { choice = localStorage.getItem(key) || ""; } catch (_) {}
  let started = false;
  const eventParams = { page_location: pageLocation, page_title: pageTitle, page_referrer: pageReferrer };
  function send(name) {
    if (started && choice === "allow" && safeURL() && typeof window.gtag === "function") {
      window.gtag("event", name, Object.assign({ send_to: measurementId }, eventParams));
    }
  }
  function start() {
    if (started || choice !== "allow" || !safeURL()) return;
    started = true;
    window["ga-disable-" + measurementId] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"
    });
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("set", Object.assign({ allow_google_signals: false, allow_ad_personalization_signals: false }, eventParams));
    window.gtag("config", measurementId, Object.assign({
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_path: base, cookie_flags: "SameSite=Lax;Secure"
    }, eventParams));
    send("page_view");
    const tag = document.createElement("script");
    tag.async = true;
    tag.referrerPolicy = "no-referrer";
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.appendChild(tag);
    if (guide) {
      const link = document.getElementById("register-link");
      if (link) link.addEventListener("click", () => send("registration_click"));
    }
  }

  const style = document.createElement("style");
  style.textContent = ".visit-analytics-panel{display:flex;flex-wrap:wrap;align-items:center;gap:9px 13px;max-width:1120px;margin:12px auto;padding:12px 16px;border:1px solid #d7e2da;border-radius:12px;background:#eef4ee;color:#153f34;font:14px/1.65 Tahoma,Arial,sans-serif;text-align:right;direction:rtl}.visit-analytics-panel[hidden]{display:none!important}.visit-analytics-panel p{flex:1 1 260px;margin:0}.visit-analytics-panel button,.visit-analytics-settings{cursor:pointer;font:inherit;border:1px solid #266650;border-radius:8px;padding:7px 14px;background:white;color:#153f34}.visit-analytics-panel .visit-analytics-allow{background:#266650;color:white}.visit-analytics-settings{display:block;margin:12px auto 18px;border-color:#d7e2da;font:12px Tahoma,Arial,sans-serif}.visit-analytics-panel button:focus-visible,.visit-analytics-settings:focus-visible{outline:3px solid #b78945;outline-offset:2px}@media(max-width:600px){.visit-analytics-panel{margin:10px 12px}}";
  document.head.appendChild(style);
  const panel = document.createElement("section");
  panel.className = "visit-analytics-panel";
  panel.setAttribute("aria-label", "إحصاءات الزيارة");
  const note = document.createElement("p");
  note.textContent = "بإذنك نستخدم إحصاءات Google لقياس زيارات الصفحات وتحسين المنصة. لا نرسل بريدك أو بيانات دخولك أو إجاباتك أو نتائجك. يمكنك الرفض دون التأثير على استخدام المنصة.";
  const accept = document.createElement("button");
  accept.type = "button";
  accept.className = "visit-analytics-allow";
  accept.textContent = "أوافق";
  const decline = document.createElement("button");
  decline.type = "button";
  decline.textContent = "لا أوافق";
  panel.append(note, accept, decline);
  const main = document.querySelector("main");
  if (main && main.parentNode) main.parentNode.insertBefore(panel, main);
  else document.body.prepend(panel);
  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "visit-analytics-settings";
  settings.textContent = "إعدادات إحصاءات الزيارة";
  document.body.appendChild(settings);
  settings.addEventListener("click", () => {
    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
    accept.focus({ preventScroll: true });
  });
  function save(value) {
    choice = value;
    try { localStorage.setItem(key, value); } catch (_) {}
    panel.hidden = true;
    if (value === "allow") {
      if (started) {
        window["ga-disable-" + measurementId] = false;
        window.gtag("consent", "update", { analytics_storage: "granted" });
      } else start();
    } else {
      window["ga-disable-" + measurementId] = true;
      if (started && window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
      for (const cookieName of ["_ga", "_ga_" + measurementId.slice(2)]) {
        document.cookie = cookieName + "=; Max-Age=0; path=" + base + "; Secure; SameSite=Lax";
        document.cookie = cookieName + "=; Max-Age=0; path=" + base + "; domain=" + location.hostname + "; Secure; SameSite=Lax";
      }
    }
  }
  accept.addEventListener("click", () => save("allow"));
  decline.addEventListener("click", () => save("deny"));
  panel.hidden = choice === "allow" || choice === "deny";
  if (choice === "allow") start();
})();
