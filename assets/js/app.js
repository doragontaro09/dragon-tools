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
            <p class="site-footer__brand-desc">ゲーム・仕事・生活で使える便利ツール集。<br>SFCチェッカーからExcel計算、スーパー業務まで無料で使えます。</p>
          </div>
          <div>
            <div class="site-footer__col-title">ツール</div>
            <div class="site-footer__links">
              <a href="/games/" class="site-footer__link">ゲーム</a>
              <a href="/excel-tools/" class="site-footer__link">Excelツール</a>
              <a href="/supermarket/" class="site-footer__link">スーパー業務</a>
              <a href="/life/" class="site-footer__link">生活</a>
              <a href="/ai/" class="site-footer__link">AI</a>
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

async function openSearch() {
  const overlay = document.getElementById('searchOverlay');
  if (!overlay) return;
  overlay.classList.add('is-open');
  document.getElementById('searchInput')?.focus();

  // Load data lazily
  if (!_toolsData)    _toolsData    = await fetchJSON('/data/tools/index.json') || [];
  if (!_articlesData) _articlesData = await fetchJSON('/data/articles/index.json') || [];
}

function closeSearch() {
  document.getElementById('searchOverlay')?.classList.remove('is-open');
}

function runSearch(query) {
  const q = query.trim().toLowerCase();
  const results = document.getElementById('searchResults');
  if (!results) return;

  if (!q) { results.innerHTML = ''; return; }

  const hits = [
    ...(_toolsData || []).map(t => ({ type: 'ツール', title: t.title, excerpt: t.excerpt, href: `/tools/${t.slug}/` })),
    ...(_articlesData || []).map(a => ({ type: '記事', title: a.title, excerpt: a.summary, href: `/articles/${a.slug}/` })),
  ].filter(item => item.title.toLowerCase().includes(q) || (item.excerpt || '').toLowerCase().includes(q)).slice(0, 8);

  if (hits.length === 0) {
    results.innerHTML = `<div class="empty-state" style="padding:var(--space-8)"><div class="empty-state__title">「${query}」の検索結果はありません</div></div>`;
    return;
  }

  results.innerHTML = hits.map(h => `
    <a href="${h.href}" class="search-result-item" onclick="closeSearch()">
      <div>
        <div class="search-result-item__title">${h.title}</div>
        <div class="search-result-item__meta">${h.type} · ${h.excerpt || ''}</div>
      </div>
    </a>
  `).join('');

  // GA4 event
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
        ${isLast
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
