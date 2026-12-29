import json,collections,urllib.parse as up
d=json.load(open('crawl-results.json')); o=d['out']; dec=up.unquote
print('sitemap',d['sitemapCount'],'uniq sitemap visited',sum(r['inSitemap'] for r in o),'pages',len(o))
def show(n,l,k=12): print(n,len(l)); [print('   ',x) for x in l[:k]]
show('nav fail',[(dec(r['u']),r['fail']) for r in o if 'fail' in r])
show('non200',[(dec(r['u']),r.get('status'),r['inSitemap']) for r in o if r.get('status',200)!=200])
show('redirected',[(dec(r['u']),dec(r.get('final','')),r['inSitemap']) for r in o if r.get('final') and r['final']!=r['u']])
show('overflow>1px',sorted([(r['ov'],r['sw'],r['vw'],dec(r['u'])) for r in o if r.get('ov',0)>1 or r.get('vw',360)>361],reverse=True),30)
show('pageerror',[(dec(r['u']),r['errs'][:2]) for r in o if r['errs']])
c=collections.Counter(b for r in o for b in r['bad']); show('local bad responses',c.most_common(),20)
show('no canonical',[dec(r['u']) for r in o if r.get('status')==200 and not r.get('canon')])
show('canonical mismatch(sitemap pages)',[(dec(r['u']),dec(r['canon'])) for r in o if r['inSitemap'] and r.get('canon') and dec(up.urlparse(r['canon']).path)!=dec(r['u'])])
show('noindex in sitemap',[dec(r['u']) for r in o if r['inSitemap'] and r.get('robots') and 'noindex' in r['robots']])
show('broken links',d['broken'],20); print('broken unique targets',len({b['l'] for b in d['broken']}))
show('missing fragments',d['frag'])
