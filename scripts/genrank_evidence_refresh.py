import sys,os,json,re,urllib.request as u,urllib.parse as p,urllib.error as e,datetime,concurrent.futures
key=os.environ.get('GENRANK_API_KEY','').strip()
if not key: sys.exit('GENRANK_API_KEY is required; store it as a secret.')
allowed={'국립중앙박물관':'museum','서울숲':'forest','서울식물원':'garden'}
cat='places-travel-attractions'
date=lambda d:isinstance(d,str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}',d)
pos=lambda n:type(n)==int and n>0
class No(u.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
def fetch(path, **kwargs):
 try:
  url='https://www.genrank.com/api/v2'+path+'?'+p.urlencode(dict(language='ko',**kwargs))
  with u.build_opener(No()).open(u.Request(url,headers={'Authorization':'Bearer '+key,'Accept':'application/json'}),timeout=15) as r: return json.load(r)
 except e.HTTPError as ex:return {'err':'http_'+str(ex.code)}
 except (ValueError,OSError,TimeoutError):return {'err':'unreachable_or_invalid'}
def question_view(obj):
 q=obj.get('question') or {}; c=obj.get('cells_4w') or {}; names={v.get('id'):allowed.get(v.get('name')) for v in obj.get('entities',[]) if v.get('name') in allowed}
 models={r.get('model_id'):r.get('name') for r in obj.get('models',[]) if isinstance(r.get('weight'),(int,float)) and r.get('weight')>0}
 counts={}
 for x in c.get('cells',[]):
  k=names.get(x.get('entity_id'));n=x.get('trials');m=x.get('mentions')
  if not k or x.get('model_id') not in models or not pos(n) or type(m)!=int or not 0<=m<=n:continue
  counts.setdefault(k,[]).append({'model':models.get(x.get('model_id')) or x.get('model_id'),'mentions':m,'trials':n})
 return {'slug':q.get('slug'),'text':q.get('text'),'weekStart':obj.get('week_start'),'fromWeek':c.get('from_week'),'toWeek':c.get('to_week'),'counts':counts}
names=list(allowed)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
 h=ex.submit(fetch,'/categories/'+cat+'/history',weeks=6,top=12)
 qjobs={s:ex.submit(fetch,'/questions/'+s+'/results') for s in ['travel-attractions-best-general-2','places-best-general','places-best-general-2','cultural-best-general-8']}
 futures={name:ex.submit(fetch,'/entities/'+p.quote(name,safe='')+'/overview') for name in names}
 hist=h.result(); wanted={v.get('id'):allowed.get(v.get('name')) for v in hist.get('entities',[]) if v.get('name') in allowed}
 weeks=[{'week':x.get('week_start'),'methodology':x.get('methodology_version')} for x in hist.get('weeks',[]) if date(x.get('week_start'))]
 points=[{'week':x.get('week_start'),'course':wanted.get(x.get('entity_id')),'rank':x.get('rank')} for x in hist.get('points',[]) if wanted.get(x.get('entity_id')) and date(x.get('week_start')) and pos(x.get('rank'))]
 loc={}
 for name,f in futures.items():
  obj=f.result();en=obj.get('entity') or {}
  if en.get('name')!=name:loc[allowed[name]]={'error':obj.get('err','entity_name_mismatch')};continue
  q=[]
  for x in obj.get('questions',[]):
   models=x.get('models',[])
   cnt=[(v['mentions'],v['trials']) for v in models if pos(v.get('trials')) and type(v.get('mentions')) is int and 0<=v['mentions']<=v['trials']]
   if cnt and x.get('status')=='active' and date(x.get('from_week')) and date(x.get('to_week')):
    q.append({'slug':x.get('slug'),'text':x.get('text'),'fromWeek':x.get('from_week'),'toWeek':x.get('to_week'),'mentions':sum(y[0] for y in cnt),'trials':sum(y[1] for y in cnt)})
  band=next((x for x in obj.get('categories',[]) if x.get('key')==cat),{})
  loc[allowed[name]]={'slug':en.get('slug'),'mentions4w':band.get('mentions_4w'),'questions4w':band.get('questions'),'latestRank':band.get('rank'),'questions':q[:2],'partial':obj.get('partial',[])}
 examples=[]
 missing={}
 for slug,f in qjobs.items():
  obj=f.result()
  if obj.get('err'): missing[slug]=obj['err']; continue
  summary=question_view(obj)
  if summary['counts']: examples.append(summary)
if len(weeks)<2 or not points or not examples:
 sys.exit('No complete evidence set. Existing snapshot unchanged.')
from pathlib import Path
out={'source':'GenRank.com','category':cat,'fetchedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'weeks':weeks,'points':points,'places':loc,'examples':examples,'missing':missing}
dest=Path(__file__).resolve().parents[1]/'data/genrank-evidence.json'
temp=dest.with_suffix('.tmp')
temp.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
temp.replace(dest)
print(f'Refreshed: {len(weeks)} category editions, {len(examples)} question views.')
