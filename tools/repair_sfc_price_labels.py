"""Offline, deterministic repair. Run on an explicit source directory; output a new directory, never rewrite the source."""
import argparse, re, json, hashlib, pathlib, collections, sys
if not __debug__: sys.exit("Run without -O so all safety checks remain enabled.")
p=argparse.ArgumentParser()
p.add_argument('source',type=pathlib.Path,help='public directory containing sfc/games')
p.add_argument('output',type=pathlib.Path,help='new output directory')
a=p.parse_args()
if a.output.exists(): raise SystemExit('Output must not exist')
paths=sorted((a.source/'sfc/games').glob('sfc-*/index.html'))
assert len(paths)==1447
ld=re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)',re.S)
offer=re.compile(r', "offers": \{"@type": "Offer", "price": \d+, "priceCurrency": "JPY"\}')
old_faq='大きく変わります。完品（箱・説明書付き）はソフト単品の1.5〜3倍程度の価値になることが多いです。説明書には世界観・キャラクター紹介・技一覧が掲載されており、読み物としての価値もあります。'
new_faq='箱・説明書の有無や状態によって価格が変わります。実際の販売価格や成約価格は時期・状態によって異なるため、同じ付属品・状態の出品同士を比較してください。'
old_intro='の中古価格は、状態によって大きく変わります。ここでは「実際に売買が成立した価格（成約価格）」を目安として整理します。店舗の販売価格は在庫状況で変動するため、あくまで補助的な参考としてください。'
new_intro='の現在の販売価格・成約価格は、このページでは確認していません。以下は中古ソフトを購入するときの一般的な確認ポイントです。発売当時の希望小売価格と現在の中古価格は別のものです。'
old_note='※ 相場は時期・需要により変動します。購入前にヤフオク等の落札実績（成約価格）を確認することをおすすめします。金額だけでなく「付属品の有無」「動作確認済みか」もあわせてチェックしましょう。'
new_note='※ 購入前に販売サイトで現在の価格・在庫・送料・状態を確認してください。落札実績（成約価格）を見る場合も、付属品や動作の状態が近いもの同士を比べましょう。'

# Explicit FAQ pairs only; each must appear once in schema and once in visible text.
extra_faq={'sfc-0673': [('任天堂の人気タイトルとして需要が安定しており、ソフト単品でも一定の価格がついています。箱・説明書付き完品はさらに高くなる傾向があります。', '現在の販売価格は未確認です。ソフト単品と箱・説明書付きでは条件が異なるため、購入前に同じ状態の出品を比較してください。')], 'sfc-0749': [('人気・知名度ともに高く、状態の良い完品は需要が安定しています。ソフト単品でも一定の価格がついており、箱・説明書付き完品はさらに高くなる傾向があります。Dragon ToolsのSFCチェッカーで相場の参考にしてください。', '現在の販売価格と成約価格は未確認です。付属品や状態が近い出品同士を比較してください。SFCチェッカーは所持管理用で、現在の相場を示す機能ではありません。')], 'sfc-0817': [('中古市場で入手可能ですが、状態の良い完品は価格が高い傾向があります。', '現在の在庫と価格は未確認です。購入リンクから出品の有無や状態、付属品を確認してください。')], 'sfc-0129': [('SFC末期発売で流通量が少ないため、状態の良い完品は入手困難な場合があります。', '現在の流通量や在庫は未確認です。購入リンクから付属品と状態を確認してください。')], 'sfc-0676': [('初期ロットの完品はその希少性から価値が高まっています。', '初期ロットの流通量や現在の価格は未確認です。')], 'sfc-1069': [('販売本数が他のスクウェア作品と比べて少なく、中古市場での流通量が限られているためです。状態の良い完品は入手困難になっています。', '販売本数や現在の流通量、在庫を確認していないため、希少性は断定できません。購入前に出品状況と付属品を確認してください。')]}
def once(s,old,new):
 assert s.count(old)==1,(old,s.count(old))
 return s.replace(old,new,1)
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
out=[];stats=collections.Counter()
for f in paths:
 raw=f.read_bytes();s=raw.decode();o=s
 msrp=re.search(r'<tr><th>希望小売価格</th><td>([\d,]+)円</td></tr>',s)
 assert msrp
 def clean_ld(m):
  raw=m[2];d=json.loads(raw)
  if d.get('@type')=='VideoGame':
   assert d['offers']=={'@type':'Offer','price':int(msrp[1].replace(',','')),'priceCurrency':'JPY'}
   new,n=offer.subn('',raw);assert n==1
   del d['offers'];assert json.loads(new)==d;stats['offers_removed']+=1
   return m[1]+new+m[3]
  if d.get('@type')=='FAQPage' and old_faq in raw:
   assert raw.count(old_faq)==1
   return m[1]+raw.replace(old_faq,new_faq)+m[3]
  return m[0]
 s=ld.sub(clean_ld,s)
 s=once(s,'<tr><th>希望小売価格</th><td>','<tr><th>発売当時の希望小売価格</th><td>')
 s=once(s,'のレビュー・相場 | Dragon Tools</title>','の作品情報・中古購入ガイド | Dragon Tools</title>')
 for label in ('name="description"','property="og:description"'):
  pat=re.compile(r'(<meta '+re.escape(label)+r' content=")([^"]*)(">)')
  def meta(m):
   assert m[2].count('中古相場')==1
   return m[1]+m[2].replace('中古相場','中古購入時の確認ポイント')+m[3]
  s,n=pat.subn(meta,s);assert n==1
 s=once(s,'<h2 class="game-sec-title">中古相場の目安</h2>','<h2 class="game-sec-title">中古購入時の確認ポイント</h2>')
 s=once(s,old_intro,new_intro)
 s=once(s,'<th>相場の目安</th>','<th>比較点</th>')
 s=once(s,'<td>最も安価</td>','<td>ソフト単品の出品同士を比較</td>')
 s=once(s,'<td>やや上昇</td>','<td>箱の状態も比較</td>')
 s=once(s,'<td>最も高値</td>','<td>同じ付属品が揃った出品を比較</td>')
 s=once(s,old_note,new_note)
 if old_faq in s:
  s=once(s,old_faq,new_faq);stats['faq_corrected']+=1
 for old,new in extra_faq.get(f.parent.name,[]):
  assert s.count(old)==2,(f,old,s.count(old))
  s=s.replace(old,new);stats['faq_extra_corrected']+=1
 # No link, canonical, image, JS, or price numeric change outside explicit correction.
 assert re.findall(r'(?:href|src)="[^"]+"',s)==re.findall(r'(?:href|src)="[^"]+"',o)
 assert re.search(r'<tr><th>発売当時の希望小売価格</th><td>([\d,]+)円</td></tr>',s)[1]==msrp[1]
 assert '"offers":' not in s and '実際に売買が成立した価格（成約価格）' not in s and '1.5〜3倍' not in s
 for m in ld.finditer(s): json.loads(m[2])
 out.append((f.relative_to(a.source),raw,s.encode()))
assert stats=={'offers_removed':1447,'faq_corrected':1,'faq_extra_corrected':6},stats
a.output.mkdir(parents=True)
manifest=[]
for f,old,new in out:
 dst=a.output/f;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(new)
 manifest.append({'path':'public/'+str(f),'old_blob':blob(old),'new_blob':blob(new)})
(a.output/'manifest.json').write_text(json.dumps({'stats':stats,'files':manifest},ensure_ascii=False,indent=2))
print(dict(stats), len(manifest),'pages staged; links and MSRP unchanged')
