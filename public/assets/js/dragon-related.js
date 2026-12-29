/**
 * dragon-related.js — Sprint12 Priority 5
 * 関連記事・関連ゲーム 自動スコアリング強化版
 * カテゴリ: 同メーカー / 同ジャンル / 同シリーズ / 似たゲーム / 人気記事 / 比較記事
 * 最低5件保証
 */

window.DragonRelated = (function () {
  'use strict';

  // ── テキスト正規化ユーティリティ ────────────────────────────────
  function normalize(s) {
    return (s || '').toLowerCase()
      .replace(/[ァ-ン]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s　・\-_]/g, '');
  }

  // ── 記事スコアリング ─────────────────────────────────────────────
  /**
   * @param {Object} article - 記事エントリ
   * @param {Object} game - ゲームデータ
   * @param {string[]} seriesWords - シリーズ関連キーワード
   * @returns {number} score
   */
  function scoreArticle(article, game, seriesWords = []) {
    const articleText = normalize(
      (article.title || '') + ' ' +
      (article.slug  || '') + ' ' +
      (article.tags  || []).join(' ') +
      (article.description || '')
    );

    const makerNorm  = normalize(game.maker  || '');
    const genreNorm  = normalize(game.genre  || '');
    const titleNorm  = normalize(game.title  || game.title_ja || '');

    let s = 0;

    // タイトル完全一致
    if (titleNorm.length > 1 && articleText.includes(titleNorm)) s += 60;

    // シリーズキーワード
    seriesWords.forEach(w => {
      if (normalize(w).length > 1 && articleText.includes(normalize(w))) s += 30;
    });

    // 比較記事（Priority 9 対応）
    if (article.slug && article.slug.includes('-vs-')) {
      if (articleText.includes(titleNorm) || seriesWords.some(w => articleText.includes(normalize(w)))) {
        s += 50;
      }
    }

    // 同メーカー
    if (makerNorm.length > 1 && articleText.includes(makerNorm)) s += 25;

    // 同ジャンル（先頭3文字でマッチ）
    if (genreNorm.length >= 2 && articleText.includes(genreNorm.substring(0, 3))) s += 15;

    // popular フラグ
    if (article.popular) s += 8;

    return s;
  }

  // ── ゲームスコアリング ───────────────────────────────────────────
  function scoreGame(candidate, base, sfcExt = {}) {
    if ((candidate.slug || candidate.id) === (base.slug || base.id)) return -1;
    let s = 0;
    if (candidate.maker === base.maker && base.maker) s += 40;
    if (candidate.genre === base.genre && base.genre) s += 30;
    if ((candidate.year || candidate.release_year) === (base.year || base.release_year)) s += 10;
    // relatedGames フィールドで明示的に指定されているか
    if ((base.relatedGames || []).includes(candidate.slug || candidate.id)) s += 100;
    return s;
  }

  // ── 記事リスト取得（カテゴリ別・重複排除） ───────────────────────
  /**
   * @param {Object} game
   * @param {Object[]} articles
   * @param {Object} options
   * @returns {Object[]} scored articles [{article, score, category}]
   */
  function getRelatedArticles(game, articles, options = {}) {
    const { maxTotal = 10, minTotal = 5 } = options;
    const published = articles.filter(a => a.status === 'published');

    // シリーズキーワード抽出（タイトルの主要語）
    const titleWords = (game.title || game.title_ja || '')
      .split(/[\s　・ー\-]+/)
      .filter(w => w.length > 1);

    // スコア計算
    const scored = published.map(a => ({
      article: a,
      score: scoreArticle(a, game, titleWords),
    })).filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score);

    // カテゴリ付与
    const seen = new Set();
    const result = [];

    // 1. 比較記事を優先
    scored.filter(x => x.article.slug && x.article.slug.includes('-vs-'))
      .slice(0, 3).forEach(x => {
        seen.add(x.article.slug);
        result.push({ ...x, category: '比較記事' });
      });

    // 2. タイトル直接関連
    scored.filter(x => !seen.has(x.article.slug) && x.score >= 50)
      .slice(0, 3).forEach(x => {
        seen.add(x.article.slug);
        result.push({ ...x, category: '関連シリーズ' });
      });

    // 3. 同メーカー
    const makerNorm = normalize(game.maker || '');
    published.filter(a => !seen.has(a.slug) &&
      makerNorm.length > 1 &&
      normalize((a.title || '') + (a.tags||[]).join('')).includes(makerNorm))
      .slice(0, 2).forEach(a => {
        seen.add(a.slug);
        result.push({ article: a, score: 25, category: '同メーカー' });
      });

    // 4. 同ジャンル
    const genreNorm = normalize(game.genre || '');
    published.filter(a => !seen.has(a.slug) &&
      genreNorm.length >= 2 &&
      normalize((a.title || '') + (a.tags||[]).join('')).includes(genreNorm.substring(0, 3)))
      .slice(0, 2).forEach(a => {
        seen.add(a.slug);
        result.push({ article: a, score: 15, category: '同ジャンル' });
      });

    // 5. 人気記事で補完（5件未満の場合）
    if (result.length < minTotal) {
      published.filter(a => a.popular && !seen.has(a.slug))
        .slice(0, minTotal - result.length)
        .forEach(a => {
          seen.add(a.slug);
          result.push({ article: a, score: 8, category: '人気記事' });
        });
    }

    // 6. 残りを一般スコアで埋める
    if (result.length < minTotal) {
      scored.filter(x => !seen.has(x.article.slug))
        .slice(0, minTotal - result.length)
        .forEach(x => {
          seen.add(x.article.slug);
          result.push({ ...x, category: '関連記事' });
        });
    }

    return result.slice(0, maxTotal);
  }

  // ── 関連ゲーム取得 ───────────────────────────────────────────────
  function getRelatedGames(game, allGames, sfcExt = {}, max = 5) {
    return allGames
      .map(g => ({ game: g, score: scoreGame(g, game, sfcExt) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, max)
      .map(x => x.game);
  }

  // ── 公開 API ─────────────────────────────────────────────────────
  return { getRelatedArticles, getRelatedGames, scoreArticle, scoreGame };
})();
