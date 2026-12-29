const fs=require('fs'), path=require('path');
const { chromium, BASE, newCtx } = require('./common');
const ROOT=require('path').join(__dirname,'..','public');
const files=[]; (function walk(d){ for(const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); e.isDirectory()?walk(p):files.push(path.relative(ROOT,p)); } })(ROOT);
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
const sitemap=[...fs.readFileSync(ROOT+'/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const pages=new Set(sitemap);
for(const f of files) if(f.endsWith('.html') && !f.startsWith('content/')) pages.add(new URL(BASE+'/'+enc(f.replace(/(^|\/)index\.html$/,'$1').replace(/\.html$/,''))).pathname);
(async()=>{
  const browser=await chromium.launch(); const list=[...pages]; const out=[]; const links=new Map(); let i=0;
  async function worker(){ const ctx=await newCtx(browser,{viewport:{width:360,height:740},isMobile:true,hasTouch:true}); 
    while(i<list.length){ const u=list[i++]; const page=await ctx.newPage(); const r={u,inSitemap:sitemap.includes(u),errs:[],bad:[]};
      page.on('pageerror',e=>r.errs.push(e.message)); page.on('response',x=>{if(x.status()>=400)r.bad.push(x.status()+' '+decodeURI(x.url().replace(BASE,'')))});
      try{ const res=await page.goto(BASE+u,{waitUntil:'load'}); await page.waitForLoadState('networkidle'); r.status=res.status(); r.final=new URL(page.url()).pathname;
        Object.assign(r, await page.evaluate(()=>({ov:document.documentElement.scrollWidth-document.documentElement.clientWidth, vw:innerWidth, sw:document.documentElement.scrollWidth, title:document.title, canon:document.querySelector('link[rel=canonical]')?.href||null, robots:document.querySelector('meta[name=robots]')?.content||null, h1:document.querySelector('h1')?.textContent.trim().slice(0,60)||null, links:[...document.querySelectorAll('a[href]')].map(a=>a.href)})));
        for(const l of r.links){ if(l.startsWith(BASE)||l.startsWith('https://dragon-tools.net')){ const k=l.replace('https://dragon-tools.net',BASE); if(!links.has(k)) links.set(k,u);} } delete r.links;
      }catch(e){ r.fail=e.message.split('\n')[0]; }
      out.push(r); await page.close(); }
    await ctx.close(); }
  await Promise.all(Array.from({length:6},worker));
  // link targets
  const ctx=await browser.newContext(); const broken=[], frag=[]; const cache=new Map();
  for(const [l,from] of links){ const x=new URL(l); const k=x.pathname+x.search; if(!cache.has(k)){ const res=await ctx.request.get(BASE+k); cache.set(k,{s:res.status(), t:await res.text()}); }
    const c=cache.get(k); if(c.s>=400) broken.push({l:decodeURI(x.pathname),from:decodeURI(from),s:c.s});
    else if(x.hash.length>1 && !c.t.includes(`id="${decodeURIComponent(x.hash.slice(1))}"`)) frag.push({l:decodeURI(x.pathname+x.hash),from:decodeURI(from)}); }
  await browser.close();
  fs.writeFileSync('crawl-results.json',JSON.stringify({sitemapCount:sitemap.length,out,broken,frag}));
})();
