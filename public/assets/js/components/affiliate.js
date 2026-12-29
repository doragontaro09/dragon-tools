/**
 * Dragon Tools - アフィリエイト導線コンポーネント
 *
 * URL設定は data/content/affiliate-urls.json で一元管理。
 * 承認後はそのJSONの enabled と ID を書き換えるだけで全ページに反映されます。
 *
 * 使い方:
 *   await DragonAffiliate.render('container-id', { title: 'ゲームタイトル', type: 'game' });
 *   DragonAffiliate.renderForGame(gameObj, targetElement);   // 動的ゲームページ用
 */
const DragonAffiliate = (() => {
  let _config = null;

  async function _loadConfig() {
    if (_config) return _config;
    try {
      const res = await fetch('/data/content/affiliate-urls.json');
      _config = await res.json();
    } catch (e) {
      _config = {
        amazon: { enabled: false, associateTag: 'XXXXXXXX-22', searchUrlTemplate: 'https://www.amazon.co.jp/s?k={query}&tag={tag}' },
        rakuten: { enabled: false, affiliateId: '', searchUrlTemplate: 'https://search.rakuten.co.jp/search/mall/{query}/' },
        surugaya: { enabled: false, affiliateParam: '', searchUrlTemplate: 'https://www.suruga-ya.jp/search?category=&search_word={query}', sellUrlTemplate: 'https://www.suruga-ya.jp/search?category=&search_word={query}', showSell: true },
      };
    }
    return _config;
  }

  function _addParam(u, kv) { return u + (u.indexOf('?') >= 0 ? '&' : '?') + kv; }

  // config と検索語から、購入/買取ボタンのHTMLを生成
  function _buildLinksHtml(cfg, query) {
    const q = encodeURIComponent(query);
    const out = [];

    // Amazon
    if (cfg.amazon) {
      let u = (cfg.amazon.searchUrlTemplate || '').replace('{query}', q).replace('{tag}', encodeURIComponent(cfg.amazon.associateTag || ''));
      out.push(`<a href="${u}" class="buy-btn buy-btn--amazon" target="_blank" rel="noopener noreferrer sponsored">Amazonで探す</a>`);
    }
    // 楽天
    if (cfg.rakuten) {
      let u = (cfg.rakuten.searchUrlTemplate || '').replace('{query}', q);
      if (cfg.rakuten.enabled && cfg.rakuten.affiliateId) {
        const t = encodeURIComponent(u);
        u = 'https://hb.afl.rakuten.co.jp/hgc/' + encodeURIComponent(cfg.rakuten.affiliateId) + '/?pc=' + t + '&m=' + t;
      }
      out.push(`<a href="${u}" class="buy-btn buy-btn--rakuten" target="_blank" rel="noopener noreferrer sponsored">楽天市場で探す</a>`);
    }
    // 駿河屋（買う）
    if (cfg.surugaya) {
      let u = (cfg.surugaya.searchUrlTemplate || '').replace('{query}', q);
      if (cfg.surugaya.enabled && cfg.surugaya.affiliateParam) u = _addParam(u, cfg.surugaya.affiliateParam);
      out.push(`<a href="${u}" class="buy-btn buy-btn--surugaya" target="_blank" rel="noopener noreferrer sponsored">駿河屋で探す</a>`);
      // 駿河屋（売る/買取）
      if (cfg.surugaya.showSell && cfg.surugaya.sellUrlTemplate) {
        let s = cfg.surugaya.sellUrlTemplate.replace('{query}', q);
        if (cfg.surugaya.enabled && cfg.surugaya.affiliateParam) s = _addParam(s, cfg.surugaya.affiliateParam);
        out.push(`<a href="${s}" class="buy-btn buy-btn--surugaya-sell" target="_blank" rel="noopener noreferrer sponsored">駿河屋に売る（買取）</a>`);
      }
    }
    return out.join('');
  }

  async function render(containerId, { title, type = 'game' }) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const cfg = await _loadConfig();
    const query = type === 'game' ? `${title} スーパーファミコン` : title;
    el.innerHTML = `
      <div class="game-buy">
        <p class="game-buy__title">🛒 ${title} を探す・相場を調べる</p>
        <div class="game-buy__links">${_buildLinksHtml(cfg, query)}</div>
        <p class="game-buy__note">※ 外部サイトに移動します。中古購入時は状態（箱・説明書・端子）と動作確認をご確認ください。</p>
      </div>`;
  }

  // 動的ゲームページ（sfc-game-detail.js）用：ゲームオブジェクト＋対象要素
  async function renderForGame(game, element) {
    if (!element) return;
    const cfg = await _loadConfig();
    const title = (game && (game.title || game.title_ja)) || '';
    const query = `${title} スーパーファミコン`;
    element.innerHTML = `<div class="game-buy__links">${_buildLinksHtml(cfg, query)}</div>`;
  }

  return { render, renderForGame };
})();

/**
 * Dragon Tools - 共通CTA（行動喚起）コンポーネント
 * <div id="site-cta"></div> を置くだけで自動挿入
 */
(function () {
  function renderCTA() {
    const el = document.getElementById('site-cta');
    if (!el) return;
    el.innerHTML = `
      <div class="site-cta">
        <div class="site-cta__item">
          <a href="/tools/sfc-checker/" class="site-cta__btn">
            🎮 SFCチェッカーはこちら
            <span class="site-cta__sub">全1447タイトルを管理</span>
          </a>
        </div>
        <div class="site-cta__item">
          <a href="/articles/" class="site-cta__btn">
            📖 人気記事はこちら
            <span class="site-cta__sub">SFC攻略・レトロゲーム情報</span>
          </a>
        </div>
        <div class="site-cta__item">
          <a href="/tools/gross-profit-calculator/" class="site-cta__btn">
            🛠️ 便利ツールはこちら
            <span class="site-cta__sub">粗利計算・年齢計算など</span>
          </a>
        </div>
      </div>`;
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderCTA);
  } else {
    renderCTA();
  }
})();
