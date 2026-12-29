/**
 * ads.js — Dragon Tools AdSense 広告管理
 *
 * 使い方:
 * 1. AdSenseのパブリッシャーID (ca-pub-XXXXXXXXXX) を下記に設定
 * 2. 各広告スロットのIDを設定
 * 3. head内にAutoAdsスクリプトを差し込む (initAutoAds)
 *
 * 注意:
 * - 広告は手動枠(.ad-slot)の位置にAdSenseコードを差し込む
 * - 誤クリックを誘う配置は禁止 (AdSenseポリシー準拠)
 * - ボタン直下・直横への配置は避ける
 */

// ── 設定 (本番時に書き換える) ──
const ADSENSE_CONFIG = {
  publisherId: 'ca-pub-1751023640019164', // ← ここに自分のIDを入れる
  slots: {
    topBanner:        'SLOT_ID_1',  // ← 各スロットIDを入れる
    midContent:       'SLOT_ID_2',
    bottomBanner:     'SLOT_ID_3',
    sidebarDesktop:   'SLOT_ID_4',
  },
};

/**
 * Auto Ads スクリプトをheadに挿入する
 * ページ共通のHTMLテンプレートからも呼べる
 */
function initAutoAds() {
  if (typeof adsbygoogle === 'undefined') {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CONFIG.publisherId}`;
    document.head.appendChild(script);
  }
}

/**
 * 指定コンテナに手動広告枠を差し込む
 * @param {string} containerId  広告を入れる要素のID
 * @param {string} slotKey      ADSENSE_CONFIG.slots のキー
 * @param {'auto'|'rectangle'|'horizontal'} format
 */
function injectAdSlot(containerId, slotKey, format = 'auto') {
  const container = document.getElementById(containerId);
  if (!container) return;

  // 開発中はプレースホルダーを表示
  if (ADSENSE_CONFIG.publisherId === 'ca-pub-XXXXXXXXXX') {
    container.innerHTML = `<div class="ad-slot__placeholder">【広告枠: ${slotKey}】</div>`;
    return;
  }

  const ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  ins.setAttribute('data-ad-client', ADSENSE_CONFIG.publisherId);
  ins.setAttribute('data-ad-slot', ADSENSE_CONFIG.slots[slotKey] || '');
  if (format === 'auto') {
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
  } else if (format === 'rectangle') {
    ins.style.width = '300px';
    ins.style.height = '250px';
  } else if (format === 'horizontal') {
    ins.setAttribute('data-ad-format', 'horizontal');
    ins.setAttribute('data-full-width-responsive', 'true');
  }

  container.innerHTML = '';
  container.appendChild(ins);
  try { (adsbygoogle = window.adsbygoogle || []).push({}); } catch(e) {}
}

window.AdsManager = { initAutoAds, injectAdSlot, ADSENSE_CONFIG };
