/**
 * History Page Script — Math Genius Offline
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const historyList  = document.getElementById('historyList');
  const searchInput  = document.getElementById('searchInput');
  const filterType   = document.getElementById('filterType');
  const clearAllBtn  = document.getElementById('clearAllBtn');
  const exportAllBtn = document.getElementById('exportAllBtn');
  const statTotal    = document.getElementById('statTotal');
  const statToday    = document.getElementById('statToday');
  const statTypes    = document.getElementById('statTypes');

  const TYPE_ICONS = {
    arithmetic:'🔢', calculator:'🔢', algebra:'🔡', geometry:'📐',
    trigonometry:'📊', statistics:'📈', matrix:'🔲', fraction:'½',
    percentage:'%', converter:'🔄', general:'🧮',
  };

  function renderStats(history) {
    const today = new Date(); today.setHours(0,0,0,0);
    const todayCount = history.filter(h => h.timestamp >= today.getTime()).length;
    const types = [...new Set(history.map(h => h.type).filter(Boolean))];
    if (statTotal) statTotal.textContent = history.length;
    if (statToday) statToday.textContent = todayCount;
    if (statTypes) statTypes.textContent = types.length ? types.slice(0,3).join(', ') + (types.length > 3 ? '…' : '') : '—';
  }

  function render() {
    const all     = Storage.getHistory();
    const query   = (searchInput ? searchInput.value : '').toLowerCase();
    const typeF   = filterType ? filterType.value : 'all';

    renderStats(all);

    const filtered = all.filter(item => {
      const matchType  = typeF === 'all' || item.type === typeF;
      const matchQuery = !query || item.expression.toLowerCase().includes(query) || String(item.result).toLowerCase().includes(query);
      return matchType && matchQuery;
    });

    if (!filtered.length) {
      historyList.innerHTML = `<div class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-title">${query ? 'No results found' : 'No history yet'}</div>
        <div class="empty-desc">${query ? 'Try a different search term' : 'Start solving math problems'}</div>
      </div>`;
      return;
    }

    historyList.innerHTML = filtered.map(item => {
      const icon = TYPE_ICONS[item.type] || '🧮';
      const isFav = Storage.isFavorite(item.expression, String(item.result));
      return `
        <div class="history-item" data-id="${item.id}">
          <div class="history-icon">${icon}</div>
          <div class="history-content">
            <div class="history-expr">${escapeHtml(item.expression)}</div>
            <div class="history-result">= ${Utils.formatNumber(item.result)}</div>
            ${item.type ? `<span class="badge badge-primary" style="margin-top:4px;">${item.type}</span>` : ''}
          </div>
          <div class="history-time">${Utils.timeAgo(item.timestamp)}</div>
          <div class="history-actions">
            <button class="history-btn" data-action="copy"   title="Copy result">📋</button>
            <button class="history-btn ${isFav ? 'fav-active' : ''}" data-action="fav" title="Favorite">${isFav ? '★' : '⭐'}</button>
            <button class="history-btn delete" data-action="delete" title="Delete">🗑</button>
          </div>
        </div>`;
    }).join('');

    // Events
    historyList.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.history-btn')) return;
        const id   = el.dataset.id;
        const item = Storage.getHistory().find(h => h.id === id);
        if (!item) return;
        // Show steps modal
        showDetailModal(item);
      });
    });

    historyList.querySelectorAll('[data-action="copy"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        const item = Storage.getHistory().find(h => h.id === id);
        if (item) Utils.copyToClipboard(item.result);
      });
    });

    historyList.querySelectorAll('[data-action="fav"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        const item = Storage.getHistory().find(h => h.id === id);
        if (!item) return;
        if (btn.classList.contains('fav-active')) {
          const favs = Storage.getFavorites().find(f => f.expression === item.expression);
          if (favs) Storage.removeFavorite(favs.id);
          btn.textContent = '⭐'; btn.classList.remove('fav-active');
          Utils.toast('Removed from favorites', 'info');
        } else {
          Storage.addFavorite(item);
          btn.textContent = '★'; btn.classList.add('fav-active');
          Utils.toast('Saved to favorites', 'success');
        }
      });
    });

    historyList.querySelectorAll('[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        Storage.deleteHistory(id);
        render();
        Utils.toast('Deleted', 'info', 1500);
      });
    });

    Utils.staggerChildren(historyList, 40);
  }

  function escapeHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  /* ---- Detail Modal ---- */
  function showDetailModal(item) {
    const existing = document.getElementById('detailModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'detailModal';
    modal.style.cssText = `position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,0.5);backdrop-filter:blur(6px);`;

    const stepsHtml = item.steps && item.steps.length
      ? item.steps.map((s,i) => `<div class="step-item"><div class="step-num">${i+1}</div><div class="step-text">${escapeHtml(s)}</div></div>`).join('')
      : '<p class="text-muted text-sm">No steps available</p>';

    modal.innerHTML = `
      <div class="glass-card animate-scaleIn" style="max-width:520px;width:100%;padding:28px;position:relative;max-height:80vh;overflow-y:auto;">
        <button id="closeModal" style="position:absolute;top:14px;right:14px;background:none;border:none;font-size:20px;cursor:pointer;color:var(--text-muted);">✕</button>
        <h3 class="section-title mb-16">Calculation Detail</h3>
        <div class="result-expression" style="font-size:1rem;margin-bottom:8px;">${escapeHtml(item.expression)}</div>
        <div class="result-value" style="font-size:1.8rem;">${Utils.formatNumber(item.result)}</div>
        <div class="divider"></div>
        <div class="steps-title">📝 Steps</div>
        ${stepsHtml}
        <div class="flex gap-8 mt-16" style="flex-wrap:wrap;">
          <button class="btn btn-secondary" id="modalCopy">📋 Copy Result</button>
          <button class="btn btn-secondary" id="modalFav">⭐ Add Favorite</button>
          <button class="btn btn-secondary" id="modalExport">📤 Export</button>
        </div>
      </div>`;

    document.body.appendChild(modal);
    modal.querySelector('#closeModal').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#modalCopy').addEventListener('click', () => Utils.copyToClipboard(item.result));
    modal.querySelector('#modalFav').addEventListener('click', () => {
      Storage.addFavorite(item);
      Utils.toast('Saved to favorites', 'success');
    });
    modal.querySelector('#modalExport').addEventListener('click', () => Utils.exportAsText(item));
  }

  /* ---- Header actions ---- */
  clearAllBtn && clearAllBtn.addEventListener('click', () => {
    if (!confirm(`Delete all ${Storage.getHistory().length} history entries? This cannot be undone.`)) return;
    Storage.clearHistory();
    render();
    Utils.toast('History cleared', 'info');
  });

  exportAllBtn && exportAllBtn.addEventListener('click', () => {
    const history = Storage.getHistory();
    if (!history.length) { Utils.toast('Nothing to export', 'warning'); return; }
    Utils.exportAsText(history);
  });

  /* ---- Search & filter ---- */
  searchInput && searchInput.addEventListener('input', Utils.debounce(render, 250));
  filterType  && filterType.addEventListener('change', render);

  /* ---- Init ---- */
  render();
  Utils.addRippleAll('.btn');
});
