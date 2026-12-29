/**
 * Dragon Tools - ページレンダリングエンジン (v2)
 * Priority 6・7・8・9 対応
 *
 * このファイル1つで以下を自動処理:
 * - title / description / canonical / OGP / Breadcrumb / JSON-LD の自動生成
 * - 内部リンク（最低10リンク）自動表示
 * - 人気記事 JSON管理
 * - 広告スロット自動挿入
 *
 * 使い方:
 *   <script>window.DragonPage = { type: 'maker', key: '任天堂' };</script>
 *   <script defer src="/assets/js/dragon-engine.js"></script>
 */

const DragonEngine = (() => {
  'use strict';

  const SITE = {
    baseUrl: 'https://dragon-tools.net',
    name: 'Dragon Tools',
  };

  /* ─────────────────────────────────────────
     SEO自動生成（Priority 9）
  ───────────────────────────────────────── */
  function applySEO({ title, description, path, breadcrumb, ogType = 'website' }) {
    const fullTitle = title.includes('Dragon Tools') ? title : title + ' | Dragon Tools';
    const canonical = `${SITE.baseUrl}/${path}`;

    // title
    document.title = fullTitle;
    _setMeta('title', fullTitle); // fallback

    // description
    _setMeta('description', description);

    // canonical
    _setLink('canonical', canonical);

    // OGP
    _setMeta('og:type', ogType, true);
    _setMeta('og:title', fullTitle, true);
    _setMeta('og:description', description, true);
    _setMeta('og:url', canonical, true);
    _setMeta('og:image', SITE.baseUrl + '/assets/og/default.png', true);
    _setMeta('og:site_name', SITE.name, true);

    // Twitter Card
    _setMeta('twitter:card', 'summary_large_image');
    _setMeta('twitter:title', fullTitle);
    _setMeta('twitter:description', description);

    // BreadcrumbList JSON-LD（Priority 9）
    _injectJsonLd({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumb.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        ...(item.path !== undefined ? { item: `${SITE.baseUrl}/${item.path}` } : {}),
      })),
    });

    // パンくずHTML
    _renderBreadcrumbHTML(breadcrumb);
  }

  /* ─────────────────────────────────────────
     内部リンク自動生成（Priority 7: 最低10リンク）
  ───────────────────────────────────────── */
  function renderInternalLinks(containerId, { games, currentId, currentMaker, currentGenre, currentYear }) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const links = [];

    // 同ジャンルのゲーム（最大4件）
    if (currentGenre) {
      games.filter(g => g.genre === currentGenre && g.id !== currentId)
        .slice(0, 4)
        .forEach(g => links.push({ label: g.title, href: `/sfc/games/${g.id}/`, group: `同じジャンル（${currentGenre}）` }));
    }

    // 同メーカーのゲーム（最大4件）
    if (currentMaker) {
      games.filter(g => g.maker === currentMaker && g.id !== currentId)
        .slice(0, 4)
        .forEach(g => links.push({ label: g.title, href: `/sfc/games/${g.id}/`, group: `同じメーカー（${currentMaker}）` }));
    }

    // 固定リンク（カテゴリ・記事）
    const fixedLinks = [
      { label: '全タイトル一覧（1447本）', href: '/articles/all-sfc-games.html', group: 'コンテンツ' },
      { label: 'SFCプレミアソフトランキング', href: '/articles/premium-sfc-games.html', group: 'コンテンツ' },
      { label: 'SFCおすすめソフト30選', href: '/articles/recommended-sfc-games.html', group: 'コンテンツ' },
      { label: 'SFC RPG一覧', href: '/articles/sfc-rpg-list.html', group: 'コンテンツ' },
      { label: 'SFCメーカー一覧', href: '/articles/sfc-makers-list.html', group: 'コンテンツ' },
      { label: 'メーカー別一覧', href: '/sfc/makers/', group: '一覧' },
      { label: 'ジャンル別一覧', href: '/sfc/genres/', group: '一覧' },
      { label: '発売年別一覧', href: '/sfc/years/', group: '一覧' },
      { label: 'SFCチェッカー', href: '/tools/sfc-checker/', group: 'ツール' },
      { label: '粗利率計算', href: '/tools/gross-profit-calculator/', group: 'ツール' },
    ];
    links.push(...fixedLinks);

    // 10リンク未満なら追加
    if (links.length < 10) {
      games.slice(0, 10 - links.length)
        .forEach(g => links.push({ label: g.title, href: `/sfc/games/${g.id}/`, group: 'おすすめ' }));
    }

    // グループ別に表示
    const groups = {};
    links.forEach(l => {
      if (!groups[l.group]) groups[l.group] = [];
      if (!groups[l.group].find(x => x.href === l.href)) groups[l.group].push(l);
    });

    el.innerHTML = Object.entries(groups).map(([group, items]) => `
      <div class="internal-links__group">
        <h4 class="internal-links__group-title">${group}</h4>
        <div class="internal-links__items">
          ${items.map(l => `<a href="${l.href}" class="internal-link-chip">${l.label}</a>`).join('')}
        </div>
      </div>
    `).join('');
  }

  /* ─────────────────────────────────────────
     人気記事表示（Priority 8: JSON管理）
  ───────────────────────────────────────── */
  async function renderPopularArticles(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    let articles = [];
    try {
      const res = await fetch('/data/articles.json');
      articles = await res.json();
    } catch (e) {
      return;
    }

    // popularフラグまたは先頭5件
    const popular = articles.filter(a => a.popular).slice(0, 5);
    const list = popular.length ? popular : articles.slice(0, 5);

    el.innerHTML = `
      <div class="popular-articles">
        <h3 class="popular-articles__title">📖 人気記事</h3>
        <ul class="popular-articles__list">
          ${list.map(a => `
            <li class="popular-articles__item">
              <a href="${a.url || '/articles/' + a.slug + '.html'}">${a.title}</a>
            </li>
          `).join('')}
        </ul>
      </div>
    `;
  }

  /* ─────────────────────────────────────────
     ヘルパー関数
  ───────────────────────────────────────── */
  function _setMeta(name, content, isProperty = false) {
    if (!content) return;
    const attr = isProperty ? 'property' : 'name';
    let el = document.querySelector(`meta[${attr}="${name}"]`);
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
    el.setAttribute('content', content);
  }

  function _setLink(rel, href) {
    let el = document.querySelector(`link[rel="${rel}"]`);
    if (!el) { el = document.createElement('link'); el.setAttribute('rel', rel); document.head.appendChild(el); }
    el.setAttribute('href', href);
  }

  function _injectJsonLd(data) {
    const existing = document.querySelector('script[type="application/ld+json"][data-dragon]');
    if (existing) existing.remove();
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.dataset.dragon = '1';
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  function _renderBreadcrumbHTML(items) {
    const nav = document.getElementById('breadcrumb');
    if (!nav) return;
    if (nav.querySelector('ol')) return; // 既に描画済み
    const ol = document.createElement('ol');
    items.forEach((item, i) => {
      const li = document.createElement('li');
      const isLast = i === items.length - 1;
      if (!isLast && item.path !== undefined) {
        const a = document.createElement('a');
        a.href = '/' + item.path;
        a.textContent = item.name;
        li.appendChild(a);
      } else {
        const span = document.createElement('span');
        span.setAttribute('aria-current', 'page');
        span.textContent = item.name;
        li.appendChild(span);
      }
      ol.appendChild(li);
    });
    nav.appendChild(ol);
  }

  return { applySEO, renderInternalLinks, renderPopularArticles };
})();
