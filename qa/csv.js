const fs = require('fs');
const { chromium, BASE, results, check, newCtx, watch } = require('./common');
(async () => {
  const browser = await chromium.launch();
  for (const sys of ['sfc','gb','n64']) {
    const data = JSON.parse(fs.readFileSync(`${__dirname}/../public/data/games/${sys}.json`));
    const ids = data.map(g=>g.id), OK=`dt_${sys}_owned`, WK=`dt_${sys}_wish`;
    const ctx = await newCtx(browser, {acceptDownloads:true});
    const page = await ctx.newPage(); const errs = watch(page);
    let dialogs = [], answer = false;
    page.on('dialog', d => { dialogs.push(d.message()); answer ? d.accept() : d.dismiss(); });
    const load = async () => { await page.goto(`${BASE}/tools/${sys}-checker/`); await page.waitForSelector(`#row-${ids[0]}`); };
    await load();
    const store = () => page.evaluate(([a,b]) => ({o:localStorage.getItem(a), w:localStorage.getItem(b)}), [OK,WK]);
    const C = (id, ok, d) => check(`${sys}:${id}`, ok, d);
    // synthetic state via UI clicks
    const row = i => page.locator(`#row-${ids[i]} td`);
    for (const c of [6,7,8]) await row(0).nth(c).locator('button').click();
    await row(1).nth(6).locator('button').click();
    await row(2).nth(9).locator('button').click();
    await row(3).nth(7).locator('button').click();
    const base = await store();
    // export
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("CSV出力")')]);
    const csvPath = `${__dirname}/export-${sys}.csv`; await dl.saveAs(csvPath);
    const csv = fs.readFileSync(csvPath,'utf8'); const lines = csv.replace(/^\uFEFF/,'').split('\n');
    C('export', csv.startsWith('\uFEFF') && lines.length===ids.length+1, `file=${dl.suggestedFilename()} dataRows=${lines.length-1}/${ids.length}`);
    const toast = () => page.textContent('#toast');
    const imp = async (text, ans=false) => {
      dialogs = []; answer = ans;
      await page.evaluate(() => { window.__w = 0; if(!window.__spy){window.__spy=1; const s=Storage.prototype.setItem, r=Storage.prototype.removeItem, c=Storage.prototype.clear;
        Storage.prototype.setItem=function(k,v){window.__w++; return s.call(this,k,v)}; Storage.prototype.removeItem=function(k){window.__w++; return r.call(this,k)}; Storage.prototype.clear=function(){window.__w++; return c.call(this)};}
        document.getElementById('toast').textContent=''; openImport(); });
      await page.fill('#importText', text); await page.click('#importModal button:has-text("インポート")');
      return { writes: await page.evaluate(()=>window.__w), toast: await toast(), dialogs:[...dialogs], s: await store() };
    };
    // roundtrip on cleared storage
    await page.evaluate(()=>localStorage.clear()); await load();
    let r = await imp(csv);
    const norm = j => JSON.stringify(Object.entries(JSON.parse(j||'null')||{}).sort().map(([k,v])=>[k,!!v.s,!!v.b,!!v.m])); const same = s => norm(s.o)===norm(base.o) && s.w===base.w;
    C('roundtrip-import', same(r.s) && r.dialogs.length===0, `toast=${r.toast} o=${r.s.o} w=${r.s.w}`);
    await load();
    const ui = await page.evaluate(([i]) => ({o:statOwned.textContent,b:statBox.textContent,m:statManual.textContent,w:statWish.textContent, chk:[6,7,8].every(c=>document.getElementById('row-'+i).cells[c].querySelector('button').classList.contains('checked'))}), [ids[0]]);
    C('reload-persist', same(await store()) && ui.o==='2'&&ui.b==='2'&&ui.m==='1'&&ui.w==='1'&&ui.chk, JSON.stringify(ui));
    const L = csv.replace(/^\uFEFF/,'').split('\n'); const H = L[0];
    const join = a => a.join('\n');
    const mod = (n, fn) => join(L.map((l,i)=>i===n?fn(l):l));
    const lastFlag = v => l => l.replace(/"[01]"$/, v);
    const reject = async (name, text) => { const x = await imp(text, true); C('reject:'+name, x.writes===0 && same(x.s) && x.dialogs.length===0 && !x.toast.startsWith('✅'), `writes=${x.writes} toast=${x.toast}`); };
    await reject('empty',''); await reject('whitespace','  \n \n'); await reject('header-only',H); await reject('header+newlines',H+'\r\n\r\n'); await reject('BOM-only','\uFEFF');
    await reject('unknown-id', mod(1, l=>l.replace(ids[0],'zzz-9999')));
    await reject('duplicate-id', join([...L, L[1]]));
    await reject('duplicate-replacing', mod(2, ()=>L[1]));
    await reject('9-cols', mod(3, l=>l.replace(/,"[01]"$/,'')));
    await reject('11-cols', mod(3, l=>l+',"0"'));
    await reject('trailing-commas-row', join([...L, ',,,,,,,,,']));
    for (const [n,v] of [['2','"2"'],['true','"true"'],['blank','""'],['space','" 1"'],['fullwidth','"１"']]) await reject('flag-'+n, mod(5, lastFlag(v)));
    await reject('unclosed-quote', csv.slice(0,-1));
    await reject('stray-quote', mod(2, l=>l.replace('"0"','0"0')));
    await reject('text-after-quote', mod(2, l=>l.replace('","','"x,"')));
    await reject('wrong-header', mod(0, l=>l.replace('"ソフト"','"所持"')));
    await reject('no-header', join(L.slice(1)));
    await reject('tsv', csv.replace(/","/g,'"\t"'));
    await reject('truncated-mid-row', csv.slice(0, Math.floor(csv.length/2)));
    await reject('other-console', fs.existsSync(`${__dirname}/export-sfc.csv`) && sys!=='sfc' ? fs.readFileSync(`${__dirname}/export-sfc.csv`,'utf8') : join([H, L[1].replace(ids[0],'gb-0001')]));
    // partial / all-empty cancel
    const partial = join([H, L[5]]); const partial2 = join([H, L[1], L[2]]);
    r = await imp(partial2,false); C('partial-nonempty-cancel', r.writes===0 && same(r.s) && /部分データ/.test(r.dialogs[0]||''), `writes=${r.writes} dialog=${r.dialogs[0]}`);
    r = await imp(partial,false); C('partial-cancel', r.writes===0 && same(r.s) && r.dialogs.length===1, `writes=${r.writes} dialog=${r.dialogs[0]} toast=${r.toast}`);
    const allZero = join([H, ...L.slice(1).map(l=>l.replace(/(,"[01]"){4}$/,',"0","0","0","0"'))]);
    r = await imp(allZero,false); C('allzero-cancel', r.writes===0 && same(r.s) && r.dialogs.length===1, `writes=${r.writes} dialog=${r.dialogs[0]}`);
    // accepted variants
    const unq = l => l.split(',').map(f=>f.replace(/^"|"$/g,'')).join(',');
    for (const [n,t] of [['CRLF+trailingNL', csv.replace(/\n/g,'\r\n')+'\r\n'], ['noBOM', csv.slice(1)], ['quoted-comma-newline-dq', mod(1,l=>l.replace(/^("[^"]*",)"[^"]*"/,'$1"a,b\n""c"""'))], ['legacy-header', mod(0,()=>'ID,title,maker,genre,date,price,software,box,manual,Wishlist')], ['unquoted-rows', join([H,...L.slice(1,8).map(unq),...L.slice(8)])]]) {
      r = await imp(t); C('accept:'+n, same(r.s) && r.toast.startsWith('✅') && r.dialogs.length===0, r.toast);
    }
    // save exceptions
    const inject = async (mode) => page.evaluate(([o,w,mode]) => { const P=Storage.prototype; window.__orig=window.__orig||{s:P.setItem,r:P.removeItem}; let wishThrown=false;
      P.setItem=function(k,v){ if(mode==='owned'&&k===o) throw new DOMException('q','QuotaExceededError'); if((mode==='wish'||mode==='restore')&&k===w&&!wishThrown){wishThrown=true; throw new DOMException('q','QuotaExceededError');} if(mode==='restore'&&k===o&&wishThrown) throw new Error('restore fail'); return window.__orig.s.call(this,k,v); }; }, [OK,WK,mode]);
    const uninject = () => page.evaluate(()=>{Storage.prototype.setItem=window.__orig.s;});
    const changed = mod(10, l=>l.replace(/(,"[01]"){4}$/,',"1","1","1","1"'));
    const run = async () => { await page.evaluate(()=>{document.getElementById('toast').textContent=''; openImport();}); await page.fill('#importText', changed); await page.click('#importModal button:has-text("インポート")'); return {t:await toast(), s:await store()}; };
    for (const mode of ['owned','wish']) { await load(); const before = await store(); await inject(mode); r = await run(); await uninject(); C('save-exception:'+mode, r.s.o===before.o && r.s.w===before.w && r.t.startsWith('保存に失敗しました。既存'), `${r.t} o=${r.s.o}`); await load(); C('save-exception-after-reload:'+mode, same(await store())); }
    await load(); await inject('restore'); r = await run(); await uninject(); C('save-exception:restore-also-fails (警告が出るか)', r.t.includes('元のCSVを保管'), `${r.t} ownedChanged=${r.s.o!==base.o}`);
    // initially no keys
    await page.evaluate(()=>localStorage.clear()); await load(); await inject('wish'); r = await run(); await uninject(); C('save-exception:from-empty', r.s.o===null && r.s.w===null, JSON.stringify(r.s));
    // partial accept
    await page.evaluate(([a,b,o,w])=>{localStorage.setItem(a,o);localStorage.setItem(b,w)}, [OK,WK,base.o,base.w]); await load();
    r = await imp(partial,true); C('partial-accept:allzero-row', r.dialogs.length===1 && r.s.o==='{}' && r.s.w==='{}', r.toast);
    r = await imp(partial2,true); C('partial-accept:nonempty', Object.keys(JSON.parse(r.s.o)).length===2 && r.s.w==='{}', `o=${r.s.o} toast=${r.toast}`);
    // other keys untouched
    console.log('errors', sys, JSON.stringify({page:errs.page, console:[...new Set(errs.console)].slice(0,8), bad:[...new Set(errs.bad)]}));
    console.log('blocked', sys, [...new Set(ctx.blocked.map(u=>new URL(u).host))].join(','));
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(__dirname+'/csv-results.json', JSON.stringify(results,null,1));
  console.log('TOTAL', results.filter(r=>r.ok).length, '/', results.length);
})();
