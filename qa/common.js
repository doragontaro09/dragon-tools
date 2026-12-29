const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8787';
const results = [];
function check(id, ok, detail='') { results.push({id, ok, detail}); console.log((ok?'PASS':'FAIL')+' '+id+(detail?' | '+detail:'')); }
async function newCtx(browser, opts={}) {
  const ctx = await browser.newContext(opts);
  ctx.blocked = [];
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(BASE+'/') || u.startsWith('blob:') || u.startsWith('data:')) return r.continue(); ctx.blocked.push(u); return r.abort(); });
  return ctx;
}
function watch(page) { const e = { console:[], page:[], bad:[] };
  page.on('console', m => { if (m.type()==='error') e.console.push(m.text()+' @'+(m.location().url||'')); });
  page.on('pageerror', x => e.page.push(x.message));
  page.on('response', r => { if (r.status()>=400) e.bad.push(r.status()+' '+r.url()); });
  return e; }
module.exports = { chromium, BASE, results, check, newCtx, watch };
