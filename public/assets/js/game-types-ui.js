/* Local UI; no answer telemetry, no price scraping. */
(function(){
  'use strict';
  const api=window.GameTypeQuiz;
  const byId=id=>document.getElementById(id);
  const quiz=byId('gtQuiz'),resultEl=byId('gtResult'),questionEl=byId('gtQuestion'),options=byId('gtOptions'),navigation=byId('gtNavigation');
  let answers=[],idx=0,assessment=null;
  const gameData=fetch('/data/games/sfc.json',{credentials:'same-origin'}).then(r=>{
    if(!r.ok)throw new Error('dataset');
    return r.json();
  }).then(data=>{
    if(!Array.isArray(data)||data.length!==1447||new Set(data.map(g=>g.id)).size!==1447)throw new Error('dataset incomplete');
    return data;
  }).catch(()=>null);
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function btn(text,handler,primary=false){const e=el('button','gt-btn'+(primary?' gt-btn--primary':''),text);e.type='button';e.addEventListener('click',handler);return e;}
  function link(text,href,external=false){let a=el('a','gt-btn',text);a.href=href;if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;}
  function progress(n){byId('gtProgress').setAttribute('aria-valuenow',String(n));byId('gtProgressFill').style.width=(n/12*100)+'%';}
  function showQuestion(focus=false){
    resultEl.hidden=true;resultEl.replaceChildren();quiz.hidden=false;
    const q=api.questions[idx];
    byId('gtCount').textContent='質問 '+(idx+1)+' / 12 ・ '+api.axes[q.axis].label;
    questionEl.textContent=q.prompt;progress(idx);
    options.replaceChildren();
    q.answers.forEach((answer,i)=>{
      const b=btn(answer,()=>choose(i));b.classList.add('gt-option');
      if(answers[idx]===i)b.setAttribute('aria-pressed','true');
      options.append(b);
    });
    navigation.replaceChildren();
    if(idx>0)navigation.append(btn('← 前の質問',()=>{idx--;showQuestion(true);}));
    if(focus)questionEl.focus();
  }
  function choose(i){
    answers[idx]=i;
    if(idx<11){idx++;showQuestion(true);}
    else {assessment=api.evaluate(answers.slice(0,12));showResults();}
  }
  function axisBlock(a,i,r){
    const box=el('div','gt-axis');
    const head=el('div','gt-axis-head');head.append(el('span','',a.label),el('span','',r.bits[i]===1?a.right:a.left));box.append(head);
    const text=el('p','gt-note',a.left+' '+(3-r.votes[i])+' / '+a.right+' '+r.votes[i]);box.append(text);
    const track=el('div','gt-axis-track');track.setAttribute('aria-hidden','true');
    for(let j=0;j<3;j++)track.append(el('span',j>=3-r.votes[i]?'other':''));
    box.append(track);return box;
  }
  function gameCard(g,extra=false){
    const card=el('article','gt-game'+(extra?' gt-discovery':''));if(extra)card.append(el('p','gt-eyebrow','🎲 全タイトルから発見'));
    card.append(el('h3','',g.title));
    card.append(el('p','gt-note',[g.genre,g.maker,(g.releaseDate||'').slice(0,4)+'年'].filter(Boolean).join(' ・ ')));
    card.append(el('p','gt-reason',extra?'ジャンルを限定せず、全タイトルから気分を変える候補として抽出しました。':g.genre+'は、あなたが選んだ遊び方の傾向に近いジャンル候補です。作品ごとの仕様は詳細をご確認ください。'));
    const actions=el('div','gt-actions');actions.append(link('作品情報を見る','/sfc/games/'+g.id+'/'));
    if(api.featured[g.id])actions.append(link('特集記事を読む','/articles/'+api.featured[g.id]+'/'));
    card.append(actions);
    const d=el('details'),s=el('summary','','現在の販売価格・在庫を確認');d.append(s);
    const shops=api.shopUrls(g.title);if(shops){const shopActions=el('div','gt-actions');shopActions.append(link('駿河屋で確認 ↗',shops.surugaya,true),link('楽天市場で確認 ↗',shops.rakuten,true));d.append(shopActions);}
    d.append(el('p','gt-note','外部の販売サイトで価格・送料・在庫をご確認ください。ソフト本体、SFC日本版、付属品の有無に注意してください。'));card.append(d);
    return card;
  }
  function restart(){idx=0;answers=[];assessment=null;showQuestion(true);}
  async function showResults(){
    const r=assessment;if(!r)return;
    progress(12);quiz.hidden=true;resultEl.hidden=false;resultEl.replaceChildren();
    const typing=el('section','gt-card gt-type');
    typing.append(el('p','gt-eyebrow','あなたの遊び方タイプ'));
    const icon=el('div','gt-type-icon', ['🎮','🧭','⚡','🗝️'][Number(r.bits[0])*2+Number(r.bits[2])]);icon.setAttribute('aria-hidden','true');typing.append(icon);
    const heading=el('h2','gt-type-name',r.name);heading.tabIndex=-1;typing.append(heading,el('p','',r.description));
    api.axes.forEach((a,i)=>typing.append(axisBlock(a,i,r)));
    const acts=el('div','gt-actions'),status=el('p','gt-status','');status.setAttribute('role','status');
    acts.append(btn('結果をコピー',async()=>{
      const message='Dragon Tools スーファミ遊び方16タイプ診断：'+r.name+'\n'+api.axes.map((a,i)=>r.bits[i]?a.right:a.left).join('／');
      try{if(!navigator.clipboard?.writeText)throw new Error('clipboard');await navigator.clipboard.writeText(message);status.textContent='コピーしました。';}catch(e){status.textContent=message;}
    }),btn('もう一度診断する',restart));
    typing.append(acts,status);resultEl.append(typing);heading.focus();
    const recommendEl=el('section','gt-card');recommendEl.append(el('h2','gt-heading','おすすめ作品候補'),el('p','gt-note','作品データのジャンル傾向と、選んだ遊び方を組み合わせています。1本ずつの作品特性は今後充実させます。'));
    const loading=el('p','gt-status','作品データを読み込み中…');recommendEl.append(loading);resultEl.append(recommendEl);
    const games=await gameData;if(assessment!==r||!recommendEl.isConnected)return;
    loading.remove();
    if(!games){recommendEl.append(el('p','gt-status','作品データの読み込みに失敗しました。診断タイプは表示されています。'),link('全ソフト一覧を見る','/games/'));return;}
    const selected=api.recommend(games,r);
    recommendEl.append(el('p','gt-small','おすすめジャンル：'+selected.genres.join('・')));
    if(!selected.main.length){recommendEl.append(el('p','gt-status','作品候補を選べませんでした。'));return;}
    const list=el('div','gt-card-list');selected.main.forEach(g=>list.append(gameCard(g)));recommendEl.append(list);
    if(selected.extra){const block=el('section','gt-card');block.append(el('h2','gt-heading','意外な一本も探してみよう'),gameCard(selected.extra,true));resultEl.append(block);}
    const more=el('div','gt-actions');more.append(btn('同じタイプで別の候補を見る',async()=>{await showResults();},true),link('6問のかんたん診断','/game-finder/'));resultEl.append(more);
  }
  showQuestion(false);
})();
