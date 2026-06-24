/**
 * Settings Page Script — Math Genius Offline
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const settings = Storage.getSettings();

  /* ---- Helper: set element value safely ---- */
  function set(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = Boolean(val);
    else el.value = val;
  }

  /* ---- Load current settings ---- */
  function loadSettings() {
    const s = Storage.getSettings();

    // Theme buttons
    document.getElementById('themeLight') && document.getElementById('themeLight').classList.toggle('active', s.theme === 'light');
    document.getElementById('themeDark')  && document.getElementById('themeDark').classList.toggle('active', s.theme === 'dark');

    // Font size
    set('fontSizeSlider', s.fontSize);
    const lbl = document.getElementById('fontSizeLabel');
    if (lbl) lbl.textContent = s.fontSize;

    // Other settings
    set('angleMode',   s.angleMode);
    set('notation',    s.notation);
    set('saveHistory', s.saveHistory);
    set('showSteps',   s.showSteps);

    // Storage info
    const usage = Storage.getStorageUsage();
    const storageInfo = document.getElementById('storageInfo');
    if (storageInfo) {
      storageInfo.textContent = `${usage.kb} KB used — ${usage.historyCount} calculations, ${usage.favoritesCount} favorites`;
    }

    // Counts
    const histCount = document.getElementById('histCount');
    const favCount  = document.getElementById('favCount');
    if (histCount) histCount.textContent = `${usage.historyCount} calculations stored`;
    if (favCount)  favCount.textContent  = `${usage.favoritesCount} favorites saved`;
  }

  loadSettings();

  /* ---- Theme buttons ---- */
  document.getElementById('themeLight') && document.getElementById('themeLight').addEventListener('click', () => {
    App.applyTheme('light');
    loadSettings();
  });
  document.getElementById('themeDark') && document.getElementById('themeDark').addEventListener('click', () => {
    App.applyTheme('dark');
    loadSettings();
  });

  /* ---- Font size slider ---- */
  const fontSlider = document.getElementById('fontSizeSlider');
  if (fontSlider) {
    fontSlider.addEventListener('input', () => {
      const size = parseInt(fontSlider.value);
      App.applyFontSize(size);
      Storage.saveSetting('fontSize', size);
      const lbl = document.getElementById('fontSizeLabel');
      if (lbl) lbl.textContent = size;
    });
  }

  /* ---- Angle mode ---- */
  document.getElementById('angleMode') && document.getElementById('angleMode').addEventListener('change', function() {
    Storage.saveSetting('angleMode', this.value);
    Solver.setAngleMode(this.value);
    Utils.toast('Angle mode set to ' + this.value, 'success', 1500);
  });

  /* ---- Notation ---- */
  document.getElementById('notation') && document.getElementById('notation').addEventListener('change', function() {
    Storage.saveSetting('notation', this.value);
    Utils.toast('Notation updated', 'success', 1500);
  });

  /* ---- Save History toggle ---- */
  document.getElementById('saveHistory') && document.getElementById('saveHistory').addEventListener('change', function() {
    Storage.saveSetting('saveHistory', this.checked);
    Utils.toast(this.checked ? 'History saving enabled' : 'History saving disabled', 'info', 1800);
  });

  /* ---- Show Steps toggle ---- */
  document.getElementById('showSteps') && document.getElementById('showSteps').addEventListener('change', function() {
    Storage.saveSetting('showSteps', this.checked);
    Utils.toast(this.checked ? 'Steps enabled' : 'Steps disabled', 'info', 1800);
  });

  /* ---- Export all data ---- */
  document.getElementById('exportDataBtn') && document.getElementById('exportDataBtn').addEventListener('click', () => {
    const data = Storage.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `math-genius-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    Utils.toast('Data exported as JSON', 'success');
  });

  /* ---- Clear history ---- */
  document.getElementById('clearHistBtn') && document.getElementById('clearHistBtn').addEventListener('click', () => {
    const count = Storage.getHistory().length;
    if (!count) { Utils.toast('History is already empty', 'info'); return; }
    if (!confirm(`Delete all ${count} history entries? This cannot be undone.`)) return;
    Storage.clearHistory();
    loadSettings();
    Utils.toast('History cleared', 'info');
  });

  /* ---- Clear favorites ---- */
  document.getElementById('clearFavBtn') && document.getElementById('clearFavBtn').addEventListener('click', () => {
    const count = Storage.getFavorites().length;
    if (!count) { Utils.toast('Favorites is already empty', 'info'); return; }
    if (!confirm(`Remove all ${count} favorites?`)) return;
    Storage.clearFavorites();
    loadSettings();
    Utils.toast('Favorites cleared', 'info');
  });

  /* ---- Reset settings ---- */
  document.getElementById('resetSettingsBtn') && document.getElementById('resetSettingsBtn').addEventListener('click', () => {
    if (!confirm('Reset all settings to defaults?')) return;
    const defaults = Storage.resetSettings();
    App.applyTheme(defaults.theme);
    App.applyFontSize(defaults.fontSize);
    Solver.setAngleMode(defaults.angleMode);
    loadSettings();
    Utils.toast('Settings reset to defaults', 'success');
  });

  Utils.addRippleAll('.btn');
});
