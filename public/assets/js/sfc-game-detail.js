/**
 * sfc-game-detail.js — Sprint12
 * ゲームページ品質向上システム
 * Priority 1: 新フィールド対応 / Priority 2: Markdown読込 / Priority 3: ページ構成変更
 * Priority 5: 関連記事改善 / Priority 8: 内部リンク15本以上 / Priority 9: 比較記事導線
 */

(async function () {
  'use strict';

  // ─── ユーティリティ ──────────────────────────────────────────────
  function qs(sel, ctx = document) { return ctx.querySelector(sel); }
  function el(tag, cls, html = '') {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }
  function escHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ─── スラッグ取得（URL パターン: /sfc/games/{slug}/） ────────────
  function getSlug() {
    const m = location.pathname.match(/\/sfc\/games\/([^\/]+)\/?/);
    if (m) return m[1];
    const meta = qs('meta[name="game-slug"]');
    if (meta) return meta.content;
    return document.body.dataset.slug || null;
  }

  const SLUG = getSlug();
  if (!SLUG) return;

  // ─── データ取得 ──────────────────────────────────────────────────
  async function fetchJSON(url) {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      return r.json();
    } catch { return null; }
  }

  async function fetchMarkdown(slug) {
    const url = `/content/descriptions/${slug}.md`;
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      return r.text();
    } catch { return null; }
  }

  // 軽量 Markdown → HTML (dragon-markdown.js がなければここで処理)
  function mdToHtml(md) {
    if (!md) return '';
    if (window.DragonMarkdown) return DragonMarkdown.parse(md);
    return md
      .replace(/^#{3}\s+(.+)$/gm, '<h3>$1</h3>')
      .replace(/^#{2}\s+(.+)$/gm, '<h2>$1</h2>')
      .replace(/^#{1}\s+(.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^---$/gm, '<hr>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, s => `<ul>${s}</ul>`)
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(?!<[h|u|o|l|h|p|d])/gm, '')
      .trim();
  }

  // ─── 並列データ読み込み ──────────────────────────────────────────
  const [sfcAll, sfcExt, articles, mdText] = await Promise.all([
    fetchJSON('/data/games/sfc.json'),
    fetchJSON('/data/games/sfc-extended.json'),
    fetchJSON('/data/content/articles.json'),
    fetchMarkdown(SLUG)
  ]);

  if (!sfcAll) return;

  // ─── ゲームデータ合成 ────────────────────────────────────────────
  // sfc.json は配列 or オブジェクト形式を両方サポート
  const allGames = Array.isArray(sfcAll) ? sfcAll
    : (sfcAll.games || Object.values(sfcAll));

  const base = allGames.find(g =>
    g.slug === SLUG || g.id === SLUG ||
    (g.title_en && g.title_en.toLowerCase().replace(/\s+/g,'-') === SLUG)
  );
  if (!base) return;

  // sfc-extended.json からマージ
  const ext = (sfcExt && sfcExt[SLUG]) || {};
  const G = { ...base, ...ext };

  // articles 配列を正規化
  const articleList = articles
    ? (articles.articles || articles || [])
    : [];

  // ─── メインコンテナ取得/生成 ─────────────────────────────────────
  let container = qs('#game-detail') || qs('#game-content') || qs('main') || qs('.main-content');
  if (!container) {
    container = el('main', 'game-detail');
    document.body.appendChild(container);
  }
  container.innerHTML = '';
  container.id = 'game-detail';

  // ─── セクション描画ヘルパー ──────────────────────────────────────
  function section(id, title, inner, cls = '') {
    const s = el('section', `game-section game-section--${id} ${cls}`.trim());
    if (title) {
      const h = el('h2', 'game-section__title');
      h.textContent = title;
      s.appendChild(h);
    }
    const d = el('div', 'game-section__body');
    if (typeof inner === 'string') d.innerHTML = inner;
    else d.appendChild(inner);
    s.appendChild(d);
    container.appendChild(s);
    return s;
  }

  // ─── ① タイトル ──────────────────────────────────────────────────
  const titleEl = el('div', 'game-hero');
  titleEl.innerHTML = `
    <h1 class="game-hero__title">${escHtml(G.title || G.title_ja || '')}</h1>
    ${G.subtitle ? `<p class="game-hero__subtitle">${escHtml(G.subtitle)}</p>` : ''}
    <div class="game-hero__meta">
      ${G.maker ? `<span class="badge badge--maker">${escHtml(G.maker)}</span>` : ''}
      ${G.genre ? `<span class="badge badge--genre">${escHtml(G.genre)}</span>` : ''}
      ${G.year || G.release_year ? `<span class="badge badge--year">${escHtml(G.year || G.release_year)}年</span>` : ''}
    </div>`;
  container.appendChild(titleEl);

  // ─── ② パッケージ画像 ────────────────────────────────────────────
  const imgSrc = G.image || G.cover_image || G.package_image || null;
  if (imgSrc) {
    section('image', null, `
      <figure class="game-package">
        <img src="${escHtml(imgSrc)}" alt="${escHtml(G.title)}のパッケージ画像" 
             class="game-package__img" loading="lazy" width="200" height="200">
        <figcaption class="game-package__caption">${escHtml(G.title)}</figcaption>
      </figure>`);
  }

  // ─── ③ 基本情報 ──────────────────────────────────────────────────
  const infoRows = [
    ['タイトル', G.title || G.title_ja],
    ['メーカー', G.maker],
    ['ジャンル', G.genre],
    ['発売年', G.year || G.release_year ? `${G.year || G.release_year}年` : null],
    ['JANコード', G.jan_code || G.jan],
    ['型番', G.model_number || G.model],
    ['プレイ人数', G.players ? `${G.players}人` : null],
    ['セーブ機能', G.save_type || null],
  ].filter(r => r[1]);

  if (infoRows.length) {
    const tbody = infoRows.map(([k,v]) =>
      `<tr><th class="info-table__key">${escHtml(k)}</th><td class="info-table__val">${escHtml(v)}</td></tr>`
    ).join('');
    section('basic-info', '基本情報',
      `<table class="info-table"><tbody>${tbody}</tbody></table>`);
  }

  // ─── ④ ゲーム概要 ────────────────────────────────────────────────
  const descHtml = mdText
    ? mdToHtml(mdText)
    : (G.description ? `<p>${escHtml(G.description)}</p>` : '');
  const summaryHtml = G.summary ? `<p class="game-summary">${escHtml(G.summary)}</p>` : '';

  if (descHtml || summaryHtml) {
    section('description', 'ゲーム概要',
      summaryHtml + '<div class="game-description">' + descHtml + '</div>');
  }

  // ─── ⑤ ストーリー ────────────────────────────────────────────────
  if (G.story) {
    section('story', 'ストーリー',
      `<div class="game-story">${mdToHtml(G.story)}</div>`);
  }

  // ─── ⑥ 特徴 ──────────────────────────────────────────────────────
  if (G.features && G.features.length) {
    const items = G.features.map(f => {
      if (typeof f === 'string') return `<li class="feature-item">${escHtml(f)}</li>`;
      return `<li class="feature-item"><strong>${escHtml(f.title)}</strong>${f.body ? `<br><span class="feature-item__body">${escHtml(f.body)}</span>` : ''}</li>`;
    }).join('');
    section('features', 'このゲームの特徴', `<ul class="feature-list">${items}</ul>`);
  }

  // ─── ⑦ おすすめポイント ──────────────────────────────────────────
  if (G.collectionPoint) {
    section('collection', 'コレクションポイント',
      `<div class="collection-point"><p>${escHtml(G.collectionPoint)}</p></div>`);
  }

  // ─── ⑧ 難易度 ────────────────────────────────────────────────────
  if (G.difficulty) {
    const d = G.difficulty;
    const level = d.level || d;
    const label = d.label || ['', '★☆☆☆☆ かんたん', '★★☆☆☆ ふつう', '★★★☆☆ やや難しい', '★★★★☆ 難しい', '★★★★★ かなり難しい'][level] || '';
    section('difficulty', '難易度', `
      <div class="difficulty-meter">
        <div class="difficulty-meter__bar" data-level="${level}">
          ${[1,2,3,4,5].map(i =>
            `<span class="difficulty-meter__pip ${i <= level ? 'is-filled' : ''}"></span>`
          ).join('')}
        </div>
        <p class="difficulty-meter__label">${escHtml(label)}</p>
        ${d.notes ? `<p class="difficulty-meter__notes">${escHtml(d.notes)}</p>` : ''}
      </div>`);
  }

  // ─── ⑨ プレイ時間目安 ────────────────────────────────────────────
  if (G.playTime) {
    const pt = G.playTime;
    section('playtime', 'プレイ時間目安', `
      <div class="playtime">
        ${pt.main ? `<div class="playtime__row"><span class="playtime__label">メインストーリー</span><strong>約${pt.main}時間</strong></div>` : ''}
        ${pt.complete ? `<div class="playtime__row"><span class="playtime__label">コンプリート</span><strong>約${pt.complete}時間</strong></div>` : ''}
        ${pt.notes ? `<p class="playtime__notes">${escHtml(pt.notes)}</p>` : ''}
      </div>`);
  }

  // ─── ⑩ こんな人におすすめ ────────────────────────────────────────
  if (G.recommendedFor && G.recommendedFor.length) {
    const items = G.recommendedFor.map(r => `<li>${escHtml(r)}</li>`).join('');
    section('recommended', 'こんな人におすすめ',
      `<ul class="recommended-list">${items}</ul>`);
  }

  // ─── ⑪ 関連作品 ──────────────────────────────────────────────────
  if (G.relatedGames && G.relatedGames.length) {
    const items = G.relatedGames.map(slug => {
      const rg = allGames.find(g => g.slug === slug || g.id === slug);
      if (!rg) return '';
      const rgExt = sfcExt && sfcExt[slug] ? sfcExt[slug] : {};
      return `<li class="related-game-item">
        <a href="/sfc/games/${escHtml(slug)}/" class="related-game-link">
          <span class="related-game-link__title">${escHtml(rg.title || rg.title_ja)}</span>
          ${rg.maker ? `<span class="related-game-link__maker">${escHtml(rg.maker)}</span>` : ''}
          ${rgExt.summary ? `<span class="related-game-link__summary">${escHtml(rgExt.summary)}</span>` : ''}
        </a>
      </li>`;
    }).filter(Boolean).join('');
    if (items) section('related-games', '関連作品', `<ul class="related-game-list">${items}</ul>`);
  }

  // ─── ⑫ FAQ ────────────────────────────────────────────────────────
  if (G.faq && G.faq.length) {
    const items = G.faq.map((item, i) => `
      <div class="faq-item" itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
        <div class="faq-item__q" itemprop="name">${escHtml(item.q)}</div>
        <div class="faq-item__a" itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer">
          <div itemprop="text">${escHtml(item.a)}</div>
        </div>
      </div>`).join('');
    section('faq', 'よくある質問', `<div class="faq-list" itemscope itemtype="https://schema.org/FAQPage">${items}</div>`);
  }

  // ─── ⑬ SFCチェッカー ─────────────────────────────────────────────
  const checkerDiv = el('div', 'sfc-checker-cta');
  checkerDiv.innerHTML = `
    <div class="cta-box cta-box--checker">
      <h3 class="cta-box__title">📋 コレクションに追加する</h3>
      <p class="cta-box__body">Dragon ToolsのSFCチェッカーで<strong>${escHtml(G.title || '')}</strong>の所持・箱・説明書を管理できます。</p>
      <a href="/#checker" class="cta-box__btn btn btn--primary">SFCチェッカーを開く</a>
    </div>`;
  container.appendChild(checkerDiv);

  // ─── ⑭ 関連記事（Priority 5 強化版） ────────────────────────────
  renderRelatedArticles(G, articleList, allGames);

  // ─── ⑮ Amazon・楽天（Priority 1 affiliate フィールド） ───────────
  if (G.affiliate) {
    const aff = G.affiliate;
    const links = [];
    if (aff.amazon)  links.push(`<a href="${escHtml(aff.amazon)}" class="btn btn--amazon" target="_blank" rel="noopener nofollow">Amazonで探す</a>`);
    if (aff.rakuten) links.push(`<a href="${escHtml(aff.rakuten)}" class="btn btn--rakuten" target="_blank" rel="noopener nofollow">楽天市場で探す</a>`);
    if (aff.a8)      links.push(`<a href="${escHtml(aff.a8)}" class="btn btn--other" target="_blank" rel="noopener nofollow">中古を探す</a>`);
    if (links.length) {
      section('affiliate', `${escHtml(G.title || '')}を購入・入手する`,
        `<div class="affiliate-links">${links.join('')}</div>`);
    }
  } else if (window.DragonAffiliate) {
    // affiliate.js がロード済みなら既存処理に委譲
    const affSec = section('affiliate', `${escHtml(G.title || '')}を購入・入手する`, '');
    DragonAffiliate.renderForGame(G, affSec.querySelector('.game-section__body'));
  }

  // ─── ⑯ 広告スロット ──────────────────────────────────────────────
  const adSlot = el('div', 'ad-slot ad-slot--footer');
  adSlot.dataset.adSection = 'game-footer';
  container.appendChild(adSlot);
  if (window.DragonAds) DragonAds.fill(adSlot);

  // ─── 内部リンク追加（Priority 8 - 最低15本） ─────────────────────
  generateInternalLinks(G, articleList, allGames);

  // ─── Schema注入（seo-game.js に委譲） ────────────────────────────
  if (window.SeoGame) {
    SeoGame.injectAll(G, articleList);
  } else {
    injectFallbackSchemas(G);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // ⑭ 関連記事描画 — Priority 5
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  function renderRelatedArticles(game, articles, allGames) {
    if (!articles.length) return;

    const makerSlug = (game.maker || '').toLowerCase().replace(/[^\w]/g, '-');
    const genre = (game.genre || '').toLowerCase();
    const title = game.title || game.title_ja || '';
    const titleLower = title.toLowerCase();

    // スコアリング
    function score(a) {
      const text = ((a.title || '') + ' ' + (a.tags || []).join(' ') + ' ' + (a.slug || '')).toLowerCase();
      let s = 0;
      // 同メーカー
      if (makerSlug && text.includes(makerSlug)) s += 30;
      // 同ジャンル
      if (genre && text.includes(genre.substring(0, 3))) s += 20;
      // タイトル関連
      if (titleLower.split(/[\s　]+/).some(w => w.length > 1 && text.includes(w))) s += 40;
      // popular フラグ
      if (a.popular) s += 10;
      // 比較記事（Priority 9）
      if (a.slug && a.slug.includes('-vs-')) s += 5;
      return s;
    }

    // カテゴリ別取得
    function byCategory(pred, label) {
      return articles.filter(a => a.status === 'published' && pred(a))
        .sort((a,b) => score(b) - score(a)).slice(0, 3)
        .map(a => ({ ...a, _label: label }));
    }

    const byMaker   = byCategory(a => {
      const t = (a.title + ' ' + (a.tags||[]).join(' ')).toLowerCase();
      return makerSlug && t.includes(makerSlug);
    }, '同メーカー');

    const byGenre   = byCategory(a => {
      const t = (a.title + ' ' + (a.tags||[]).join(' ')).toLowerCase();
      return genre && t.includes(genre.substring(0, 3));
    }, '同ジャンル');

    const bySeries  = byCategory(a => {
      const t = (a.slug || '').toLowerCase();
      return titleLower.split(/[\s　]+/).some(w => w.length > 1 && t.includes(w));
    }, '関連シリーズ');

    const vsArticles = byCategory(a => a.slug && a.slug.includes('-vs-'), '比較記事');

    const popular = articles
      .filter(a => a.popular && a.status === 'published')
      .slice(0, 3).map(a => ({ ...a, _label: '人気記事' }));

    // 重複排除して最低5件確保
    const seen = new Set();
    const merged = [...byMaker, ...bySeries, ...vsArticles, ...byGenre, ...popular]
      .filter(a => { if (seen.has(a.slug)) return false; seen.add(a.slug); return true; })
      .slice(0, 10);

    // 5件未満なら全記事からスコア上位で補完
    if (merged.length < 5) {
      articles
        .filter(a => a.status === 'published' && !seen.has(a.slug))
        .sort((a,b) => score(b) - score(a))
        .slice(0, 5 - merged.length)
        .forEach(a => { seen.add(a.slug); merged.push({...a, _label: '関連記事'}); });
    }

    if (!merged.length) return;

    // Priority 9 — 比較記事を先頭に出す
    const vsTop = merged.filter(a => a._label === '比較記事');
    const rest  = merged.filter(a => a._label !== '比較記事');
    const final = [...vsTop, ...rest];

    const items = final.map(a => `
      <li class="related-article-item">
        <a href="/articles/${escHtml(a.slug)}/" class="related-article-link">
          <span class="related-article-link__label badge badge--${a._label === '比較記事' ? 'vs' : 'related'}">${escHtml(a._label)}</span>
          <span class="related-article-link__title">${escHtml(a.title)}</span>
        </a>
      </li>`).join('');

    section('related-articles', '関連記事',
      `<ul class="related-article-list">${items}</ul>`);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 内部リンク追加（Priority 8 — 最低15本）
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  function generateInternalLinks(game, articles, allGames) {
    const genre = game.genre || '';
    const maker = game.maker || '';
    const year  = game.year || game.release_year || '';
    const makerSlug = maker.toLowerCase().replace(/[ァ-ヶ]/g, c =>
      String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[^\w]/g, '-');

    const links = [];

    // 1. トップページ
    links.push({ href: '/', text: 'Dragon Tools トップ' });
    // 2. SFCチェッカー
    links.push({ href: '/#checker', text: 'SFCチェッカー' });
    // 3. ジャンル別ページ
    if (genre) {
      const genreSlug = GENRE_SLUG_MAP[genre] || genre.toLowerCase();
      links.push({ href: `/sfc/genres/${genreSlug}/`, text: `${genre}のSFCソフト一覧` });
    }
    // 4. メーカー別ページ
    if (maker) {
      links.push({ href: `/sfc/makers/${makerSlug}/`, text: `${maker}のSFCソフト一覧` });
    }
    // 5. 発売年ページ
    if (year) {
      links.push({ href: `/sfc/years/${year}/`, text: `${year}年発売のSFCソフト` });
    }
    // 6. 年代一覧
    links.push({ href: '/sfc/years/', text: 'SFC発売年一覧' });
    // 7. メーカー一覧
    links.push({ href: '/sfc/makers/', text: 'SFCメーカー一覧' });
    // 8. ジャンル一覧
    links.push({ href: '/sfc/genres/', text: 'SFCジャンル一覧' });
    // 9-11. 関連ゲームページ（relatedGames）
    if (game.relatedGames) {
      game.relatedGames.slice(0, 3).forEach(slug => {
        const rg = allGames.find(g => g.slug === slug || g.id === slug);
        if (rg) links.push({ href: `/sfc/games/${slug}/`, text: rg.title || rg.title_ja });
      });
    }
    // 12-14. 関連記事（slugマッチ）
    articles
      .filter(a => a.status === 'published')
      .slice(0, 3)
      .forEach(a => links.push({
        href: `/articles/${a.slug}/`,
        text: a.title
      }));
    // 15. 粗利計算ツール
    links.push({ href: '/tools/', text: '粗利計算・各種ツール' });
    // 16. プレミア記事
    links.push({ href: '/articles/sfc-premium-ranking/', text: 'SFCプレミアソフトランキング' });
    // 17. おすすめ記事
    links.push({ href: '/articles/sfc-beginner-50/', text: 'SFC初心者おすすめ50選' });

    // フッター内部リンクナビを追加
    const nav = el('nav', 'internal-links-nav');
    nav.setAttribute('aria-label', '関連ページ');
    nav.innerHTML = '<h3 class="internal-links-nav__title">関連ページ</h3>';
    const ul = el('ul', 'internal-links-nav__list');
    links.forEach(({ href, text }) => {
      const li = document.createElement('li');
      li.innerHTML = `<a href="${escHtml(href)}">${escHtml(text)}</a>`;
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    container.appendChild(nav);
  }

  // ジャンルスラッグマップ（sfc.json のジャンル名 → URL）
  const GENRE_SLUG_MAP = {
    'RPG': 'rpg', 'アクション': 'action', 'シューティング': 'shooting',
    'シミュレーション': 'simulation', 'パズル': 'puzzle', 'スポーツ': 'sports',
    '格闘': 'fighting', 'レース': 'racing', 'アドベンチャー': 'adventure',
    'プラットフォーム': 'platformer',
  };

  // フォールバック Schema（seo-game.js 未ロード時）
  function injectFallbackSchemas(game) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'VideoGame',
      'name': game.title || game.title_ja,
      'gamePlatform': 'Super Famicom',
      'publisher': game.maker ? { '@type': 'Organization', 'name': game.maker } : undefined,
      'datePublished': game.year ? `${game.year}-01-01` : undefined,
    };
    s.textContent = JSON.stringify(schema, null, 2);
    document.head.appendChild(s);
  }

})();
