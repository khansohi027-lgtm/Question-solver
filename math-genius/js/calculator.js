/**
 * Calculator Module — Math Genius Offline
 * Full scientific calculator with keyboard support.
 */

const Calculator = (() => {
  'use strict';

  let expression  = '';
  let displayExpr = '';
  let justEvaled  = false;
  let memory      = 0;
  let angleMode   = 'deg';
  let container   = null;

  const MAX_DISPLAY_LEN = 40;

  /* ---- Getters ---- */
  function getExpression()  { return expression; }
  function getDisplayExpr() { return displayExpr; }

  /* ---- Display update ---- */
  function _updateDisplay() {
    if (!container) return;
    const exprEl  = container.querySelector('.calc-expression');
    const resultEl = container.querySelector('.calc-result');
    if (!exprEl || !resultEl) return;

    exprEl.textContent  = displayExpr || '';
    resultEl.classList.remove('error');

    if (expression === '') {
      resultEl.textContent = '0';
      return;
    }

    // Show live preview
    try {
      const res = Solver.evaluate(expression);
      if (res.ok && expression !== String(res.raw)) {
        resultEl.textContent = Utils.formatNumber(res.result);
        resultEl.classList.remove('error');
      } else {
        resultEl.textContent = expression.slice(-MAX_DISPLAY_LEN);
      }
    } catch {
      resultEl.textContent = expression.slice(-MAX_DISPLAY_LEN);
    }
  }

  /* ---- Core actions ---- */
  function appendValue(val) {
    if (justEvaled && /[\d.]/.test(val)) {
      expression = ''; displayExpr = ''; justEvaled = false;
    }
    if (justEvaled && /[+\-*\/^]/.test(val)) {
      justEvaled = false; // continue with result
    }
    justEvaled = false;

    // Display-friendly symbols
    const displayMap = { '*': '×', '/': '÷', '**': '^', 'Math.PI': 'π', 'Math.E': 'e' };
    expression  += val;
    displayExpr += displayMap[val] || val;
    _updateDisplay();
  }

  function appendFn(fn, displayName) {
    if (justEvaled) { expression = ''; displayExpr = ''; justEvaled = false; }
    expression  += fn + '(';
    displayExpr += (displayName || fn) + '(';
    _updateDisplay();
  }

  function calculate() {
    if (!expression) return;
    const res = Solver.evaluate(expression);
    const exprEl   = container && container.querySelector('.calc-expression');
    const resultEl = container && container.querySelector('.calc-result');

    if (res.ok) {
      if (exprEl)   exprEl.textContent = displayExpr + ' =';
      if (resultEl) {
        resultEl.textContent = Utils.formatNumber(res.result);
        resultEl.classList.remove('error');
        resultEl.classList.add('animate');
        setTimeout(() => resultEl && resultEl.classList.remove('animate'), 300);
      }
      // Save to history
      const settings = Storage.getSettings();
      if (settings.saveHistory) {
        Storage.addHistory({ expression: displayExpr, result: res.result, steps: res.steps, type: 'calculator' });
      }
      justEvaled  = true;
      expression  = res.result;
      displayExpr = res.result;
    } else {
      if (resultEl) {
        resultEl.textContent = res.error || 'Error';
        resultEl.classList.add('error');
      }
    }
  }

  function clear() {
    expression = ''; displayExpr = ''; justEvaled = false;
    _updateDisplay();
  }

  function clearEntry() {
    // Remove last token
    expression  = expression.slice(0, -1);
    displayExpr = displayExpr.slice(0, -1);
    _updateDisplay();
  }

  function backspace() {
    if (justEvaled) { clear(); return; }
    expression  = expression.slice(0, -1);
    displayExpr = displayExpr.slice(0, -1);
    _updateDisplay();
  }

  function toggleSign() {
    if (!expression) return;
    if (expression.startsWith('-')) {
      expression  = expression.slice(1);
      displayExpr = displayExpr.slice(1);
    } else {
      expression  = '-' + expression;
      displayExpr = '-' + displayExpr;
    }
    _updateDisplay();
  }

  function percentage() {
    if (!expression) return;
    try {
      const res = Solver.evaluate(expression);
      if (res.ok) {
        const pct = _format(res.raw / 100);
        expression  = pct;
        displayExpr = pct;
        _updateDisplay();
      }
    } catch {/* ignore */}
  }

  function squareRoot() { appendFn('sqrt', '√'); }
  function square()     { appendValue('**2'); }
  function reciprocal() {
    if (!expression) return;
    expression  = `1/(${expression})`;
    displayExpr = `1/(${displayExpr})`;
    _updateDisplay();
  }

  // Memory
  function memoryClear()  { memory = 0; Utils.toast('Memory cleared', 'info', 1500); }
  function memoryRecall() { if (memory !== 0) appendValue(String(memory)); }
  function memoryStore()  {
    try {
      const res = Solver.evaluate(expression);
      if (res.ok) { memory = res.raw; Utils.toast('Stored to memory: ' + res.result, 'success', 1500); }
    } catch {/* ignore */}
  }
  function memoryAdd() {
    try {
      const res = Solver.evaluate(expression);
      if (res.ok) { memory += res.raw; Utils.toast('Memory: ' + memory, 'info', 1500); }
    } catch {/* ignore */}
  }

  function _format(n) { return Solver._format(n); }

  /* ---- Keyboard support ---- */
  function _handleKey(e) {
    if (!container) return;
    // Don't intercept when typing in inputs outside the calculator
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key;
    if (/^\d$/.test(k))               { appendValue(k); return; }
    if (k === '.')                     { appendValue('.'); return; }
    if (k === '+')                     { appendValue('+'); return; }
    if (k === '-')                     { appendValue('-'); return; }
    if (k === '*')                     { appendValue('*'); return; }
    if (k === '/')                     { e.preventDefault(); appendValue('/'); return; }
    if (k === '^')                     { appendValue('**'); return; }
    if (k === '(' || k === ')')        { appendValue(k); return; }
    if (k === 'Enter' || k === '=')    { calculate(); return; }
    if (k === 'Backspace')             { backspace(); return; }
    if (k === 'Escape')                { clear(); return; }
    if (k === '%')                     { percentage(); return; }
  }

  /* ---- Init ---- */
  function init(containerSelector) {
    container = document.querySelector(containerSelector);
    if (!container) return;

    container.querySelectorAll('.calc-btn').forEach(btn => {
      Utils.addRipple(btn);
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const value  = btn.dataset.value;
        const fn     = btn.dataset.fn;

        if (action)    _handleAction(action);
        else if (fn)   appendFn(fn, btn.textContent.trim());
        else if (value !== undefined) appendValue(value);
      });
    });

    // Mode chips
    container.querySelectorAll('.mode-chip[data-mode]').forEach(chip => {
      chip.addEventListener('click', () => {
        container.querySelectorAll('.mode-chip[data-mode]').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        angleMode = chip.dataset.mode;
        Solver.setAngleMode(angleMode);
      });
    });

    document.addEventListener('keydown', _handleKey);
    _updateDisplay();
  }

  function _handleAction(action) {
    switch (action) {
      case 'clear':      clear();      break;
      case 'clearEntry': clearEntry(); break;
      case 'backspace':  backspace();  break;
      case 'equals':     calculate();  break;
      case 'toggleSign': toggleSign(); break;
      case 'percent':    percentage(); break;
      case 'sqrt':       squareRoot(); break;
      case 'square':     square();     break;
      case 'reciprocal': reciprocal(); break;
      case 'mc':         memoryClear();  break;
      case 'mr':         memoryRecall(); break;
      case 'ms':         memoryStore();  break;
      case 'madd':       memoryAdd();   break;
    }
  }

  function destroy() {
    document.removeEventListener('keydown', _handleKey);
    container = null;
  }

  return { init, destroy, clear, calculate, appendValue, appendFn, getExpression, getDisplayExpr };
})();
