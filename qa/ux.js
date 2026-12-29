const { chromium, BASE, results, check, newCtx, watch } = require('./common');
const fs=require('fs');
(async()=>{
  const browser=await chromium.launch();
  const ctx=await newCtx(browser,{viewport:{width:390,height:844}}); const page=await ctx.newPage(); const errs=watch(page);
  const open=async()=>{ await page.click('#searchOpenBtn'); };
  const q=async v=>{ await page.fill('#searchInput',''); await page.fill('#searchInput',v); return page.evaluate(()=>({items:[...document.querySelectorAll('.search-result-item')].map(a=>({t:a.querySelector('.search-result-item__title').textContent,k:a.querySelector('.search-result-item__meta').textContent.split(' · ')[0],h:a.getAttribute('href')})), msg:document.querySelector('#searchResults .empty-state__title')?.textContent||null}))};
  const brief=r=>r.msg||r.items.map(i=>i.k+':'+i.t.slice(0,22)).join(' / ');
  await page.goto(BASE+'/'); await open(); await page.waitForLoadState('networkidle');
  let r=await q('クロノ・トリガー'); check('search:chrono-first', r.items[0]?.h==='/sfc/games/sfc-0281/' && r.items.some(i=>i.k==='記事'), brief(r));
  for(const i of r.items){ const res=await ctx.request.get(BASE+i.h); check('search:hit-200 '+i.h, res.status()===200); }
  await page.locator('.search-result-item').first().click(); await page.waitForLoadState(); check('search:click-navigates', page.url().endsWith('/sfc/games/sfc-0281/'), await page.title());
  await page.goto(BASE+'/'); await open(); await page.waitForLoadState('networkidle');
  const variants=['ｸﾛﾉ･ﾄﾘｶﾞｰ','クロノ･トリガー','ＦＦ６','ff6','ＲＰＧ','rpg','ｓｆｃ','クロノ','クロノトリガー','くろのとりがー','クロノ　トリガー','ゼルダ 神々','ドラゴンクエスト'];
  const table={}; for(const v of variants){ r=await q(v); table[v]={n:r.items.length, top:brief(r).slice(0,150)}; console.log('INFO q=',v,JSON.stringify(table[v])); }
  const eq=async(a,b)=>JSON.stringify((await q(a)).items)===JSON.stringify((await q(b)).items);
  check('search:halfwidth-kana', await eq('ｸﾛﾉ･ﾄﾘｶﾞｰ','クロノ・トリガー')); check('search:fullwidth-alnum', await eq('ＦＦ６','ff6') && await eq('ＲＰＧ','rpg'));
  r=await q('zzzz存在しない語'); check('search:zero', !r.items.length && /ありません/.test(r.msg||''), r.msg);
  r=await q('   '); check('search:blank', !r.items.length && !r.msg);
  let dlg=0; page.on('dialog',d=>{dlg++;d.dismiss()});
  for(const x of ['<img src=x onerror=alert(1)>','<script>alert(1)</script>','"><svg onload=alert(1)>','&amp;<b>太字</b>']){ r=await q(x); const inj=await page.evaluate(()=>document.querySelectorAll('#searchResults img,#searchResults script,#searchResults svg,#searchResults b').length); check('search:html-inert '+x, inj===0 && dlg===0 && (r.msg||'').includes(x), r.msg); }
  await page.fill('#searchInput','あ'.repeat(5000)); check('search:long-input', true);
  await page.click('[aria-label="検索を閉じる"]'); const isOpen=()=>page.evaluate(()=>searchOverlay.classList.contains('is-open'));
  check('search:close-button', !(await isOpen())); await open(); await page.keyboard.press('Escape'); check('search:close-escape', !(await isOpen()));
  await page.keyboard.press('Control+k'); check('search:ctrl-k', await isOpen()); await page.mouse.click(5,830); check('search:close-backdrop', !(await isOpen()));
  console.log('INFO errors', JSON.stringify({p:errs.page, bad:errs.bad}));
  // slow load: hold data JSON
  { const c=await newCtx(browser,{viewport:{width:390,height:844}}); const p=await c.newPage(); let release; const gate=new Promise(s=>release=s);
    await p.route(/\/data\/(games\/sfc|articles\/index|tools\/index)\.json/, async route=>{await gate; await route.continue();});
    await p.goto(BASE+'/',{waitUntil:'commit'}); await p.waitForSelector('#searchOpenBtn'); await p.click('#searchOpenBtn'); await p.type('#searchInput','クロノ・トリガー');
    const m=await p.textContent('#searchResults'); release(); await p.waitForSelector('.search-result-item');
    const first=await p.getAttribute('.search-result-item','href'); check('search:early-input-slow-load', /読み込んでいます/.test(m) && first==='/sfc/games/sfc-0281/' && await p.inputValue('#searchInput')==='クロノ・トリガー', `loading="${m.trim()}" first=${first}`); await c.close(); }
  // header delayed: what can the user do before site.json arrives
  { const c=await newCtx(browser); const p=await c.newPage(); let release; const gate=new Promise(s=>release=s);
    await p.route('**/data/site.json', async route=>{await gate; await route.continue();}); await p.goto(BASE+'/',{waitUntil:'commit'}); await p.waitForSelector('#searchInput',{state:'attached'}); await p.waitForTimeout(500);
    const btn=await p.locator('#searchOpenBtn').count(); await p.keyboard.press('Control+k'); const o=await p.evaluate(()=>searchOverlay.classList.contains('is-open')); console.log('INFO before site.json: searchButton=',btn,'ctrlK opens=',o); release(); await c.close(); }
  // failure then retry
  { const c=await newCtx(browser); const p=await c.newPage(); let fail=true;
    await p.route('**/data/games/sfc.json', route=> fail?route.abort():route.continue()); await p.goto(BASE+'/'); await p.click('#searchOpenBtn'); await p.waitForLoadState('networkidle');
    await p.fill('#searchInput','zzzz'); const m=await p.textContent('#searchResults'); fail=false; await p.click('[aria-label="検索を閉じる"]'); await p.click('#searchOpenBtn'); await p.waitForTimeout(800); await p.fill('#searchInput','クロノ・トリガー'); const f=await p.getAttribute('.search-result-item','href');
    check('search:fetch-fail-then-retry', /読み込めません/.test(m) && f==='/sfc/games/sfc-0281/', m.trim()); await c.close(); }
  // where is search available
  for(const u of ['/games/','/articles/','/articles/chrono-vs-ff6/','/sfc/makers/','/sfc/games/sfc-0281/','/404-nothing/']){ await page.goto(BASE+u); await page.waitForLoadState('networkidle'); console.log('INFO search on',u, await page.evaluate(()=>({btn:!!document.getElementById('searchOpenBtn'),overlay:!!document.getElementById('searchOverlay')}))); }
  // responsive + nav
  for(const w of [360,390,768,1280]){ const c=await newCtx(browser,{viewport:{width:w,height:800},hasTouch:w<768}); const p=await c.newPage(); const ov=[];
    for(const u of ['/','/games/','/articles/','/articles/chrono-trigger-masterpiece/','/articles/recommended-sfc-games','/articles/premium-sfc-games','/sfc/makers/','/sfc/makers/'+encodeURIComponent('スクウェア')+'/','/sfc/makers/'+encodeURIComponent('ビクターインタラクティブソフトウェア-パック-イン-ソフト')+'/','/sfc/genres/','/sfc/years/','/sfc/games/sfc-0281/','/tools/sfc-checker/','/tools/gb-checker/','/tools/n64-checker/','/privacy/','/contact/','/nope/']){
      await p.goto(BASE+u); await p.waitForLoadState('networkidle'); const d=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth); if(d>1) ov.push(decodeURI(u)+' +'+d); }
    check('responsive:'+w+'px no-horizontal-scroll', !ov.length, ov.join(', '));
    await p.goto(BASE+'/'); await p.waitForSelector('#searchOpenBtn',{state:'attached'});
    console.log('INFO',w,'visible', JSON.stringify(await p.evaluate(()=>{const v=s=>{const e=document.querySelector(s); return !!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'}; return {nav:v('.site-nav'),menuBtn:v('#mobileMenuBtn'),searchBtn:v('#searchOpenBtn')}})));
    if(w<768){ await p.click('#mobileMenuBtn'); const hs=await p.$$eval('#mobileNav a',a=>a.map(x=>x.getAttribute('href'))); const st=[]; for(const h of hs) st.push(h+'='+(await c.request.get(BASE+h)).status()); await p.locator('#mobileNav a').first().click(); await p.waitForLoadState(); check('mobile-menu:'+w, st.every(s=>s.endsWith('200')) && new URL(p.url()).pathname===hs[0], st.join(' ')); }
    await c.close(); }
  // home main links
  await page.goto(BASE+'/'); await page.waitForLoadState('networkidle');
  const hl=await page.$$eval('a[href]',a=>[...new Set(a.map(x=>x.getAttribute('href')))]); const bad=[]; for(const h of hl){ const res=await ctx.request.get(new URL(h,BASE+'/').href); if(res.status()!==200) bad.push(h+' '+res.status()); } check('home:links-200 ('+hl.length+')', !bad.length, bad.join(','));
  const newest=await page.$$eval('#articlesGrid a',a=>a.map(x=>x.getAttribute('href')+' '+x.querySelector('.article-card__date').textContent)); check('home:新着6件', newest.length===6, newest.join(' , '));
  check('home:ranking5', await page.locator('#rankingPreview .ranking-card').count()===5);
  console.log('INFO ranking card clickable links', await page.locator('#rankingPreview a').count());
  await page.goto(BASE+'/articles/'); await page.waitForLoadState('networkidle'); const al=await page.$$eval('a[href^="/articles/"]',a=>new Set(a.map(x=>x.getAttribute('href')).filter(h=>h!=='/articles/')).size); console.log('INFO /articles/ distinct article links', al);
  // Japanese URLs via click
  for(const k of ['makers','genres']){ await page.goto(BASE+`/sfc/${k}/`); await page.waitForLoadState('networkidle'); const hs=await page.$$eval(`a[href*="/sfc/${k}/"]`,(a,k)=>[...new Set(a.map(x=>x.getAttribute('href')))].filter(h=>!h.endsWith(`/sfc/${k}/`)), k); const nf=[]; for(const h of hs){ const res=await ctx.request.get(new URL(h,BASE).href); if(res.status()!==200) nf.push(h+' '+res.status()); } check(`jp-url:${k} index links=${hs.length}`, !nf.length && hs.length===(k==='makers'?144:12), nf.slice(0,5).join(','));
    const ja=hs.find(h=>/[ぁ-んァ-ヶ]/.test(decodeURI(h))); await page.click(`a[href="${ja}"]`); await page.waitForLoadState(); await page.reload(); check(`jp-url:${k} click+reload`, decodeURI(page.url()).includes(decodeURI(ja)), decodeURI(page.url())+' '+await page.title()); }
  // 404
  for(const u of ['/nope/','/nope','/sfc/games/sfc-9999/','/sfc/makers/%E5%AD%98%E5%9C%A8%E3%81%97%E3%81%AA%E3%81%84/','/a/b/c/d','/admin.html','/admin','/ai-template.html','/article-check.html','/adsense-check.html','/search/?q=test','/CLAUDE.md','/wrangler.toml','/_headers','/README.md','/%E0%A4%A']){ const res=await ctx.request.get(BASE+u,{maxRedirects:5}); const t=await res.text(); check('404:'+u, res.status()===404 && t.includes('404'), String(res.status())); }
  await page.goto(BASE+'/sfc/games/sfc-9999/x/'); await page.waitForLoadState('networkidle'); check('404:styled-nested', await page.locator('#site-header a').count()>0 && await page.locator('a[href="/"]').count()>0, await page.title());
  // corrupted storage behaviour (observation)
  await page.goto(BASE+'/tools/sfc-checker/'); await page.evaluate(()=>localStorage.setItem('dt_sfc_owned','{broken')); await page.reload(); await page.waitForSelector('#row-sfc-0001'); await page.locator('#row-sfc-0001 td').nth(6).locator('button').click(); console.log('INFO corrupted storage after one click:', await page.evaluate(()=>localStorage.getItem('dt_sfc_owned')));
  // import while filtered view
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForSelector('#row-sfc-0001'); await page.locator('#row-sfc-0001 td').nth(6).locator('button').click(); await page.selectOption('#ownedFilter','owned');
  const csv=fs.readFileSync('export-sfc.csv','utf8'); page.removeAllListeners('dialog'); page.on('dialog',d=>d.accept()); await page.evaluate(()=>openImport()); await page.fill('#importText',csv); await page.click('#importModal button:has-text("インポート")'); console.log('INFO owned-filter after import: rows=',await page.locator('tbody tr').count(),'statOwned=',await page.textContent('#statOwned'));
  // breadcrumbs undefined
  for(const u of ['/articles/premium-sfc-games','/sfc/genres/']){ await page.goto(BASE+u); await page.waitForLoadState('networkidle'); console.log('INFO bad links on',u, JSON.stringify(await page.$$eval('a',a=>a.filter(x=>/undefined|\/category\/|\/sfc\/$/.test(x.getAttribute('href')||'')).map(x=>[x.getAttribute('href'),x.textContent.trim(),x.closest('[id]')?.id||x.parentElement.className])))); }
  await browser.close(); fs.writeFileSync('ux-results.json',JSON.stringify(results,null,1)); console.log('TOTAL',results.filter(r=>r.ok).length,'/',results.length, 'FAILED:',results.filter(r=>!r.ok).map(r=>r.id));
})();
