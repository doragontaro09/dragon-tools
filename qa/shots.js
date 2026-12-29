const { chromium, BASE, newCtx } = require('./common');
(async()=>{ const b=await chromium.launch(); const out=process.argv[2];
 for(const [n,u,w,search] of [['articles1280','/articles/',1280],['articles390','/articles/',390],['search-game','/sfc/games/sfc-0281/',390,1],['search-article','/articles/chrono-vs-ff6/',1280,1],['search-maker','/sfc/makers/',390,1],['rec360','/articles/recommended-sfc-games',360],['checker360','/tools/sfc-checker/',360]]){
  const c=await newCtx(b,{viewport:{width:w,height:800}}); const p=await c.newPage(); await p.goto(BASE+u); await p.waitForLoadState('networkidle');
  if(search){ await p.click('#searchOpenBtn'); await p.keyboard.type('クロノ'); await p.waitForSelector('.search-result-item'); }
  if(n==='articles1280'){ await p.evaluate(()=>document.querySelectorAll('.article-list')[1].previousElementSibling.scrollIntoView()); await p.evaluate(()=>scrollBy(0,-350)); }
  await p.screenshot({path:`${out}/${n}.png`}); await c.close(); }
 await b.close(); })();
