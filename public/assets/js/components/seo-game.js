/**
 * seo-game.js — Sprint12 Priority 4, 6
 * ゲームページ SEO強化
 * - Game Schema (VideoGame)
 * - Article Schema (Article)
 * - FAQ Schema (FAQPage) — JSON から自動生成
 * - meta keywords 自動生成
 */

window.SeoGame = (function () {
  'use strict';

  function inject(schema) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(schema, null, 2);
    document.head.appendChild(s);
  }

  function setMeta(name, content, prop) {
    if (!content) return;
    const existing = document.querySelector(`meta[name="${name}"]`) ||
                     document.querySelector(`meta[property="${prop || name}"]`);
    if (existing) {
      existing.content = content;
    } else {
      const m = document.createElement('meta');
      if (prop) m.setAttribute('property', prop);
      else m.name = name;
      m.content = content;
      document.head.appendChild(m);
    }
  }

  // ── Game Schema（VideoGame） ─────────────────────────────────────
  function buildGameSchema(G) {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'VideoGame',
      'name': G.title || G.title_ja,
      'gamePlatform': 'Super Famicom',
      'url': location.href,
    };
    if (G.maker)   schema.publisher = { '@type': 'Organization', 'name': G.maker };
    if (G.year || G.release_year)
                   schema.datePublished = `${G.year || G.release_year}-01-01`;
    if (G.genre)   schema.genre = G.genre;
    if (G.summary || G.description) schema.description = G.summary || G.description;
    if (G.difficulty && G.difficulty.label)
                   schema.contentRating = G.difficulty.label;
    if (G.playTime && G.playTime.main)
                   schema.playTime = `PT${G.playTime.main}H`;
    if (G.image || G.cover_image)
                   schema.image = location.origin + (G.image || G.cover_image);
    return schema;
  }

  // ── Article Schema ───────────────────────────────────────────────
  function buildArticleSchema(G) {
    const title = G.title || G.title_ja;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      'headline': `${title} — スーパーファミコン攻略・レビュー`,
      'url': location.href,
      'datePublished': (G.updatedAt || new Date().toISOString().split('T')[0]),
      'dateModified': (G.updatedAt || new Date().toISOString().split('T')[0]),
      'publisher': {
        '@type': 'Organization',
        'name': 'Dragon Tools',
        'url': 'https://dragon-tools.net'
      },
      'description': G.summary || G.description || `${title}のSFCコレクション・攻略・評価情報`,
    };
  }

  // ── FAQ Schema（Priority 4） ─────────────────────────────────────
  function buildFaqSchema(faqList) {
    if (!faqList || !faqList.length) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'mainEntity': faqList.map(item => ({
        '@type': 'Question',
        'name': item.q,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': item.a
        }
      }))
    };
  }

  // ── BreadcrumbList Schema ────────────────────────────────────────
  function buildBreadcrumbSchema(G) {
    const origin = location.origin;
    const title  = G.title || G.title_ja;
    const items  = [
      { name: 'Dragon Tools', url: origin + '/' },
      { name: 'SFCゲーム一覧', url: origin + '/sfc/games/' },
    ];
    if (G.genre) {
      const genreSlug = G.genre.toLowerCase();
      items.push({ name: `${G.genre}`, url: `${origin}/sfc/genres/${genreSlug}/` });
    }
    items.push({ name: title, url: location.href });

    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': items.map((item, i) => ({
        '@type': 'ListItem',
        'position': i + 1,
        'name': item.name,
        'item': item.url
      }))
    };
  }

  // ── meta keywords 自動生成（Priority 6） ─────────────────────────
  function buildKeywords(G) {
    const title = G.title || G.title_ja || '';
    const kws = [
      title,
      G.maker ? `${G.maker} SFC` : null,
      G.genre ? `SFC ${G.genre}` : null,
      `${title} 評価`,
      `${title} レビュー`,
      `${title} おすすめ`,
      `${title} コレクション`,
      `スーパーファミコン ${G.genre || ''}`,
      ...(G.tags || []),
    ].filter(Boolean);
    return [...new Set(kws)].join(', ');
  }

  // ── メイン：全 Schema を注入 ─────────────────────────────────────
  function injectAll(G, articleList) {
    // Game Schema
    inject(buildGameSchema(G));
    // Article Schema
    inject(buildArticleSchema(G));
    // FAQ Schema
    const faqSchema = buildFaqSchema(G.faq);
    if (faqSchema) inject(faqSchema);
    // Breadcrumb
    inject(buildBreadcrumbSchema(G));

    // meta keywords
    setMeta('keywords', buildKeywords(G));
    // OGP 補完（既存 seo.js が対応していない場合）
    const title = G.title || G.title_ja || '';
    const desc  = G.summary || G.description || `${title}のSFC情報`;
    setMeta('og:title',       `${title} — Dragon Tools`, null, 'og:title');
    setMeta('og:description', desc, null, 'og:description');
    setMeta('og:type',        'website', null, 'og:type');
    setMeta('og:url',         location.href, null, 'og:url');
    if (G.image || G.cover_image) {
      setMeta('og:image', location.origin + (G.image || G.cover_image), null, 'og:image');
    }
    // Twitter Card
    setMeta('twitter:card',        'summary');
    setMeta('twitter:title',       `${title} — Dragon Tools`);
    setMeta('twitter:description', desc);

    // <title> タグ更新
    const currentTitle = document.title;
    if (!currentTitle || currentTitle === 'Dragon Tools') {
      document.title = `${title} | スーパーファミコン情報 | Dragon Tools`;
    }

    // canonical（なければ挿入）
    if (!document.querySelector('link[rel="canonical"]')) {
      const link = document.createElement('link');
      link.rel  = 'canonical';
      link.href = location.href.split('?')[0];
      document.head.appendChild(link);
    }
  }

  return { injectAll, buildFaqSchema, buildGameSchema };
})();
