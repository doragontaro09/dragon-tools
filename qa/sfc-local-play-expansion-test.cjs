'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, 'public', p), 'utf8');
const games = JSON.parse(read('data/games/sfc.json'));
const data = JSON.parse(read('data/games/sfc-verified-local-play.json'));
const w = {};
new Function('window', read('assets/js/game-types.js'))(w);
const {localPlayIndex, filterLocalPlay, evaluate, recommend} = w.GameTypeQuiz;
const existing = ['sfc-0205','sfc-0206','sfc-0207','sfc-0560','sfc-0589','sfc-0673','sfc-0676','sfc-1068','sfc-1152','sfc-1235','sfc-1236'];
const add = [
  ['sfc-0175','カービィのきらきらきっず',['competitive'],'simultaneous','wii/vc/vc_kak/vc_kak_07.html'],
  ['sfc-0176','カービィボウル',['competitive'],'alternating','wii/vc/vc_kb/vc_kb_06.html'],
  ['sfc-0296','豪血寺一族',['competitive'],'simultaneous','wii/vc/vc_gkt/vc_gkt_04.html'],
  ['sfc-0643','スーパーフォーメーションサッカー',['cooperative','competitive'],'simultaneous','clvs/soft/sf_soccer.html'],
  ['sfc-0725','ストリートファイターIIターボ',['competitive'],'simultaneous','wii/vc/vc_sft/vc_sft_05.html'],
  ['sfc-1299','マリオのスーパーピクロス',['cooperative'],'simultaneous','wii/vc/vc_msp/vc_msp_03.html'],
  ['sfc-0529','すーぱーぐっすんおよよ',['competitive'],'simultaneous','wii/vc/vc_sgo/vc_sgo_06.html'],
  ['sfc-0633','スーパーファミコンウォーズ',['competitive'],'alternating','wii/vc/vc_sfw/vc_sfw_01.html'],
  ['sfc-0590','スーパードンキーコング2',['competitive'],'alternating','data/software/manual/man_JAGJ_00.pdf#page=6'],
  ['sfc-0743','聖剣伝説2',['cooperative'],'simultaneous','data/software/manual/WUP-N-JBXJ-JPN.pdf#page=16','2027-01-02'],
  ['sfc-0829','ダライアス・ツイン',['cooperative'],'simultaneous','wii/vc/vc_dt/vc_dt_01.html','2027-01-02']
];
const pending=['sfc-0324','sfc-1151','sfc-0650','sfc-0651'];
const index=localPlayIndex(data,games);
assert.ok(index);
assert.equal(index.size,22);
// Exact SHA of e2e2a730's first 17 records plus the original top-level data.
const originalBytes=Buffer.from(JSON.stringify({...data,titles:data.titles.slice(0,17)},null,2)+'\n');
const originalBlob=createHash('sha1').update('blob '+originalBytes.length+'\0').update(originalBytes).digest('hex');
assert.equal(originalBlob,'dc83a2c2928aee27546b14802091058ba5826be3');
// Exact SHA of 70788411's first 20 records plus unchanged top-level fields.
const batch2Bytes=Buffer.from(JSON.stringify({...data,titles:data.titles.slice(0,20)},null,2)+'\n');
const batch2Blob=createHash('sha1').update('blob '+batch2Bytes.length+'\0').update(batch2Bytes).digest('hex');
assert.equal(batch2Blob,'04f65796dfd84eabc59c5ccb5fa982c9506b2450');
assert.equal(games.length,1447);
assert.deepEqual(data.titles.slice(0,11).map(t=>t.id),existing);
assert.deepEqual(data.titles.slice(11).map(t=>t.id),add.map(t=>t[0]));
const filters=Object.fromEntries(['all','verified','cooperative','competitive','simultaneous','alternating'].map(m=>[m,new Set(filterLocalPlay(games,index,m).map(g=>g.id))]));
assert.deepEqual(Object.fromEntries(Object.entries(filters).map(([m,s])=>[m,s.size])),{all:1447,verified:22,cooperative:12,competitive:13,simultaneous:17,alternating:5});
for(const [id,title,modes,timing,url,verifiedOn='2027-01-01'] of add){
  const t=index.get(id);
  assert.equal(games.find(g=>g.id===id).title,title);
  assert.deepEqual(t.localModes,modes);
  assert.equal(t.localTiming,timing);
  assert.equal(t.source.publisher,'任天堂');
  assert.equal(t.source.url,'https://www.nintendo.co.jp/'+url);
  assert.equal(t.source.verifiedOn,verifiedOn);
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
assert.equal(filters.all.size-filters.verified.size,1425);
// Mirror the UI's ownership-pool selection, then use its actual filter/recommend functions.
const owned={'sfc-0743':{s:true},'sfc-0324':{s:true},'sfc-0829':{s:false},'sfc-0296':{s:true}};
const isOwned=g=>!!(owned&&owned[g.id]&&owned[g.id].s===true);
const ownedPool=games.filter(isOwned), unownedPool=games.filter(g=>!isOwned(g));
const ids=list=>list.map(g=>g.id);
const ownedCoop=filterLocalPlay(ownedPool,index,'cooperative');
assert.deepEqual(ids(ownedCoop),['sfc-0743']);
const unownedCoop=filterLocalPlay(unownedPool,index,'cooperative');
assert.equal(unownedCoop.length,11);
assert.ok(ids(unownedCoop).includes('sfc-0829'));
assert.ok(!ids(unownedCoop).includes('sfc-0743'));
assert.deepEqual(ids(filterLocalPlay(ownedPool,index,'alternating')),[]);
const result=evaluate(Array(12).fill(1));
const pickIds=range=>{const rec=recommend(range,result,()=>0);return ids([...rec.main,...(rec.extra?[rec.extra]:[])]);};
assert.deepEqual(pickIds(ownedCoop),['sfc-0743']);
assert.ok(pickIds(unownedCoop).every(id=>ids(unownedCoop).includes(id)));
assert.deepEqual(pickIds([]),[]);
console.log('PASS: 1447 titles, 22 verified, 12 coop, 13 versus, 17 simultaneous, 5 alternating, 1425 unknown; original 17 and 20 exact blobs; eleven source/ID memberships; four pending exclusions; invalid-record rejection; ownership-pool filtering and empty range.');
