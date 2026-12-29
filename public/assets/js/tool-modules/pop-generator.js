/**
 * tool-modules/pop-generator.js — 青果POPジェネレーター
 */

'use strict';

const COLORS = {
  red:    { bg: '#e00011', text: '#fff', accent: '#fff' },
  green:  { bg: '#1a7a1a', text: '#fff', accent: '#ffe900' },
  orange: { bg: '#e06000', text: '#fff', accent: '#fff' },
  blue:   { bg: '#0044bb', text: '#fff', accent: '#ffe900' },
  yellow: { bg: '#ffe900', text: '#111', accent: '#e00011' },
};

function renderPOP() {
  const name    = document.getElementById('pop-name').value.trim()   || '商品名';
  const origin  = document.getElementById('pop-origin').value.trim() || '';
  const price   = document.getElementById('pop-price').value.trim()  || '';
  const unit    = document.getElementById('pop-unit').value          || '円';
  const colorKey= document.getElementById('pop-color').value         || 'red';
  const taxNote = document.getElementById('pop-tax').checked;

  const col = COLORS[colorKey] || COLORS.red;
  const preview = document.getElementById('popPreview');

  preview.style.background = col.bg;
  preview.style.color      = col.text;

  preview.innerHTML = `
    ${origin ? `<div style="font-size:1.1rem;font-weight:700;color:${col.accent};margin-bottom:4px;">【${origin}産】</div>` : ''}
    <div style="font-size:2.2rem;font-weight:900;line-height:1.1;margin-bottom:8px;">${name}</div>
    ${price ? `
      <div style="display:flex;align-items:baseline;justify-content:center;gap:4px;">
        <span style="font-size:4.5rem;font-weight:900;color:${col.accent};line-height:1;">${Number(price).toLocaleString()}</span>
        <span style="font-size:1.6rem;font-weight:700;color:${col.accent};">${unit}</span>
      </div>
      ${taxNote ? `<div style="font-size:0.75rem;margin-top:6px;opacity:0.85;">※税込価格</div>` : ''}
    ` : ''}
  `;

  document.getElementById('popActions').classList.remove('is-hidden');

  if (window.Analytics) Analytics.trackToolSubmit('pop-generator', 'supermarket', 4);
}

function printPOP() {
  window.print();
}

function resetPOP() {
  ['pop-name','pop-origin','pop-price'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('pop-color').value = 'red';
  document.getElementById('pop-tax').checked = true;
  document.getElementById('popPreview').innerHTML = '<span style="color:#ccc;font-size:1rem;">プレビューがここに表示されます</span>';
  document.getElementById('popActions').classList.add('is-hidden');
}

// Live preview on input
document.addEventListener('DOMContentLoaded', () => {
  ['pop-name','pop-origin','pop-price','pop-unit','pop-color','pop-tax'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', renderPOP);
    document.getElementById(id)?.addEventListener('change', renderPOP);
  });
});

window.POPTool = { renderPOP, printPOP, resetPOP };
