/*
 * SiaCode analytics.
 * - Umami Cloud (cookieless, no banner) — active.
 * - Google Analytics 4 — active once GA_ID is filled with a G- measurement ID.
 * Both are optional: an empty ID simply loads nothing.
 */
(function () {
  "use strict";

  var WEBSITE_ID = "d936fb41-7cf5-4d16-8f54-3c286aca4281";
  var GA_ID = ""; // <-- paste the Google Analytics 4 measurement ID (G-XXXXXXXXXX)

  /* ---------- Umami ---------- */
  if (WEBSITE_ID) {
    var u = document.createElement("script");
    u.defer = true;
    u.src = "https://cloud.umami.is/script.js";
    u.setAttribute("data-website-id", WEBSITE_ID);
    u.setAttribute("data-domains", "siaacode.web.app,siavashc.github.io");
    u.setAttribute("data-do-not-track", "true");
    document.head.appendChild(u);
  }

  /* ---------- Google Analytics 4 ---------- */
  if (GA_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(g);
  }

  /* ---------- event forwarding ---------- */
  var qUmami = [];
  var qGa = [];

  function track(name, data) {
    if (window.umami && typeof window.umami.track === "function") {
      window.umami.track(name, data);
    } else {
      qUmami.push([name, data]);
    }
    if (window.gtag) {
      window.gtag("event", name, data || {});
    } else {
      qGa.push([name, data]);
    }
  }

  var tries = 0;
  var timer = setInterval(function () {
    if (window.umami && qUmami.length) {
      qUmami.forEach(function (q) {
        window.umami.track(q[0], q[1]);
      });
      qUmami = [];
    }
    if (window.gtag && qGa.length) {
      qGa.forEach(function (q) {
        window.gtag("event", q[0], q[1] || {});
      });
      qGa = [];
    }
    if (!window.umami && !window.gtag && ++tries > 50) clearInterval(timer);
  }, 200);

  /* Clicks: language switch, CV, articles, external links */
  document.addEventListener(
    "click",
    function (e) {
      var langBtn = e.target.closest ? e.target.closest("[data-lang-toggle]") : null;
      if (langBtn) {
        track("language-switch", {
          to: document.documentElement.lang === "fa" ? "en" : "fa",
        });
        return;
      }

      var el = e.target;
      while (el && el.tagName !== "A") el = el.parentElement;
      if (!el) return;

      var href = el.getAttribute("href") || "";

      if (el.classList.contains("lang-switch")) {
        track("language-switch", { to: el.getAttribute("lang") || href });
        return;
      }
      if (/(^|\/)cv(-fa)?\.html/.test(href)) {
        track("cv-open", { from: location.pathname });
        return;
      }
      if (/writing\/[^/]+\.html/.test(href)) {
        track("article-open", { slug: href.split("/").pop() });
        return;
      }
      if (/^https?:\/\//.test(href)) {
        try {
          var host = new URL(href).hostname;
          if (host && host !== location.hostname) {
            track("link-out", { host: host });
          }
        } catch (err) {}
      }
    },
    true
  );

  /* Scroll depth: 25 / 50 / 75 / 100 */
  var marks = [25, 50, 75, 100];
  var done = {};
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? Math.round((h.scrollTop / max) * 100) : 100;
      marks.forEach(function (m) {
        if (pct >= m && !done[m]) {
          done[m] = 1;
          track("scroll-depth", { depth: m });
        }
      });
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Which sections were actually seen */
  if ("IntersectionObserver" in window) {
    var seen = {};
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          var id = en.target.id;
          if (en.isIntersecting && id && !seen[id]) {
            seen[id] = 1;
            track("section-view", { section: id });
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    document.querySelectorAll("main section[id]").forEach(function (el) {
      io.observe(el);
    });
  }

  /* 404 page */
  if (document.title.indexOf("404") !== -1) {
    track("not-found", { path: location.pathname });
  }
})();
