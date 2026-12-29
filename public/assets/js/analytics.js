/**
 * analytics.js — Dragon Tools GA4 計測設定
 * GTM または gtag.js どちらでも使えるイベント定義
 *
 * 使い方:
 *   <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
 *   <script>
 *     window.dataLayer = window.dataLayer || [];
 *     function gtag(){dataLayer.push(arguments);}
 *     gtag('js', new Date());
 *     gtag('config', 'G-XXXXXXXXXX');
 *   </script>
 *
 * GA4 測定IDをここに入力してください:
 */

// const GA4_MEASUREMENT_ID = 'G-XXXXXXXXXX'; // ← ここを書き換える

/**
 * ツール送信イベント
 * @param {string} toolSlug
 * @param {string} category
 * @param {number} inputCount
 */
function trackToolSubmit(toolSlug, category, inputCount = 0) {
  DragonTools.gtag_event('tool_submit', {
    tool_slug: toolSlug,
    category: category,
    input_count: inputCount,
    page_type: 'tool',
  });
}

/**
 * ツール結果表示イベント
 * @param {string} toolSlug
 * @param {string} category
 * @param {boolean} hasError
 */
function trackToolResult(toolSlug, category, hasError = false) {
  DragonTools.gtag_event('tool_result_view', {
    tool_slug: toolSlug,
    category: category,
    has_error: hasError,
    page_type: 'tool',
  });
}

/**
 * ランキングクリックイベント
 * @param {string} rankingSlug
 * @param {string} itemSlug
 * @param {number} position
 */
function trackRankingClick(rankingSlug, itemSlug, position) {
  DragonTools.gtag_event('ranking_click', {
    ranking_slug: rankingSlug,
    item_slug: itemSlug,
    position: position,
    page_type: 'ranking',
  });
}

/**
 * 関連ツールクリック
 * @param {string} sourceSlug
 * @param {string} targetSlug
 * @param {string} section
 */
function trackRelatedToolClick(sourceSlug, targetSlug, section) {
  DragonTools.gtag_event('related_tool_click', {
    source_slug: sourceSlug,
    target_slug: targetSlug,
    section: section,
  });
}

/**
 * アフィリエイトクリック
 * @param {string} merchant  'amazon' | 'rakuten' など
 * @param {string} itemId
 * @param {string} pageType
 */
function trackAffiliateClick(merchant, itemId, pageType) {
  DragonTools.gtag_event('affiliate_click', {
    merchant: merchant,
    item_id: itemId,
    page_type: pageType,
  });
}

/**
 * お気に入りトグル (app.js の toggleFavorite でも送信済み)
 * @param {string} itemId
 * @param {boolean} newState
 */
function trackFavoriteToggle(itemId, newState) {
  DragonTools.gtag_event('favorite_toggle', {
    item_id: itemId,
    new_state: newState,
  });
}

/**
 * CSVエクスポート
 * @param {string} format
 * @param {number} itemCount
 */
function trackChecklistExport(format, itemCount) {
  DragonTools.gtag_event('checklist_export', {
    format: format,
    item_count: itemCount,
  });
}

window.Analytics = {
  trackToolSubmit,
  trackToolResult,
  trackRankingClick,
  trackRelatedToolClick,
  trackAffiliateClick,
  trackFavoriteToggle,
  trackChecklistExport,
};
