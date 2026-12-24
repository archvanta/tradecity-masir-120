import re,json,random
import pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
O=json.loads((ROOT/'src/outline.json').read_text(encoding='utf-8'))
titles={i+1:t for i,t in enumerate(O['titles'])}; chapters=O['chapters']
L={}
for i in range(1,5):
    cur=None
    for line in open(ROOT/f'src/l{i}.txt',encoding='utf-8').read().split('\n'):
        if not line.strip(): continue
        if line[0]=='@':
            n,e,src=line[1:].split('|'); cur={'n':int(n),'fa':titles[int(n)],'en':e,'body':[],'wrong':[],'src':src.split(',')}
            assert cur['n'] not in L; L[cur['n']]=cur; continue
        k,v=line[0],line[2:].strip()
        if k=='B': cur['body'].append(v)
        elif k=='-': cur['wrong'].append(v)
        elif k=='+': assert 'right' not in cur; cur['right']=v
        else: cur[{'S':'summary','E':'example','U':'use','T':'tip','Q':'q','W':'why','A':'action'}[k]]=v
assert sorted(L)==list(range(1,121))
for line in open(ROOT/'src/m1.txt',encoding='utf-8').read().split('\n'):
    if not line.strip(): continue
    n,t=line.split('|',1); assert 'deep' not in L[int(n)]; L[int(n)]['deep']=t
assert all('deep' in l for l in L.values())
words=[]
for n,l in L.items():
    for f in ['summary','example','use','tip','q','why','action','right']: assert l.get(f),(n,f)
    assert l['body'] and len(l['wrong'])==2,n
    opts=[l.pop('right')]+l.pop('wrong'); order=[0,1,2]; random.Random(n*7+3).shuffle(order)
    l['options']=[opts[j] for j in order]; l['answer']=order.index(0); l['why']=l['why']
    words.append(len(' '.join([l['summary'],*l['body'],l['example'],l['use'],l['tip'],l['deep'],l['action'],l['q'],l['why']]).split()))
    open(ROOT/f'content/lessons/lesson-{n:03d}.js','w',encoding='utf-8').write(
      f'window.LESSONS=window.LESSONS||{{}};\nwindow.LESSONS[{n}]='+json.dumps(l,ensure_ascii=False,indent=1)+';\n')
print('words min/avg/max',min(words),sum(words)//120,max(words))
CHK='2026-12-24'
def s(t,u,seen,note=''): return {'t':t,'u':u,'seen':seen,'note':note}
sources={
'cfpb':s('CFPB — واژه‌نامهٔ سواد مالی','https://www.consumerfinance.gov/consumer-tools/educator-tools/youth-financial-education/glossary/',True),
'inv':s('Investor.gov (SEC) — واژه‌نامه','https://www.investor.gov/introduction-investing/investing-basics/glossary',False,'صفحه‌های زیرمجموعه در جست‌وجو دیده شد'),
'invsave':s('Investor.gov — پس‌انداز و سرمایه‌گذاری','https://investor.gov/introduction-investing/basics/save-invest',True),
'r72':s('Investor.gov — قاعدهٔ ۷۲','https://www.investor.gov/introduction-investing/investing-basics/glossary/rule-72',True),
'invalloc':s('Investor.gov — تخصیص دارایی و تنوع','https://www.investor.gov/introduction-investing/investing-basics/glossary/beginners-guide-asset-allocation-diversification-and-rebalancing',True),
'boe':s('Bank of England — خلق پول در اقتصاد مدرن (۲۰۱۴)','https://www.bankofengland.co.uk/quarterly-bulletin/2014/q1/money-creation-in-the-modern-economy',True),
'boeintro':s('Bank of England — پول در اقتصاد مدرن (۲۰۱۴)','https://www.bankofengland.co.uk/-/media/boe/files/quarterly-bulletin/2014/money-in-the-modern-economy-an-introduction',True),
'econ':s('OpenStax — Principles of Economics 3e','https://openstax.org/details/books/principles-economics-3e',True,'فقط صفحهٔ معرفی باز شد'),
'acct':s('OpenStax — Principles of Accounting','https://openstax.org/details/books/principles-financial-accounting',False),
'fca':s('FCA — هشدار دربارهٔ CFD','https://www.fca.org.uk/news/press-releases/fca-warns-investors-cfds-risk-losing-out-protections',True),
'fcacob':s('FCA Handbook — COBS 22.5','https://www.handbook.fca.org.uk/handbook/COBS/22/5.html',True),
'esma':s('ESMA — قراردادهای دائمی و مقررات CFD (۲۴ فوریهٔ ۲۰۲۶)','https://www.esma.europa.eu/node/228326',True),
'eba':s('گزارش خبری دربارهٔ هشدار EBA به ریسک دیفای (نوامبر ۲۰۲۶، منبع ثالث)','https://cryptonews.net/news/defi/33807788/',True),
'ethdefi':s('ethereum.org — دیفای (منبع ذی‌نفع)','https://ethereum.org/en/defi/',True),
'nobel':s('Nobel Prize — علوم اقتصادی','https://www.nobelprize.org/prizes/economic-sciences/',False),
}
for l in L.values():
    for k in l['src']: assert k in sources,(l['n'],k)
data={'checked':CHK,'chapters':chapters,'sources':sources,
'playlists':[
{'id':'p1','name':'تحلیل تکنیکال ۰ تا ۳۰','count':20,'url':'https://www.youtube.com/playlist?list=PLRZx7LpGZLGkOkVtf9MCYyygMYQ89v6Dk'},
{'id':'p2','name':'تحلیل تکنیکال ۳۰ تا ۶۰','count':43,'url':'https://www.youtube.com/playlist?list=PLRZx7LpGZLGndRgtOCTfVJlxn_4Wh589M'},
{'id':'p3','name':'تحلیل تکنیکال ۶۰ تا ۱۰۰','count':35,'url':'https://www.youtube.com/playlist?list=PLRZx7LpGZLGnXABmisKijEhwotw2uejyn'},
{'id':'defi','name':'دیفای','count':107,'url':'https://www.youtube.com/playlist?list=PLRZx7LpGZLGnOO3BnSEqQJZlRPSWJvsca'}],
'mainVideo':'https://www.youtube.com/watch?v=PxKafLQh3hs'}
open(ROOT/'content/curriculum.js','w',encoding='utf-8').write('window.CURRICULUM='+json.dumps(data,ensure_ascii=False,indent=1)+';\n')
