/**
 * Calculator Page Script — Math Genius Offline
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // Init calculator module
  Calculator.init('#calcContainer');

  // Load history
  function loadCalcHistory() {
    const histList = document.getElementById('calcHistList');
    if (!histList) return;
    const history = Storage.getHistory()
      .filter(h => h.type === 'calculator')
      .slice(0, 20);

    if (!history.length) {
      histList.innerHTML = `<div class="empty-state" style="padding:30px 0">
        <div class="empty-icon" style="font-size:40px">📭</div>
        <div class="empty-title">No history yet</div>
      </div>`;
      return;
    }

    histList.innerHTML = history.map(item => `
      <div class="history-item" data-expr="${encodeURIComponent(item.expression)}" data-result="${encodeURIComponent(item.result)}">
        <div class="history-icon">🔢</div>
        <div class="history-content">
          <div class="history-expr">${item.expression}</div>
          <div class="history-result">= ${Utils.formatNumber(item.result)}</div>
        </div>
        <div class="history-time">${Utils.timeAgo(item.timestamp)}</div>
        <div class="history-actions">
          <button class="history-btn" data-action="reuse"  title="Reuse">↩</button>
          <button class="history-btn" data-action="copy"   title="Copy">📋</button>
          <button class="history-btn" data-action="fav"    title="Favorite">⭐</button>
          <button class="history-btn delete" data-id="${item.id}" title="Delete">🗑</button>
        </div>
      </div>
    `).join('');

    histList.querySelectorAll('[data-action="reuse"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const expr = decodeURIComponent(btn.closest('.history-item').dataset.expr);
        Calculator.clear();
        expr.split('').forEach(c => Calculator.appendValue(c));
      });
    });

    histList.querySelectorAll('[data-action="copy"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        Utils.copyToClipboard(decodeURIComponent(btn.closest('.history-item').dataset.result));
      });
    });

    histList.querySelectorAll('[data-action="fav"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const item = btn.closest('.history-item');
        Storage.addFavorite({
          expression: decodeURIComponent(item.dataset.expr),
          result: decodeURIComponent(item.dataset.result),
        });
        btn.textContent = '★';
        Utils.toast('Saved to favorites', 'success');
      });
    });

    histList.querySelectorAll('.history-btn.delete').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        Storage.deleteHistory(btn.dataset.id);
        loadCalcHistory();
        Utils.toast('Deleted', 'info', 1500);
      });
    });

    Utils.staggerChildren(histList, 50);
  }

  // Clear history buttons
  ['clearHistCalcBtn', 'clearHistCalcBtn2'].forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', () => {
      if (!confirm('Clear calculator history?')) return;
      Storage.getHistory().filter(h => h.type === 'calculator').forEach(h => Storage.deleteHistory(h.id));
      loadCalcHistory();
      Utils.toast('History cleared', 'info');
    });
  });

  // Re-load history after each calculation
  const calcContainer = document.getElementById('calcContainer');
  if (calcContainer) {
    const equalsBtn = calcContainer.querySelector('[data-action="equals"]');
    if (equalsBtn) equalsBtn.addEventListener('click', () => setTimeout(loadCalcHistory, 150));
    document.addEventListener('keydown', e => {
      if (e.key === 'Enter') setTimeout(loadCalcHistory, 150);
    });
  }

  loadCalcHistory();
  Utils.addRippleAll('.calc-btn');
  Utils.addRippleAll('.btn');
});
