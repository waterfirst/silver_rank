const URL_ROOT = 'https://apihub.kma.go.kr/api/typ02/openApi/VilageFcstInfoService_2.0/';
const ORIGIN = 'https://waterfirst.github.io';
const HOUR = 3600000;
const CLOCK = t => new Date(t + 9*HOUR).toISOString().slice(0,16).replace(/[-:T]/g,'');
function when(day,time) {
  if(!/^\d{8}$/.test(day)||!/^\d{4}$/.test(time)) return '';
  const s=day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6)+'T'+time.slice(0,2)+':'+time.slice(2)+':00+09:00';
  return Number.isFinite(Date.parse(s))?s:'';
}
function sample(value, low, high) {
  if(!/^-?\d+(?:\.\d+)?$/.test(String(value??''))) return null;
  const n=Number(value);return n>=low&&n<=high?n:null;
}
function rows(j) {
  const r=j?.response;
  if(!['00','0'].includes(String(r?.header?.resultCode))) return [];
  return Array.isArray(r?.body?.items?.item)?r.body.items.item:[];
}
async function load(path, key, grid, time) {
  const c=CLOCK(time);
  const q=new URLSearchParams({authKey:key,dataType:'JSON',pageNo:'1',numOfRows:'1000',nx:String(grid.nx),ny:String(grid.ny),base_date:c.slice(0,8),base_time:c.slice(8)});
  try {
    const r=await fetch(URL_ROOT+path+'?'+q, {redirect:'error',signal:AbortSignal.timeout(6500)});
    if (!r.ok) return [];
    return rows(await r.json()).filter(x=>Number(x.nx)===grid.nx&&Number(x.ny)===grid.ny);
  } catch { return []; }
}
async function weather(key,grid,now) {
  const ncstBase=Math.floor((now-20*60000)/HOUR)*HOUR;
  const fcstBase=Math.floor((now-50*60000)/HOUR)*HOUR+30*60000;
  const dayBase=Math.floor((now+9*HOUR)/86400000)*86400000-9*HOUR;
  let shortBase=dayBase-25*HOUR;
  for(const d of [dayBase-86400000,dayBase])for(const h of [2,5,8,11,14,17,20,23])if(d+(h+.25)*HOUR<=now)shortBase=d+h*HOUR;
  const [obs,fcst,short]=await Promise.all([
    load('getUltraSrtNcst',key,grid,ncstBase),
    load('getUltraSrtFcst',key,grid,fcstBase),
    load('getVilageFcst',key,grid,shortBase)
  ]);
  const t=obs.find(x=>x.category==='T1H');
  if(!t) return null;
  const observedAt=when(t.baseDate,t.baseTime), tempC=sample(t.obsrValue,-80,65);
  if(!observedAt||tempC===null||now-Date.parse(observedAt)>2*HOUR||Date.parse(observedAt)>now) return null;
  const fromSameHour=(code)=>obs.find(x=>x.category===code&&x.baseDate===t.baseDate&&x.baseTime===t.baseTime)?.obsrValue;
  const pty=sample(fromSameHour('PTY'),0,7), rain=sample(fromSameHour('RN1'),0,500);
  const types={0:'dry',1:'rain',2:'snow',3:'snow',5:'rain',6:'snow',7:'snow'};
  const sky=types[pty]??(rain>0?'rain':'unknown');
  const forecast=fcst.filter(x=>x.category==='T1H').map(x=>({
    validAt:when(x.fcstDate,x.fcstTime), issuedAt:when(x.baseDate,x.baseTime),tempC:sample(x.fcstValue,-80,65)
  })).filter(x=>x.tempC!==null&&Date.parse(x.validAt)>now&&Date.parse(x.issuedAt)<=now).sort((a,b)=>Date.parse(a.validAt)-Date.parse(b.validAt)).slice(0,6);
  const shortForecast=short.filter(x=>x.category==='TMP').map(x=>({
    validAt:when(x.fcstDate,x.fcstTime),issuedAt:when(x.baseDate,x.baseTime),tempC:sample(x.fcstValue,-80,65)
  })).filter(x=>x.tempC!==null&&Date.parse(x.validAt)>now&&Date.parse(x.issuedAt)<=now).sort((a,b)=>Date.parse(a.validAt)-Date.parse(b.validAt)).slice(0,24);
  return {...grid,observedAt,tempC,sky,...(rain===null?{}:{rain}),forecast,shortForecast};
}
export default {async fetch(request,env,ctx) {
  const reply=(obj,status=200,ttl=0)=>Response.json(obj,{status,headers:{'Access-Control-Allow-Origin':ORIGIN,'Cache-Control':ttl?'public, max-age='+ttl:'no-store','X-Content-Type-Options':'nosniff'}});
  const u=new URL(request.url);
  if(request.method!=='GET'||u.pathname!=='/weather') return reply({error:'not_found'},404);
  if(request.headers.get('Origin')&&request.headers.get('Origin')!==ORIGIN) return reply({error:'origin'},403);
  const x=u.searchParams.get('nx')??'', y=u.searchParams.get('ny')??'';
  if(!/^\d{1,3}$/.test(x)||!/^\d{1,3}$/.test(y)) return reply({error:'grid'},400);
  const nx=Number(x), ny=Number(y);
  if(nx<1||nx>149||ny<1||ny>253) return reply({error:'grid'},400);
  if(!env.KMA_APIHUB_KEY) return reply({error:'unconfigured'},503);
  const cacheUrl=new URL('/weather',u.origin);cacheUrl.searchParams.set('nx',nx);cacheUrl.searchParams.set('ny',ny);
  const cache=globalThis.caches?.default;
  const existing=await cache?.match(cacheUrl.href); if(existing) return existing;
  const w=await weather(env.KMA_APIHUB_KEY,{nx,ny},Date.now());
  if(!w) return reply({error:'no_recent_observation'},503);
  const res=reply({weather:w},200,300);
  if(cache) ctx.waitUntil(cache.put(cacheUrl.href,res.clone()).catch(()=>{}));
  return res;
}};
