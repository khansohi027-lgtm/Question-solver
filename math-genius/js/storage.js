/**
 * Storage Module — Math Genius Offline
 * Handles all localStorage operations for history, favorites, and settings.
 */

const Storage = (() => {
  const KEYS = {
    HISTORY:   'mg_history',
    FAVORITES: 'mg_favorites',
    SETTINGS:  'mg_settings',
  };

  const MAX_HISTORY = 200;

  /** Default application settings */
  const DEFAULT_SETTINGS = {
    theme:        'light',
    fontSize:     16,
    angleMode:    'deg',   // deg | rad | grad
    notation:     'auto',  // auto | fixed | sci
    precision:    10,
    showSteps:    true,
    saveHistory:  true,
  };

  // ---- Internal helpers ----
  function _read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function _write(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('Storage write failed:', e);
      return false;
    }
  }

  // ---- History ----
  function getHistory() {
    return _read(KEYS.HISTORY) || [];
  }

  function addHistory(entry) {
    const history = getHistory();
    const item = {
      id:         Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      expression: entry.expression,
      result:     entry.result,
      steps:      entry.steps || [],
      type:       entry.type || 'general',
      timestamp:  Date.now(),
    };
    history.unshift(item);
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
    _write(KEYS.HISTORY, history);
    return item;
  }

  function deleteHistory(id) {
    const history = getHistory().filter(h => h.id !== id);
    _write(KEYS.HISTORY, history);
  }

  function clearHistory() {
    _write(KEYS.HISTORY, []);
  }

  function updateHistory(id, updates) {
    const history = getHistory().map(h => h.id === id ? { ...h, ...updates } : h);
    _write(KEYS.HISTORY, history);
  }

  // ---- Favorites ----
  function getFavorites() {
    return _read(KEYS.FAVORITES) || [];
  }

  function addFavorite(entry) {
    const favs = getFavorites();
    // Avoid exact duplicates
    if (favs.some(f => f.expression === entry.expression && f.result === entry.result)) return null;
    const item = {
      id:         Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      expression: entry.expression,
      result:     entry.result,
      steps:      entry.steps || [],
      type:       entry.type || 'general',
      label:      entry.label || '',
      timestamp:  Date.now(),
    };
    favs.unshift(item);
    _write(KEYS.FAVORITES, favs);
    return item;
  }

  function removeFavorite(id) {
    const favs = getFavorites().filter(f => f.id !== id);
    _write(KEYS.FAVORITES, favs);
  }

  function clearFavorites() {
    _write(KEYS.FAVORITES, []);
  }

  function isFavorite(expression, result) {
    return getFavorites().some(f => f.expression === expression && f.result === result);
  }

  // ---- Settings ----
  function getSettings() {
    const saved = _read(KEYS.SETTINGS) || {};
    return { ...DEFAULT_SETTINGS, ...saved };
  }

  function saveSetting(key, value) {
    const settings = getSettings();
    settings[key] = value;
    _write(KEYS.SETTINGS, settings);
  }

  function resetSettings() {
    _write(KEYS.SETTINGS, { ...DEFAULT_SETTINGS });
    return { ...DEFAULT_SETTINGS };
  }

  // ---- Export ----
  function exportData() {
    return {
      history:   getHistory(),
      favorites: getFavorites(),
      settings:  getSettings(),
      exported:  new Date().toISOString(),
      version:   '1.0',
    };
  }

  function getStorageUsage() {
    let total = 0;
    for (const key of Object.values(KEYS)) {
      const val = localStorage.getItem(key);
      if (val) total += val.length;
    }
    return {
      bytes: total * 2, // UTF-16
      kb: ((total * 2) / 1024).toFixed(1),
      historyCount:   getHistory().length,
      favoritesCount: getFavorites().length,
    };
  }

  return {
    getHistory, addHistory, deleteHistory, clearHistory, updateHistory,
    getFavorites, addFavorite, removeFavorite, clearFavorites, isFavorite,
    getSettings, saveSetting, resetSettings,
    exportData, getStorageUsage,
  };
})();
