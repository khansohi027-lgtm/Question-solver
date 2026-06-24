/**
 * Favorites Page Script — Math Genius Offline
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const favsList     = document.getElementById('favsList');
  const favSearch    = document.getElementById('favSearch');
  const favCount     = document.getElementById('favCount');
  const clearFavsBtn = document.getElementById('clearFavsBtn');
  const exportFavsBtn = document.getElementById('exportFavsBtn');

  const TYPE_ICONS = {
    arithmetic:'🔢', calculator:'🔢', algebra:'🔡', geometry:'📐',
    trigonometry:'📊', statistics:'📈', matrix:'🔲', fraction:'½',
    percentage:'%', converter:'🔄', general:'🧮',
  };

  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function render() {
    const all   = Storage.getFavorites();
    const query = (favSearch ? favSearch.value : '').toLowerCase();

    if (favCount) favCount.textContent = `${all.length} saved`;

    const filtered = all.filter(item => {
      return !query || item.expression.toLowerCase().includes(query) || String(item.result).toLowerCase().includes(query);
    });

    if (!filtered.length) {
      favsList.innerHTML = `<div class="empty-state">
        <div class="empty-icon">⭐</div>
        <div class="empty-title">${query ? 'No matches found' : 'No favorites yet'}</div>
        <div class="empty-desc">${query ? 'Try a different term' : 'Star a calculation from History or Home to save it here'}</div>
      </div>`;
      return;
    }

    favsList.innerHTML = filtered.map(item => {
      const icon = TYPE_ICONS[item.type] || '🧮';
      return `
        <div class="history-item" data-id="${item.id}">
          <div class="history-icon">${icon}</div>
          <div class="history-content">
            ${item.label ? `<div class="text-muted" style="font-size:0.72rem;margin-bottom:2px;">📌 ${escapeHtml(item.label)}</div>` : ''}
            <div class="history-expr">${escapeHtml(item.expression)}</div>
            <div class="history-result">= ${Utils.formatNumber(item.result)}</div>
          </div>
          <div class="history-time">${Utils.timeAgo(item.timestamp)}</div>
          <div class="history-actions">
            <button class="history-btn" data-action="label" title="Add label">🏷</button>
            <button class="history-btn" data-action="copy"  title="Copy result">📋</button>
            <button class="history-btn" data-action="export" title="Export">📤</button>
            <button class="history-btn delete" data-action="remove" title="Remove">🗑</button>
          </div>
        </div>`;
    }).join('');

    // Bind events
    favsList.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.history-btn')) return;
        const id   = el.dataset.id;
        const item = Storage.getFavorites().find(f => f.id === id);
        if (!item) return;
        showDetailModal(item);
      });
    });

    favsList.querySelectorAll('[data-action="copy"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        const item = Storage.getFavorites().find(f => f.id === id);
        if (item) Utils.copyToClipboard(item.result);
      });
    });

    favsList.querySelectorAll('[data-action="export"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        const item = Storage.getFavorites().find(f => f.id === id);
        if (item) Utils.exportAsText(item);
      });
    });

    favsList.querySelectorAll('[data-action="remove"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        Storage.removeFavorite(id);
        render();
        Utils.toast('Removed from favorites', 'info');
      });
    });

    favsList.querySelectorAll('[data-action="label"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.closest('.history-item').dataset.id;
        const item = Storage.getFavorites().find(f => f.id === id);
        if (!item) return;
        const label = prompt('Add a label for this favorite:', item.label || '');
        if (label === null) return;
        const favs = Storage.getFavorites().map(f => f.id === id ? { ...f, label } : f);
        localStorage.setItem('mg_favorites', JSON.stringify(favs));
        render();
        Utils.toast('Label saved', 'success');
      });
    });

    Utils.staggerChildren(favsList, 50);
  }

  /* ---- Detail Modal ---- */
  function showDetailModal(item) {
    const existing = document.getElementById('favModal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'favModal';
    modal.style.cssText = `position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,0.5);backdrop-filter:blur(6px);`;
    const stepsHtml = item.steps && item.steps.length
      ? item.steps.map((s,i) => `<div class="step-item"><div class="step-num">${i+1}</div><div class="step-text">${escapeHtml(s)}</div></div>`).join('')
      : '<p class="text-muted text-sm">No steps available</p>';
    modal.innerHTML = `
      <div class="glass-card animate-scaleIn" style="max-width:520px;width:100%;padding:28px;position:relative;max-height:80vh;overflow-y:auto;">
        <button id="closeFavModal" style="position:absolute;top:14px;right:14px;background:none;border:none;font-size:20px;cursor:pointer;color:var(--text-muted);">✕</button>
        <h3 class="section-title mb-16">⭐ Favorite Detail</h3>
        ${item.label ? `<div class="badge badge-warning mb-12">📌 ${escapeHtml(item.label)}</div>` : ''}
        <div class="result-expression" style="font-size:1rem;margin-bottom:8px;">${escapeHtml(item.expression)}</div>
        <div class="result-value" style="font-size:1.8rem;">${Utils.formatNumber(item.result)}</div>
        <div class="divider"></div>
        <div class="steps-title">📝 Steps</div>
        ${stepsHtml}
        <div class="flex gap-8 mt-16" style="flex-wrap:wrap;">
          <button class="btn btn-secondary" id="favModalCopy">📋 Copy</button>
          <button class="btn btn-secondary" id="favModalExport">📤 Export</button>
          <button class="btn btn-danger"    id="favModalRemove">🗑 Remove</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#closeFavModal').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#favModalCopy').addEventListener('click', () => Utils.copyToClipboard(item.result));
    modal.querySelector('#favModalExport').addEventListener('click', () => Utils.exportAsText(item));
    modal.querySelector('#favModalRemove').addEventListener('click', () => {
      Storage.removeFavorite(item.id);
      modal.remove();
      render();
      Utils.toast('Removed', 'info');
    });
  }

  /* ---- Header actions ---- */
  clearFavsBtn && clearFavsBtn.addEventListener('click', () => {
    if (!confirm(`Remove all ${Storage.getFavorites().length} favorites?`)) return;
    Storage.clearFavorites();
    render();
    Utils.toast('Favorites cleared', 'info');
  });

  exportFavsBtn && exportFavsBtn.addEventListener('click', () => {
    const favs = Storage.getFavorites();
    if (!favs.length) { Utils.toast('Nothing to export', 'warning'); return; }
    Utils.exportAsText(favs);
  });

  favSearch && favSearch.addEventListener('input', Utils.debounce(render, 250));

  /* ---- Init ---- */
  render();
  Utils.addRippleAll('.btn');
});
