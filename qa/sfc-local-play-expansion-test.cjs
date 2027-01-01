'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, 'public', p), 'utf8');
const games = JSON.parse(read('data/games/sfc.json'));
const data = JSON.parse(read('data/games/sfc-verified-local-play.json'));
const w = {};
new Function('window', read('assets/js/game-types.js'))(w);
const {localPlayIndex, filterLocalPlay} = w.GameTypeQuiz;
const existing = ['sfc-0205','sfc-0206','sfc-0207','sfc-0560','sfc-0589','sfc-0673','sfc-0676','sfc-1068','sfc-1152','sfc-1235','sfc-1236'];
const add = [
  ['sfc-0175','カービィのきらきらきっず',['competitive'],'simultaneous','wii/vc/vc_kak/vc_kak_07.html'],
  ['sfc-0176','カービィボウル',['competitive'],'alternating','wii/vc/vc_kb/vc_kb_06.html'],
  ['sfc-0296','豪血寺一族',['competitive'],'simultaneous','wii/vc/vc_gkt/vc_gkt_04.html'],
  ['sfc-0643','スーパーフォーメーションサッカー',['cooperative','competitive'],'simultaneous','clvs/soft/sf_soccer.html'],
  ['sfc-0725','ストリートファイターIIターボ',['competitive'],'simultaneous','wii/vc/vc_sft/vc_sft_05.html'],
  ['sfc-1299','マリオのスーパーピクロス',['cooperative'],'simultaneous','wii/vc/vc_msp/vc_msp_03.html']
];
const pending=['sfc-0324','sfc-0743','sfc-0829'];
const index=localPlayIndex(data,games);
assert.ok(index);
assert.equal(index.size,17);
assert.equal(games.length,1447);
assert.deepEqual(data.titles.slice(0,11).map(t=>t.id),existing);
assert.deepEqual(data.titles.slice(11).map(t=>t.id),add.map(t=>t[0]));
const filters=Object.fromEntries(['all','verified','cooperative','competitive','simultaneous','alternating'].map(m=>[m,new Set(filterLocalPlay(games,index,m).map(g=>g.id))]));
assert.deepEqual(Object.fromEntries(Object.entries(filters).map(([m,s])=>[m,s.size])),{all:1447,verified:17,cooperative:10,competitive:10,simultaneous:14,alternating:3});
for(const [id,title,modes,timing,url] of add){
  const t=index.get(id);
  assert.equal(games.find(g=>g.id===id).title,title);
  assert.deepEqual(t.localModes,modes);
  assert.equal(t.localTiming,timing);
  assert.equal(t.source.publisher,'任天堂');
  assert.equal(t.source.url,'https://www.nintendo.co.jp/'+url);
  assert.equal(t.source.verifiedOn,'2027-01-01');
  assert.ok(filters.verified.has(id));
  for(const m of ['cooperative','competitive']) assert.equal(filters[m].has(id),modes.includes(m));
  for(const m of ['simultaneous','alternating']) assert.equal(filters[m].has(id),timing===m);
}
for(const id of pending){
  assert.ok(filters.all.has(id));
  assert.equal(index.has(id),false);
  for(const m of ['verified','cooperative','competitive','simultaneous','alternating']) assert.equal(filters[m].has(id),false);
}
assert.equal(localPlayIndex({...data,titles:[...data.titles,data.titles[0]]},games),null);
assert.equal(localPlayIndex({...data,titles:[...data.titles,{...data.titles[0],id:'sfc-9999'}]},games),null);
assert.equal(localPlayIndex({...data,titles:[{...data.titles[0],source:{...data.titles[0].source,url:'https://example.com/'}},...data.titles.slice(1)]},games),null);
console.log('PASS: 1447 titles, 17 verified, 10 coop, 10 versus, 14 simultaneous, 3 alternating; six source/ID memberships, three pending exclusions and invalid record rejection.');
