/* Run: node qa/game-type-result-card-test.cjs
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
async function main(){
  assert(games.length===1447&&new Set(games.map(g=>g.id)).size===1447,'dataset');
  let typeCount=0,uiCount=0,missingFallback=0;
  for(let i=0;i<16;i++){
    const key=i.toString(2).padStart(4,'0'),choices=key.split('').flatMap(x=>[+x,+x,+x]);
    const root=new NodeMock('root');root.root=true;const ids={};
    for(const id of ['gtQuiz','gtResult','gtQuestion','gtOptions','gtNavigation','gtProgress','gtProgressFill','gtCount']){ids[id]=new NodeMock('div');root.append(ids[id]);}
    const canvases=[];
    const doc={getElementById:id=>ids[id],createElement:tag=>{if(tag!=='canvas')return new NodeMock(tag);const m=mockCanvas();canvases.push(m);return m.canvas;}};
    const win={document:doc,location:{href:'https://preview.example/game-types/',origin:'https://preview.example'},history:{state:null,replaceState(s){this.state=s;}}};
    const map=new Map(),ls={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
    const fetch=async path=>({ok:true,json:async()=>path.includes('verified-local')?localPlay:games});
    new Function('window',quizJs)(win);
    new Function('window','URL',cardJs)(win,LocalURL);
    const q=win.GameTypeQuiz,c=win.GameTypeResultCard,r=q.evaluate(choices),spec=c.publicCardType(key,q.types);
    assert(r.key===key&&spec.name===q.types[key][0]&&Object.keys(spec).sort().join(',')==='description,name',key+' public model');
    const rec=q.recommend(games,r,()=>.46);
    const recommended=rec.main.map(g=>g.id).concat(rec.extra?[rec.extra.id]:[]);
    assert(rec.main.length===4&&recommended.length===5&&new Set(recommended).size===5&&recommended.every(id=>games.some(g=>g.id===id)),key+' recommendation');
    const m=mockCanvas(),img={complete:true,naturalWidth:314,naturalHeight:314,getAttribute:()=>'/assets/img/game-types/type-'+key+'.webp'};
    assert(c.render(m.canvas,spec,img)&&m.images.length===1&&m.canvas.width===1080&&m.canvas.height===1350,key+' drawing');
    const desc=m.texts.filter(x=>x.y>=980&&x.y<1144);
    assert(desc.length<=3&&desc.map(x=>x.t).join('')===spec.description&&m.texts.every(x=>x.width<=900&&x.y<1300),key+' estimated text layout');
    const all=m.texts.map(x=>x.t).join('\n');
    assert(all.includes(spec.name)&&!all.includes('回答')&&!all.includes('所持')&&!all.includes(key),key+' privacy text');
    m.ctx.drawImage=()=>{throw Error('broken portrait');};
    assert(!c.render(m.canvas,spec,img),key+' portrait fallback');missingFallback++;
    const local=await c.create(key,q.types,img);
    const external=await c.create(key,q.types,{...img,getAttribute:()=> 'https://external.invalid/assets/img/game-types/type-'+key+'.webp'});
    assert(local.blob.type==='image/png'&&local.portraitIncluded&&!external.portraitIncluded,key+' PNG mock/foreign source');
    typeCount++;
    new Function('window','document','localStorage','fetch','URL','navigator','FileReader',uiJs)(win,doc,ls,fetch,LocalURL,{clipboard:{writeText:async()=>{}}},FileReaderMock);
    for(const bit of choices)await ids.gtOptions.children[bit].click();
    for(let k=0;k<25;k++)await Promise.resolve();
    const result=ids.gtResult,make=find(result,e=>e.tagName==='button'&&e.textContent==='結果カードを作る（PNG）');
    assert(result.textContent.includes(spec.name)&&result.textContent.includes('おすすめ作品候補')&&make,key+' UI result');
    assert(find(result,e=>e.tagName==='button'&&e.textContent==='結果をコピー')&&find(result,e=>e.tagName==='a'&&e.textContent==='キャラ画像を保存'),key+' existing save and copy');
    await make.click();
    const save=find(result,e=>e.tagName==='a'&&e.textContent==='PNG画像を保存');
    assert(save&&save.download==='DragonTools-result.png'&&save.href.startsWith('blob:local-'),key+' save control');
    const preview=find(result,e=>e.tagName==='img'&&e.src?.startsWith('data:image/png;base64,'));assert(preview&&!preview.alt.includes('。。'),key+' CSP-safe preview and label');
    const url=save.href,restart=find(result,e=>e.tagName==='button'&&e.textContent==='もう一度診断する');
    await restart.click();
    assert(result.hidden&&ids.gtCount.textContent.startsWith('質問 1 / 12')&&LocalURL.revoked.includes(url)&&map.size===0,key+' restart/revoke/no storage mutation');
    uiCount++;
  }
  const q={};new Function('window',cardJs)(q);let rejected=false;try{q.GameTypeResultCard.publicCardType('not-a-type',{});}catch{rejected=true;}
  assert(rejected,'invalid type rejected');
  console.log(JSON.stringify({typeCount,uiCount,missingFallback,objects:LocalURL.created.length,revoked:LocalURL.revoked.length}));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
