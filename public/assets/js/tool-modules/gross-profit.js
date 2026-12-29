/**
 * tool-modules/gross-profit.js — 粗利率計算ツール
 */

'use strict';

function calcGrossProfit() {
  const sellingPrice = parseFloat(document.getElementById('sellingPrice').value);
  const costPrice    = parseFloat(document.getElementById('costPrice').value);
  const panel        = document.getElementById('grossProfitResult');
  const errEl        = document.getElementById('grossProfitError');

  errEl.textContent = '';

  if (isNaN(sellingPrice) || isNaN(costPrice)) {
    errEl.textContent = '売価と原価を入力してください';
    panel.classList.add('is-hidden');
    if (window.Analytics) Analytics.trackToolResult('gross-profit-calculator', 'excel-tools', true);
    return;
  }
  if (sellingPrice <= 0) {
    errEl.textContent = '売価は0より大きい値を入力してください';
    panel.classList.add('is-hidden');
    return;
  }

  const grossProfit     = sellingPrice - costPrice;
  const grossProfitRate = (grossProfit / sellingPrice) * 100;
  const markupRate      = costPrice > 0 ? (grossProfit / costPrice) * 100 : null;

  document.getElementById('gp-value').textContent  = `¥${grossProfit.toLocaleString()}`;
  document.getElementById('gp-rate').textContent   = `${grossProfitRate.toFixed(1)}%`;
  document.getElementById('gp-markup').textContent = markupRate !== null ? `${markupRate.toFixed(1)}%` : '—';
  document.getElementById('gp-sell').textContent   = `¥${sellingPrice.toLocaleString()}`;
  document.getElementById('gp-cost').textContent   = `¥${costPrice.toLocaleString()}`;

  panel.classList.remove('is-hidden');

  if (window.Analytics) {
    Analytics.trackToolSubmit('gross-profit-calculator', 'excel-tools', 2);
    Analytics.trackToolResult('gross-profit-calculator', 'excel-tools', false);
  }

  DragonTools.gtag_event('tool_submit', {
    tool_slug: 'gross-profit-calculator',
    category: 'excel-tools',
    page_type: 'tool',
  });
}

function resetGrossProfit() {
  document.getElementById('sellingPrice').value = '';
  document.getElementById('costPrice').value    = '';
  document.getElementById('grossProfitResult').classList.add('is-hidden');
  document.getElementById('grossProfitError').textContent = '';
  document.getElementById('sellingPrice').focus();
}

// Enter key submits
document.addEventListener('DOMContentLoaded', () => {
  ['sellingPrice', 'costPrice'].forEach(id => {
    document.getElementById(id)?.addEventListener('keydown', e => {
      if (e.key === 'Enter') calcGrossProfit();
    });
  });
});

window.GrossProfitTool = { calcGrossProfit, resetGrossProfit };
