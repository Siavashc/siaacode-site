/*
 * SiaCode analytics — Umami Cloud (cookieless, GDPR-friendly).
 * Activation: paste the Website ID from Umami Cloud → Settings → Websites.
 * While WEBSITE_ID is empty this file does nothing and loads no external code.
 */
(function () {
  "use strict";

  var WEBSITE_ID = "d936fb41-7cf5-4d16-8f54-3c286aca4281";
  if (!WEBSITE_ID) return;

  var src = "https://cloud.umami.is/script.js";
  var s = document.createElement("script");
  s.defer = true;
  s.src = src;
  s.setAttribute("data-website-id", WEBSITE_ID);
  s.setAttribute("data-domains", "siaacode.web.app,siavashc.github.io");
  s.setAttribute("data-do-not-track", "true");
  document.head.appendChild(s);

  var queue = [];
  function track(name, data) {
    if (window.umami && typeof window.umami.track === "function") {
      window.umami.track(name, data);
    } else {
      queue.push([name, data]);
    }
  }

  var tries = 0;
  var timer = setInterval(function () {
    if (window.umami) {
      queue.forEach(function (q) {
        window.umami.track(q[0], q[1]);
      });
      queue = [];
      clearInterval(timer);
    } else if (++tries > 50) {
      clearInterval(timer);
    }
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
