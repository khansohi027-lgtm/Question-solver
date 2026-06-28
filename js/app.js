/**
 * App Module — Math Genius Offline
 * Boot, theme, routing, and shared UI logic.
 */

const App = (() => {
  'use strict';

  /* ---- Theme ---- */
  function initTheme() {
    const settings = Storage.getSettings();
    applyTheme(settings.theme, false);
  }

  function applyTheme(theme, save = true) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.querySelector('.theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    if (save) Storage.saveSetting('theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  /* ---- Font size ---- */
  function applyFontSize(size) {
    document.documentElement.style.fontSize = size + 'px';
  }

  /* ---- Active nav link ---- */
  function highlightNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = link.getAttribute('href') || '';
      const linkPage = href.split('/').pop();
      link.classList.toggle('active', linkPage === path || (path === 'index.html' && linkPage === 'index.html'));
    });
  }

  /* ---- Mobile nav ---- */
  function initMobileNav() {
    const hamburger = document.querySelector('.hamburger');
    const navLinks  = document.querySelector('.nav-links');
    if (!hamburger || !navLinks) return;
    hamburger.addEventListener('click', () => {
      const open = hamburger.classList.toggle('open');
      navLinks.classList.toggle('open', open);
    });
    // Close on nav link click
    navLinks.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        navLinks.classList.remove('open');
      });
    });
    // Close on outside click
    document.addEventListener('click', e => {
      if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
        hamburger.classList.remove('open');
        navLinks.classList.remove('open');
      }
    });
  }

  /* ---- Page animations ---- */
  function animatePage() {
    const main = document.querySelector('.main-content');
    if (main) main.classList.add('page-enter');
  }

  /* ---- Keyboard shortcuts ---- */
  function initShortcuts() {
    Utils.registerShortcut('ctrl+/', () => {
      document.querySelector('.math-input') && document.querySelector('.math-input').focus();
    }, 'Focus input');
    Utils.registerShortcut('ctrl+d', () => App.toggleTheme(), 'Toggle theme');
    Utils.initKeyboard();
  }

  /* ---- Boot ---- */
  function boot() {
    initTheme();
    const settings = Storage.getSettings();
    applyFontSize(settings.fontSize);
    highlightNav();
    initMobileNav();
    animatePage();
    initShortcuts();

    // Theme toggle button
    const themeBtn = document.querySelector('.theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  }

  return { boot, toggleTheme, applyTheme, applyFontSize };
})();

// Auto-boot when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.boot());
