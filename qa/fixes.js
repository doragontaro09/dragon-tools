// 修正5項目の専用試験。合成データのみ。localhost 以外の通信は遮断。
const fs=require('fs'), path=require('path');
const { chromium, BASE, results, check, newCtx } = require('./common');
const ROOT=process.env.SITE_ROOT || path.join(__dirname,'..','public');
const enc=encodeURIComponent;
(async()=>{
  const browser=await chromium.launch();
  const ctx=await newCtx(browser,{viewport:{width:390,height:844},acceptDownloads:true}); const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  const go=async u=>{ await page.goto(BASE+u); await page.waitForLoadState('networkidle'); };
  const isOpen=()=>page.evaluate(()=>!!document.getElementById('searchOverlay')?.classList.contains('is-open'));

  // 1. 検索オーバーレイ: ページの系統ごと + 元からある16ページ
  const all=[]; (function walk(d){ for(const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); e.isDirectory()?walk(p):p.endsWith('.html')&&all.push(path.relative(ROOT,p)); } })(ROOT);
  const url=f=>'/'+f.replace(/(^|\/)index\.html$/,'$1').replace(/\.html$/,'').split('/').map(enc).join('/');
  const withApp=all.filter(f=>/assets\/js\/app\./.test(fs.readFileSync(path.join(ROOT,f),'utf8')));
  const original=withApp.filter(f=>fs.readFileSync(path.join(ROOT,f),'utf8').includes('id="searchOverlay"'));
  const samples=['/articles/','/articles/chrono-vs-ff6/','/articles/n64-mario64/','/sfc/makers/','/sfc/genres/','/sfc/years/','/sfc/games/','/sfc/games/sfc-0281/','/sfc/makers/'+enc('任天堂')+'/','/sfc/years/1995/','/about/','/privacy/','/contact/','/terms','/game-finder/','/sfc-history/','/no-such-page/',...original.map(url)];
  for(const u of samples){
    await go(u); const n=decodeURIComponent(u);
    try{
      await page.click('#searchOpenBtn',{timeout:3000}); const a=await isOpen();
      const focus=await page.evaluate(()=>document.activeElement?.id);
      await page.keyboard.type('クロノ・トリガー'); await page.waitForSelector('.search-result-item',{timeout:5000});
      const first=await page.getAttribute('.search-result-item','href');
      const ev=await page.evaluate(()=>(window.dataLayer||[]).filter(x=>x&&x.event==='search_internal').length);
      await page.keyboard.press('Escape'); const esc=!(await isOpen());
      await page.keyboard.press('Control+k'); const k=await isOpen();
      await page.click('#searchOverlay .search-box__input-row button',{timeout:3000}); const x=!(await isOpen());
      await page.keyboard.press('Control+k'); await page.mouse.click(5,840); const bg=!(await isOpen());
      const count=await page.locator('#searchOverlay').count();
      check('search-ui:'+n, a&&focus==='searchInput'&&first==='/sfc/games/sfc-0281/'&&ev>0&&esc&&k&&x&&bg&&count===1, `open=${a} focus=${focus} first=${first} gaEvents=${ev} esc=${esc} ctrlK=${k} close=${x} backdrop=${bg} overlays=${count}`);
    }catch(e){ check('search-ui:'+n,false,e.message.split('\n')[0]); }
  }
  // 低速読み込み中の表示（生成されるオーバーレイ）
  { const c=await newCtx(browser); const p=await c.newPage(); let release; const gate=new Promise(s=>release=s);
    await p.route(/\/data\/(games\/sfc|articles\/index|tools\/index)\.json/, async r=>{await gate; await r.continue();});
    await p.goto(BASE+'/sfc/games/sfc-0281/',{waitUntil:'commit'});
    try{ await p.click('#searchOpenBtn',{timeout:5000}); await p.keyboard.type('クロノ'); const m=await p.textContent('#searchResults',{timeout:2000}); release(); await p.waitForSelector('.search-result-item',{timeout:5000});
      check('search-ui:loading-message',/読み込んでいます/.test(m),m.trim()); }catch(e){ release(); check('search-ui:loading-message',false,e.message.split('\n')[0]); }
    await c.close(); }

  // 2. 記事一覧
  const idx=JSON.parse(fs.readFileSync(path.join(ROOT,'data/articles/index.json')));
  await go('/articles/');
  const hrefs=await page.$$eval('.article-list a.article-card',a=>a.map(x=>x.getAttribute('href')));
  const slugs=hrefs.map(h=>h.split('/')[2]); const missing=idx.filter(a=>!slugs.includes(a.slug));
  check('articles:135件すべて掲載・重複なし', !missing.length && slugs.length===135 && new Set(slugs).size===135 && idx.length===135, `cards=${slugs.length} unique=${new Set(slugs).size} missing=${missing.length}`);
  const bad=[]; for(const h of hrefs){ const r=await ctx.request.get(BASE+h); if(r.status()!==200) bad.push(h+' '+r.status()); } check('articles:全リンク200', !bad.length, bad.join(','));
  check('articles:件数表記が135', !/101本/.test(await page.content()));

  // 3. 横はみ出し
  const pages=['/articles/recommended-sfc-games','/articles/premium-sfc-games','/sfc/makers/'+enc('ビクターインタラクティブソフトウェア-パック-イン-ソフト')+'/','/tools/sfc-checker/','/tools/gb-checker/','/tools/n64-checker/','/articles/','/'];
  for(const w of [360,390,768,1280]){ const c=await newCtx(browser,{viewport:{width:w,height:800}}); const p=await c.newPage(); const ov=[];
    for(const u of pages){ await p.goto(BASE+u); await p.waitForLoadState('networkidle');
      const d=await p.evaluate(()=>({d:document.documentElement.scrollWidth-innerWidth, hidden:[document.documentElement,document.body].some(e=>/hidden|clip/.test(getComputedStyle(e).overflowX))}));
      if(d.d>1||d.hidden) ov.push(decodeURIComponent(u)+' +'+d.d+(d.hidden?' overflow-x:hidden':''));
      if(/checker/.test(u)&&w<768){ const t=await p.evaluate(()=>{const e=document.querySelector('.table-wrap'); e.scrollLeft=9999; return {o:getComputedStyle(e).overflowX, moved:e.scrollLeft>0}}); if(!t.moved||t.o!=='auto') ov.push(u+' table-scroll-lost'); }
    }
    check(`overflow:${w}px`, !ov.length, ov.join(', ')); await c.close(); }

  // 4. リンク
  for(const u of ['/sfc/games/','/sfc/makers/','/sfc/genres/','/sfc/years/','/sfc/makers/?q='+enc('任天堂'),'/sfc/genres/?q=RPG','/sfc/years/?q=1995','/articles/recommended-sfc-games','/articles/premium-sfc-games']){
    await go(u); await page.waitForTimeout(200);
    const hs=await page.$$eval('#breadcrumb a, .breadcrumb a, #site-cta a',a=>a.map(x=>x.getAttribute('href')));
    const ld=await page.$$eval('script[type="application/ld+json"]',s=>s.flatMap(x=>{const j=JSON.parse(x.textContent); return (j.itemListElement||[]).map(i=>i.item).filter(Boolean)}));
    const bad=[]; for(const h of [...hs,...ld]){ const t=new URL(h.replace('https://dragon-tools.net',BASE),BASE+u); const r=await ctx.request.get(BASE+t.pathname+t.search); if(r.status()!==200||/undefined/.test(h)) bad.push(h+' '+r.status()); }
    check('links:'+decodeURIComponent(u), !bad.length && hs.length>0, bad.join(', ')||hs.join(' '));
  }

  // 5. 指紋付きファイルと CSV ファイル名
  const crypto=require('crypto'); const read=f=>fs.readFileSync(path.join(ROOT,f));
  const refs=new Set(withApp.flatMap(f=>[...read(f).toString().matchAll(/assets\/js\/(app[^"']*\.js)/g)].map(m=>m[1])));
  const cur=[...refs][0]; const sha=crypto.createHash('sha256').update(read('assets/js/'+cur)).digest('hex').slice(0,12);
  check('asset:参照は1種類でハッシュ一致', refs.size===1 && cur===`app.${sha}.js` && read('assets/js/app.js').equals(read('assets/js/'+cur)), `${[...refs]} sha=${sha} pages=${withApp.length}`);
  const h=await ctx.request.get(BASE+'/assets/js/'+cur); check('asset:immutable', /immutable/.test(h.headers()['cache-control']||''), h.headers()['cache-control']);
  const old=await ctx.request.get(BASE+'/assets/js/app.3cf98a370d9d.js'); check('asset:旧URLも200で内容不変', old.status()===200 && crypto.createHash('sha256').update(await old.body()).digest('hex').startsWith('3cf98a370d9d'), String(old.status()));
  for(const s of ['sfc','gb','n64']){ await go(`/tools/${s}-checker/`); await page.waitForSelector('tbody tr'); const [d]=await Promise.all([page.waitForEvent('download'), page.click('button:has-text("CSV出力")')]); check('csv-name:'+s, d.suggestedFilename().startsWith(s+'-checker-'), d.suggestedFilename()); }
  check('no-pageerror', !errs.length, errs.slice(0,3).join(';'));
  await browser.close();
  fs.writeFileSync(path.join(__dirname,'fixes-results.json'),JSON.stringify(results,null,1));
  console.log('TOTAL',results.filter(r=>r.ok).length,'/',results.length);
})();
