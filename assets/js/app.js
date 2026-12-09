/* ==========================================================================
   siaacode — UI behaviour
   Language toggle, header state, mobile menu, footer year.
   No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var STORE_KEY = 'siaacode-lang';

  /* ---------- language ---------- */
  var langToggle = document.querySelector('[data-lang-toggle]');
  var langLabel = document.querySelector('[data-lang-label]');

  function currentLang() {
    return root.lang === 'en' ? 'en' : 'fa';
  }

  function syncLanguage(lang, persist) {
    var l = lang === 'en' ? 'en' : 'fa';
    root.lang = l;
    root.dir = l === 'fa' ? 'rtl' : 'ltr';

    if (langLabel) langLabel.textContent = l === 'fa' ? 'EN' : 'FA';

    var title = body.getAttribute('data-title-' + l);
    var desc = body.getAttribute('data-desc-' + l);
    if (title) document.title = title;
    var meta = document.querySelector('meta[name="description"]');
    if (meta && desc) meta.setAttribute('content', desc);

    if (persist) {
      try { localStorage.setItem(STORE_KEY, l); } catch (e) {}
    }
    document.dispatchEvent(new CustomEvent('siaacode:lang', { detail: { lang: l } }));
  }

  if (langToggle) {
    langToggle.addEventListener('click', function () {
      syncLanguage(currentLang() === 'fa' ? 'en' : 'fa', true);
    });
  }
  syncLanguage(currentLang(), false);

  /* ---------- header on scroll ---------- */
  var header = document.querySelector('[data-header]');
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- mobile menu ---------- */
  var menuBtn = document.querySelector('[data-menu-btn]');
  var menu = document.querySelector('[data-menu]');

  function closeMenu() {
    if (!menu || !menuBtn) return;
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    body.style.overflow = '';
  }
  function openMenu() {
    if (!menu || !menuBtn) return;
    menu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    body.style.overflow = 'hidden';
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      if (menu.hidden) openMenu(); else closeMenu();
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1000) closeMenu();
    });
  }

  /* ---------- footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
