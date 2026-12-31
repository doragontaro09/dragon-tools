/* Dragon Tools: original game-preference quiz, not the MBTI or a psychological test. */
(function(global) {
  'use strict';
  const axes = [
    {label:'遊ぶ相手',left:'ひとり派',right:'みんな派',questions:[
      ['休日にゲームをするなら？','自分のペースで楽しむ','友達や家族と盛り上がる'],
      ['ゲームでうれしい瞬間は？','自分なりの発見がある','誰かと面白さを共有する'],
      ['次に遊ぶ一本を選ぶなら？','一人でじっくり楽しめるもの','一緒に遊ぶきっかけになるもの']]},
    {label:'楽しみ方',left:'物語派',right:'攻略派',questions:[
      ['ゲームに一番期待するのは？','登場人物や世界観','技術や戦略を磨くこと'],
      ['クリア後に語りたいのは？','心に残った場面','工夫して突破した方法'],
      ['難しい場面では？','先の展開を知りたい','攻略を試すこと自体が楽しい']]},
    {label:'テンポ',left:'じっくり派',right:'爽快派',questions:[
      ['ゲーム時間の使い方は？','長めに遊んで没頭したい','短時間でも満足したい'],
      ['気持ちよさを感じるのは？','考えたり準備したりする時間','手を動かしてテンポよく進むこと'],
      ['休憩後に戻るなら？','続きから腰を据えて遊ぶ','すぐ操作して遊び始めたい']]},
    {label:'発見の好み',left:'特集から選ぶ派',right:'広く発掘派',questions:[
      ['次の一本を探すなら？','解説や特集のある作品から','知らなかった作品も広く探す'],
      ['気になる記事は？','王道のおすすめ・入門ガイド','珍しいジャンル・隠れた候補'],
      ['おすすめが知らない作品だったら？','まず詳しい情報がある一本を選ぶ','未知の作品でも試してみる']]}
  ];
  const types = {
    '0000':['王道物語の旅人','自分のペースで物語に浸り、じっくり選ぶタイプ。'],
    '0001':['物語の探訪家','知らなかった世界を一人でじっくり探すタイプ。'],
    '0010':['軽快な冒険家','物語を楽しみながら、テンポのよさも重視するタイプ。'],
    '0011':['ひらめき物語探検家','短い時間でも新しい世界に出会いたいタイプ。'],
    '0100':['王道攻略の軍師','じっくり考え、工夫する楽しさを重視するタイプ。'],
    '0101':['発掘研究家','未知のゲームも仕組みからじっくり研究するタイプ。'],
    '0110':['爽快チャレンジャー','操作や攻略を磨き、テンポよく挑むタイプ。'],
    '0111':['スピード探検家','未知のゲームへの挑戦と爽快さを楽しむタイプ。'],
    '1000':['仲間との冒険家','世界観や物語の面白さを誰かと共有したいタイプ。'],
    '1001':['みんなで発見探検家','新しい世界や作品を仲間と楽しみたいタイプ。'],
    '1010':['ワイワイ名作ハンター','気軽に楽しめるゲームの話題をみんなと共有したいタイプ。'],
    '1011':['発見パーティー型','新しい作品を気軽に試して共有したいタイプ。'],
    '1100':['作戦会議の軍師','工夫や戦略を仲間と共有してじっくり楽しむタイプ。'],
    '1101':['チーム探訪の参謀','未知のゲームも仲間と攻略して楽しみたいタイプ。'],
    '1110':['爽快対戦チャレンジャー','テンポよく遊ぶことや腕を磨く楽しさを共有したいタイプ。'],
    '1111':['遊び方の開拓者','知らない作品にも仲間と気軽に挑戦したいタイプ。']
  };
  // Editorial genre-level tendencies only, not claims about specific games or actual multiplayer support.
  const genreModel = {
    'RPG':[-2,-2,-2], 'アクションRPG':[-1,-1,0], 'アクション':[-1,1,2],
    'シューティング':[-1,2,2], '対戦格闘':[2,2,2], 'パズル':[1,2,1],
    'レース':[1,1,2], 'スポーツ':[2,1,2], 'シミュレーション':[-1,2,-2],
    'テーブル':[2,2,-1], 'アドベンチャー':[-2,-2,-1], 'その他':[0,0,0]
  };
  const featured = {
    'sfc-0281':'chrono-trigger-masterpiece','sfc-1156':'ff6-masterpiece',
    'sfc-0920':'dq5-sfc-recommend','sfc-1155':'final-fantasy-5',
    'sfc-1153':'final-fantasy-4','sfc-0743':'seiken-densetsu-2',
    'sfc-0744':'seiken-densetsu-3','sfc-1431':'romancing-saga3-guide',
    'sfc-1430':'romancing-saga-2','sfc-1368':'live-a-live','sfc-1271':'mother2-popular',
    'sfc-0817':'tactics-ogre','sfc-0672':'super-mario-rpg','sfc-0921':'dragon-quest-6','sfc-0919':'dragon-quest-3-sfc'
  };
  const questions = axes.flatMap((axis,index)=>axis.questions.map(q=>({axis:index,prompt:q[0],answers:q.slice(1)})));
  function evaluate(answers) {
    if (!Array.isArray(answers)||answers.length!==12||answers.some(x=>x!==0&&x!==1)) throw new Error('12 answers required');
    const votes=axes.map((_,i)=>answers.slice(i*3,i*3+3).reduce((s,x)=>s+x,0));
    const bits=votes.map(v=>v>=2?1:0);
    const key=bits.join('');
    return {key,bits,votes,name:types[key][0],description:types[key][1]};
  }
  function genreScore(genre,result) {
    const vector=Object.prototype.hasOwnProperty.call(genreModel,genre)?genreModel[genre]:[0,0,0];
    return vector.reduce((s,x,i)=>s+x*(result.bits[i]===1?1:-1)*Math.abs(2*result.votes[i]-3),0);
  }
  function recommend(games,result,rng=Math.random) {
    const valid=games.filter(g=>g&&/^sfc-\d{4}$/.test(g.id)&&typeof g.title==='string'&&g.title.trim());
    if(!valid.length)return {main:[],extra:null,genres:[]};
    const distinct=Array.from(new Set(valid.map(g=>g.genre)));
    const genres=distinct.map(genre=>({genre,score:genreScore(genre,result)})).sort((a,b)=>b.score-a.score||String(a.genre).localeCompare(String(b.genre),'ja'));
    const best=genres.slice(0,3).map(x=>x.genre);
    const seen=new Set(), main=[];
    function pick(list){const possible=list.filter(g=>!seen.has(g.id));if(!possible.length)return null;const g=possible[Math.min(possible.length-1,Math.floor(rng()*possible.length))];seen.add(g.id);return g;}
    // First three candidates are drawn from distinct leading genres.
    best.forEach(genre=>{
      const group=valid.filter(g=>g.genre===genre);
      const reviewed=group.filter(g=>featured[g.id]);
      const selected=pick(result.bits[3]===0&&reviewed.length?reviewed:group);
      if(selected)main.push(selected);
    });
    // For the feature-oriented preference, make at least one featured candidate available
    // whenever there is a matching feature in the selected ownership range.
    const featurePool=valid.filter(g=>featured[g.id]);
    const needsFeature=result.bits[3]===0&&!main.some(g=>featured[g.id]);
    const extraFit=pick(needsFeature&&featurePool.length?featurePool:valid.filter(g=>best.includes(g.genre)));
    if(extraFit)main.push(extraFit);
    // Separate discovery slot is available to every one of 1,447 records; no popularity/rarity claim.
    const extra=pick(valid);
    return {main,extra,genres:best};
  }
  function shopUrls(title) {
    const t=String(title||'').trim();
    if(!t)return null;
    return {surugaya:'https://www.suruga-ya.jp/search?category=2&search_word='+encodeURIComponent(t+' スーパーファミコン')+'&hardsoft=%E3%82%BD%E3%83%95%E3%83%88',rakuten:'https://search.rakuten.co.jp/search/mall/'+encodeURIComponent(t)+'/500904/'};
  }
  // Verified local multiplayer is an optional filter, separate from the personality axes.
  const playModes=['all','verified','cooperative','competitive','simultaneous','alternating'];
  function localPlayIndex(data,games){
    if(!data||data.schemaVersion!==1||data.coverage!=='partial'||!Array.isArray(data.titles)||!data.titles.length||!Array.isArray(games))return null;
    const ids=new Set(games.map(g=>g.id)),index=new Map();
    for(const t of data.titles){
      if(!t||!ids.has(t.id)||index.has(t.id)||t.localTwoPlayer!==true||
        !Array.isArray(t.localModes)||!t.localModes.length||new Set(t.localModes).size!==t.localModes.length||
        t.localModes.some(m=>!['cooperative','competitive'].includes(m))||
        !['simultaneous','alternating'].includes(t.localTiming)||typeof t.description!=='string'||!t.description.trim()||
        t.source?.publisher!=='任天堂'||typeof t.source.url!=='string'||!/^https:\/\/www\.nintendo\.co\.jp\/[\w./#=-]+$/.test(t.source.url)||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.source.verifiedOn))return null;
      index.set(t.id,t);
    }
    return index;
  }
  function filterLocalPlay(games,index,mode){
    if(mode==='all')return games;
    if(!playModes.includes(mode)||!index)return [];
    return games.filter(g=>{
      const t=index.get(g.id);if(!t)return false;
      return mode==='verified'||t.localModes.includes(mode)||t.localTiming===mode;
    });
  }
  global.GameTypeQuiz={axes,questions,types,featured,evaluate,genreScore,recommend,shopUrls,playModes,localPlayIndex,filterLocalPlay};
})(typeof window!=='undefined'?window:{});
