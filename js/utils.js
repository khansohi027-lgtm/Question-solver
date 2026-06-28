/**
 * Utils Module — Math Genius Offline
 * UI helpers: toasts, ripple, clipboard, export, keyboard, formatting.
 */

const Utils = (() => {
  'use strict';

  /* ---- Toast Notifications ---- */
  let toastContainer = null;

  function _ensureToastContainer() {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-container';
      document.body.appendChild(toastContainer);
    }
    return toastContainer;
  }

  function toast(message, type = 'info', duration = 3000) {
    const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
    const container = _ensureToastContainer();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ'}</span><span>${message}</span>`;
    container.appendChild(el);

    setTimeout(() => {
      el.classList.add('toast-exit');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    }, duration);

    return el;
  }

  /* ---- Ripple Effect ---- */
  function addRipple(el) {
    el.classList.add('ripple-container');
    el.addEventListener('pointerdown', function(e) {
      const rect = el.getBoundingClientRect();
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      const size = Math.max(rect.width, rect.height);
      wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px`;
      el.appendChild(wave);
      wave.addEventListener('animationend', () => wave.remove(), { once: true });
    });
  }

  function addRippleAll(selector) {
    document.querySelectorAll(selector).forEach(addRipple);
  }

  /* ---- Clipboard ---- */
  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast('Copied to clipboard', 'success', 2000);
      return true;
    } catch {
      toast('Failed to copy', 'error');
      return false;
    }
  }

  /* ---- Export ---- */
  function exportAsText(data) {
    const lines = [
      '═══════════════════════════════════',
      '        Math Genius Offline        ',
      '         Export Results            ',
      `  Date: ${new Date().toLocaleString()}`,
      '═══════════════════════════════════',
      '',
    ];
    if (Array.isArray(data)) {
      data.forEach((item, i) => {
        lines.push(`[${i + 1}] ${item.expression}`);
        lines.push(`    = ${item.result}`);
        if (item.steps && item.steps.length) {
          lines.push('    Steps:');
          item.steps.forEach(s => lines.push(`      • ${s}`));
        }
        lines.push('');
      });
    } else {
      lines.push(`Expression: ${data.expression}`);
      lines.push(`Result:     ${data.result}`);
      if (data.steps && data.steps.length) {
        lines.push('Steps:');
        data.steps.forEach(s => lines.push(`  • ${s}`));
      }
    }
    lines.push('═══════════════════════════════════');
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `math-genius-export-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Export downloaded', 'success');
  }

  /* ---- Format number with commas ---- */
  function formatNumber(n) {
    const s = String(n);
    if (s.includes('e') || s.includes('i')) return s;
    const [int, dec] = s.split('.');
    const intFormatted = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return dec ? `${intFormatted}.${dec}` : intFormatted;
  }

  /* ---- Format relative time ---- */
  function timeAgo(timestamp) {
    const diff = Date.now() - timestamp;
    const s = Math.floor(diff / 1000);
    if (s < 60) return 'just now';
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    if (d < 7) return `${d}d ago`;
    return new Date(timestamp).toLocaleDateString();
  }

  /* ---- Debounce ---- */
  function debounce(fn, delay) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }

  /* ---- Animate element entrance ---- */
  function animateIn(el, animClass = 'animate-fadeInUp') {
    el.style.opacity = '0';
    requestAnimationFrame(() => {
      el.style.opacity = '';
      el.classList.add(animClass);
      el.addEventListener('animationend', () => el.classList.remove(animClass), { once: true });
    });
  }

  /* ---- Stagger children animations ---- */
  function staggerChildren(parent, baseDelay = 60, animClass = 'animate-fadeInUp') {
    const children = Array.from(parent.children);
    children.forEach((child, i) => {
      child.style.animationDelay = `${i * baseDelay}ms`;
      child.style.opacity = '0';
      requestAnimationFrame(() => {
        child.style.opacity = '';
        child.classList.add(animClass);
        child.addEventListener('animationend', () => {
          child.classList.remove(animClass);
          child.style.animationDelay = '';
        }, { once: true });
      });
    });
  }

  /* ---- Math expression formatter ---- */
  function formatExpression(expr) {
    return expr
      .replace(/\*/g, '×')
      .replace(/\//g, '÷')
      .replace(/\*\*/g, '^')
      .replace(/Math\.PI/g, 'π')
      .replace(/Math\.E/g, 'e');
  }

  /* ---- Keyboard shortcut registry ---- */
  const shortcuts = new Map();
  function registerShortcut(combo, callback, description = '') {
    shortcuts.set(combo.toLowerCase(), { callback, description });
  }
  function handleKeyboard(e) {
    const parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('ctrl');
    if (e.altKey) parts.push('alt');
    if (e.shiftKey) parts.push('shift');
    parts.push(e.key.toLowerCase());
    const combo = parts.join('+');
    const handler = shortcuts.get(combo);
    if (handler) { e.preventDefault(); handler.callback(e); }
  }
  function initKeyboard() {
    document.addEventListener('keydown', handleKeyboard);
  }

  /* ---- Page transition helper ---- */
  function navigateTo(url) {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.2s ease';
    setTimeout(() => { window.location.href = url; }, 200);
  }

  return {
    toast, addRipple, addRippleAll,
    copyToClipboard, exportAsText,
    formatNumber, timeAgo, debounce,
    animateIn, staggerChildren,
    formatExpression, registerShortcut, initKeyboard, navigateTo,
  };
})();
