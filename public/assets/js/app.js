/**
 * app.js — Dragon Tools メインユーティリティ
 * 共通機能: データフェッチ, ヘッダー/フッター描画, 検索オーバーレイ
 */

'use strict';

/* =============================================
   1. DATA FETCHING
   ============================================= */

/**
 * JSONを取得してキャッシュする
 * @param {string} url
 * @returns {Promise<any>}
 */
const _cache = {};
async function fetchJSON(url) {
  if (_cache[url]) return _cache[url];
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    const data = await res.json();
    _cache[url] = data;
    return data;
  } catch (err) {
    console.error('[Dragon Tools] fetchJSON error:', err);
    return null;
  }
}

/* =============================================
   2. HEADER / FOOTER INJECTION
   ============================================= */

/**
 * site.jsonを読み込み、ヘッダーとフッターを生成・挿入する
 */
async function initLayout() {
  const site = await fetchJSON('/data/site.json');
  if (!site) return;

  const currentPath = location.pathname;

  // ── Header ──
  const header = document.getElementById('site-header');
  if (header) {
    const navItems = (site.nav || []).map(item => {
      const isCurrent = currentPath.startsWith(item.href);
      return `<a href="${item.href}" class="site-nav__item" ${isCurrent ? 'aria-current="page"' : ''}>${item.label}</a>`;
    }).join('');

    const mobileNavItems = (site.nav || []).map(item =>
      `<a href="${item.href}" class="mobile-nav__item">${item.label}</a>`
    ).join('');

    header.innerHTML = `
      <div class="container">
        <div class="site-header__inner">
          <a href="/" class="site-header__logo" aria-label="${site.siteName} ホーム">
            <span class="site-header__logo-icon">🐉</span>
            <span class="site-header__logo-text">${site.siteName}</span>
          </a>
          <nav class="site-nav" aria-label="メインナビゲーション">${navItems}</nav>
          <div class="site-header__actions">
            <button class="header-search-btn" id="searchOpenBtn" aria-label="サイト内検索を開く">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <span class="sr-only">検索</span>
            </button>
          </div>
          <button class="mobile-menu-btn" id="mobileMenuBtn" aria-expanded="false" aria-controls="mobileNav" aria-label="メニューを開く">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
      <nav class="mobile-nav" id="mobileNav" aria-label="モバイルナビゲーション">
        ${mobileNavItems}
      </nav>
    `;

    // Mobile menu toggle
    const menuBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    menuBtn?.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', isOpen);
      menuBtn.setAttribute('aria-label', isOpen ? 'メニューを閉じる' : 'メニューを開く');
    });

    // Search open
    document.getElementById('searchOpenBtn')?.addEventListener('click', openSearch);
  }

  // ── Footer ──
  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.innerHTML = `
      <div class="container">
        <div class="site-footer__grid">
          <div>
            <div class="site-footer__brand-name">🐉 ${site.siteName}</div>
            <p class="site-footer__brand-desc">スーパーファミコン専門の情報サイト。<br>全1447タイトルの所持管理・相場・攻略情報を無料で提供しています。</p>
          </div>
          <div>
            <div class="site-footer__col-title">ツール</div>
            <div class="site-footer__links">
              <a href="/games/" class="site-footer__link">SFCソフト一覧</a>
              <a href="/sfc/makers/" class="site-footer__link">メーカー別</a>
              <a href="/sfc/genres/" class="site-footer__link">ジャンル別</a>
              <a href="/sfc/years/" class="site-footer__link">発売年別</a>
              <a href="/articles/" class="site-footer__link">記事一覧</a>
              <a href="/game-finder/" class="site-footer__link">相性診断</a>
              <a href="/sfc-history/" class="site-footer__link">歴史・豆知識</a>
            </div>
          </div>
          <div>
            <div class="site-footer__col-title">サイト情報</div>
            <div class="site-footer__links">
              <a href="/about/" class="site-footer__link">このサイトについて</a>
              <a href="/privacy/" class="site-footer__link">プライバシーポリシー</a>
              <a href="/contact/" class="site-footer__link">お問い合わせ</a>
              <a href="/sitemap.xml" class="site-footer__link">サイトマップ</a>
            </div>
          </div>
          <div>
            <div class="site-footer__col-title">広告について</div>
            <div class="site-footer__links">
              <a href="/privacy/#ads" class="site-footer__link">広告ポリシー</a>
            </div>
          </div>
        </div>
        <div class="site-footer__bottom">
          <span>© ${new Date().getFullYear()} ${site.siteName}</span>
          <span>当サイトはGoogle AdSenseを使用しています</span>
        </div>
      </div>
    `;
  }
}

/* =============================================
   3. SEARCH
   ============================================= */

let _toolsData = null;
let _articlesData = null;
let _gamesData = null;
let _searchLoad = null;

async function openSearch() {
  const overlay = document.getElementById('searchOverlay');
  if (!overlay) return;
  overlay.classList.add('is-open');
  const input = document.getElementById('searchInput');
  input?.focus();

  if (!_searchLoad && (!_toolsData || !_articlesData || !_gamesData)) {
    _searchLoad = Promise.all([
      _toolsData || fetchJSON('/data/tools/index.json'),
      _articlesData || fetchJSON('/data/articles/index.json'),
      _gamesData || fetchJSON('/data/games/sfc.json')
    ]).then(([tools, articles, games]) => {
      _toolsData = Array.isArray(tools) ? tools : null;
      _articlesData = Array.isArray(articles) ? articles : null;
      _gamesData = Array.isArray(games) ? games : null;
    }).finally(() => { _searchLoad = null; });
  }
  if (_searchLoad) {
    if (input?.value.trim()) renderSearchMessage('検索データを読み込んでいます…');
    await _searchLoad;
    if (overlay.classList.contains('is-open') && input?.value.trim()) runSearch(input.value);
  }
}

function closeSearch() {
  document.getElementById('searchOverlay')?.classList.remove('is-open');
}

/**
 * 検索オーバーレイを持たないページでは、ホームと同じ構造をここで生成する。
 * HTMLに元からある場合や、同じIDを使うページでは何もしない。
 */
function ensureSearchOverlay() {
  if (!document.getElementById('site-header')) return;
  if (['searchOverlay', 'searchInput', 'searchResults'].some(id => document.getElementById(id))) return;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="search-overlay" id="searchOverlay" role="dialog" aria-label="サイト内検索" aria-modal="true">
      <div class="search-box">
        <div class="search-box__input-row">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input type="search" class="search-box__input" id="searchInput" placeholder="ツール名・キーワードで検索…" aria-label="検索キーワード">
          <button type="button" aria-label="検索を閉じる" style="color:var(--color-text-3);font-size:1.2rem;cursor:pointer;">✕</button>
        </div>
        <div class="search-box__results" id="searchResults" role="listbox"></div>
      </div>
    </div>`);
  document.querySelector('#searchOverlay button').addEventListener('click', closeSearch);
}

function searchNormalize(value) {
  return String(value || '').normalize('NFKC').toLowerCase().trim();
}

function renderSearchMessage(message) {
  const results = document.getElementById('searchResults');
  if (!results) return;
  results.replaceChildren();
  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state';
  wrapper.style.padding = 'var(--space-8)';
  const title = document.createElement('div');
  title.className = 'empty-state__title';
  title.textContent = message;
  wrapper.append(title);
  results.append(wrapper);
}

function runSearch(query) {
  const q = searchNormalize(query);
  const results = document.getElementById('searchResults');
  if (!results) return;
  results.replaceChildren();
  if (!q) return;
  if (_searchLoad) {
    renderSearchMessage('検索データを読み込んでいます…');
    return;
  }

  const items = [
    ...(_toolsData || []).filter(t => /^[a-z0-9-]+$/.test(t.slug)).map(t => ({
      type: 'ツール', title: t.title, excerpt: t.excerpt, tags: t.tags, href: '/tools/' + t.slug + '/'
    })),
    ...(_articlesData || []).filter(a => /^[a-z0-9-]+$/.test(a.slug)).map(a => ({
      type: '記事', title: a.title, excerpt: a.summary, tags: a.tags, href: '/articles/' + a.slug + '/'
    })),
    ...(_gamesData || []).filter(g => /^sfc-\d{4}$/.test(g.id)).map(g => ({
      type: 'SFCソフト', title: g.title, excerpt: [g.maker, g.genre, g.releaseDate].filter(Boolean).join(' / '),
      tags: [], href: '/sfc/games/' + g.id + '/'
    }))
  ];
  const hits = items.map(item => {
    const title = searchNormalize(item.title);
    const tags = searchNormalize(Array.isArray(item.tags) ? item.tags.join(' ') : '');
    const excerpt = searchNormalize(item.excerpt);
    const score = title === q ? 100 : title.includes(q) ? 60 : tags.includes(q) ? 30 : excerpt.includes(q) ? 10 : 0;
    return { ...item, score };
  }).filter(item => item.score > 0).sort((a,b) => b.score-a.score).slice(0,8);

  const incomplete = !_toolsData || !_articlesData || !_gamesData;
  if (!hits.length) {
    renderSearchMessage(incomplete ? '一部のデータを読み込めませんでした。検索を開き直して再試行してください。' : '「' + query + '」の検索結果はありません');
    return;
  }

  for (const hit of hits) {
    const link = document.createElement('a');
    link.href = hit.href;
    link.className = 'search-result-item';
    link.addEventListener('click', closeSearch);
    const body = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'search-result-item__title';
    title.textContent = hit.title;
    const meta = document.createElement('div');
    meta.className = 'search-result-item__meta';
    meta.textContent = hit.type + ' · ' + (hit.excerpt || '');
    body.append(title, meta);
    link.append(body);
    results.append(link);
  }
  if (incomplete) {
    const notice = document.createElement('p');
    notice.textContent = '一部の検索データを読み込めませんでした。';
    results.append(notice);
  }

  // GA4 event (existing behavior)
  gtag_event('search_internal', { query: query, results_count: hits.length, page_type: 'search' });
}

/* =============================================
   4. BREADCRUMB
   ============================================= */

/**
 * パンくずを生成する
 * @param {Array<{label:string, href?:string}>} items
 * @param {string} containerId
 */
function renderBreadcrumb(items, containerId = 'breadcrumb') {
  const el = document.getElementById(containerId);
  if (!el) return;

  const fullItems = [{ label: 'ホーム', href: '/' }, ...items];

  el.setAttribute('aria-label', 'パンくず');
  el.innerHTML = fullItems.map((item, i) => {
    const isLast = i === fullItems.length - 1;
    return `
      <li class="breadcrumb__item" ${isLast ? 'aria-current="page"' : ''}>
        ${isLast || !item.href
          ? `<span class="breadcrumb__current">${item.label}</span>`
          : `<a href="${item.href}" class="breadcrumb__link">${item.label}</a>`
        }
        ${!isLast ? '<span class="breadcrumb__sep" aria-hidden="true">›</span>' : ''}
      </li>
    `;
  }).join('');

  // JSON-LD BreadcrumbList
  const jsonLD = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: fullItems.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      item: item.href ? (location.origin + item.href) : undefined,
    })),
  };
  injectJSONLD(jsonLD, 'breadcrumb-jsonld');
}

/* =============================================
   5. JSON-LD HELPERS
   ============================================= */

function injectJSONLD(data, id = 'jsonld') {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function injectSoftwareAppLD(name, description, url) {
  injectJSONLD({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    description,
    url,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
  }, 'tool-jsonld');
}

/* =============================================
   6. FAVORITES / localStorage
   ============================================= */

const FAVORITES_KEY = 'dt_favorites';

function getFavorites() {
  try { return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '{}'); }
  catch { return {}; }
}

function toggleFavorite(id) {
  const favs = getFavorites();
  favs[id] = !favs[id];
  if (!favs[id]) delete favs[id];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
  gtag_event('favorite_toggle', { item_id: id, new_state: !!favs[id] });
  return !!favs[id];
}

function isFavorite(id) {
  return !!getFavorites()[id];
}

/* =============================================
   7. GA4 EVENTS (GTM/gtag shim)
   ============================================= */

function gtag_event(eventName, params = {}) {
  // dataLayer push (GTM)
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...params });
  // Also call gtag if available
  if (typeof gtag === 'function') {
    gtag('event', eventName, params);
  }
}

/* =============================================
   8. TOAST
   ============================================= */

let _toastTimer;
function showToast(message, duration = 2000) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => toast.classList.remove('is-visible'), duration);
}

/* =============================================
   9. TABLE SORT
   ============================================= */

/**
 * th要素のクリックでソートを実装
 * @param {string} tableId
 */
function initTableSort(tableId) {
  const table = document.getElementById(tableId);
  if (!table) return;
  const ths = table.querySelectorAll('th[data-col]');
  let currentCol = null, currentDir = 1;

  ths.forEach(th => {
    th.innerHTML += ' <span class="sort-icon" aria-hidden="true">↕</span>';
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      const isNum = th.dataset.type === 'number';
      if (currentCol === col) currentDir *= -1;
      else { currentCol = col; currentDir = 1; }

      ths.forEach(t => { t.classList.remove('is-sorted'); t.querySelector('.sort-icon').textContent = '↕'; });
      th.classList.add('is-sorted');
      th.querySelector('.sort-icon').textContent = currentDir === 1 ? '↑' : '↓';

      const tbody = table.querySelector('tbody');
      const rows = Array.from(tbody.querySelectorAll('tr'));
      rows.sort((a, b) => {
        let va = a.querySelector(`[data-col="${col}"]`)?.dataset.value ?? a.querySelector(`td:nth-child(${th.cellIndex + 1})`)?.textContent ?? '';
        let vb = b.querySelector(`[data-col="${col}"]`)?.dataset.value ?? b.querySelector(`td:nth-child(${th.cellIndex + 1})`)?.textContent ?? '';
        if (isNum) { va = parseFloat(va) || 0; vb = parseFloat(vb) || 0; }
        if (va < vb) return -1 * currentDir;
        if (va > vb) return  1 * currentDir;
        return 0;
      });
      rows.forEach(r => tbody.appendChild(r));
    });
  });
}

/* =============================================
   10. INIT
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {
  initLayout();

  // Search overlay
  ensureSearchOverlay();
  const overlay = document.getElementById('searchOverlay');
  if (overlay) {
    overlay.addEventListener('click', e => { if (e.target === overlay) closeSearch(); });
    const input = document.getElementById('searchInput');
    input?.addEventListener('input', e => runSearch(e.target.value));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeSearch();
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); openSearch(); }
    });
  }
});

// Expose for inline use
window.DragonTools = { fetchJSON, renderBreadcrumb, injectJSONLD, injectSoftwareAppLD, toggleFavorite, isFavorite, showToast, gtag_event, initTableSort };

/* ============================================================
 * Dragon Tools — アフィリエイト有効化（全ゲームページ一括制御）
 * data/content/affiliate-urls.json を読み、game-buy の各ボタンに
 * アフィリエイトIDを付与し、駿河屋「売る（買取）」ボタンを追加する。
 * 承認前(enabled:false)は素の検索URLのまま。ページHTMLは一切編集不要。
 * 例外は握りつぶし、既存機能に絶対に影響しない。
 * ============================================================ */
(function () {
  function initAffiliate() {
    try {
      var links = document.querySelector('.game-buy__links');
      if (!links) return; // ゲーム個別ページのみ対象
      fetch('/data/content/affiliate-urls.json')
        .then(function (r) { return r.json(); })
        .then(function (cfg) {
          cfg = cfg || {};
          var addParam = function (u, kv) { return u + (u.indexOf('?') >= 0 ? '&' : '?') + kv; };

          // Amazon: &tag= を付与
          try {
            var a = links.querySelector('.buy-btn--amazon');
            if (a && cfg.amazon && cfg.amazon.enabled && cfg.amazon.associateTag &&
                cfg.amazon.associateTag.indexOf('XXXX') < 0 && a.href.indexOf('tag=') < 0) {
              a.href = addParam(a.href, 'tag=' + encodeURIComponent(cfg.amazon.associateTag));
            }
          } catch (e) {}

          // 楽天: hb.afl.rakuten.co.jp のアフィリンクでラップ
          try {
            var rk = links.querySelector('.buy-btn--rakuten');
            if (rk && cfg.rakuten && cfg.rakuten.enabled && cfg.rakuten.affiliateId &&
                rk.href.indexOf('hb.afl.rakuten') < 0) {
              var tgt = encodeURIComponent(rk.href);
              rk.href = 'https://hb.afl.rakuten.co.jp/hgc/' +
                        encodeURIComponent(cfg.rakuten.affiliateId) + '/?pc=' + tgt + '&m=' + tgt;
            }
          } catch (e) {}

          // 駿河屋(買う): アフィリエイトパラメータを付与
          var sg = links.querySelector('.buy-btn--surugaya');
          try {
            if (sg && cfg.surugaya && cfg.surugaya.enabled && cfg.surugaya.affiliateParam &&
                sg.href.indexOf(cfg.surugaya.affiliateParam) < 0) {
              sg.href = addParam(sg.href, cfg.surugaya.affiliateParam);
            }
          } catch (e) {}

          // 駿河屋(売る/買取)ボタンを追加
          try {
            if (cfg.surugaya && cfg.surugaya.showSell && cfg.surugaya.sellUrlTemplate &&
                !links.querySelector('.buy-btn--surugaya-sell')) {
              var q = '';
              if (sg) { var m = /search_word=([^&]*)/.exec(sg.getAttribute('href') || ''); if (m) q = m[1]; }
              var sellUrl = cfg.surugaya.sellUrlTemplate.replace('{query}', q || '');
              if (cfg.surugaya.enabled && cfg.surugaya.affiliateParam) {
                sellUrl = addParam(sellUrl, cfg.surugaya.affiliateParam);
              }
              var sell = document.createElement('a');
              sell.className = 'buy-btn buy-btn--surugaya-sell';
              sell.target = '_blank';
              sell.rel = 'noopener noreferrer sponsored';
              sell.href = sellUrl;
              sell.textContent = '駿河屋に売る（買取）';
              links.appendChild(sell);
            }
          } catch (e) {}
        })
        .catch(function () {});
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAffiliate);
  } else {
    initAffiliate();
  }
})();

/* ============================================================
 * Dragon Tools — ゲーム個別ページに「豆知識」を表示
 * /sfc/games/{id}/ を検出し、data/trivia.json から
 * 作品固有の豆知識（なければ汎用）を1つ、game-cta の前に挿入する。
 * ページHTMLは編集不要。例外は握りつぶす。
 * ============================================================ */
(function () {
  try {
    var m = /\/sfc\/games\/(sfc-\d+)\//.exec(location.pathname);
    if (!m) return;                               // ゲーム個別ページのみ
    var id = m[1];
    var anchor = document.querySelector('.game-cta');
    if (!anchor || document.querySelector('.dt-trivia')) return;
    fetch('/data/trivia.json')
      .then(function (r) { return r.json(); })
      .then(function (tr) {
        var facts = (tr.byGame && tr.byGame[id]) ? tr.byGame[id] : null;
        var pool = (facts && facts.length) ? facts : (tr.general || []);
        if (!pool.length) return;
        var fact = pool[Math.floor(Math.random() * pool.length)];
        var sec = document.createElement('section');
        sec.className = 'game-section dt-trivia';
        sec.innerHTML =
          '<div style="border:2px solid #a855f7;border-radius:12px;padding:16px 18px;background:linear-gradient(180deg,rgba(124,58,237,.06),transparent);">' +
          '<div style="font-weight:800;color:#7c3aed;margin-bottom:6px;">💡 豆知識</div>' +
          '<p style="margin:0 0 10px;line-height:1.7;">' + fact + '</p>' +
          '<a href="/sfc-history/" style="font-size:.9rem;">もっとSFCの豆知識を見る →</a></div>';
        anchor.parentNode.insertBefore(sec, anchor);
      })
      .catch(function () {});
  } catch (e) {}
})();

/* ============================================================
 * Dragon Tools — ゲーム個別ページに「関連記事」リンクを表示
 * そのゲームのメーカー／ジャンルに対応する記事へ内部リンクを張る。
 * /data/games/sfc.json から maker/genre を引いてマッピング。
 * ページHTMLは編集不要。例外は握りつぶす。
 * ============================================================ */
(function () {
  try {
    var m = /\/sfc\/games\/(sfc-\d+)\//.exec(location.pathname);
    if (!m) return;
    var id = m[1];
    var anchor = document.querySelector('.game-cta');
    if (!anchor || document.querySelector('.dt-game-related')) return;

    var MAKER = {
      '任天堂':'sfc-nintendo-list','スクウェア':'sfc-square-list','エニックス':'sfc-enix-list',
      'カプコン':'sfc-capcom-list','コナミ':'sfc-konami-list','ハドソン':'sfc-hudson',
      'ナムコ':'sfc-namco','タイトー':'sfc-taito','光栄':'sfc-koei','アトラス':'sfc-atlus',
      'テクモ':'sfc-tecmo','バンダイ':'sfc-bandai','バンプレスト':'sfc-banpresto',
      'ジャレコ':'sfc-jaleco','データイースト':'sfc-data-east'
    };
    var MAKER_LABEL = {
      'sfc-nintendo-list':'任天堂','sfc-square-list':'スクウェア','sfc-enix-list':'エニックス',
      'sfc-capcom-list':'カプコン','sfc-konami-list':'コナミ','sfc-hudson':'ハドソン',
      'sfc-namco':'ナムコ','sfc-taito':'タイトー','sfc-koei':'光栄','sfc-atlus':'アトラス',
      'sfc-tecmo':'テクモ','sfc-bandai':'バンダイ','sfc-banpresto':'バンプレスト',
      'sfc-jaleco':'ジャレコ','sfc-data-east':'データイースト'
    };
    var GENRE = {
      'RPG':['sfc-rpg-ranking-2026','SFC RPGランキング'],
      'アクションRPG':['sfc-rpg-ranking-2026','SFC RPGランキング'],
      'アクション':['sfc-action-30','SFCアクションおすすめ'],
      '対戦格闘':['sfc-fighting','SFC対戦格闘おすすめ'],
      'シューティング':['sfc-shooting','SFCシューティングおすすめ'],
      'パズル':['sfc-puzzle','SFCパズルおすすめ'],
      'レース':['sfc-racing','SFCレースおすすめ'],
      'スポーツ':['sfc-sports','SFCスポーツおすすめ'],
      'シミュレーション':['sfc-simulation','SFCシミュレーションおすすめ'],
      'アドベンチャー':['sfc-adventure','SFCアドベンチャーおすすめ']
    };

    fetch('/data/games/sfc.json')
      .then(function (r) { return r.json(); })
      .then(function (games) {
        var g = null;
        for (var i = 0; i < games.length; i++) { if (games[i].id === id) { g = games[i]; break; } }
        if (!g) return;
        var links = [];
        if (MAKER[g.maker]) links.push('<a href="/articles/' + MAKER[g.maker] + '/">' + MAKER_LABEL[MAKER[g.maker]] + 'のSFC名作一覧</a>');
        if (GENRE[g.genre]) links.push('<a href="/articles/' + GENRE[g.genre][0] + '/">' + GENRE[g.genre][1] + '</a>');
        links.push('<a href="/articles/sfc-price-check/">中古相場の調べ方</a>');
        if (!links.length) return;
        var sec = document.createElement('section');
        sec.className = 'game-section dt-game-related';
        sec.innerHTML =
          '<div style="border:1px solid var(--color-border,#e5e5e5);border-radius:12px;padding:16px 18px;">' +
          '<div style="font-weight:800;margin-bottom:8px;">📚 関連記事</div>' +
          '<ul style="margin:0;padding-left:1.2em;line-height:1.9;">' +
          links.map(function (l) { return '<li>' + l + '</li>'; }).join('') +
          '</ul></div>';
        anchor.parentNode.insertBefore(sec, anchor);
      })
      .catch(function () {});
  } catch (e) {}
})();
