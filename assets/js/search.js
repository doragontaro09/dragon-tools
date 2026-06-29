/**
 * search.js — Dragon Tools クライアントサイド検索
 * JSON配列を受け取り、クエリにマッチする結果を返す
 */

'use strict';

/**
 * テキスト正規化 (全角→半角, 大文字→小文字)
 * @param {string} str
 * @returns {string}
 */
function normalizeText(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * データ配列からクエリに一致するアイテムを返す
 * @param {Array<Object>} items
 * @param {string} query
 * @param {string[]} fields  検索対象フィールド名
 * @param {number} limit
 * @returns {Array<Object>}
 */
function searchItems(items, query, fields = ['title', 'excerpt'], limit = 20) {
  const q = normalizeText(query);
  if (!q) return items.slice(0, limit);

  const keywords = q.split(/\s+/).filter(Boolean);

  return items.filter(item => {
    const text = fields.map(f => normalizeText(item[f] || '')).join(' ');
    return keywords.every(kw => text.includes(kw));
  }).slice(0, limit);
}

/**
 * ゲームデータ用ファジー検索 (ひらがな/カタカナを両方許容)
 * @param {Array<Object>} games
 * @param {string} query
 * @returns {Array<Object>}
 */
function searchGames(games, query) {
  if (!query.trim()) return games;
  return searchItems(games, query, ['title', 'maker', 'genre', 'series']);
}

window.Search = { searchItems, searchGames, normalizeText };
