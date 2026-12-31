/* Local PNG result-card generator. Only public type metadata, never answers/collection state. */
(function(global){
  'use strict';
  const WIDTH=1080,HEIGHT=1350;
  function publicCardType(key,types){
    if(typeof key!=='string'||!/^[01]{4}$/.test(key)||!types||!Object.prototype.hasOwnProperty.call(types,key))throw new Error('invalid type');
    const pair=types[key];
    if(!Array.isArray(pair)||typeof pair[0]!=='string'||typeof pair[1]!=='string')throw new Error('invalid public type');
    return Object.freeze({name:pair[0],description:pair[1]});
  }
  function shrink(ctx,text,maxWidth,start,min,weight){
    let size=start;
    do{ctx.font=weight+' '+size+'px system-ui, -apple-system, "Hiragino Sans", Meiryo, sans-serif';if(ctx.measureText(text).width<=maxWidth||size<=min)break;size-=2;}while(size>=min);
  }
  function lines(ctx,text,maxWidth){
    // Japanese titles and descriptions wrap at grapheme boundaries, not fixed character counts.
    const chars=typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter('ja',{granularity:'grapheme'}).segment(text),x=>x.segment):Array.from(text);
    const out=[];let word='';
    for(const char of chars){if(word&&ctx.measureText(word+char).width>maxWidth){out.push(word);word=char;}else word+=char;}
    if(word)out.push(word);return out;
  }
  function render(canvas,card,portrait){
    canvas.width=WIDTH;canvas.height=HEIGHT;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas unavailable');
    // Explicit type palette, no rendering of raw DOM or persistent profile.
    ctx.fillStyle='#140c24';ctx.fillRect(0,0,WIDTH,HEIGHT);
    ctx.fillStyle='#251836';ctx.fillRect(44,44,992,1262);
    ctx.strokeStyle='#b79af0';ctx.lineWidth=4;ctx.strokeRect(46,46,988,1258);
    ctx.fillStyle='#d2baff';ctx.fillRect(90,84,900,5);
    ctx.textAlign='center';ctx.textBaseline='middle';
    shrink(ctx,'Dragon Tools',880,46,32,'800');ctx.fillStyle='#f6efff';ctx.fillText('Dragon Tools',540,136);
    shrink(ctx,'スーファミ遊び方16タイプ診断',880,39,30,'700');ctx.fillStyle='#ddcaff';ctx.fillText('スーファミ遊び方16タイプ診断',540,186);
    ctx.fillStyle='#190f2b';ctx.fillRect(258,224,564,564);
    ctx.strokeStyle='#9d8ac7';ctx.lineWidth=3;ctx.strokeRect(258,224,564,564);
    let painted=false;
    if(portrait&&portrait.complete&&portrait.naturalWidth&&portrait.naturalHeight){
      try{
        const scale=Math.min(536/portrait.naturalWidth,536/portrait.naturalHeight);
        const w=portrait.naturalWidth*scale,h=portrait.naturalHeight*scale;
        ctx.drawImage(portrait,540-w/2,506-h/2,w,h);painted=true;
      }catch(e){/* Keep a text-only card if the portrait cannot be drawn. */}
    }
    if(!painted){ctx.fillStyle='#d8c6ff';shrink(ctx,'イラストを表示できませんでした',510,28,22,'600');ctx.fillText('イラストを表示できませんでした',540,506);}
    ctx.fillStyle='#e5d5ff';shrink(ctx,'あなたの遊び方タイプ',880,34,28,'700');ctx.fillText('あなたの遊び方タイプ',540,824);
    ctx.fillStyle='#ffffff';shrink(ctx,card.name,900,62,34,'900');ctx.fillText(card.name,540,894);
    ctx.fillStyle='#eee5f7';ctx.font='600 36px system-ui, -apple-system, "Hiragino Sans", Meiryo, sans-serif';
    const description=lines(ctx,card.description,870);
    description.forEach((line,i)=>ctx.fillText(line,540,980+i*48));
    ctx.fillStyle='#bda3e9';ctx.fillRect(94,1144,892,3);
    ctx.fillStyle='#e6d4ff';shrink(ctx,'dragon-tools.net/game-types/',880,35,26,'700');ctx.fillText('dragon-tools.net/game-types/',540,1191);
    ctx.fillStyle='#d9cde8';shrink(ctx,'独自の娯楽用診断・心理検査ではありません',880,27,20,'500');ctx.fillText('独自の娯楽用診断・心理検査ではありません',540,1248);
    return painted;
  }
  function waitForPortrait(img,key){
    // Accept only the existing portrait for this type, served on this site's own origin.
    try{
      const src=new URL(img?.getAttribute('src')||'',global.location.href);
      if(src.origin!==global.location.origin||src.pathname!=='/assets/img/game-types/type-'+key+'.webp')return Promise.resolve(null);
    }catch(e){return Promise.resolve(null);}
    if(img.complete)return Promise.resolve(img.naturalWidth?img:null);
    return new Promise(resolve=>{
      let done=false,timer;
      const finish=()=>{if(done)return;done=true;clearTimeout(timer);img.removeEventListener('load',finish);img.removeEventListener('error',finish);resolve(img.complete&&img.naturalWidth?img:null);};
      img.addEventListener('load',finish);img.addEventListener('error',finish);timer=setTimeout(finish,4000);
      // Close the race between the initial check and attaching listeners.
      if(img.complete)finish();
    });
  }
  async function create(key,types,img){
    const card=publicCardType(key,types);
    const portrait=await waitForPortrait(img,key);
    const canvas=global.document.createElement('canvas');
    const portraitIncluded=render(canvas,card,portrait);
    if(typeof canvas.toBlob!=='function')throw new Error('PNG encoder unavailable');
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('PNG encoding failed')),'image/png'));
    if(blob.type!=='image/png')throw new Error('PNG format unavailable');
    return {blob,portraitIncluded};
  }
  global.GameTypeResultCard={publicCardType,render,create,WIDTH,HEIGHT};
})(typeof window!=='undefined'?window:{});
