/**
 * Dragon Tools - パンくずリスト共通コンポーネント
 *
 * seo.js と連携して BreadcrumbList JSON-LD を生成します。
 * このファイルは HTML の <nav class="breadcrumb"> 要素を自動構築します。
 *
 * ■ 前提: window.DragonSEO.breadcrumb が設定されていること
 *
 * ■ HTML側:
 *   <nav class="breadcrumb" id="breadcrumb" aria-label="パンくずリスト"></nav>
 */

(function () {
  "use strict";

  const SITE_BASE = "https://dragon-tools.net";

  function renderBreadcrumb() {
    const nav = document.getElementById("breadcrumb");
    if (!nav) return;

    const cfg = window.DragonSEO || {};
    const items = cfg.breadcrumb;

    /* breadcrumb未指定ならホームのみ */
    const list =
      items && items.length
        ? items
        : [{ name: "ホーム", path: "" }];

    const ol = document.createElement("ol");
    ol.setAttribute("itemscope", "");
    ol.setAttribute("itemtype", "https://schema.org/BreadcrumbList");

    list.forEach((item, i) => {
      const li = document.createElement("li");
      li.setAttribute("itemprop", "itemListElement");
      li.setAttribute("itemscope", "");
      li.setAttribute("itemtype", "https://schema.org/ListItem");

      const isLast = i === list.length - 1;

      if (!isLast && item.path !== undefined) {
        const a = document.createElement("a");
        a.href = `/${item.path}`;
        a.setAttribute("itemprop", "item");
        const nameSpan = document.createElement("span");
        nameSpan.setAttribute("itemprop", "name");
        nameSpan.textContent = item.name;
        a.appendChild(nameSpan);
        li.appendChild(a);
      } else {
        const span = document.createElement("span");
        span.setAttribute("itemprop", "name");
        span.setAttribute("aria-current", "page");
        span.textContent = item.name;
        li.appendChild(span);
      }

      /* position meta */
      const meta = document.createElement("meta");
      meta.setAttribute("itemprop", "position");
      meta.setAttribute("content", String(i + 1));
      li.appendChild(meta);

      ol.appendChild(li);
    });

    nav.appendChild(ol);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderBreadcrumb);
  } else {
    renderBreadcrumb();
  }
})();
