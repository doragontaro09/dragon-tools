/**
 * Dragon Tools - SEO ユーティリティ
 * canonical / OGP / GA4 / BreadcrumbList JSON-LD を一括管理
 *
 * 使い方:
 *   <script defer src="/assets/js/components/seo.js"></script>
 *   <script>
 *     window.DragonSEO = {
 *       title: "SFCチェッカー | Dragon Tools",
 *       description: "スーパーファミコン全1447タイトルを管理できる無料チェッカー。",
 *       path: "tools/sfc-checker/",       // ドメイン後のパス（末尾スラッシュあり）
 *       breadcrumb: [
 *         { name: "ホーム", path: "" },
 *         { name: "ゲームツール", path: "games/" },
 *         { name: "SFCチェッカー" }        // 最後は path 不要
 *       ],
 *       ogType: "website",                // 省略時 "website"
 *       ogImage: "/assets/og/sfc-checker.png"  // 省略時はデフォルト画像
 *     };
 *   </script>
 *
 * ※ window.DragonSEO は seo.js より前に定義してください（インラインスクリプト推奨）
 */

(function () {
  "use strict";

  /* ── 設定 ─────────────────────────────────────── */
  const SITE = {
    baseUrl: "https://dragon-tools.net",
    siteName: "Dragon Tools",
    defaultTitle: "Dragon Tools — ゲーム・仕事・生活で使える便利ツール集",
    defaultDescription:
      "スーファミチェッカー・粗利計算・青果POP生成など、ゲームから仕事・生活まで使える無料Webツール集。登録不要ですぐ使えます。",
    defaultOgImage: "/assets/og/default.png",
    ga4Id: "G-WBECEJGKGD",
    twitterHandle: "", // 例: "@dragon_tools
  };

  /* ── ヘルパー ──────────────────────────────────── */
  function setMeta(name, content, isProperty = false) {
    if (!content) return;
    const attr = isProperty ? "property" : "name";
    let el = document.querySelector(`meta[${attr}="${name}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setLink(rel, href) {
    if (!href) return;
    let el = document.querySelector(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement("link");
      el.setAttribute("rel", rel);
      document.head.appendChild(el);
    }
    el.setAttribute("href", href);
  }

  function injectJsonLd(data) {
    // 既存の BreadcrumbList を上書き
    const existing = document.querySelector(
      'script[type="application/ld+json"][data-dragon-seo]'
    );
    if (existing) existing.remove();
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.dataset.dragonSeo = "1";
    s.textContent = JSON.stringify(data, null, 2);
    document.head.appendChild(s);
  }

  /* ── GA4 ───────────────────────────────────────── */
  function injectGA4(measurementId) {
    if (!measurementId || document.querySelector(`script[src*="gtag"]`)) return;
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    gtag("js", new Date());
    gtag("config", measurementId);
  }

  /* ── メイン ────────────────────────────────────── */
  function init() {
    const cfg = window.DragonSEO || {};
    const title = cfg.title || SITE.defaultTitle;
    const description = cfg.description || SITE.defaultDescription;
    const path = cfg.path !== undefined ? cfg.path : "";
    const canonicalUrl = `${SITE.baseUrl}/${path}`;
    const ogType = cfg.ogType || "website";
    const ogImage =
      SITE.baseUrl + (cfg.ogImage || SITE.defaultOgImage);

    /* title */
    document.title = title;

    /* description */
    setMeta("description", description);

    /* canonical */
    setLink("canonical", canonicalUrl);

    /* OGP */
    setMeta("og:type", ogType, true);
    setMeta("og:title", title, true);
    setMeta("og:description", description, true);
    setMeta("og:url", canonicalUrl, true);
    setMeta("og:image", ogImage, true);
    setMeta("og:site_name", SITE.siteName, true);
    setMeta("og:locale", "ja_JP", true);

    /* Twitter Card */
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);
    setMeta("twitter:image", ogImage);
    if (SITE.twitterHandle) setMeta("twitter:site", SITE.twitterHandle);

    /* BreadcrumbList JSON-LD */
    const breadcrumb = cfg.breadcrumb || [{ name: "ホーム" }];
    const itemListElement = breadcrumb.map((item, i) => {
      const entry = {
        "@type": "ListItem",
        position: i + 1,
        name: item.name,
      };
      if (item.path !== undefined) {
        entry.item = `${SITE.baseUrl}/${item.path}`;
      }
      return entry;
    });

    injectJsonLd({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement,
    });

    /* WebSite JSON-LD（トップページのみ）*/
    if (path === "" || path === "/") {
      const ws = document.createElement("script");
      ws.type = "application/ld+json";
      ws.dataset.dragonSeo = "website";
      ws.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        url: SITE.baseUrl + "/",
        name: SITE.siteName,
        description: SITE.defaultDescription,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE.baseUrl}/search/?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      });
      document.head.appendChild(ws);
    }

    /* GA4 */
    const ga4Id = cfg.ga4Id || SITE.ga4Id;
    if (ga4Id) injectGA4(ga4Id);
  }

  /* DOMContentLoaded 前でも後でも動作 */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
