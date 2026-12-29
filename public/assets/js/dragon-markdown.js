/**
 * Dragon Tools - Markdownエンジン（軽量版）
 * ビルド不要でMarkdownをHTMLに変換します。
 *
 * 対応記法:
 *   # h1  ## h2  ### h3
 *   **太字**  *斜体*
 *   - リスト  1. 番号リスト
 *   [リンク](URL)  ![画像](URL)
 *   `コード`  ```コードブロック```
 *   --- 水平線
 *   > 引用
 *   空行で段落分け
 *
 * フロントマター（--- で囲まれたYAML）も解析します。
 */

const DragonMarkdown = (() => {
  'use strict';

  /* ── フロントマター解析 ── */
  function parseFrontMatter(text) {
    const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!match) return { meta: {}, body: text };

    const meta = {};
    match[1].split('\n').forEach(line => {
      const [key, ...vals] = line.split(':');
      if (!key) return;
      let val = vals.join(':').trim();
      // 配列対応: [a, b, c]
      if (val.startsWith('[') && val.endsWith(']')) {
        val = val.slice(1, -1).split(',').map(s => s.trim());
      }
      meta[key.trim()] = val;
    });

    return { meta, body: match[2] };
  }

  /* ── Markdown → HTML変換 ── */
  function toHTML(markdown) {
    let html = markdown;

    // コードブロック（先に処理してエスケープを保護）
    const codeBlocks = [];
    html = html.replace(/```[\w]*\n([\s\S]*?)```/g, (_, code) => {
      const i = codeBlocks.length;
      codeBlocks.push(`<pre class="md-code-block"><code>${_escape(code.trim())}</code></pre>`);
      return `%%CODE_BLOCK_${i}%%`;
    });

    // 見出し
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

    // 水平線
    html = html.replace(/^---$/gm, '<hr>');

    // 引用
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

    // 番号リスト
    html = html.replace(/((?:^\d+\. .+\n?)+)/gm, match => {
      const items = match.trim().split('\n')
        .map(l => l.replace(/^\d+\. /, ''))
        .map(l => `<li>${l}</li>`)
        .join('');
      return `<ol>${items}</ol>`;
    });

    // 箇条書きリスト
    html = html.replace(/((?:^[-*] .+\n?)+)/gm, match => {
      const items = match.trim().split('\n')
        .map(l => l.replace(/^[-*] /, ''))
        .map(l => `<li>${l}</li>`)
        .join('');
      return `<ul>${items}</ul>`;
    });

    // インライン記法
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 段落（空行で区切る）
    html = html.split(/\n\n+/).map(block => {
      block = block.trim();
      if (!block) return '';
      // ブロック要素はそのまま
      if (/^<(h[1-6]|ul|ol|blockquote|pre|hr|div|section|table)/.test(block)) return block;
      if (block.startsWith('%%CODE_BLOCK_')) return block;
      return `<p>${block.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    // コードブロック復元
    codeBlocks.forEach((code, i) => {
      html = html.replace(`%%CODE_BLOCK_${i}%%`, code);
    });

    return html;
  }

  function _escape(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ── Markdownファイルをfetchして表示 ── */
  async function renderFromFile(url, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return null;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
      const text = await res.text();
      return renderFromText(text, containerId);
    } catch (e) {
      el.innerHTML = '<p>コンテンツの読み込みに失敗しました。</p>';
      return null;
    }
  }

  /* ── テキストから直接レンダリング ── */
  function renderFromText(text, containerId) {
    const { meta, body } = parseFrontMatter(text);
    const html = toHTML(body);

    const el = document.getElementById(containerId);
    if (el) el.innerHTML = html;

    return { meta, html };
  }

  return { parseFrontMatter, toHTML, renderFromFile, renderFromText };
})();
