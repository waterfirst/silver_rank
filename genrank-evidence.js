(() => {
"use strict";
const catalog={museum:{name:"국립중앙박물관",color:"#22598b"},forest:{name:"서울숲",color:"#2f7650"},garden:{name:"서울식물원",color:"#a94b24"}};
const categoryUrl="https://www.genrank.com/ko-kr/c/places-travel-attractions";
const ISO=/^\d{4}-\d{2}-\d{2}$/;
const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cl)n.className=cl;return n;};
const svgEl=(tag,attr)=>{const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);return n;};
const anchor=(label,url)=>{const a=el("a",label);a.href=url;return a;};
const scope=(id)=>Object.hasOwn(catalog,id);
function valid(s){return s&&s.source==="GenRank.com"&&s.category==="places-travel-attractions"&&Array.isArray(s.weeks)&&Array.isArray(s.points);}
function renderTrend(host,dat){
 host.replaceChildren();
 const weeks=dat.weeks.filter(x=>ISO.test(x.week)).slice(-6);
 const rows=dat.points.filter(x=>scope(x.course)&&Number.isInteger(x.rank)&&x.rank>0&&weeks.some(w=>w.week===x.week));
 if(weeks.length<2||!rows.length){host.append(el("p","비교 가능한 주간 추이 자료가 아직 없어요.","quiet"));return;}
 const n=weeks.length,x=i=>58+i*524/(n-1);
 const cap=Math.max(5,...rows.map(v=>v.rank));
 const y=v=>29+(v-1)*156/(cap-1);
 const svg=svgEl("svg",{viewBox:"0 0 624 226",role:"img","aria-label":"한국 관광 명소 순위 추이. 같은 주에는 1위가 위쪽이고, 빠진 주는 연결하지 않습니다."});
 for(let r=1;r<=cap;r+=(cap>8?2:1)){
  svg.append(svgEl("line",{x1:49,x2:591,y1:y(r),y2:y(r),stroke:"#d7e1da"}));
  const l=svgEl("text",{x:36,y:y(r)+5,"text-anchor":"end",fill:"#234131","font-size":13});l.textContent=r+"위";svg.append(l);
 }
 const by=(course,week)=>rows.find(r=>r.course===course&&r.week===week)?.rank;
 for(const [id,c] of Object.entries(catalog)){
  let prev=null;
  weeks.forEach((w,i)=>{
   const value=by(id,w.week);
   if(!value){prev=null;return;}
   if(prev&&prev.i===i-1&&weeks[prev.i].methodology&&w.methodology===weeks[prev.i].methodology){
    svg.append(svgEl("line",{x1:x(prev.i),y1:y(prev.value),x2:x(i),y2:y(value),stroke:c.color,"stroke-width":4,"stroke-linecap":"round",class:"gr-trend-line"}));
   }
   svg.append(svgEl("circle",{cx:x(i),cy:y(value),r:5,fill:c.color,stroke:"#fff","stroke-width":2}));
   prev={i,value};
  });
 }
 weeks.forEach((w,i)=>{const n=svgEl("text",{x:x(i),y:214,fill:"#234131","text-anchor":"middle","font-size":13});n.textContent=w.week.slice(5).replace("-","/");svg.append(n);});
 host.append(svg);
 const legend=el("p",null,"gr-legend");
 for(const [id,c] of Object.entries(catalog)){const node=el("span",c.name);node.style.setProperty("--gr-color",c.color);legend.append(node);}
 host.append(legend);
 const d=el("details"), sm=el("summary","표로 순위 확인");
 const table=el("table",null,"gr-rank-table");table.setAttribute("aria-label","GenRank.com 주간 순위");
 const head=el("thead"), hrow=el("tr");hrow.append(el("th","장소"));for(const w of weeks)hrow.append(el("th",w.week.slice(5)));head.append(hrow);table.append(head);
 const tb=el("tbody");
 for(const [id,c] of Object.entries(catalog)){const row=el("tr"),h=el("th",c.name);h.scope="row";row.append(h);for(const w of weeks){const n=by(id,w.week);row.append(el("td",n?n+"위":"미확인"));}tb.append(row);}
 table.append(tb);d.append(sm,table);host.append(d);
 host.append(el("p","출처: GenRank.com. 1위가 위쪽이에요. 값이 없는 주나 측정 방식이 달라진 경계는 잇지 않아요.","quiet"),anchor("GenRank.com 카테고리 원문",categoryUrl));
}
function period(a,b){return ISO.test(a??"")&&ISO.test(b??"")?a+" ~ "+b+" 시작 주":"";}
function combine(list){return (Array.isArray(list)?list:[]).filter(v=>Number.isInteger(v.mentions)&&Number.isInteger(v.trials)&&v.mentions>=0&&v.trials>0&&v.mentions<=v.trials).reduce((n,v)=>[n[0]+v.mentions,n[1]+v.trials],[0,0]);}
function makeQuestionPicker(data,host,openCourse){
 host.replaceChildren();
 const all=(Array.isArray(data.examples)?data.examples:[]).filter(q=>typeof q.slug==="string"&&/^[a-z0-9-]+$/.test(q.slug)&&q.counts&&typeof q.text==="string"&&Object.keys(q.counts).some(scope));
 if(!all.length){host.append(el("p","선택한 코스와 연결된 질문의 답변을 아직 확인하지 못했어요.","quiet"));return ()=>{};}
 let conditions=[],filter='any';
 const label=el("label","AI에 물어볼 질문");label.htmlFor="grQuestionChoice";
 const sel=el("select");sel.id="grQuestionChoice";
 for(const [i,q] of all.entries()){const o=el("option",q.text);o.value=String(i);sel.append(o);}
 const result=el("div",null,"gr-question-result"), pick=el("div",null,"gr-pick");pick.setAttribute("aria-live","polite");
 host.append(label,sel,result,pick);
 function refresh(){
  const q=all[Number(sel.value)||0];result.replaceChildren();pick.replaceChildren();
  const timeframe=period(q.fromWeek,q.toWeek);
  if(timeframe)result.append(el("p","질문별 점수 산정 참여 AI의 답변 집계 · "+timeframe,"quiet"));
  let hit=[];
  for(const id of Object.keys(catalog)){
   const list=q.counts[id], [m,n]=combine(list);
   const card=el("article",null,"gr-evidence-card");card.append(el("h4",catalog[id].name));
   if(n>0){
    card.append(el("p","언급 "+m+" / "+n+"건","gr-mentions"));
    const bar=el("meter");bar.min=0;bar.max=n;bar.value=m;bar.setAttribute("aria-label",catalog[id].name+"의 AI 답변 언급: "+m+" / "+n+"건");card.append(bar);
    if(m>0)hit.push(id);
    const details=el("details"), sm=el("summary","AI 서비스별로 보기"), listEl=el("ul");
    for(const v of list){if(Number.isInteger(v.mentions)&&Number.isInteger(v.trials)&&v.trials>0&&v.mentions>=0&&v.mentions<=v.trials)listEl.append(el("li",String(v.model||"AI 서비스")+" · "+v.mentions+" / "+v.trials+"건"));}
    details.append(sm,listEl);card.append(details);
   }else card.append(el("p","이 장소의 집계가 제공되지 않았어요.","quiet"));
   result.append(card);
  }
  result.append(anchor("GenRank.com 질문과 답변 원문","https://www.genrank.com/ko-kr/q/"+encodeURIComponent(q.slug)));
  const winner=conditions.find(x=>hit.includes(x.id)&&(filter==="any"||x.category===filter));
  pick.append(el("strong","이 질문에서 발견하고, 내 조건으로 고르기"));
  if(winner){
   pick.append(el("p",winner.name+" · AI 답변에 언급됐고, 현재 관심사·입장료 조건을 반영한 코스 중 앞선 후보예요. 교통비와 마지막 도보는 별도 확인해요."));
   const b=el("button","이 코스의 요금·가는 길 보기");b.type="button";b.addEventListener("click",()=>openCourse(winner.id));pick.append(b);
  }else pick.append(el("p","이 질문의 근거와 현재 관심사·입장료 조건이 모두 맞는 확인된 코스가 없어요."));
 }
 sel.addEventListener("change",refresh);refresh();
 return (rows,want)=>{conditions=rows;filter=want;refresh();};
}
function renderProfiles(host,data){
 host.replaceChildren();
 for(const [id,c] of Object.entries(catalog)){
  const rec=data.places?.[id];if(!rec||!rec.slug||!Array.isArray(rec.questions)||!rec.questions.length)continue;
  const card=el("article",null,"gr-evidence-card"),h=el("h4",c.name);card.append(h);
  if(Number.isInteger(rec.mentions4w)&&Number.isInteger(rec.questions4w))card.append(el("p","관광 명소 카테고리 4주: "+rec.questions4w+"개 질문의 답변에서 "+rec.mentions4w+"건 언급.","quiet"));
  for(const q of rec.questions.slice(0,2)){
   if(!q.slug||!/^[a-z0-9-]+$/.test(q.slug)||typeof q.text!=="string")continue;
   const row=el("p");row.append(anchor(q.text,"https://www.genrank.com/ko-kr/q/"+encodeURIComponent(q.slug)));
   if(Number.isInteger(q.mentions)&&Number.isInteger(q.trials)&&q.trials>0)row.append(document.createTextNode(" · "+q.mentions+" / "+q.trials+"건"));
   const p=period(q.fromWeek,q.toWeek);if(p)row.append(el("small",p,"gr-period"));card.append(row);
  }
  card.append(anchor("GenRank.com 장소 원문","https://www.genrank.com/ko-kr/e/"+encodeURIComponent(rec.slug)));
  host.append(card);
 }
}
let state={rows:[],want:"any"}, handler=null;
window.SilverRankEvidence={
 update(rows,want){state={rows,want};if(handler)handler(rows,want);},
 async mount(openCourse){
  const status=document.getElementById("grEvidenceStatus");
  try{
   const r=await fetch("./data/genrank-evidence.json",{cache:"no-store",signal:AbortSignal.timeout(6000)});
   if(!r.ok)throw Error();const d=await r.json();if(!valid(d))throw Error();
   const last=d.weeks.filter(x=>ISO.test(x.week)).at(-1)?.week;
   status.textContent="GenRank.com API 확인본"+(last?" · 마지막 주 "+last:"")+" · 실버랭크 수록 장소만 비교";
   renderTrend(document.getElementById("grTrend"),d);
   handler=makeQuestionPicker(d,document.getElementById("grQuestions"),openCourse);handler(state.rows,state.want);
   renderProfiles(document.getElementById("grProfiles"),d);
  }catch{status.textContent="주간 추이와 질문 데이터를 아직 불러오지 못했어요. 확인되지 않은 숫자는 표시하지 않아요.";}
 }};
})();
