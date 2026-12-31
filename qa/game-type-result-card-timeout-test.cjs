/* Run: node qa/game-type-result-card-timeout-test.cjs
 * Logic/DOM/canvas-call mock tests. Does not prove pixel appearance or encode a real PNG.
 * No browser, external network, writes, or production site access.
 */
const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const quizJs=read('public/assets/js/game-types.js');
const cardJs=read('public/assets/js/game-types-card.js');
const uiJs=read('public/assets/js/game-types-ui.js');
const games=JSON.parse(read('public/data/games/sfc.json'));
const localPlay=JSON.parse(read('public/data/games/sfc-verified-local-play.json'));
function assert(ok,msg){if(!ok)throw new Error(msg);}
class LocalURL {
  static created=[];static revoked=[];
  constructor(raw,base){
    const v=raw.startsWith('/')?base.match(/^https?:\/\/[^/]+/)[0]+raw:raw;
    const m=v.match(/^(https?:\/\/[^/]+)(\/[^?#]*)/);
    if(!m)throw Error('url');this.origin=m[1];this.pathname=m[2];
  }
  static createObjectURL(blob){const value='blob:local-'+(this.created.length+1);this.created.push({value,blob});return value;}
  static revokeObjectURL(v){this.revoked.push(v);}
}
class FileReaderMock {
  readAsDataURL(blob){this.result='data:'+blob.type+';base64,bW9jaw==';this.onload();}
}
class NodeMock{
  constructor(tag){
    this.tagName=tag;this.children=[];this.parent=null;this.attributes={};this.handlers={};this.style={};this.hidden=false;this.disabled=false;this._text='';this.className='';this.classList={add:x=>{this.className+=' '+x;}};this.complete=tag==='img';this.naturalWidth=314;this.naturalHeight=314;
  }
  set textContent(t){this._text=String(t);this.replaceChildren();}
  get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
  setAttribute(k,v){this.attributes[k]=String(v);}
  getAttribute(k){return k==='src'?this.src:this.attributes[k]??null;}
  append(...es){for(const e of es){e.parent=this;this.children.push(e);}}
  replaceChildren(...es){for(const e of this.children)e.parent=null;this.children=[];this.append(...es);}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  get isConnected(){return this.root||!!this.parent?.isConnected;}
  addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
  removeEventListener(k,f){this.handlers[k]=(this.handlers[k]||[]).filter(x=>x!==f);}
  async click(){for(const f of this.handlers.click||[])await f({target:this});}
  focus(){}scrollIntoView(){}
  querySelector(s){return find(this,e=>s.startsWith('.')&&e.className.split(/\s+/).includes(s.slice(1)));}
}
function find(e,cond){if(cond(e))return e;for(const kid of e.children){const f=find(kid,cond);if(f)return f;}return null;}
function mockCanvas(){
  const texts=[],images=[],encodes=[];
  const ctx={font:'',fillRect(){},strokeRect(){},measureText(t){const size=+(this.font.match(/(\d+)px/)||[])[1]||36;return {width:Array.from(t).reduce((sum,x)=>sum+(/[\u0000-\u007f]/.test(x)?.55:1)*size,0)};},fillText(t,x,y){texts.push({t,x,y,width:this.measureText(t).width});},drawImage(...args){images.push(args);}};
  const canvas={width:0,height:0,getContext:()=>ctx,toBlob:(cb,type)=>{encodes.push(type);cb({type,size:12});}};
  return {canvas,ctx,texts,images,encodes};
}

// Use a real Blob and valid tiny PNG fixture. Canvas calls remain mocked.
const fixture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRrkAAAAASUVORK5CYII=','base64');
const fixtureBlob=new Blob([fixture],{type:'image/png'});
const results={};const checks=[];
function record(name,ok,detail=''){checks.push({name,ok,detail});}
const settle=async()=>{for(let n=0;n<35;n++)await Promise.resolve();};
async function environment(mode='ok'){
  const root=new NodeMock('root');root.root=true;const ids={};
  for(const id of ['gtQuiz','gtResult','gtQuestion','gtOptions','gtNavigation','gtProgress','gtProgressFill','gtCount']){ids[id]=new NodeMock('div');root.append(ids[id]);}
  const canvases=[],readers=[],fetches=[],writes=[],timers=[];
  const doc={body:root,activeElement:root,getElementById:id=>ids[id],createElement:tag=>{
    if(tag!=='canvas')return new NodeMock(tag);
    const m=mockCanvas();m.canvas.toBlob=(cb,type)=>cb(fixtureBlob);canvases.push(m);return m.canvas;
  }};
  const win={document:doc,location:{href:'https://preview.example/game-types/',origin:'https://preview.example'},history:{state:null,replaceState(s){this.state=s;}}};
  const map=new Map([['dt_sfc_owned',JSON.stringify({'sfc-0281':{s:true,box:true,note:'PRIVATE_COLLECTION_SENTINEL'}})],['dt_sfc_wish',JSON.stringify({'sfc-0743':true})]]);
  const ls={getItem:k=>map.get(k)??null,setItem:(k,v)=>{writes.push(k);map.set(k,v);}};
  // Stub only existing relative data requests; never issue a network request.
  const fetch=async path=>{fetches.push(path);if(!['/data/games/sfc.json','/data/games/sfc-verified-local-play.json'].includes(path))throw Error('unexpected request');return{ok:true,json:async()=>path.includes('verified-local')?localPlay:games};};
  class Reader {
    constructor(){this.abortCalls=0;}
    abort(){this.abortCalls++;this.onabort?.();}
    readAsDataURL(blob){
      this.blob=blob;readers.push(this);
      if(mode==='stalled')return;
      if(mode==='throw')throw new Error('reader synchronous failure');
      queueMicrotask(async()=>{
        if(mode==='error')this.onerror();
        else if(mode==='abort')this.onabort();
        else if(mode==='invalid'){this.result='data:text/html;base64,YQ==';this.onload();}
        else {this.result='data:image/png;base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload();}
      });
    }
  }
  const observedSetTimeout=(cb,ms)=>{const item={cb,ms,cleared:false,native:null};timers.push(item);if(ms!==5000)item.native=setTimeout(cb,ms);return item;};
  const observedClearTimeout=item=>{if(!item)return;item.cleared=true;if(item.native!==null)clearTimeout(item.native);};
  new Function('window',quizJs)(win);
  new Function('window','URL',cardJs)(win,LocalURL);
  new Function('window','document','localStorage','fetch','URL','navigator','FileReader','setTimeout','clearTimeout',uiJs)(win,doc,ls,fetch,LocalURL,{clipboard:{writeText:async()=>{}}},Reader,observedSetTimeout,observedClearTimeout);
  for(let k=0;k<12;k++)await ids.gtOptions.children[0].click();
  await settle();
  const result=ids.gtResult;
  const findButton=t=>find(result,e=>e.tagName==='button'&&e.textContent===t);
  return {ids,result,win,canvases,readers,fetches,writes,timers,setMode:value=>{mode=value;},make:findButton('結果カードを作る（PNG）'),restart:findButton('もう一度診断する')};
}
async function targeted(){
  {
    const e=await environment();const start=LocalURL.created.length;
    await e.make.click();
    const preview=find(e.result,x=>x.tagName==='img'&&x.src?.startsWith('data:image/png;base64,'));
    const save=find(e.result,x=>x.tagName==='a'&&x.textContent==='PNG画像を保存');
    const last=LocalURL.created.at(-1);
    const previewBytes=preview?Buffer.from(preview.src.split(',')[1],'base64'):Buffer.alloc(0);
    record('strict data: preview, not blob:',!!preview&&!preview.src.startsWith('blob:'),'img-src self data: would permit this preview string');
    record('original blob download identity',!!save&&save.download==='DragonTools-result.png'&&last.value===save.href&&last.blob===fixtureBlob&&e.readers[0].blob===fixtureBlob&&LocalURL.created.length===start+1);
    record('preview and download original byte identity',Buffer.compare(previewBytes,Buffer.from(await last.blob.arrayBuffer()))===0&&Buffer.compare(previewBytes,fixture)===0,'valid tiny PNG fixture; encoder remains mock');
    record('no external requests or collection writes',e.fetches.length===2&&e.fetches.every(x=>x.startsWith('/data/games/'))&&e.writes.length===0);
    const allText=e.canvases.flatMap(m=>m.texts.map(t=>t.t)).join('\n');
    record('no answers/private collection/recommendation fields rendered',!allText.includes('PRIVATE_COLLECTION_SENTINEL')&&!allText.includes('所持')&&!allText.includes('回答')&&!allText.includes('sfc-'));
    record('success deadline cleared',e.timers.filter(t=>t.ms===5000).length===1&&e.timers.filter(t=>t.ms===5000).every(t=>t.cleared));
    await e.restart.click();record('restart revokes generated URL',LocalURL.revoked.includes(save.href)&&e.result.hidden);
  }
  for(const mode of ['error','abort','invalid','throw']){
    const e=await environment(mode),start=LocalURL.created.length;
    await e.make.click();
    record('FileReader '+mode+' fallback',!e.make.disabled&&e.result.textContent.includes('画像を作成できませんでした')&&LocalURL.created.length===start&&!!find(e.result,x=>x.textContent==='結果をコピー')&&!!find(e.result,x=>x.textContent==='キャラ画像を保存')&&e.timers.filter(t=>t.ms===5000).every(t=>t.cleared));
  }
  {
    const e=await environment('stalled'),start=LocalURL.created.length;
    const pending=e.make.click();await settle();
    const reader=e.readers[0],timer=e.timers.find(t=>t.ms===5000);
    const oldLoad=reader.onload,oldError=reader.onerror,oldAbort=reader.onabort;
    record('FileReader deadline 5000ms scheduled',!!timer&&!timer.cleared&&e.make.disabled);
    timer.cb();await pending;
    record('no-event deadline recovers button',!e.make.disabled&&e.result.textContent.includes('画像を作成できませんでした')&&LocalURL.created.length===start&&timer.cleared&&reader.abortCalls===1);
    // Even callbacks saved before cleanup can fire at most once; delayed success/error/abort cannot create a URL.
    reader.result='data:image/png;base64,'+fixture.toString('base64');oldLoad();oldError();oldAbort();timer.cb();await settle();
    record('late callbacks and duplicate timeout ignored',LocalURL.created.length===start&&reader.abortCalls===1&&e.result.textContent.includes('画像を作成できませんでした'));
    e.setMode('ok');await e.make.click();
    const save=find(e.result,x=>x.tagName==='a'&&x.textContent==='PNG画像を保存'),preview=find(e.result,x=>x.tagName==='img'&&x.src?.startsWith('data:image/png;base64,'));
    record('regenerate after timeout',!!save&&!!preview&&Buffer.compare(Buffer.from(preview.src.split(',')[1],'base64'),fixture)===0&&LocalURL.created.length===start+1&&LocalURL.created.at(-1).blob===fixtureBlob&&e.timers.filter(t=>t.ms===5000).every(t=>t.cleared)&&e.writes.length===0);
    await e.restart.click();
  }
  {
    const e=await environment('stalled'),start=LocalURL.created.length;
    const pending=e.make.click();await settle();
    const reader=e.readers[0],timer=e.timers.find(t=>t.ms===5000),oldLoad=reader.onload;
    await e.restart.click();
    reader.result='data:image/png;base64,'+fixture.toString('base64');oldLoad();await pending;
    timer.cb();
    record('stale FileReader completion after restart ignored',e.result.hidden&&LocalURL.created.length===start&&e.ids.gtCount.textContent.startsWith('質問 1 / 12')&&timer.cleared&&reader.abortCalls===0);
  }
  {
    const e=await environment('stalled'),start=LocalURL.created.length;
    const pending=e.make.click();await settle();const reader=e.readers[0],timer=e.timers.find(t=>t.ms===5000);
    await e.restart.click();
    reader.abort=()=>{throw Error('abort unavailable');};timer.cb();await pending;
    record('stale deadline after restart and abort exception harmless',e.result.hidden&&LocalURL.created.length===start&&timer.cleared);
  }
  {
    const e=await environment();let resolve;
    e.win.GameTypeResultCard.create=()=>new Promise(r=>resolve=r);
    const start=LocalURL.created.length,pending=e.make.click();await settle();await e.restart.click();resolve({blob:fixtureBlob,portraitIncluded:true});await pending;
    record('stale PNG creation completion after restart ignored',e.result.hidden&&LocalURL.created.length===start&&e.readers.length===0);
  }
  {
    const q={};new Function('window',quizJs)(q);
    const m=mockCanvas();m.canvas.toBlob=(cb,type)=>cb(fixtureBlob);
    const w={location:{href:'https://preview.example/game-types/',origin:'https://preview.example'},document:{createElement:()=>m.canvas}};
    const calls=[],cancel=[];new Function('window','URL','setTimeout','clearTimeout',cardJs)(w,LocalURL,(cb,ms)=>{calls.push({cb,ms});return 1;},id=>cancel.push(id));
    const img=new NodeMock('img');img.src='/assets/img/game-types/type-0000.webp';img.complete=false;img.naturalWidth=0;
    const pending=w.GameTypeResultCard.create('0000',q.GameTypeQuiz.types,img);
    await settle();assert(calls.length===1&&calls[0].ms===4000,'portrait timeout scheduled');calls[0].cb();
    const result=await pending;
    record('portrait 4000ms deadline fallback',!result.portraitIncluded&&result.blob===fixtureBlob&&cancel.includes(1),'timeout callback simulated, no 4sec wait');
  }
  console.log(JSON.stringify({checks,results},null,2));
  if(checks.some(x=>!x.ok))process.exitCode=1;
}
targeted().catch(e=>{console.error(e);process.exitCode=1});
