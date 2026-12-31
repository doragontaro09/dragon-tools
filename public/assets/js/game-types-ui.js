/* Local UI; no answer telemetry, no price scraping. */
(function(){
  'use strict';
  const api=window.GameTypeQuiz;
  const byId=id=>document.getElementById(id);
  const quiz=byId('gtQuiz'),resultEl=byId('gtResult'),questionEl=byId('gtQuestion'),options=byId('gtOptions'),navigation=byId('gtNavigation');
  let answers=[],idx=0,assessment=null,collectionMode='all',playMode='all';
  let cardUrl=null,cardGeneration=0;
  function releaseCard(){cardGeneration++;if(cardUrl){URL.revokeObjectURL(cardUrl);cardUrl=null;}}
  // Only this history entry retains the completed quiz (no network or durable profile).
  let restoredSelection=null;
  function saveResultState(selection=null){
    try{
      const previous=window.history.state;
      const state=previous&&typeof previous==='object'?previous:{};
      window.history.replaceState(Object.assign({},state,{dtGameType:assessment?{
        answers:answers.slice(0,12),mode:collectionMode,playMode,selection
      }:null}),'');
    }catch(e){ /* history state can be unavailable */ }
  }
  function readResultState(){
    try{
      const saved=window.history.state?.dtGameType;
      if(!saved||!['all','owned','unowned'].includes(saved.mode))return false;
      assessment=api.evaluate(saved.answers);answers=saved.answers.slice();idx=11;collectionMode=saved.mode;
      playMode=api.playModes.includes(saved.playMode)?saved.playMode:'all';restoredSelection=saved.selection;return true;
    }catch(e){return false;}
  }
  const STORE_OWNED='dt_sfc_owned',STORE_WISH='dt_sfc_wish';
  function readMap(key) {
    try{
      const raw=localStorage.getItem(key);
      const value=raw===null?{}:JSON.parse(raw);
      return value&&typeof value==='object'&&!Array.isArray(value)?value:null;
    }catch(e){return null;}
  }
  function ownedSoftware(g,owned){return !!(owned&&owned[g.id]&&owned[g.id].s===true);}
  function changeWish(id,wanted){
    const latest=readMap(STORE_WISH);
    if(!latest||!/^sfc-\d{4}$/.test(id)||Object.keys(latest).some(k=>!/^sfc-\d{4}$/.test(k)||typeof latest[k]!=='boolean'))return null;
    const next=Object.assign({},latest);
    if(typeof wanted!=='boolean')return null;
    if(wanted)next[id]=true;else delete next[id];
    try{localStorage.setItem(STORE_WISH,JSON.stringify(next));return wanted;}catch(e){return null;}
  }
  const gameData=fetch('/data/games/sfc.json',{credentials:'same-origin'}).then(r=>{
    if(!r.ok)throw new Error('dataset');
    return r.json();
  }).then(data=>{
    if(!Array.isArray(data)||data.length!==1447||new Set(data.map(g=>g.id)).size!==1447)throw new Error('dataset incomplete');
    return data;
  }).catch(()=>null);
  const localPlayData=fetch('/data/games/sfc-verified-local-play.json',{credentials:'same-origin'}).then(r=>{
    if(!r.ok)throw new Error('local play dataset');return r.json();
  }).catch(()=>null);
  // Optional metadata must never hold the ordinary recommendations indefinitely.
  function localPlayWithinDeadline(dataPromise=localPlayData,delay=3000){
    return new Promise(resolve=>{
      const timer=setTimeout(()=>resolve(null),delay);
      dataPromise.then(data=>{clearTimeout(timer);resolve(data);},()=>{clearTimeout(timer);resolve(null);});
    });
  }
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function btn(text,handler,primary=false){const e=el('button','gt-btn'+(primary?' gt-btn--primary':''),text);e.type='button';e.addEventListener('click',handler);return e;}
  function link(text,href,external=false){let a=el('a','gt-btn',text);a.href=href;if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;}
  function progress(n){byId('gtProgress').setAttribute('aria-valuenow',String(n));byId('gtProgressFill').style.width=(n/12*100)+'%';}
  function showQuestion(focus=false){
    releaseCard();resultEl.hidden=true;resultEl.replaceChildren();quiz.hidden=false;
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
    else {assessment=api.evaluate(answers.slice(0,12));saveResultState();showResults();}
  }
  function axisBlock(a,i,r){
    const box=el('div','gt-axis');
    const head=el('div','gt-axis-head');head.append(el('span','',a.label),el('span','',r.bits[i]===1?a.right:a.left));box.append(head);
    const text=el('p','gt-note',a.left+' '+(3-r.votes[i])+' / '+a.right+' '+r.votes[i]);box.append(text);
    const track=el('div','gt-axis-track');track.setAttribute('aria-hidden','true');
    for(let j=0;j<3;j++)track.append(el('span',j>=3-r.votes[i]?'other':''));
    box.append(track);return box;
  }
  // Locally drawn genre illustrations, not actual covers or screenshots.
  const genreArt=Object.freeze({"RPG":"rpg","アクションRPG":"action-rpg","アクション":"action","シューティング":"shooting","対戦格闘":"fighting","パズル":"puzzle","レース":"racing","スポーツ":"sports","シミュレーション":"simulation","テーブル":"table","アドベンチャー":"adventure","その他":"other"});
  function gameVisual(g){
    const slug=Object.prototype.hasOwnProperty.call(genreArt,g.genre)?genreArt[g.genre]:'other';
    const figure=el('figure','gt-game-art');
    const img=el('img','gt-game-art-image');img.width=180;img.height=144;img.loading='lazy';img.decoding='async';img.alt='';
    const caption=el('figcaption','','ジャンルの絵');
    img.addEventListener('error',()=>{img.hidden=true;figure.classList.add('gt-art-unavailable');caption.textContent='画像なし';},{once:true});
    figure.append(img,caption);img.src='/assets/img/game-genres/'+slug+'.svg';return figure;
  }
  function gameCard(g,extra=false,owned=null,featuredFallback=false,localPlay=null){
    const card=el('article','gt-game'+(extra?' gt-discovery':''));if(extra)card.append(el('p','gt-eyebrow','🎲 選んだ範囲から発見'));
    const titleRow=el('div','gt-game-head'), titleInfo=el('div','gt-game-info');
    titleInfo.append(el('h3','',g.title),el('p','gt-note',[g.genre,g.maker,(g.releaseDate||'')?(g.releaseDate||'').slice(0,4)+'年':''].filter(Boolean).join(' ・ ')));
    titleRow.append(gameVisual(g),titleInfo);card.append(titleRow);
    if(/専用/.test(g.title))card.append(el('p','gt-status','⚠ 専用機器・対応ソフト等が必要な可能性があります。単体で遊べるか購入前に確認してください。'));
    if(localPlay){
      const modes=localPlay.localModes.map(m=>m==='cooperative'?'協力':'対戦').join('・');
      const timing=localPlay.localTiming==='simultaneous'?'同時操作可':'交互・交代操作';
      const evidence=el('div','gt-local-evidence');
      evidence.append(el('p','gt-local-label','✓ 2人プレイ確認済み｜'+modes+'｜'+timing),el('p','gt-note',localPlay.description));
      const source=el('a','gt-source','任天堂公式の説明 ↗');source.href=localPlay.source.url;source.target='_blank';source.rel='noopener noreferrer';
      evidence.append(source,el('p','gt-note','確認日：'+localPlay.source.verifiedOn));card.append(evidence);
    }
    if(owned)card.append(el('p','gt-note',ownedSoftware(g,owned)?'✓ ソフト所持登録あり':'ソフト所持登録なし'));
    card.append(el('p','gt-reason',extra?'ジャンルを限定せず、選んだ所持範囲から気分を変える候補として抽出しました。':featuredFallback?'特集から選ぶ好みに合わせ、上位ジャンル以外の特集作品も候補に含めました。':g.genre+'は、あなたが選んだ遊び方の傾向に近いジャンル候補です。作品ごとの仕様は詳細をご確認ください。'));
    const actions=el('div','gt-actions');actions.append(link('作品情報を見る','/sfc/games/'+g.id+'/'));
    if(api.featured[g.id])actions.append(link('特集記事を読む','/articles/'+api.featured[g.id]+'/'));
    const currentWish=readMap(STORE_WISH);
    const wishButton=btn(currentWish&&currentWish[g.id]?'★ 欲しいリストから外す':'☆ 欲しいリストへ追加',()=>{
      const updated=changeWish(g.id,wishButton.getAttribute('aria-pressed')!=='true');
      if(updated===null){wishStatus.textContent='保存データの確認または保存に失敗しました。変更は行いませんでした。';return;}
      wishButton.textContent=updated?'★ 欲しいリストから外す':'☆ 欲しいリストへ追加';
      wishButton.setAttribute('aria-pressed',String(updated));
      wishStatus.textContent=updated?'同じブラウザのSFCチェッカーに追加しました。':'欲しいリストから外しました。';
    });
    wishButton.setAttribute('aria-pressed',String(!!(currentWish&&currentWish[g.id])));
    wishButton.disabled=!currentWish;
    const wishStatus=el('p','gt-note',currentWish?'':'保存データを読み込めません。変更は行いません。');wishStatus.setAttribute('role','status');
    actions.append(wishButton);card.append(actions,wishStatus);
    const d=el('details'),s=el('summary','','現在の販売価格・在庫を確認');d.append(s);
    const shops=api.shopUrls(g.title);if(shops){const shopActions=el('div','gt-actions');shopActions.append(link('駿河屋で確認 ↗',shops.surugaya,true),link('楽天市場で確認 ↗',shops.rakuten,true));d.append(shopActions);}
    d.append(el('p','gt-note','外部の販売サイトで価格・送料・在庫をご確認ください。ソフト本体、SFC日本版、付属品の有無に注意してください。'));card.append(d);
    return card;
  }
  function restart(){idx=0;answers=[];assessment=null;collectionMode='all';playMode='all';restoredSelection=null;saveResultState();showQuestion(true);}
  // Sixteen original Dragon Tools character images, ordered by the four binary preference axes.
  const characterDescriptions={
    '0000':'本とランタンを持つ緑のドラゴン','0001':'地図とゴーグルを持つ青緑の探検ドラゴン',
    '0010':'星へ向かって飛び跳ねる青いドラゴン','0011':'羽根ペンと物語の巻物を持つ紫とピンクのドラゴン',
    '0100':'眼鏡をかけてチェスを研究する金茶色のドラゴン','0101':'虫眼鏡とゲームを持つ緑の研究ドラゴン',
    '0110':'ストップウォッチを持つオレンジ色のドラゴン','0111':'コンパスを手に走る赤と青緑のドラゴン',
    '1000':'小さな仲間と本を読む花冠の緑のドラゴン','1001':'地図を手に仲間と冒険する青緑のドラゴン',
    '1010':'二つのコントローラーを持つ黄色のドラゴン','1011':'贈り物を持つピンクの祭りドラゴン',
    '1100':'作戦地図を示して仲間を導く藍色のドラゴン','1101':'巻物と本を持つ紫の参謀ドラゴン',
    '1110':'ゲームコントローラーとトロフィーを持つ赤いドラゴン','1111':'小さな仲間と旅を楽しむ水色と緑のドラゴン'
  };
  function characterPath(key){return Object.prototype.hasOwnProperty.call(characterDescriptions,key)?'/assets/img/game-types/type-'+key+'.webp':null;}
  function characterImage(key,lazy=false){
    const img=el('img','gt-character-image');const src=characterPath(key);
    img.width=314;img.height=314;img.decoding='async';img.loading=lazy?'lazy':'eager';
    img.alt=characterDescriptions[key]||'ドラゴンのキャラクター';if(src)img.src=src;
    return img;
  }
  function characterGallery(activeKey){
    const details=el('details','gt-card gt-gallery');
    details.append(el('summary','gt-heading','🔍 他の16タイプのキャラを見る'));
    // Render on opening, so collapsed gallery does not request all images.
    details.addEventListener('toggle',()=>{
      if(!details.open||details.querySelector('.gt-gallery-grid'))return;
      const grid=el('div','gt-gallery-grid');
      Object.keys(api.types).sort().forEach(key=>{
        const tile=el('figure','gt-gallery-tile'+(key===activeKey?' gt-gallery-active':''));
        tile.append(characterImage(key,true),el('figcaption','',api.types[key][0]+(key===activeKey?'（あなた）':'')));
        grid.append(tile);
      });
      details.append(grid);
    });
    return details;
  }

  async function showResults(focus=true,focusTarget=''){
    const r=assessment;if(!r)return;
    releaseCard();progress(12);quiz.hidden=true;resultEl.hidden=false;resultEl.replaceChildren();
    const typing=el('section','gt-card gt-type');
    const hero=el('div','gt-type-hero');
    const portrait=el('figure','gt-character');
    const portraitImg=characterImage(r.key);
    portrait.append(portraitImg,el('figcaption','gt-note','Dragon Tools オリジナルキャラクター'));
    const titleBlock=el('div','gt-type-copy');
    titleBlock.append(el('p','gt-eyebrow','あなたの遊び方タイプ'));
    const heading=el('h2','gt-type-name',r.name);heading.tabIndex=-1;titleBlock.append(heading,el('p','',r.description));
    hero.append(portrait,titleBlock);typing.append(hero);
    api.axes.forEach((a,i)=>typing.append(axisBlock(a,i,r)));
    const acts=el('div','gt-actions'),status=el('p','gt-status','');status.setAttribute('role','status');
    acts.append(btn('結果をコピー',async()=>{
      const message='Dragon Tools スーファミ遊び方16タイプ診断：'+r.name+'\n'+api.axes.map((a,i)=>r.bits[i]?a.right:a.left).join('／');
      try{if(!navigator.clipboard?.writeText)throw new Error('clipboard');await navigator.clipboard.writeText(message);status.textContent='コピーしました。';}catch(e){status.textContent=message;}
    }),btn('もう一度診断する',restart));
    const artPath=characterPath(r.key);
    if(artPath){const saveArt=link('キャラ画像を保存',artPath);saveArt.download='DragonTools-'+r.name+'.webp';acts.append(saveArt);}
    // Explicit local generation + separate user-initiated download, never automatic sharing.
    const shareCard=el('section','gt-share-card');shareCard.hidden=true;shareCard.setAttribute('aria-label','PNG結果カード');
    const shareTitle=el('h3','','保存用の結果カード');shareTitle.tabIndex=-1;
    const shareNote=el('p','gt-note','結果のタイプ名・説明・オリジナルキャラだけを画像にします。回答・集計点・所持や欲しいリストは含めません。外部へ送信・自動投稿しません。');
    const preview=el('figure','gt-share-preview');
    const cardActions=el('div','gt-actions');
    const cardStatus=el('p','gt-status','');cardStatus.setAttribute('role','status');
    shareCard.append(shareTitle,shareNote,preview,cardActions,cardStatus);
    const generate=btn('結果カードを作る（PNG）',async()=>{
      const generation=++cardGeneration;
      generate.disabled=true;shareCard.hidden=false;cardStatus.textContent='結果カードを作成中…';
      preview.replaceChildren();cardActions.replaceChildren();
      if(cardUrl){URL.revokeObjectURL(cardUrl);cardUrl=null;}
      try{
        if(!window.GameTypeResultCard)throw new Error('card unavailable');
        const {blob,portraitIncluded}=await window.GameTypeResultCard.create(r.key,api.types,portraitImg);
        if(cardGeneration!==generation||assessment!==r||!typing.isConnected)return;
        // Preserve the strict img-src 'self' data: policy: preview the same PNG bytes locally.
        const previewUrl=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          let settled=false,timer;
          function finish(error,value){
            if(settled)return;
            settled=true;
            clearTimeout(timer);
            reader.onload=null;reader.onerror=null;reader.onabort=null;
            if(error)reject(error);else resolve(value);
          }
          reader.onload=()=>typeof reader.result==='string'&&reader.result.startsWith('data:image/png;base64,')?finish(null,reader.result):finish(new Error('preview format'));
          reader.onerror=()=>finish(new Error('preview unavailable'));
          reader.onabort=()=>finish(new Error('preview aborted'));
          timer=setTimeout(()=>{
            if(settled)return;
            // Settle first: abort can dispatch synchronously, and an old callback may still arrive.
            finish(new Error('preview timeout'));
            try{reader.abort();}catch(e){/* The failure was already reported. */}
          },5000);
          try{reader.readAsDataURL(blob);}catch(e){finish(e);}
        });
        if(cardGeneration!==generation||assessment!==r||!typing.isConnected)return;
        const url=URL.createObjectURL(blob);cardUrl=url;
        const image=el('img','');image.alt='結果カード：'+r.name+'。'+r.description.replace(/[。]+$/u,'')+'。Dragon Tools独自の娯楽用診断。';image.width=1080;image.height=1350;image.src=previewUrl;
        preview.append(image);
        const download=link('PNG画像を保存',url);download.download='DragonTools-result.png';cardActions.append(download);
        cardStatus.textContent=(portraitIncluded?'':'キャラ画像を読み込めなかったため文字のみのカードです。')+'画像を確認して保存してください。iPhone等で保存できない場合は画像を長押しして保存できます。';
        if(document.activeElement===document.body||document.activeElement===generate){shareTitle.focus({preventScroll:true});shareTitle.scrollIntoView({block:'nearest'});}
      }catch(e){
        if(cardGeneration===generation&&typing.isConnected)cardStatus.textContent='画像を作成できませんでした。もう一度試すか、結果のコピー・キャラ画像保存をご利用ください。';
      }finally{if(cardGeneration===generation&&typing.isConnected)generate.disabled=false;}
    },true);
    acts.append(generate);
    typing.append(acts,status,shareCard);resultEl.append(typing);if(focus){heading.focus({preventScroll:true});typing.scrollIntoView({block:'start'});}
    const recommendEl=el('section','gt-card');const recommendHeading=el('h2','gt-heading','おすすめ作品候補');recommendHeading.tabIndex=-1;recommendEl.append(recommendHeading,el('p','gt-note','作品データのジャンル傾向と、選んだ遊び方を組み合わせています。1本ずつの作品特性は今後充実させます。絵はジャンル別のイラストで、実物写真ではありません。'));
    const loading=el('p','gt-status','作品データを読み込み中…');recommendEl.append(loading);resultEl.append(recommendEl);
    const [games,rawLocalPlay]=await Promise.all([gameData,localPlayWithinDeadline()]);if(assessment!==r||!recommendEl.isConnected)return;
    loading.remove();
    if(!games){recommendEl.append(el('p','gt-status','作品データの読み込みに失敗しました。診断タイプは表示されています。'),link('全ソフト一覧を見る','/games/'));return;}
    const owned=readMap(STORE_OWNED);
    const modes=[['all','全タイトル'],['unowned','未所持だけ'],['owned','所持済みだけ']];
    if(owned===null)collectionMode='all';
    const modeBox=el('div','gt-actions');modeBox.setAttribute('aria-label','所持状況で絞る');
    modes.forEach(([mode,label])=>{
      const b=btn(label,()=>{collectionMode=mode;saveResultState();showResults(false,'mode');});
      b.setAttribute('aria-pressed',String(collectionMode===mode));
      b.disabled=owned===null&&mode!=='all';modeBox.append(b);
    });recommendEl.append(el('h3','gt-eyebrow','コレクションから探す'),modeBox);
    if(focusTarget==='mode'){const selectedButton=Array.from(modeBox.children).find(e=>e.getAttribute('aria-pressed')==='true');if(selectedButton)selectedButton.focus();}
    else if(focusTarget==='recommendations')recommendHeading.focus();
    recommendEl.append(el('p','gt-note',owned===null?'このブラウザの所持記録が読み込めないため全タイトルで表示しています。':'同じブラウザのSFCチェッカーに登録したソフトの所持状態で絞れます。'));
    const localIndex=api.localPlayIndex(rawLocalPlay,games);
    const playBox=el('div','gt-actions');playBox.setAttribute('aria-label','確認済みの遊び方で絞る');
    const playChoices=[['all','条件なし'],['verified','2人プレイ確認済み'],['cooperative','協力'],['competitive','対戦'],['simultaneous','同時操作'],['alternating','交互・交代']];
    playChoices.forEach(([mode,label])=>{
      const b=btn(label,()=>{playMode=mode;restoredSelection=null;saveResultState();showResults(false,'play');});
      b.setAttribute('aria-pressed',String(playMode===mode));
      b.disabled=!localIndex&&mode!=='all';playBox.append(b);
    });
    recommendEl.append(el('h3','gt-eyebrow','実際の遊び方で絞る（試験版）'),playBox,
      el('p','gt-note',localIndex?'公式資料で確認済み '+localIndex.size+' 本 / 全 '+games.length.toLocaleString()+' 本。未確認は非対応という意味ではありません。「みんな派」の診断結果とは別の条件です。':'確認済みデータを読み込めません。2人プレイの絞り込みは利用できません。'));
    if(focusTarget==='play'){const selectedButton=Array.from(playBox.children).find(e=>e.getAttribute('aria-pressed')==='true'&&!e.disabled);if(selectedButton)selectedButton.focus();}
    const collectionRange=collectionMode==='owned'?games.filter(g=>ownedSoftware(g,owned)):collectionMode==='unowned'?games.filter(g=>!ownedSoftware(g,owned)):games;
    const filtered=api.filterLocalPlay(collectionRange,localIndex,playMode);
    recommendEl.append(el('p','gt-small','選択範囲 '+filtered.length.toLocaleString()+' 本'));
    if(!filtered.length){
      restoredSelection=null;saveResultState();
      recommendEl.append(el('p','gt-status',playMode!=='all'?(localIndex?'選んだ条件に該当する確認済み作品はありません。未確認の作品は候補に加えていません。':'遊び方データを取得できず、条件を確認できません。「条件なし」に戻すと通常の診断が利用できます。'):'この範囲に登録されている作品がありません。範囲を切り替えるか、SFCチェッカーで所持登録してください。'),link('SFCチェッカーへ','/tools/sfc-checker/'));return;
    }
    let selected=api.recommend(filtered,r);
    // On returning from a detail page, restore the same candidates if the filter still matches.
    if(restoredSelection){
      const saved=restoredSelection;restoredSelection=null;
      const map=new Map(filtered.map(g=>[g.id,g]));
      if(saved.mode===collectionMode&&(saved.playMode||'all')===playMode&&Array.isArray(saved.main)&&saved.main.length===selected.main.length&&
         saved.main.every(id=>map.has(id))&&new Set(saved.main).size===saved.main.length&&
         (saved.extra===null||map.has(saved.extra)&&!saved.main.includes(saved.extra))){
        selected={...selected,main:saved.main.map(id=>map.get(id)),extra:saved.extra===null?null:map.get(saved.extra)};
      }
    }
    saveResultState({mode:collectionMode,playMode,main:selected.main.map(g=>g.id),extra:selected.extra?.id||null});
    if(r.bits[3]===0&&!filtered.some(g=>api.featured[g.id])){
      recommendEl.append(el('p','gt-note','選んだ条件の範囲には特集記事がある作品がありません。ジャンル傾向から候補を表示します。'));
    }
    recommendEl.append(el('p','gt-small','おすすめジャンル：'+selected.genres.join('・')));
    if(!selected.main.length){recommendEl.append(el('p','gt-status','作品候補を選べませんでした。'));return;}
    const list=el('div','gt-card-list');selected.main.forEach(g=>list.append(gameCard(g,false,owned,!!api.featured[g.id]&&!selected.genres.includes(g.genre),localIndex?.get(g.id))));recommendEl.append(list);
    if(selected.extra){const block=el('section','gt-card');block.append(el('h2','gt-heading','意外な一本も探してみよう'),gameCard(selected.extra,true,owned,false,localIndex?.get(selected.extra.id)));resultEl.append(block);}
    const more=el('div','gt-actions');more.append(btn('同じタイプで別の候補を見る',async()=>{await showResults(false,'recommendations');},true),link('所持・欲しいリストを見る','/tools/sfc-checker/'),link('6問のかんたん診断','/game-finder/'));resultEl.append(more,characterGallery(r.key));
  }
  if(readResultState())showResults(false);else showQuestion(false);
})();
