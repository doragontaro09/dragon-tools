/**
 * Dragon Tools - SFCインデックスページ自動生成エンジン
 *
 * makers / genres / years / games の各一覧ページをこの1ファイルで制御。
 * window.SFCIndexPage = { type: 'makers' } の指定だけで動作する。
 *
 * 将来 GB / GBA / FC などを追加する場合は
 * window.SFCIndexPage = { type: 'genres', console: 'gb', dataPath: '/data/games/gb.json' }
 * のように console と dataPath を追加するだけで対応できる設計。
 */
(async function () {
  'use strict';

  const cfg = window.SFCIndexPage || { type: 'makers' };
  const CONSOLE_LABEL = cfg.consoleLabel || 'スーパーファミコン';
  const CONSOLE_SHORT = cfg.consoleShort || 'SFC';
  const DATA_PATH = cfg.dataPath || '/data/games/sfc.json';
  const BASE_PATH = cfg.basePath || '/sfc';
  const BASE_URL = 'https://dragon-tools.net';
  // パンくずの機種名の行き先（/sfc/ にはページがないためソフト一覧へ）
  const HUB_PATH = cfg.hubPath || 'games/';

  // URLパラメータ取得
  const params = new URLSearchParams(location.search);
  const filterValue = params.get('q') || '';

  // データ取得
  let games = [];
  try {
    const res = await fetch(DATA_PATH);
    games = await res.json();
  } catch (e) {
    document.getElementById('page-content').innerHTML = '<p>データの読み込みに失敗しました。</p>';
    return;
  }

  /* ────────── ページ別の処理 ────────── */

  const type = cfg.type;

  // ?q= フィルタが付いている場合は、該当グループのゲーム一覧を表示する
  const groupKeyMap = { makers: 'maker', genres: 'genre', years: 'year' };
  if (filterValue && groupKeyMap[type]) {
    const gk = groupKeyMap[type];
    renderGameList({
      games: type === 'years'
        ? games.map(g => ({ ...g, year: g.releaseDate ? g.releaseDate.slice(0, 4) : '不明' }))
        : games,
      filterValue,
      cfg: { ...cfg, groupKey: gk },
      BASE_URL, BASE_PATH, CONSOLE_LABEL, CONSOLE_SHORT
    });
    return;
  }

  if (type === 'makers') {
    renderGroupIndex({
      groupKey: 'maker',
      title: `${CONSOLE_LABEL} メーカー別ソフト一覧`,
      description: `${CONSOLE_LABEL}（${CONSOLE_SHORT}）のメーカー別ソフト一覧。全${games.length}タイトルをメーカーごとに検索できます。`,
      canonical: `${BASE_URL}${BASE_PATH}/makers/`,
      breadcrumb: [
        { name: 'ホーム', path: '' },
        { name: `${CONSOLE_SHORT}`, path: HUB_PATH },
        { name: 'メーカー別一覧' }
      ],
      filterParam: filterValue,
      linkBase: `${BASE_PATH}/makers/`,
      games,
    });
  } else if (type === 'genres') {
    renderGroupIndex({
      groupKey: 'genre',
      title: `${CONSOLE_LABEL} ジャンル別ソフト一覧`,
      description: `${CONSOLE_LABEL}（${CONSOLE_SHORT}）のジャンル別ソフト一覧。RPG・アクション・シミュレーションなど全${games.length}タイトルをジャンルで探せます。`,
      canonical: `${BASE_URL}${BASE_PATH}/genres/`,
      breadcrumb: [
        { name: 'ホーム', path: '' },
        { name: `${CONSOLE_SHORT}`, path: HUB_PATH },
        { name: 'ジャンル別一覧' }
      ],
      filterParam: filterValue,
      linkBase: `${BASE_PATH}/genres/`,
      games,
    });
  } else if (type === 'years') {
    renderGroupIndex({
      groupKey: 'year',
      title: `${CONSOLE_LABEL} 発売年別ソフト一覧`,
      description: `${CONSOLE_LABEL}（${CONSOLE_SHORT}）の発売年別ソフト一覧。1990年〜2000年まで年代別に全${games.length}タイトルを掲載。`,
      canonical: `${BASE_URL}${BASE_PATH}/years/`,
      breadcrumb: [
        { name: 'ホーム', path: '' },
        { name: `${CONSOLE_SHORT}`, path: HUB_PATH },
        { name: '発売年別一覧' }
      ],
      filterParam: filterValue,
      linkBase: `${BASE_PATH}/years/`,
      games: games.map(g => ({ ...g, year: g.releaseDate ? g.releaseDate.slice(0, 4) : '不明' })),
    });
  } else if (type === 'game-list') {
    // メーカー or ジャンル or 年のゲーム一覧（フィルタ済み）
    renderGameList({ games, filterValue, cfg, BASE_URL, BASE_PATH, CONSOLE_LABEL, CONSOLE_SHORT });
  }

  /* ────────── グループ一覧表示 ────────── */

  function renderGroupIndex({ groupKey, title, description, canonical, breadcrumb, filterParam, linkBase, games }) {
    // SEO設定
    document.title = title + ' | Dragon Tools';
    document.getElementById('page-title').textContent = title + ' | Dragon Tools';
    document.getElementById('page-h1').textContent = title;
    document.getElementById('page-desc').setAttribute('content', description);
    document.getElementById('page-canonical').setAttribute('href', canonical);
    document.getElementById('og-title').setAttribute('content', title + ' | Dragon Tools');
    document.getElementById('og-url').setAttribute('content', canonical);

    // パンくず
    renderBreadcrumb(breadcrumb);

    // グループ集計
    const groups = {};
    games.forEach(g => {
      const key = g[groupKey] || '不明';
      if (!groups[key]) groups[key] = [];
      groups[key].push(g);
    });

    const sorted = Object.entries(groups).sort((a, b) => {
      if (groupKey === 'year') return a[0].localeCompare(b[0]);
      return b[1].length - a[1].length; // タイトル数の多い順
    });

    const lead = `全${sorted.length}種類・合計${games.length}タイトルを掲載しています。`;
    document.getElementById('page-lead').textContent = lead;

    const html = `
      <div class="group-index-grid">
        ${sorted.map(([key, items]) => `
          <a href="${linkBase}?q=${encodeURIComponent(key)}" class="group-index-card">
            <span class="group-index-card__name">${key}</span>
            <span class="group-index-card__count">${items.length}タイトル</span>
          </a>
        `).join('')}
      </div>
    `;
    document.getElementById('page-content').innerHTML = html;
  }

  /* ────────── ゲームリスト表示（フィルタ済み） ────────── */

  function renderGameList({ games, filterValue, cfg, BASE_URL, BASE_PATH, CONSOLE_LABEL, CONSOLE_SHORT }) {
    const groupKey = cfg.groupKey || 'maker';
    const filtered = filterValue
      ? games.filter(g => {
          const val = groupKey === 'year'
            ? (g.releaseDate || '').slice(0, 4)
            : g[groupKey];
          return val === filterValue;
        })
      : games;

    const groupLabel = {
      maker: 'メーカー',
      genre: 'ジャンル',
      year: '発売年',
    }[groupKey] || groupKey;

    const title = filterValue
      ? `${filterValue}の${CONSOLE_SHORT}ソフト一覧（${filtered.length}タイトル）`
      : `${CONSOLE_LABEL} ${groupLabel}別一覧`;

    const description = filterValue
      ? `${filterValue}から発売されたスーパーファミコンソフト全${filtered.length}タイトルの一覧。発売日・ジャンル・価格をまとめています。`
      : `${CONSOLE_LABEL}の${groupLabel}別ソフト一覧。`;

    const canonical = `${BASE_URL}${BASE_PATH}/${groupKey === 'maker' ? 'makers' : groupKey === 'genre' ? 'genres' : 'years'}/?q=${encodeURIComponent(filterValue)}`;

    document.title = title + ' | Dragon Tools';
    document.getElementById('page-title').textContent = title + ' | Dragon Tools';
    document.getElementById('page-h1').textContent = title;
    document.getElementById('page-desc').setAttribute('content', description);
    document.getElementById('page-canonical').setAttribute('href', canonical);
    document.getElementById('og-title').setAttribute('content', title + ' | Dragon Tools');
    document.getElementById('og-url').setAttribute('content', canonical);

    const backPath = groupKey === 'maker' ? 'makers' : groupKey === 'genre' ? 'genres' : 'years';
    renderBreadcrumb([
      { name: 'ホーム', path: '' },
      { name: CONSOLE_SHORT, path: HUB_PATH },
      { name: `${groupLabel}別一覧`, path: `${BASE_PATH.slice(1)}/${backPath}/` },
      { name: filterValue }
    ]);

    document.getElementById('page-lead').textContent = `${filtered.length}タイトルが見つかりました。`;

    if (filtered.length === 0) {
      document.getElementById('page-content').innerHTML = '<p>該当するタイトルが見つかりませんでした。</p>';
      return;
    }

    const html = `
      <div class="game-list-table-wrap">
        <table class="game-list-table">
          <thead>
            <tr>
              <th>タイトル</th>
              <th>メーカー</th>
              <th>ジャンル</th>
              <th>発売日</th>
              <th>定価</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(g => `
              <tr>
                <td>
                  <a href="${BASE_PATH}/games/${g.id}/">${g.title}</a>
                </td>
                <td>
                  <a href="${BASE_PATH}/makers/?q=${encodeURIComponent(g.maker)}">${g.maker}</a>
                </td>
                <td>
                  <a href="${BASE_PATH}/genres/?q=${encodeURIComponent(g.genre)}">${g.genre}</a>
                </td>
                <td>${g.releaseDate || '―'}</td>
                <td>${g.price ? g.price.toLocaleString() + '円' : '―'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    document.getElementById('page-content').innerHTML = html;

    // 関連セクション（同ジャンルや同メーカーの別フィルタへの誘導）
    renderRelated(filtered, groupKey, BASE_PATH);
  }

  /* ────────── 関連ページ自動生成（Priority 4） ────────── */

  function renderRelated(filtered, currentGroupKey, BASE_PATH) {
    const relatedEl = document.getElementById('related-section');
    if (!relatedEl) return;

    // 同ジャンル・同メーカーのリンクを収集
    const genres = [...new Set(filtered.map(g => g.genre))].slice(0, 5);
    const makers = [...new Set(filtered.map(g => g.maker))].slice(0, 5);

    let html = '<div class="related-links">';

    if (currentGroupKey !== 'genre' && genres.length) {
      html += `<div class="related-links__group">
        <h3 class="related-links__title">同じジャンルを探す</h3>
        <div class="related-links__items">
          ${genres.map(g => `<a href="${BASE_PATH}/genres/?q=${encodeURIComponent(g)}" class="related-link-chip">${g}</a>`).join('')}
        </div>
      </div>`;
    }

    if (currentGroupKey !== 'maker' && makers.length) {
      html += `<div class="related-links__group">
        <h3 class="related-links__title">同じメーカーを探す</h3>
        <div class="related-links__items">
          ${makers.map(m => `<a href="${BASE_PATH}/makers/?q=${encodeURIComponent(m)}" class="related-link-chip">${m}</a>`).join('')}
        </div>
      </div>`;
    }

    html += `<div class="related-links__group">
      <h3 class="related-links__title">関連ページ</h3>
      <div class="related-links__items">
        <a href="/tools/sfc-checker/" class="related-link-chip">🎮 SFCチェッカーで管理する</a>
        <a href="/articles/all-sfc-games.html" class="related-link-chip">📋 SFC全タイトル一覧</a>
        <a href="/articles/premium-sfc-games.html" class="related-link-chip">💎 プレミアソフトランキング</a>
      </div>
    </div>`;

    html += '</div>';
    relatedEl.innerHTML = html;
  }

  /* ────────── パンくずリスト ────────── */

  function renderBreadcrumb(items) {
    const nav = document.getElementById('breadcrumb');
    if (!nav) return;
    const ol = document.createElement('ol');
    items.forEach((item, i) => {
      const li = document.createElement('li');
      if (item.path !== undefined && i < items.length - 1) {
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

    // JSON-LD
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        ...(item.path !== undefined ? { item: 'https://dragon-tools.net/' + item.path } : {}),
      })),
    });
    document.head.appendChild(script);
  }

})();
