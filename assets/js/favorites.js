/**
 * favorites.js — Dragon Tools お気に入り/所持状態管理
 * localStorage を使ってユーザーデータを永続化する
 */

'use strict';

const STORAGE_KEYS = {
  favorites: 'dt_favorites',
  owned:     'dt_owned',
};

/* ── 汎用ストレージ操作 ── */
function _read(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}'); }
  catch { return {}; }
}
function _write(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); return true; }
  catch { console.warn('[Dragon Tools] localStorage write failed'); return false; }
}

/* ── お気に入り ── */
function getFavorites()       { return _read(STORAGE_KEYS.favorites); }
function isFavorite(id)       { return !!getFavorites()[id]; }
function setFavorite(id, val) {
  const data = getFavorites();
  if (val) data[id] = true; else delete data[id];
  return _write(STORAGE_KEYS.favorites, data);
}
function toggleFavorite(id) {
  const next = !isFavorite(id);
  setFavorite(id, next);
  return next;
}

/* ── 所持状態 (ゲームチェッカー等) ── */
function getOwned()            { return _read(STORAGE_KEYS.owned); }
function isOwned(id)           { return !!getOwned()[id]; }
function setOwned(id, val) {
  const data = getOwned();
  if (val) data[id] = true; else delete data[id];
  return _write(STORAGE_KEYS.owned, data);
}
function toggleOwned(id) {
  const next = !isOwned(id);
  setOwned(id, next);
  return next;
}
function countOwned(ids) {
  const data = getOwned();
  return ids.filter(id => data[id]).length;
}

/* ── CSV エクスポート ── */
function exportOwnedCSV(games) {
  const owned = getOwned();
  const rows = [
    ['ID', 'タイトル', 'メーカー', '発売日', 'ジャンル', '価格', '所持'],
    ...games.map(g => [
      g.id, g.title, g.maker, g.releaseDate, g.genre, g.price,
      owned[g.id] ? '◯' : '✕',
    ]),
  ];
  const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `dragon-tools-checklist-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);

  if (window.Analytics) Analytics.trackChecklistExport('csv', games.length);
}

window.Favorites = {
  getFavorites, isFavorite, setFavorite, toggleFavorite,
  getOwned, isOwned, setOwned, toggleOwned, countOwned,
  exportOwnedCSV,
};
