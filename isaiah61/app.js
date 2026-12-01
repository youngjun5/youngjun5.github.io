(()=>{
'use strict';
/* ═══ 유틸 ═══ */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const uid=()=>Math.random().toString(36).slice(2,9);
const now=()=>Date.now();
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const byId=(a,id)=>a.find(x=>x.id===id);
const short=n=>String(n||'').length>4?String(n).slice(0,4):String(n||'');
const ini=n=>{n=String(n||'?').trim();return /[가-힣]/.test(n)&&n.length>=3?n.slice(-2):n.slice(0,2);};

/* ═══ 아이콘 ═══ */
const IC={
  call:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  sched:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  crew:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14c2.5 0 4.5 1.9 4.5 5"/>',
  gear:'<path d="M3 8l9-5 9 5v9l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v9"/>',
  cams:'<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 11l5-2.500v8L16 14"/>',
  plot:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  moon:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>',
  undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  print:'<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  cog:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', ul:'<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.800"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>', rot:'<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v5h-5"/>',
  fov:'<path d="M12 20L4 6M12 20l8-14"/><path d="M4 6a12 12 0 0 1 16 0"/>', dist:'<path d="M4 12h16M4 8v8M20 8v8"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', wand:'<path d="M5 19L16 8"/><path d="M14 4l2 2M18 8l2 2M17 2v3M20 5h-3"/>'
};
const ic=(n,s=20)=>`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24">${IC[n]||''}</svg>`;

/* ═══ 상수 ═══ */
const CATS=['카메라','렌즈','짐벌','트라이포드·리그','모니터','스위칭','음향','통신','조명','배터리','전원','케이블','기타'];
const RIGS=['트라이포드','짐벌','핸드헬드','지미집','다나돌리','기타'];
const RIGC={트라이포드:'#2563eb',짐벌:'#8b5cf6',핸드헬드:'#f97316',지미집:'#e11d48',다나돌리:'#059669',기타:'#64748b'};
const RIGF={트라이포드:40,짐벌:65,핸드헬드:70,지미집:45,다나돌리:45,기타:50};
const FILTERS=[['핸드헬드','핸드헬드'],['지미집','지미집'],['짐벌','짐벌'],['트라이포드','트라이포드'],['다나돌리','다나돌리']];
const SHOTS=['','와이드','미디엄','클로즈업','군중','인서트'];
/* 하루 3파트: 오전(~11:59) · 오후(12:00~17:59) · 저녁(18:00~). 일정은 시작 시간으로 자동 분류하고,
   카메라·배치도는 part가 '' 이면 3파트 공통, 값이 있으면 그 파트 전용 */
const PARTS=['오전','오후','저녁'],PART0={오전:'09:00',오후:'13:00',저녁:'19:00'};
const partOfTime=t=>!t?'':(t<'12:00'?'오전':t<'18:00'?'오후':'저녁');
const overlap=(a,b)=>!a||!b||a===b;
const inPart=(p,part)=>!part||!p||p===part;
const KINDS=['콜','셋업','리허설','본행사','식사','철수'];
const STAT={ok:'준비',check:'점검',miss:'부족'};
const TABS=[{k:'desk',n:'감독 데스크',i:'fov'},{k:'call',n:'콜시트',i:'call'},{k:'sched',n:'큐시트',i:'sched'},{k:'crew',n:'크루',i:'crew'},{k:'teams',n:'팀',i:'mic'},{k:'gear',n:'장비',i:'gear'},{k:'cams',n:'카메라',i:'cams'},{k:'plot',n:'플랏',i:'plot'}];
const DAYN=[1,2,3];

/* ═══ 데이터 ═══ */
const hash=new URLSearchParams(location.hash.slice(1));
const room=hash.get('room')||'', viewing=hash.has('team');
const fieldId=new URLSearchParams(location.search).get('field')||'';
const sharedField=/^[a-f0-9]{48}$/.test(fieldId)?fieldId:'';
const fieldURL=id=>new URL(id?'?field='+id:'./',location.href).href.split('#')[0];
const savedFields=()=>{try{return JSON.parse(localStorage.getItem('isaiah61.fields')||'[]');}catch{return [];}};

const registry=()=>{try{return JSON.parse(localStorage.getItem('isaiah61.rooms')||'[]');}catch{return [];}};
const access=registry().find(r=>r.id===room);
const editorKey=!viewing&&/^[a-f0-9]{64}$/.test(hash.get('edit')||'')?hash.get('edit'):'';
const owner=!!room&&!viewing&&!editorKey&&!!access?.key;
let viewer=!!room&&(viewing||(!owner&&!editorKey));
const roomCache='isaiah61.room.'+(room||'sample')+(viewer?'.team':'');

const KEY=room?roomCache:'isaiah61.doc.v1'+(sharedField?'.'+sharedField:''),UIK=room?roomCache+'.ui':'isaiah61.doc.ui'+(sharedField?'.'+sharedField:'');
const COLS=['crew','gear','sched','cams','plans','pins','days','teams','tmem','songs','sources','assets'];
const fresh=()=>({schema:2,proj:{title:'ISAIAH 61',sub:'Solidoegloria',date1:'2027-01-26',u:0},crew:[],gear:[],sched:[],cams:[],plans:[],pins:[],days:[],teams:[],tmem:[],del:{}});
let S=null;
try{if(!room)S=JSON.parse(localStorage.getItem(KEY));}catch(e){}
if(!S||S.schema!==2)S=fresh();
for(const c of COLS)S[c]=S[c]||[];S.del=S.del||{};S.proj=S.proj||fresh().proj;
if(!S.proj.date1){S.proj.date1='2027-01-26';S.proj.u=now();}
let V={tab:'desk',day:1,part:'',plan:null,lastCat:'카메라',cs3:false};
try{Object.assign(V,JSON.parse(localStorage.getItem(UIK))||{});}catch(e){}
V.tab='desk';V.sel=null;V.armed=null;V.filter='';
const saveUI=()=>{try{localStorage.setItem(UIK,JSON.stringify({tab:V.tab,day:V.day,part:V.part,plan:V.plan,lastCat:V.lastCat,cs3:V.cs3}));}catch(e){}};
const dayRec=n=>{let d=S.days.find(x=>x.n===n);if(!d){d={id:'day'+n,n,loc:'',general:'',weather:'',safety:'',notes:'',u:0};S.days.push(d);}return d;};
const crewOf=id=>byId(S.crew,id);
const rigsOf=c=>c&&c.rigs&&c.rigs.length?c.rigs:(c&&c.rig?[c.rig]:[]);
const rig0=c=>rigsOf(c)[0]||'기타';
/* 배치도 마커 가운데 글자: 포지션 영어 이름의 첫 글자(대문자) — Tripod / Gimbal / Handheld / Jimmy Jib / Dana Dolly / Etc */
const RIGL={트라이포드:'T',짐벌:'G',핸드헬드:'H',지미집:'J',다나돌리:'D',기타:'E'};
const rigInit=c=>{const l=rigsOf(c).map(r=>RIGL[r]||'?').join('').slice(0,3);return l||'?';};
const rigTxt=c=>rigsOf(c).join('·')||'-';
const gearNames=c=>((c&&c.gear)||[]).map(id=>(byId(S.gear,id)||{}).name).filter(Boolean);
const gearUse=g=>DAYN.map(d=>{const l=S.cams.filter(c=>c.day===d&&(c.gear||[]).includes(g.id)).sort((a,b)=>(a.no||0)-(b.no||0));return l.length?`${dayLabel(d)} ${l.map(c=>'C'+c.no+(c.part?'·'+c.part:'')).join(',')}`:'';}).filter(Boolean).join(' · ');
const dayDate=n=>{if(!S.proj.date1)return null;const d=new Date(S.proj.date1+'T00:00:00');if(isNaN(d))return null;d.setDate(d.getDate()+n-1);return d;};
const WD=['일','월','화','수','목','금','토'];
const dayLabel=n=>{const d=dayDate(n);return d?`${d.getMonth()+1}/${d.getDate()}(${WD[d.getDay()]})`:`DAY ${n}`;};
const dateStr=n=>{const d=dayDate(n);return d?d.toLocaleDateString('ko-KR',{year:'numeric',month:'numeric',day:'numeric',weekday:'short'}):'';};
const todayN=()=>{const d=S.proj.date1&&new Date(S.proj.date1+'T00:00:00');if(!d||isNaN(d))return 0;const t=new Date();t.setHours(0,0,0,0);const n=Math.round((t-d)/864e5)+1;return n>=1&&n<=3?n:0;};
/* 용어 통일: 삼각대 → 트라이포드 (이미 저장된 데이터·동기화로 들어온 예전 데이터도 같이 바꿈) */
function unifyTerms(){
  for(const c of S.cams){let ch=false;if(c.rig==='삼각대'){c.rig='트라이포드';ch=true;}if(c.rigs&&c.rigs.includes('삼각대')){c.rigs=c.rigs.map(r=>r==='삼각대'?'트라이포드':r);ch=true;}if(ch)c.u=now();}
  for(const g of S.gear)if(g.cat==='삼각대·리그'){g.cat='트라이포드·리그';g.u=now();}
}
unifyTerms();
if(todayN())V.day=todayN();
const working=n=>S.crew.filter(c=>(c.days||DAYN).includes(n));
/* 참여일 체크가 모든 곳의 기준: 그날 체크 안 한 인원은 담당·배치·목록·텍스트 어디에도 나오지 않는다(데이터는 남겨서 다시 체크하면 복원) */
const attends=(id,n)=>{const c=crewOf(id);return !!c&&(c.days||DAYN).includes(n);};
const opOf=c=>c&&c.op&&attends(c.op,c.day)?crewOf(c.op):null;
const ownerOf=g=>{const c=crewOf(g.owner);return c&&(c.days||DAYN).length?c:null;};
const pinOk=p=>p.kind!=='crew'||attends(p.ref,p.day);
/* 한 사람은 한 번만: 카메라 담당으로 지정된 사람은 카메라(CAM)로만 나오고, 크루 칩·크루 핀에는 나오지 않는다 */
const opSet=(day,part)=>new Set(S.cams.filter(c=>c.day===day&&inPart(c.part,part)).map(c=>(opOf(c)||{}).id).filter(Boolean));
const camsFor=(day,part)=>S.cams.filter(c=>c.day===day&&inPart(c.part,part)).sort((a,b)=>(a.no||0)-(b.no||0));
const pinKey=p=>p.of?'o:'+p.of:(p.kind==='area'?'o:'+p.id:p.kind+':'+p.ref);
/* 그 파트에서 실제로 보이는 핀: 파트 전용(덮어쓰기) 우선, 없으면 공통. hide=true 는 "이 파트에선 빼기" */
function pinsFor(day,part,planId){
  const all=S.pins.filter(p=>p.plan===planId&&p.day===day&&pinOk(p)&&(p.kind!=='cam'||(()=>{const c=byId(S.cams,p.ref);return !!c&&inPart(c.part,part);})()));
  const ops=opSet(day,part);
  for(let i=all.length-1;i>=0;i--)if(all[i].kind==='crew'&&ops.has(all[i].ref))all.splice(i,1);
  const out=[],seen=new Set();
  if(part){
    for(const p of all)if(p.part===part){seen.add(pinKey(p));if(!p.hide)out.push(p);}
    for(const p of all)if(!p.part&&!p.hide&&!seen.has(pinKey(p)))out.push(p);
  }else{
    for(const p of all)if(!p.part&&!p.hide){seen.add(pinKey(p));out.push(p);}
    for(const p of all)if(p.part&&!p.hide&&!seen.has(pinKey(p))){seen.add(pinKey(p));out.push(p);}
  }
  return out;
}

/* ═══ 저장 · 동기화 ═══ */
const SB={url:'https://mgvqhrdhshpuamihfvnp.supabase.co',
  anon:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ndnFocmRoc2hwdWFtaWhmdm5wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg2MTE4NjQsImV4cCI6MjEwNDE4Nzg2NH0.fjDJuG-47YHU63lydUSZGAGg3FQ-DLGLp9ufnJ4SN30',
  table:'carescript',row:sharedField?'isaiah61-field-'+sharedField:'isaiah61-doc'};
let DB=null,pushT=0,drag=null,pendR=false;
const setSt=s=>{const el=$('#status');if(el)el.textContent=({ok:'공동 편집 · 동기화됨',wait:'동기화 중',err:'연결 끊김 · 기기 저장'})[s]||'기기 저장';};
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(room?{doc:S,revision,pending,base:baseDoc}:S));}catch(e){}};
/* 실행 취소 이력: 저장 시점마다 전체 스냅샷(도면 이미지는 별도라 작음) */
const H={u:[],r:[],c:''};
const snap=()=>JSON.stringify(S);
function histPush(){const j=snap();if(j===H.c)return;if(H.c){H.u.push(H.c);if(H.u.length>100)H.u.shift();}H.r=[];H.c=j;}
function save(){if(viewer)return;histPush();if(room){queueRoomSave();return;}persist();clearTimeout(pushT);setSt(DB?'wait':'');pushT=setTimeout(push,700);}
const touch=it=>{it.u=now();return it;};
function mergeRows(local=[],remote=[],deleted={}){
  const rows=new Map();
  for(const row of [...local,...remote]){
    const old=rows.get(row.id);
    if(!old||(row.u||0)>(old.u||0))rows.set(row.id,row);
  }
  return [...rows.values()].filter(row=>!(deleted[row.id]>=(row.u||0)));
}
function mergeProject(remote,deleted){
  const local=S.proj,latest=(remote?.u||0)>(local.u||0)?remote:local;
  if(!local.comments&&!remote?.comments)return latest;
  return {...latest,comments:mergeRows(local.comments,remote?.comments,deleted)};
}
function mergeIn(rem){
  if(!rem||rem.schema!==2)return false;
  const before=JSON.stringify(S);
  const del={...(rem.del||{})};for(const k in S.del)del[k]=Math.max(del[k]||0,S.del[k]);
  for(const c of COLS)S[c]=mergeRows(S[c],rem[c],del);
  S.proj=mergeProject(rem.proj,del);
  const cut=now()-30*864e5;for(const k in del)if(del[k]<cut)delete del[k];
  S.del=del;
  unifyTerms();
  const ch=JSON.stringify(S)!==before;if(ch){H.u=[];H.r=[];H.c=snap();}
  return ch;
}
let sharedBase=null,sharedBusy=false,redrawPending=false;
function applyShared(doc){
  if(!sharedBase){
    const changed=mergeIn(doc);sharedBase=structuredClone(doc);return changed;
  }
  const merged=CueSync.merge(sharedBase,S,doc).doc;
  sharedBase=structuredClone(doc);
  if(JSON.stringify(merged)===snap())return false;
  S=merged;for(const col of COLS)S[col]||=[];unifyTerms();resetHistory();return true;
}
async function syncShared(){
  if(!DB||sharedBusy)return;
  sharedBusy=true;
  try{
    // 저장 직전의 서버 버전에만 쓴다. 다른 팀원이 먼저 저장하면 새 버전과 다시 병합한다.
    for(let n=0;n<4;n++){
      const read=await DB.from(SB.table).select('content,rev').eq('id',SB.row).maybeSingle();
      if(read.error)throw read.error;
      if(sharedField&&!read.data){statusLabel('등록된 현장을 찾을 수 없습니다.');break;}
      if(read.data&&applyShared(read.data.content)){persist();redrawPending=true;}
      const snapshot=structuredClone(S),body=JSON.stringify(snapshot);
      if(read.data&&body===JSON.stringify(read.data.content)){setSt('ok');break;}
      const row={content:snapshot,rev:(read.data?.rev||0)+1,updated_at:new Date().toISOString()};
      const write=read.data
        ?await DB.from(SB.table).update(row).eq('id',SB.row).eq('rev',read.data.rev).select('rev').maybeSingle()
        :await DB.from(SB.table).insert({...row,id:SB.row}).select('rev').maybeSingle();
      if(write.error&&write.error.code!=='23505')throw write.error;
      if(!write.data)continue;
      sharedBase=snapshot;setSt('ok');
      if(body===snap())break;
    }
    if(redrawPending&&!busyEditing()){redrawPending=false;render();}
  }catch(e){setSt('err');console.warn('[i61] sync',e);}finally{sharedBusy=false;}
}
const push=syncShared,pull=syncShared;
function initSync(){
  if(room){setInterval(pollRoom,2200);addEventListener('online',pollRoom);return;}
  if(/[?&]solo/.test(location.search)||!(window.supabase&&window.supabase.createClient)){setSt('');return;}
  DB=window.supabase.createClient(SB.url,SB.anon,{auth:{persistSession:false}});
  setSt('wait');
  pull().then(()=>{DB.channel('i61doc-'+SB.row).on('postgres_changes',{event:'*',schema:'public',table:SB.table,filter:'id=eq.'+SB.row},()=>pull()).subscribe();});
  setInterval(()=>{if(!document.hidden)void pull();},3500);addEventListener('online',push);
}

/* 스냅샷 복원: 지워진 건 삭제 표시, 되살린/바뀐 건 새 시각을 줘서 동기화에서도 이기게 한다 */
function restore(j){
  const T=JSON.parse(j),strip=o=>JSON.stringify({...o,u:0});
  function restoreRows(current=[],wanted=[]){
    const cur=new Map(current.map(x=>[x.id,x]));
    for(const id of cur.keys())if(!wanted.some(x=>x.id===id))S.del[id]=now();
    return wanted.map(it=>{
      const old=cur.get(it.id);if(old&&strip(old)===strip(it))return old;
      delete S.del[it.id];return touch(it);
    });
  }
  for(const c of COLS)S[c]=restoreRows(S[c],T[c]);
  if(S.proj.comments||T.proj.comments)T.proj.comments=restoreRows(S.proj.comments,T.proj.comments);
  if(strip(S.proj)!==strip(T.proj))S.proj={...T.proj,u:now()};
}
function undoRedo(redo){
  if($('.ov'))return;
  const ae=document.activeElement;if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))ae.blur();   // 입력 중이던 내용을 먼저 확정
  const from=redo?H.r:H.u,to=redo?H.u:H.r;
  if(!from.length){toast(redo?'다시 실행할 게 없어요':'취소할 게 없어요');return;}
  to.push(H.c);restore(from.pop());H.c=snap();
  V.sel=null;V.armed=null;if(room)queueRoomSave();else{persist();clearTimeout(pushT);setSt(DB?'wait':'');pushT=setTimeout(push,700);}
  render();toast(redo?'다시 실행':'실행 취소');
}

/* CRUD */
function add(col,o){const it=touch({...o,id:uid()});S[col].push(it);save();return it;}
function remove(col,id){
  if(col==='comments'){
    S.proj.comments=(S.proj.comments||[]).filter(c=>c.id!==id);
    S.del[id]=now();touch(S.proj);save();return;
  }
  if(col==='sched'){for(const song of S.songs.filter(o=>o.segment===id))S.del[song.id]=now();S.songs=S.songs.filter(o=>o.segment!==id);}

  S[col]=S[col].filter(x=>x.id!==id);S.del[id]=now();
  const kill=f=>{for(const p of S.pins.filter(f))S.del[p.id]=now();S.pins=S.pins.filter(p=>!f(p));};
  if(col==='crew'){kill(p=>p.kind==='crew'&&p.ref===id);for(const c of S.cams)if(c.op===id){c.op='';touch(c);}for(const g of S.gear)if(g.owner===id){g.owner='';touch(g);}}
  if(col==='cams')kill(p=>p.kind==='cam'&&p.ref===id);
  if(col==='gear')for(const c of S.cams)if((c.gear||[]).includes(id)){c.gear=c.gear.filter(x=>x!==id);touch(c);}
  if(col==='plans')kill(p=>p.plan===id);
  if(col==='teams'){for(const m of teamMem(id))S.del[m.id]=now();S.tmem=S.tmem.filter(m=>m.team!==id);}
  save();
}

/* ═══ 이미지(도면 원본) ═══ */
const idb=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('isaiah61doc',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));
  const tx=(m,f)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction('img',m);const rq=f(t.objectStore('img'));t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error);}));
  return {get:k=>tx('readonly',s=>s.get(k)).catch(()=>null),set:(k,v)=>tx('readwrite',s=>s.put(v,k)).catch(()=>{})};})();
const IMG={},PEND={};
const ikey=pl=>pl.id+'@'+pl.iv;
function imgOf(pl){
  if(pl.gen==='hall')return genHall(pl);
  if(pl.src)return pl.src;
  return imgK(ikey(pl));
}
function imgK(k){
  const asset=S.assets?.find(a=>a.id===k);if(asset||room)return asset?.data||null;
  if(IMG[k])return IMG[k];
  if(!PEND[k]){PEND[k]=(async()=>{
    let d=await idb.get(k);
    if(!d&&DB){try{const r=await DB.from(SB.table).select('content').eq('id',SB.row+'-img-'+k).maybeSingle();d=r.data&&r.data.content&&r.data.content.d;if(d)idb.set(k,d);}catch(e){}}
    if(d){IMG[k]=d;render();}else setTimeout(()=>{delete PEND[k];},4000);
  })();}
  return null;
}
const putImg=(pl,data)=>putK(ikey(pl),data);
async function putK(k,data){
  if(room){S.assets=(S.assets||[]).filter(a=>a.id!==k);S.assets.push({id:k,data,u:now()});return;}
  IMG[k]=data;await idb.set(k,data);
  if(DB){try{await DB.from(SB.table).upsert({id:SB.row+'-img-'+k,content:{d:data},rev:1,updated_at:new Date().toISOString()});}catch(e){console.warn(e);}}
}
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
async function shrink(file,M=2200){
  const url=URL.createObjectURL(file);
  try{
    const im=await loadImg(url),s=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight));
    const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    return {data:c.toDataURL('image/jpeg',.88),w:c.width,h:c.height};
  }finally{URL.revokeObjectURL(url);}
}
function pickImage(cb,M){const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async()=>{if(f.files[0]){try{cb(await shrink(f.files[0],M));}catch(e){console.warn(e);}}};f.click();}

/* ═══ 야간 모드 ═══ */
const THEME_KEY='isaiah61.theme',mq=matchMedia('(prefers-color-scheme: dark)');
const effDark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&mq.matches);};
function applyTheme(t){
  const h=document.documentElement;if(t)h.dataset.theme=t;else delete h.dataset.theme;
  try{if(t)localStorage.setItem(THEME_KEY,t);else localStorage.removeItem(THEME_KEY);}catch(e){}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=effDark()?'#07080a':'#f3f4f6';
}
mq.addEventListener&&mq.addEventListener('change',()=>{applyTheme(localStorage.getItem(THEME_KEY)||'dark');render();});

/* ═══ 모달 · 토스트 ═══ */

function modal(inner){
  const o=document.createElement('div');o.className='ov';o.innerHTML=`<div class="box">${inner}</div>`;document.body.append(o);
  const kd=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close();};
  const close=()=>{o.remove();document.removeEventListener('keydown',kd);};
  document.addEventListener('keydown',kd);
  o.addEventListener('pointerdown',e=>{if(e.target===o)close();});
  $$('[data-x]',o).forEach(b=>b.onclick=close);
  return {o,box:o.firstElementChild,close};
}
function toast(t,ms){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),ms||1500);}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);}catch(_){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove();}
  toast('복사됨');
}

/* ═══ 표 도우미 ═══ */
const inp=(c,it,k,o={})=>`<input data-c="${c}" data-id="${it.id}" data-k="${k}" type="${o.t||'text'}" value="${esc(it[k]==null?'':it[k])}"${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.list?` list="${o.list}"`:''}${o.re?' data-re="1"':''}${o.t==='tel'?' inputmode="tel"':''}${o.t==='number'?' inputmode="numeric" min="0"':''}>`;
const sel=(c,it,k,opts,o={})=>`<select data-c="${c}" data-id="${it.id}" data-k="${k}"${o.re?' data-re="1"':''}>${opts.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}"${String(it[k]==null?'':it[k])===String(v)?' selected':''}>${esc(l)}</option>`;}).join('')}</select>`;
const xb=(c,id)=>`<td class="x noprint"><button data-del="${c}" data-id="${id}" aria-label="삭제">${ic('x',16)}</button></td>`;
const byStart=(a,b)=>(String(a.start||'99:99')).localeCompare(String(b.start||'99:99'));
const crewOpts=n=>[['','—'],...working(n).map(c=>[c.id,c.name||'(이름 없음)'])];

/* ═══ 콜시트 ═══ */
function vCall(){
  const n=V.day,d=dayRec(n),ses=S.sched.filter(s=>s.day===n&&(!V.part||partOfTime(s.start)===V.part)).sort(byStart),crew=working(n),cams=camsFor(n,V.part),absent=S.crew.filter(c=>!crew.includes(c));
  return `<div class="doc">
  <div class="dh"><div><h1>CALL SHEET</h1><div style="color:var(--soft);font-weight:600">${esc(S.proj.title)} · ${esc(S.proj.sub)} · ${esc(S.proj.venue||VENUE)} ${hallLink()}</div></div><div class="r"><b>DAY ${n} / 3${V.part?' · '+V.part:''}</b>${esc(dateStr(n))}</div></div>
  <div class="clock"><b id="clk">${clockText()}</b></div>
  <div class="cnts"><div class="cn"><span>총원</span><b>${S.crew.length}</b></div><div class="cn ok"><span>현재원</span><b>${crew.length}</b></div><div class="cn ${absent.length?'bad':''}"><span>불참</span><b>${absent.length}</b>${absent.length?`<small>${esc(absent.slice(0,6).map(c=>c.name||'이름 없음').join(', '))}${absent.length>6?' 외 '+(absent.length-6)+'명':''}</small>`:''}</div></div>
  <div class="sec">일정</div>
  ${ses.length?`<div class="tw"><table class="t t-ro"><thead><tr><th>시간</th><th>구분</th><th>항목</th><th>팀</th><th>장소</th><th>담당</th><th>비고</th></tr></thead><tbody>${ses.map(s=>`<tr><td class="ro" data-l="시간" style="white-space:nowrap;font-variant-numeric:tabular-nums">${esc(s.start)}${s.end?'–'+esc(s.end):''}</td><td class="ro" data-l="구분">${esc(s.kind)}</td><td class="ro" data-l="항목"><b>${esc(s.title)}</b></td><td class="ro" data-l="팀">${esc((byId(S.teams,s.team)||{}).name||'')}</td><td class="ro" data-l="장소">${esc(s.place)}</td><td class="ro" data-l="담당">${esc(s.who)}</td><td class="ro" data-l="비고">${esc(s.note)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">일정 탭에서 입력</div>`}
  <div class="sec">카메라 · ${cams.length}대</div>
  ${cams.length?`<div class="tw"><table class="t t-ro"><thead><tr><th>CAM</th>${V.part?'':'<th>파트</th>'}<th>담당</th><th>포지션</th><th>장비</th><th>샷</th><th>비고</th></tr></thead><tbody>${cams.map(c=>`<tr><td class="ro" data-l="CAM"><b>${esc(c.no)}</b></td>${V.part?'':`<td class="ro" data-l="파트">${esc(c.part||'공통')}</td>`}<td class="ro" data-l="담당">${esc((opOf(c)||{}).name||'')}</td><td class="ro" data-l="포지션">${esc(rigTxt(c))}</td><td class="ro" data-l="장비">${esc(gearNames(c).join(', '))}</td><td class="ro" data-l="샷">${esc(c.shot)}</td><td class="ro" data-l="비고">${esc(c.note)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">카메라 탭에서 입력</div>`}
  ${songList(false)}${miniPlots(n)}
  <div class="sec">공지</div><div class="kv"><label class="wide"><textarea rows="4" data-c="days" data-id="${d.id}" data-k="notes">${esc(d.notes)}</textarea></label></div>
  </div>`;
}
function miniPlots(n){
  return S.plans.map(pl=>{
    const ps=[...pinsFor(n,V.part,pl.id),...tmPins(pl)];
    const data=imgOf(pl);
    const mini=`<div class="mini ${pl.gen==='hall'?'seating':''} ${V.cs3?'printonly':''}" style="aspect-ratio:${pl.w}/${pl.h}">${data?`<img src="${data}" style="position:absolute;inset:0;width:100%;height:100%">`:''}<svg viewBox="0 0 ${pl.w} ${pl.h}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">${ps.filter(p=>p.kind==='area').map(p=>areaSVG(p,pl)).join('')}${ps.filter(p=>p.kind==='cam').map(p=>coneSVG(p,pl)).join('')}</svg><div class="marks">${ps.map(p=>markHTML(p)).join('')}</div></div>`;
    const v3=V.cs3?`<div class="cv3 noprint ${pl.gen==='hall'?'seating':''}" data-plan="${pl.id}"><canvas class="gl"></canvas><div class="marks m3"></div><div class="zoom"><button data-cvz="in">+</button><button data-cvz="out">−</button><button data-cvz="fit" aria-label="맞춤">${ic('fit',18)}</button></div></div>`:'';
    const t=stageTeam(pl),ms=t?teamMem(t.id):[],voc=ms.filter(m=>propOf(m.part||'')==='mic'),band=ms.filter(m=>propOf(m.part||'')!=='mic');
    const body=ms.length?`${teamChips(t,teamSes(n))}<div class="prow">${voc.length?`<div class="side">${voc.map(luCard).join('')}</div>`:''}<div class="pmid">${v3}${mini}</div>${band.length?`<div class="side">${band.map(luCard).join('')}</div>`:''}</div>`:v3+mini;
    return `<div class="sec">카메라 플랏 · ${esc(pl.name)}${t&&ms.length?` · 무대 ${esc(t.name||'팀')} ${ms.length}명`:''}<span class="sp"></span><div class="seg noprint"><button data-cs3="0" class="${V.cs3?'':'on'}">2D</button><button data-cs3="1" class="${V.cs3?'on':''}">3D</button></div></div>${body}`;
  }).join('');
}

/* ═══ 일정 ═══ */
function vSched(){
  const n=V.day,all=S.sched.filter(s=>s.day===n).sort(byStart),live=todayN()===n,t=new Date(),hm=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
  const row=s=>`<tr class="${live&&s.start<=hm&&hm<s.end?'now':''}"><td style="width:92px">${inp('sched',s,'start',{t:'time',re:1})}</td><td style="width:92px">${inp('sched',s,'end',{t:'time'})}</td><td style="width:92px">${sel('sched',s,'kind',KINDS)}</td><td style="min-width:180px">${inp('sched',s,'title',{ph:'항목'})}</td><td style="min-width:120px">${sel('sched',s,'team',[['','—'],...S.teams.map(t=>[t.id,t.name||'(이름 없음)'])],{re:1})}</td><td style="min-width:100px">${inp('sched',s,'place',{ph:'장소'})}</td><td style="min-width:140px">${inp('sched',s,'who',{ph:'담당'})}</td><td style="min-width:140px">${inp('sched',s,'note',{ph:'비고'})}</td>${xb('sched',s.id)}</tr>`;
  let rows='';
  if(V.part)rows=all.filter(s=>partOfTime(s.start)===V.part).map(row).join('');
  else rows=[...PARTS,''].map(g=>{const l=all.filter(s=>partOfTime(s.start)===g);return l.length?`<tr class="grp"><td colspan="9"><div class="gc">${g||'시간 미정'} · ${l.length}</div></td></tr>`+l.map(row).join(''):'';}).join('');
  return `<div class="doc"><div class="dh"><div><h1>RUN OF SHOW</h1><div style="color:var(--soft);font-weight:600">${esc(S.proj.title)} · ${esc(S.proj.sub)} ${hallLink()}</div></div><div class="r"><b>DAY ${n} / 3${V.part?' · '+V.part:''}</b>${esc(dateStr(n))}</div></div>
  ${teamStrip()}${programView(all)}${songList()}${sourcePanel()}
  <div class="tw"><table class="t t-sched" style="min-width:940px"><thead><tr><th>시작</th><th>끝</th><th>구분</th><th>항목</th><th>팀</th><th>장소</th><th>담당</th><th>비고</th><th class="noprint"></th></tr></thead><tbody>${rows||`<tr><td colspan="9" class="empty">행 추가로 시작</td></tr>`}</tbody></table></div>
  <div class="addrow noprint"><button class="ib" data-add="sched">${ic('plus',16)}행 추가</button></div></div>`;
}

/* ═══ 크루 ═══ */
function vCrew(){
  const rows=S.crew.map((c,i)=>`<tr><td class="idx">${i+1}</td><td style="min-width:120px">${inp('crew',c,'name',{ph:'이름'})}${assignedLocations(camsFor(V.day,'').filter(cam=>cam.op===c.id))}</td><td style="min-width:130px">${inp('crew',c,'phone',{t:'tel',ph:'010-'})}</td><td style="min-width:170px">${inp('crew',c,'wear',{ph:'장비'})}</td>${DAYN.map(n=>{const on=(c.days||[]).includes(n);return `<td class="ck" data-l="${dayLabel(n)}"><button class="cb ${on?'on':''}" data-tg="crew" data-id="${c.id}" data-d="${n}" aria-label="${dayLabel(n)}">${on?'✓':''}</button></td>`;}).join('')}<td style="min-width:140px">${inp('crew',c,'note',{ph:'비고'})}</td>${xb('crew',c.id)}</tr>`).join('');
  return `<div class="doc"><div class="dh"><div><h1>CREW LIST</h1><div style="color:var(--soft);font-weight:600">${esc(S.proj.title)} · ${esc(S.proj.sub)}</div></div><div class="r"><b>${S.crew.length}명</b>${DAYN.map(n=>`${dayLabel(n)} ${working(n).length}명`).join(' · ')}</div></div>
  <div class="tw"><table class="t t-crew" style="min-width:780px"><thead><tr><th>#</th><th>이름</th><th>번호</th><th>장비</th>${DAYN.map(n=>`<th class="ck">${dayLabel(n)}</th>`).join('')}<th>비고</th><th class="noprint"></th></tr></thead><tbody>${rows||`<tr><td colspan="9" class="empty">크루 추가로 시작</td></tr>`}</tbody></table></div>
  <div class="addrow noprint"><button class="ib" data-add="crew">${ic('plus',16)}크루 추가</button></div></div>`;
}

/* ═══ 팀 (무대에 올라가는 팀 · 파트별 인원 · 사진) ═══
   큐시트(일정) 세션마다 팀을 고르면, 콜시트·일정 위에 그 팀 라인업이 색 띠와 함께 뜨고 플랏 무대 위에 인원이 올라간다 */
const MCOL=[['화이트','#f1f5f9'],['블루','#2563eb'],['그린','#16a34a'],['옐로','#facc15'],['오렌지','#f97316'],['레드','#dc2626'],['퍼플','#7c3aed'],['핑크','#ec4899'],['브라운','#92400e'],['그레이','#64748b'],['블랙','#111827']];
const mcol=m=>(MCOL[m.col]||MCOL[0])[1];
const fgOf=h=>{const n=parseInt(h.slice(1),16);return ((n>>16)*299+(n>>8&255)*587+(n&255)*114)/1000>150?'#111':'#fff';};
const teamMem=id=>S.tmem.filter(m=>m.team===id);
const photoOf=m=>m.iv?imgK('tm-'+m.id+'@'+m.iv):null;
const hhmm=()=>{const t=new Date();return String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');};
const teamSes=n=>S.sched.filter(s=>s.day===n&&byId(S.teams,s.team)&&(!V.part||partOfTime(s.start)===V.part)).sort(byStart);
/* 지금 무대 팀: 직접 고른 팀 > 오늘이면 진행 중(없으면 다음) 세션의 팀 > 그날 첫 세션의 팀 */
function stageTeam(pl){
  if(V.team==='-')return null;
  const f=V.team&&byId(S.teams,V.team);if(f)return f;
  const current=byId(S.sched,dayRec(V.day).cue),team=current&&byId(S.teams,current.team);if(team)return team;
  const l=teamSes(V.day);if(!l.length)return pl?byId(S.teams,S.proj.stageTeamByPlan?.[pl.id]):null;let s=l[0];
  if(todayN()===V.day){const hm=hhmm();s=l.find(x=>x.start<=hm&&hm<(x.end||'99'))||l.find(x=>x.start>hm)||l[l.length-1];}
  return byId(S.teams,s.team);
}
const luCard=m=>{const c=mcol(m),ph=photoOf(m);return `<div class="lu"><div class="ph">${ph?`<img src="${ph}" alt="">`:esc(ini(m.name))}</div><div class="cap" style="background:${c};color:${fgOf(c)}"><small>${esc(partCode(m.part))}</small><b>${esc(m.name||'')}</b></div></div>`;};
const teamChips=(t,l)=>l.length>1||V.team?`<div class="tsel noprint">${V.team?`<button class="chip dash" data-st="">자동</button>`:''}${l.map(s=>`<button class="chip ${s.team===t.id?'on':''}" data-st="${s.team}">${esc(s.start||'')} ${esc(byId(S.teams,s.team).name||'팀')}</button>`).join('')}</div>`:'';
function teamStrip(){
  const t=stageTeam(),l=teamSes(V.day);if(!t)return '';
  const ms=teamMem(t.id);
  return `<div class="sec">무대 · ${esc(t.name||'팀')} · ${ms.length}명</div>${teamChips(t,l)}${ms.length?`<div class="lineup">${ms.map(luCard).join('')}</div>`:'<div class="empty">팀 탭에서 인원 추가</div>'}`;
}
function vTeams(){
  const card=t=>{const ms=teamMem(t.id),used=S.sched.filter(s=>s.team===t.id).sort((a,b)=>a.day-b.day||byStart(a,b)).map(s=>`DAY ${s.day} ${s.start||''} ${s.title||''}`.trim());
    const rows=ms.map(m=>{const c=mcol(m),ph=photoOf(m);return `<tr><td class="pc" data-l="사진"><button class="phb" data-tp="${m.id}" aria-label="사진 넣기">${ph?`<img src="${ph}" alt="">`:ic('image',20)}</button></td><td style="width:110px"><select data-c="tmem" data-id="${m.id}" data-k="col" data-re="1" style="background:${c};color:${fgOf(c)};font-weight:700">${MCOL.map((x,i)=>`<option value="${i}"${String(m.col)===String(i)?' selected':''}>${x[0]}</option>`).join('')}</select></td><td style="min-width:150px">${inp('tmem',m,'part',{ph:'파트 (보컬, EG1, 드럼…)'})}</td><td style="min-width:150px">${inp('tmem',m,'name',{ph:'이름'})}</td>${xb('tmem',m.id)}</tr>`;}).join('');
    return `<div class="tcard"><div class="tth"><input class="in" data-c="teams" data-id="${t.id}" data-k="name" value="${esc(t.name||'')}" placeholder="팀 이름 (예: 1부 찬양팀)"><span class="tn">${ms.length}명</span><button class="ib red noprint" data-del="teams" data-id="${t.id}" aria-label="팀 삭제">${ic('x',16)}</button></div>
    <div class="tw"><table class="t t-tm"><thead><tr><th>사진</th><th>색</th><th>파트</th><th>이름</th><th class="noprint"></th></tr></thead><tbody>${rows||`<tr><td colspan="5" class="empty">인원 추가로 시작</td></tr>`}</tbody></table></div>
    <div class="addrow noprint"><button class="ib" data-add="tmem" data-team="${t.id}">${ic('plus',16)}인원 추가</button><span class="sp" style="flex:1"></span><button class="ib on" data-mk="${t.id}">${ic('check',16)}${t.done?'무대에 다시 배치':'팀 생성'}</button></div>
    ${used.length?`<div class="tuse">큐시트 · ${esc(used.join(' / '))}</div>`:''}</div>`;};
  return `<div class="doc"><div class="dh"><div><h1>TEAMS</h1><div style="color:var(--soft);font-weight:600">무대 팀 · 파트별 인원 ${hallLink('무대','찬양팀')}</div></div><div class="r"><b>${S.teams.length}팀</b>${S.tmem.length}명</div></div>
  ${S.teams.map(card).join('')||'<div class="empty">새 팀으로 시작 · 일정 탭에서 세션마다 팀을 고르면 콜시트와 플랏 무대에 뜹니다</div>'}
  <div class="addrow noprint"><button class="ib" data-add="teams">${ic('plus',16)}새 팀</button></div></div>`;
}
/* 무대 구역('무대' 이름의 구역) 위에 인원을 줄 맞춰 올린다. 무대가 없으면 도면 위쪽 가운데. all=false 면 위치 없는 인원만 */
function autoPlace(t,pl,all){
  const ms=teamMem(t.id);if(!ms.length)return;
  const st=S.pins.filter(p=>p.plan===pl.id&&p.kind==='area'&&/무대|stage/i.test(p.name||'')).sort((a,b)=>(b.day===V.day)-(a.day===V.day))[0];
  const cols=Math.min(8,ms.length>4?Math.ceil(ms.length/2):ms.length),rows=Math.ceil(ms.length/cols);
  ms.forEach((m,i)=>{
    if(!all&&m.at&&m.at[pl.id])return;
    const r=Math.floor(i/cols),c=i%cols,n=r===rows-1?ms.length-r*cols:cols;let x,y;
    if(st){const [fw,fh]=mPerFrac(pl),w=(st.w||10)*.85,d=(st.d||8)*.8,a=(st.rot||0)*Math.PI/180,lx=-w/2+w*(c+.5)/n,ly=rows>1?-d/2+d*(r+.5)/rows:0;
      x=st.x+(lx*Math.cos(a)-ly*Math.sin(a))/fw;y=st.y+(lx*Math.sin(a)+ly*Math.cos(a))/fh;}
    else if(pl.gen==='hall'){[x,y]=hallSeating.fraction(pl,246+242*(c+.5)/n,147+42*(r+.5)/rows);}
    else{x=.3+.4*(c+.5)/n;y=.12+.05*r;}
    m.at={...(m.at||{}),[pl.id]:{x:clamp(x,0,1),y:clamp(y,0,1)}};touch(m);
  });
}
/* 플랏에 올라가는 팀 인원(저장되는 핀이 아니라 인원 데이터의 위치로 그리는 표시용 핀) */
function tmPins(pl){
  const t=stageTeam(pl);if(!t||!pl)return [];
  const ms=teamMem(t.id);if(ms.some(m=>!(m.at&&m.at[pl.id]))){autoPlace(t,pl,false);persist();}
  return ms.map(m=>({id:'tm-'+m.id,kind:'tm',plan:pl.id,m,x:m.at[pl.id].x,y:m.at[pl.id].y}));
}

/* ═══ 장비 ═══ */
function vGear(){
  const cats=[...new Set([...CATS,...S.gear.map(g=>g.cat)])].filter(c=>S.gear.some(g=>g.cat===c));
  const body=cats.map(cat=>{const l=S.gear.filter(g=>g.cat===cat);return `<tr class="grp"><td colspan="8"><div class="gc">${esc(cat)} · ${l.length}종 · 준비 ${l.filter(g=>(g.status||'ok')==='ok').length}/${l.length}</div></td></tr>`+l.map(g=>`<tr><td style="width:110px">${sel('gear',g,'cat',[...new Set([...CATS,g.cat])],{re:1})}</td><td style="min-width:180px">${inp('gear',g,'name',{ph:'품목'})}</td><td style="width:70px" class="num">${inp('gear',g,'qty',{t:'number'})}</td><td style="min-width:130px">${sel('gear',g,'owner',[['','—'],...S.crew.filter(c=>(c.days||DAYN).length).map(c=>[c.id,c.name||'(이름 없음)'])])}</td><td style="width:84px"><span class="${g.status||'ok'}">${sel('gear',g,'status',Object.entries(STAT),{re:1})}</span></td><td class="ro" data-l="카메라 배정" style="min-width:150px;font-size:12px;color:var(--soft)">${esc(gearUse(g))}</td><td style="min-width:140px">${inp('gear',g,'note',{ph:'비고'})}</td>${xb('gear',g.id)}</tr>`).join('');}).join('');
  const total=S.gear.reduce((a,g)=>a+(Number(g.qty)||0),0);
  return `<div class="doc"><div class="dh"><div><h1>EQUIPMENT LIST</h1><div style="color:var(--soft);font-weight:600">${esc(S.proj.title)} · ${esc(S.proj.sub)}</div></div><div class="r"><b>${S.gear.length}종 · ${total}개</b>부족 ${S.gear.filter(g=>g.status==='miss').length} · 점검 ${S.gear.filter(g=>g.status==='check').length}</div></div>
  <div class="tw"><table class="t t-gear" style="min-width:900px"><thead><tr><th>분류</th><th>품목</th><th>수량</th><th>담당</th><th>상태</th><th>카메라 배정</th><th>비고</th><th class="noprint"></th></tr></thead><tbody>${body||`<tr><td colspan="8" class="empty">분류를 눌러 추가</td></tr>`}</tbody></table></div>
  <div class="addrow noprint">${CATS.map(c=>`<button class="ib" data-add="gear" data-cat="${esc(c)}">${ic('plus',14)}${esc(c)}</button>`).join('')}</div></div>`;
}

/* ═══ 카메라 리스트 ═══ */
const msel=(kind,c,names)=>`<button class="msel" data-ms="${kind}" data-id="${c.id}">${names.length?names.map(x=>`<span class="mc">${esc(x)}</span>`).join(''):'<span class="ph">선택</span>'}</button>`;
function vCams(){
  const n=V.day,list=camsFor(n,V.part);
  const rows=list.map(c=>`<tr><td style="width:64px" class="num">${inp('cams',c,'no',{t:'number',re:1})}${cameraLink(c)}</td><td style="width:92px">${sel('cams',c,'part',[['','공통'],...PARTS],{re:1})}</td><td style="min-width:150px">${sel('cams',c,'op',crewOpts(n))}</td><td style="min-width:150px">${msel('rigs',c,rigsOf(c))}</td><td style="min-width:220px">${msel('gear',c,gearNames(c))}</td><td style="width:100px">${sel('cams',c,'shot',SHOTS.map(s=>[s,s||'—']))}</td><td style="min-width:130px">${inp('cams',c,'note',{ph:'비고'})}</td>${xb('cams',c.id)}</tr>`).join('');
  return `<div class="doc"><div class="dh"><div><h1>CAMERA LIST</h1>${lensCheckButton()}<div style="color:var(--soft);font-weight:600">${esc(S.proj.title)} · ${esc(S.proj.sub)}</div></div><div class="r"><b>${dayLabel(n)} · DAY ${n} / 3${V.part?' · '+V.part:''}</b>${list.length}명</div></div>
  <div class="tw"><table class="t t-cams" style="min-width:840px"><thead><tr><th>CAM</th><th>파트</th><th>담당</th><th>포지션</th><th>장비</th><th>샷</th><th>비고</th><th class="noprint"></th></tr></thead><tbody>${rows||`<tr><td colspan="8" class="empty">카메라 추가로 시작</td></tr>`}</tbody></table></div>
  <div class="addrow noprint"><button class="ib" data-add="cams">${ic('plus',16)}카메라 추가</button>${V.part&&PARTS.indexOf(V.part)>0?`<button class="ib" data-copypart="cams">${ic('copy',16)}${PARTS[PARTS.indexOf(V.part)-1]} → ${V.part} 복사</button>`:''}${n>1?`<button class="ib" data-copyday="cams">${ic('copy',16)}${n-1}일 → ${n}일 복사</button>`:''}</div></div>`;
}
/* 멀티 선택 창: 포지션(핸드헬드·지미집·짐벌…) / 장비(장비 탭에 등록된 것) */
function pickMulti(kind,c){
  if(!c)return;
  const sel=new Set(kind==='rigs'?rigsOf(c):(c.gear||[]).filter(id=>byId(S.gear,id)));
  const body=()=>{
    if(kind==='rigs')return RIGS.map(r=>`<button class="pk ${sel.has(r)?'on':''}" data-v="${esc(r)}"><span class="bx">${sel.has(r)?'✓':''}</span><span style="width:10px;height:10px;border-radius:3px;background:${RIGC[r]}"></span><b>${esc(r)}</b></button>`).join('');
    if(!S.gear.length)return `<div class="empty">장비 탭에서 먼저 장비를 등록하세요</div>`;
    const cats=[...new Set(S.gear.map(g=>g.cat))];
    return cats.map(cat=>`<div class="pgrp">${esc(cat||'—')}</div>`+S.gear.filter(g=>g.cat===cat).map(g=>{
      const used=S.cams.filter(x=>x.day===c.day&&x.id!==c.id&&overlap(x.part,c.part)&&(x.gear||[]).includes(g.id)).length,q=g.qty==null?1:g.qty,warn=used>=q;
      return `<button class="pk ${sel.has(g.id)?'on':''} ${warn?'warn':''}" data-v="${g.id}"><span class="bx">${sel.has(g.id)?'✓':''}</span><b>${esc(g.name||'(이름 없음)')}</b><span class="sub">${used}/${q} 사용${warn?' · 소진':''}</span></button>`;}).join('')).join('');
  };
  const m=modal(`<h3>${kind==='rigs'?'포지션':'장비'} · CAM ${esc(c.no)} ${esc((opOf(c)||{}).name||'')}<button class="ib" data-x>${ic('x',16)}</button></h3><div class="pks" style="display:flex;flex-direction:column;gap:6px"></div><div class="btns"><button class="btn" data-ok>${ic('check',18)}완료</button></div>`);
  const box=$('.pks',m.box),draw=()=>{box.innerHTML=body();};draw();
  box.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;sel.has(v)?sel.delete(v):sel.add(v);draw();});
  $('[data-ok]',m.box).onclick=()=>{const arr=[...sel];if(kind==='rigs'){c.rigs=arr;c.rig=arr[0]||'';}else c.gear=arr;touch(c);save();m.close();render();};
}

/* ═══ 플랏 ═══ */
/* 행사장 기본 도면: KINTEX 제2전시장 9홀 (9A+9B) — 도면 표기 치수 기준 99m × 132m, 높이 15m (kintex.com 시설 안내) */
/* 현재 시각(시:분:초) — 1초마다 해당 글자만 갱신(화면 전체를 다시 그리지 않음) */
const clockText=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;};
/* 행사장은 바뀌지 않으므로 고정 문구 */
const VENUE='KINTEX 제2전시장 9홀';
const KINTEX={id:'kintex9',name:'KINTEX 9홀',gen:'hall',w:1110,h:1440,iv:2,
  real:{w:99,h:132,H:15,box:[60/1110,60/1440,1050/1110,1380/1440],zones:[['9B',0,66],['9A',66,132]],pillar:[48.9,66,2.3]}};
const ACOL=['#f59e0b','#2563eb','#16a34a','#dc2626','#7c3aed','#0891b2','#64748b'];
const AREA_PRE={stage:{n:'무대',w:18,d:8,h:1.2,c:0},booth:{n:'부스',w:3,d:3,h:2.5,c:1},zone:{n:'구역',w:10,d:10,h:3,c:2}};
const GEN={};
function genHall(pl){
  const k=ikey(pl);if(GEN[k])return GEN[k];
  const c=document.createElement('canvas');c.width=pl.w;c.height=pl.h;
  const x=c.getContext('2d'),r=pl.real,b=r.box;
  const left=b[0]*pl.w,top=b[1]*pl.h,w=(b[2]-b[0])*pl.w,h=(b[3]-b[1])*pl.h;
  x.fillStyle='#202124';x.fillRect(0,0,c.width,c.height);
  x.fillStyle=hallSeating.floor;x.fillRect(left,top,w,h);
  x.strokeStyle='#535354';x.lineWidth=2;x.strokeRect(left,top,w,h);
  hallSeating.paint(x,pl);
  x.textAlign='center';x.fillStyle='#d5cab5';x.font='bold 21px sans-serif';
  x.fillText('KINTEX 9홀  ·  '+r.w+' × '+r.h+' m',pl.w/2,top*.66);
  x.font='20px sans-serif';x.fillText('좌석배치도 기준  ·  구역 크기 및 단차 추정',pl.w/2,top+h+36);
  return GEN[k]=c.toDataURL('image/png');
}
const RIGH={트라이포드:1.6,짐벌:1.5,핸드헬드:1.5,지미집:3.5,다나돌리:.9,기타:1.5};
const PV={el:null,z:1,tx:0,ty:0,z0:0,fitFor:'',mode:'2d',G:null,buildFor:'',orbitFor:'',th:{theta:.35,phi:.85,dist:190,tx:0,tz:0}};
const planNow=()=>{let p=byId(S.plans,V.plan);if(!p){p=S.plans[0]||null;V.plan=p&&p.id;}return p;};
const pinsNow=()=>{const pl=planNow();return pl?[...pinsFor(V.day,V.part,pl.id),...tmPins(pl)]:[];};
function ownPin(p){
  if(!V.part||p.part===V.part)return p;
  return add('pins',{...p,part:V.part,of:p.of||(p.kind==='area'?p.id:undefined)});
}
function delPin(p){
  if(V.part&&!p.part)add('pins',{...p,part:V.part,hide:true,of:p.of||(p.kind==='area'?p.id:undefined)});
  else{S.pins=S.pins.filter(x=>x.id!==p.id);S.del[p.id]=now();}
}
const dimOf=p=>p.kind==='area'?false:(!!V.filter&&!(p.kind==='cam'&&rigsOf(byId(S.cams,p.ref)).includes(V.filter)));
/* 이미지 좌표(0~1) ↔ 미터(홀 중심 기준). 실측 정보가 없는 도면은 가로 100m로 가정 */
const realOf=pl=>pl.real||{w:100,h:100*pl.h/pl.w,H:0,box:[0,0,1,1],zones:[]};
const toM=(pl,x,y)=>{const r=realOf(pl),b=r.box;return [((x-b[0])/(b[2]-b[0])-.5)*r.w,((y-b[1])/(b[3]-b[1])-.5)*r.h];};
const fromM=(pl,mx,mz)=>{const r=realOf(pl),b=r.box;return [b[0]+(mx/r.w+.5)*(b[2]-b[0]),b[1]+(mz/r.h+.5)*(b[3]-b[1])];};
const mPerFrac=pl=>{const r=realOf(pl),b=r.box;return [r.w/(b[2]-b[0]),r.h/(b[3]-b[1])];};
const where=p=>{const pl=byId(S.plans,p.plan),r=pl&&pl.real;if(!r)return zone(p);const [mx,mz]=toM(pl,p.x,p.y),xm=mx+r.w/2,ym=mz+r.h/2,z=(r.zones||[]).find(z=>ym>=z[1]&&ym<z[2]);return `${z?z[0]+' ':''}가로 ${Math.round(xm)}m · 세로 ${Math.round(ym)}m`;};
function ensureKintex(){
  const ex=byId(S.plans,'kintex9');
  if(ex){if(ex.src||ex.iv<KINTEX.iv){Object.assign(ex,KINTEX);delete ex.src;touch(ex);return true;}return false;}
  if(S.del['kintex9'])return false;S.plans.unshift(touch({...KINTEX}));return true;
}

function coneGeo(p,pl){
  const cam=byId(S.cams,p.ref),rig=rig0(cam),a=(p.rot||0)*Math.PI/180,f=cameraFov(p)*Math.PI/360,R=(p.rng==null?.22:p.rng)*pl.w,px=p.x*pl.w,py=p.y*pl.h,pts=[[px,py]];
  for(let k=0;k<=12;k++){const g=a-f+2*f*k/12;pts.push([px+Math.sin(g)*R,py-Math.cos(g)*R]);}
  return pts;
}
function coneSVG(p,pl,dim){const cam=byId(S.cams,p.ref),c=RIGC[rig0(cam)];return `<polygon opacity="${dim?.1:1}" points="${coneGeo(p,pl).map(q=>q.join(',')).join(' ')}" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;}
function areaSVG(p,pl){
  const [fw,fh]=mPerFrac(pl),a=(p.rot||0)*Math.PI/180,w=(p.w||10)/2,d=(p.d||10)/2,col=ACOL[p.col||0],pts=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([cx,cy])=>{const rx=cx*Math.cos(a)-cy*Math.sin(a),ry=cx*Math.sin(a)+cy*Math.cos(a);return [p.x*pl.w+rx/fw*pl.w,p.y*pl.h+ry/fh*pl.h].join(',');}).join(' ');
  return `<polygon points="${pts}" fill="${col}" fill-opacity=".3" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
}
function markHTML(p,o={}){
  const sel=p.id===V.sel?'sel':'',st=`left:${p.x*100}%;top:${p.y*100}%`;
  if(p.kind==='area')return `<div class="mk area ${sel}" data-id="${p.id}" style="${st}"><span class="pill big"><i style="background:${ACOL[p.col||0]}"></i>${esc(p.name||'구역')}</span></div>`;
  if(p.kind==='cam'){const c=byId(S.cams,p.ref);if(!c)return '';const op=opOf(c);
    return `<div class="mk cam ${sel} ${o.dim?'dim':''}" data-id="${p.id}" style="${st}"><span class="tk" style="--c:${RIGC[rig0(c)]||RIGC.기타};font-size:${rigInit(c).length>2?11:rigInit(c).length>1?13:16}px">${esc(rigInit(c))}</span><span class="pill">${esc(c.no)}${op?' '+esc(short(op.name)):''}</span></div>`;}
  if(p.kind==='tm'&&o.m3){const m=p.m;return `<div class="mk tm m3l ${o.dim?'dim':''}" data-id="${p.id}" data-tm="${m.id}" style="${st}"><span class="pill"><i style="background:${mcol(m)}"></i>${m.part?esc(partCode(m.part))+' · ':''}${esc(m.name)}</span></div>`;}
  if(p.kind==='tm'){const m=p.m,c=mcol(m),ph=photoOf(m);return `<div class="mk tm ${o.dim?'dim':''}" data-id="${p.id}" data-tm="${m.id}" style="${st}"><span class="tk" style="--c:${c};color:${fgOf(c)}">${ph?`<img src="${ph}" alt="">`:esc(ini(m.name))}</span><span class="pill">${m.part?esc(partCode(m.part))+' · ':''}${esc(m.name)}</span></div>`;}
  const c=crewOf(p.ref);if(!c)return '';
  return `<div class="mk crew ${sel} ${o.dim?'dim':''}" data-id="${p.id}" style="${st}"><span class="tk" style="--c:#475569">${esc(ini(c.name))}</span><span class="pill">${esc(short(c.name))}</span></div>`;
}
function buildPV(){
  const el=document.createElement('section');el.className='pv';
  el.innerHTML=`<div class="pbar"><div class="scx" data-plans></div><div class="seg"><button data-m="2d">2D</button><button data-m="3d">3D</button></div><button type="button" class="chip" data-hall="lenses">렌즈별 화각 · FX3 노출</button><button class="ib" data-pa="edit" aria-label="도면 편집">${ic('edit',18)}</button></div>
  <div class="fbar scx" data-filter></div>
  <div class="stage"><div class="world"><img draggable="false" alt=""><svg preserveAspectRatio="none"></svg><div class="marks"></div></div>
    <canvas class="gl" hidden></canvas><div class="marks m3" hidden></div>
    <div class="zoom"><button data-z="in">+</button><button data-z="out">−</button><button data-z="fit" aria-label="맞춤">${ic('fit',18)}</button></div>
    <button class="bigadd" data-pa="add">${ic('image',40)}도면 올리기</button><div class="insp" hidden></div></div>
  <div class="tray"></div>`;
  PV.el=el;PV.stage=$('.stage',el);PV.world=$('.world',el);PV.img=$('.world img',el);PV.svg=$('.world>svg',el);PV.marks=$('.world .marks',el);PV.m3=$('.m3',el);PV.gl=$('.gl',el);PV.insp=$('.insp',el);PV.tray=$('.tray',el);
  el.addEventListener('click',e=>{
    const pl=e.target.closest('[data-pl]');if(pl){V.plan=pl.dataset.pl;V.sel=null;saveUI();render();return;}
    const pa=e.target.closest('[data-pa]');if(pa){if(pa.dataset.pa==='add')addPlanMenu();else editPlan();return;}
    const mo=e.target.closest('[data-m]');if(mo){setMode(mo.dataset.m);return;}
    const z=e.target.closest('[data-z]');if(z){zoomBy(z.dataset.z);return;}
    const tm=e.target.closest('[data-team]');if(tm){const t=stageTeam(planNow());V.team=tm.dataset.team?(t&&t.id===tm.dataset.team?'-':tm.dataset.team):null;render();return;}
    const fl=e.target.closest('[data-f]');if(fl){V.filter=fl.dataset.f;V.sel=null;V.armed=null;render();return;}
  });
  bindGestures(PV.stage);
  PV.stage.addEventListener('pointerdown',markDown);
  PV.tray.addEventListener('pointerdown',trayDown);
  PV.insp.addEventListener('click',inspClick);
  PV.insp.addEventListener('input',e=>{
    const key=e.target.dataset.s;let p=byId(S.pins,V.sel);if(!p||!key)return;
    p=ownPin(p);V.sel=p.id;
    const value=e.target.valueAsNumber;p[key]=key==='rng'?value/100:value;
    if(key==='fov'){
      $('[data-plot-angle]',PV.insp).value=value+'°';
      $('[data-i="auto-fov"]',PV.insp).disabled=false;
    }
    renderMarks();
  });
  PV.insp.addEventListener('input',e=>{if(e.target.dataset.nm===undefined)return;let p=byId(S.pins,V.sel);if(!p)return;if(V.part&&!p.part){p=ownPin(p);V.sel=p.id;}p.name=e.target.value;renderMarks();});
  PV.insp.addEventListener('change',()=>{const p=byId(S.pins,V.sel);if(p){touch(p);save();}});
  new ResizeObserver(()=>{if(!PV.el.isConnected)return;if(PV.fitFor&&!PV.z0)fit();resize3D();}).observe(PV.stage);
}
function updatePV(){
  const pl=planNow(),m3=PV.mode==='3d';
  $('[data-plans]',PV.el).innerHTML=S.plans.map(p=>`<button class="chip ${pl&&p.id===pl.id?'on':''}" data-pl="${p.id}">${esc(p.name)}</button>`).join('')+`<button class="chip dash" data-pa="add">${ic('plus',14)}도면</button>`;
  $$('.seg button',PV.el).forEach(b=>b.classList.toggle('on',b.dataset.m===PV.mode));
  $('[data-hall="lenses"]',PV.el).hidden=!pl;
  const fb=$('[data-filter]',PV.el);fb.hidden=!pl;
  if(pl){const eff=pinsFor(V.day,V.part,pl.id),cnt=r=>eff.filter(p=>p.kind==='cam'&&rigsOf(byId(S.cams,p.ref)).includes(r)).length,tot=eff.filter(p=>p.kind!=='area').length;
    fb.innerHTML=`<button class="chip ${!V.filter?'on':''}" data-f="">전체 ${tot}</button>`+FILTERS.map(([r,l])=>`<button class="chip ${V.filter===r?'on':''}" data-f="${r}"><span style="width:9px;height:9px;border-radius:3px;background:${RIGC[r]}"></span>${l} ${cnt(r)}</button>`).join('')+
      (S.teams.length?S.teams.map(t=>`<button class="chip ${stageTeam(pl)?.id===t.id?'on':''}" data-team="${t.id}">${ic('mic',14)}${esc(t.name||'팀')}</button>`).join('')+(V.team?`<button class="chip dash" data-team="">자동</button>`:''):'');}
  $('[data-pa="edit"]',PV.el).hidden=!pl;$('.bigadd',PV.el).hidden=!!pl;PV.tray.hidden=!pl;PV.stage.classList.toggle('armed',!!V.armed);
  if(PV.seatMenu)PV.seatMenu.hidden=!m3||pl?.gen!=='hall';
  PV.world.hidden=!pl||m3;PV.gl.hidden=!pl||!m3;PV.m3.hidden=!pl||!m3;
  if(!pl){PV.insp.hidden=true;return;}
  PV.stage.classList.toggle('seating',pl.gen==='hall');
  const data=imgOf(pl),k=ikey(pl);
  PV.world.style.width=pl.w+'px';PV.world.style.height=pl.h+'px';
  if(data&&PV.img.dataset.k!==k){PV.img.src=data;PV.img.dataset.k=k;}
  if(PV.fitFor!==k){PV.fitFor=k;fit();}
  if(m3&&data&&PV.buildFor!==k+(pl.real?'r':''))build3D();
  renderMarks();renderInsp();renderTray();
}
function applyWorld(){PV.world.style.transform=`translate(${PV.tx}px,${PV.ty}px) scale(${PV.z})`;PV.world.style.setProperty('--inv',1/PV.z);}
function fit(){const pl=planNow();if(!pl)return;const r=PV.stage.getBoundingClientRect();if(!r.width)return;PV.z=Math.min(r.width/pl.w,r.height/pl.h)*.96;PV.z0=PV.z;PV.tx=(r.width-pl.w*PV.z)/2;PV.ty=(r.height-pl.h*PV.z)/2;applyWorld();}
function zoomAt(s,mx,my,dx,dy){const r=PV.stage.getBoundingClientRect(),px=mx-r.left,py=my-r.top,nz=clamp(PV.z*s,(PV.z0||1)*.3,(PV.z0||1)*10),k=nz/PV.z;PV.tx=px-(px-PV.tx)*k+dx;PV.ty=py-(py-PV.ty)*k+dy;PV.z=nz;applyWorld();}
function zoomBy(a){
  if(PV.mode==='3d'){if(a==='fit')resetOrbit();else PV.th.dist=clamp(PV.th.dist/(a==='in'?1.3:1/1.3),10,600);dirty3();return;}
  if(a==='fit'){fit();return;}const r=PV.stage.getBoundingClientRect();zoomAt(a==='in'?1.3:1/1.3,r.left+r.width/2,r.top+r.height/2,0,0);
}
async function setMode(m){
  if(m===PV.mode)return;
  if(m==='3d'&&!(await ensureThree())){toast('3D를 불러오지 못했어요 · 인터넷 확인');return;}
  PV.mode=m;V.sel=V.sel;render();
  if(m==='3d')requestAnimationFrame(()=>resize3D());
}
function bindGestures(el){
  const Pm=new Map();let last=null,t0=0,moved=0;
  const snap=()=>{if(Pm.size<2)return null;const [a,b]=[...Pm.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};};
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.mk,.insp,.zoom,.bigadd,.seat-menu'))return;try{el.setPointerCapture(e.pointerId);}catch(_){}Pm.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,sh:e.shiftKey});if(Pm.size===1){moved=0;t0=now();}last=snap();});
  el.addEventListener('pointermove',e=>{const p=Pm.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;
    if(Pm.size===1){const dx=p.x-ox,dy=p.y-oy;moved+=Math.abs(dx)+Math.abs(dy);
      if(PV.mode==='3d')orbit(dx,dy,p.b===2||p.sh);else{PV.tx+=dx;PV.ty+=dy;applyWorld();}}
    else if(Pm.size===2){const c=snap();moved=99;
      if(last){if(PV.mode==='3d'){PV.th.dist=clamp(PV.th.dist*last.d/c.d,10,600);pan3(c.mx-last.mx,c.my-last.my);dirty3();}else zoomAt(c.d/last.d,c.mx,c.my,c.mx-last.mx,c.my-last.my);}
      last=c;}});
  const up=e=>{if(!Pm.has(e.pointerId))return;if(Pm.size===1&&moved<8&&now()-t0<600&&e.type==='pointerup')tapStage(e.clientX,e.clientY);Pm.delete(e.pointerId);last=snap();};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();const s=Math.exp(-e.deltaY*.0015);if(PV.mode==='3d'){PV.th.dist=clamp(PV.th.dist/s,10,600);dirty3();}else zoomAt(s,e.clientX,e.clientY,0,0);},{passive:false});
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
function stagePos(cx,cy,strict){
  const pl=planNow();if(!pl)return null;let x,y;
  if(PV.mode==='3d'){const g=ray(cx,cy);if(!g)return null;[x,y]=fromM(pl,g.x,g.z);}
  else{const r=PV.world.getBoundingClientRect();x=(cx-r.left)/r.width;y=(cy-r.top)/r.height;}
  if(strict&&(x<0||x>1||y<0||y>1))return null;
  return {x:clamp(x,0,1),y:clamp(y,0,1)};
}
function tapStage(cx,cy){
  if(V.armed){const pos=stagePos(cx,cy,true);if(pos){place(V.armed,pos);V.armed=null;render();}return;}
  if(V.sel){V.sel=null;render();}
}
function place(it,pos){
  const pl=planNow();if(!pl)return;
  if(it.t==='area'){const d=AREA_PRE[it.id];const q=add('pins',{plan:pl.id,day:V.day,part:V.part,kind:'area',ref:'a'+uid(),x:pos.x,y:pos.y,rot:0,name:d.n,w:d.w,d:d.d,h:d.h,col:d.c});V.sel=q.id;save();return;}
  let p=pinsFor(V.day,V.part,pl.id).find(x=>x.kind===it.t&&x.ref===it.id);
  if(p){p=ownPin(p);p.x=pos.x;p.y=pos.y;touch(p);}else p=add('pins',{plan:pl.id,day:V.day,part:it.t==='cam'?((byId(S.cams,it.id)||{}).part||''):V.part,kind:it.t,ref:it.id,x:pos.x,y:pos.y,rot:0});
  V.sel=p.id;save();
}
function trayTap(t,id){
  const pl=planNow(),p=pl&&pinsFor(V.day,V.part,pl.id).find(x=>x.kind===t&&x.ref===id);
  if(p){V.sel=p.id;V.armed=null;render();return;}
  V.armed=V.armed&&V.armed.t===t&&V.armed.id===id?null:{t,id};render();
}
function renderTray(){
  const pl=planNow();if(!pl)return;
  const placed=new Set(pinsFor(V.day,V.part,pl.id).map(p=>p.kind+p.ref));
  const cams=camsFor(V.day,V.part),ops=opSet(V.day,V.part),crew=working(V.day).filter(c=>!ops.has(c.id));
  const on=(t,id)=>V.armed&&V.armed.t===t&&V.armed.id===id?'on':'';
  /* 사람 한 칩 = 이름 + (카메라 탭에서 정한 포지션 글자). 끌어서 도면에 놓으면 그 포지션으로 바로 올라간다 */
  const chip=(t,id,name,bd,col)=>`<button class="chip ${on(t,id)} ${placed.has(t+id)?'done':''}" data-tray="${t}" data-id="${id}">${bd?`<span class="bd" style="background:${col}">${esc(bd)}</span>`:''}${esc(name)}</button>`;
  const people=cams.map(c=>chip('cam',c.id,(opOf(c)||{}).name||'CAM '+c.no,rigInit(c),RIGC[rig0(c)]||RIGC.기타)).join('')+crew.map(c=>chip('crew',c.id,c.name||'?','','')).join('');
  PV.tray.innerHTML=`<div class="row"><div class="scx">${Object.entries(AREA_PRE).map(([k,v])=>`<button class="chip ${on('area',k)}" data-tray="area" data-id="${k}"><span style="width:9px;height:9px;border-radius:3px;background:${ACOL[v.c]}"></span>+ ${v.n}</button>`).join('')}</div></div>
  <div class="row"><div class="scx">${people||'<span style="color:var(--faint)">카메라 탭에서 인원을 등록하세요</span>'}</div></div>`;
}
/* 하단 칩: 끌어서 도면에 놓기(권장) 또는 눌러서 선택한 뒤 도면 누르기 */
function trayDown(e){
  const b=e.target.closest('[data-tray]');if(!b)return;
  const item={t:b.dataset.tray,id:b.dataset.id},sx=e.clientX,sy=e.clientY;let ghost=null;
  const mv=ev=>{
    if(!ghost&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>10){ghost=b.cloneNode(true);ghost.classList.add('ghost');document.body.append(ghost);}
    if(ghost){ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';}
  };
  const end=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);};
  const cancel=()=>{end();if(ghost)ghost.remove();};
  const up=ev=>{
    end();
    if(ghost){
      ghost.remove();const r=PV.stage.getBoundingClientRect();
      if(ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom){const pos=stagePos(ev.clientX,ev.clientY,true);if(pos){place(item,pos);V.armed=null;render();}}
      return;
    }
    trayTap(item.t,item.id);
  };
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',cancel);
}
function renderMarks(){
  const pl=planNow();if(!pl)return;
  const ps=pinsNow().slice().sort((a,b)=>(a.id===V.sel)-(b.id===V.sel)),m3=PV.mode==='3d';
  PV.svg.setAttribute('viewBox',`0 0 ${pl.w} ${pl.h}`);
  PV.svg.innerHTML=ps.filter(p=>p.kind==='area').map(p=>areaSVG(p,pl)).join('')+ps.filter(p=>p.kind==='cam').map(p=>coneSVG(p,pl,dimOf(p))).join('');
  const html=ps.map(p=>markHTML(p,{dim:dimOf(p),m3})).join('');
  if(m3){PV.marks.innerHTML='';PV.m3.innerHTML=html;shapes3D(ps,pl);project3D();dirty3();}
  else{PV.m3.innerHTML='';PV.marks.innerHTML=html;}
}
function renderInsp(){
  const p=V.sel&&byId(S.pins,V.sel),pl=planNow();
  if(!p||!pl||p.plan!==pl.id||p.day!==V.day||!pinOk(p)||!pinsNow().includes(p)){PV.insp.hidden=true;return;}
  PV.insp.hidden=false;
  const close=`<button class="ib red" data-i="del" aria-label="도면에서 빼기">${ic('trash',16)}</button><button class="ib" data-i="close">${ic('x',16)}</button>`,loc=`<div style="color:var(--soft);font-size:12px;font-weight:600">${esc(where(p))}${p.part?' · '+p.part+' 전용':(V.part?' · 공통':'')}</div>`;
  if(p.kind==='area'){PV.insp.innerHTML=`<div class="r"><input class="in" style="height:38px;flex:1;min-width:0" value="${esc(p.name||'')}" data-nm placeholder="이름"><button class="ib" data-i="dup" aria-label="복제">${ic('copy',16)}</button>${close}</div>
    <div class="r">${ACOL.map((c,i)=>`<button class="sw ${(p.col||0)===i?'on':''}" data-col="${i}" style="background:${c}" aria-label="색"></button>`).join('')}<span style="margin-left:auto;color:var(--soft);font-size:12px;font-weight:600">${p.w||10}×${p.d||10}m · 높이 ${p.h==null?3:p.h}m</span></div>
    <div class="r"><label class="sl">가로<input type="range" min="1" max="80" value="${p.w||10}" data-s="w"></label><label class="sl">세로<input type="range" min="1" max="60" value="${p.d||10}" data-s="d"></label></div>
    <div class="r"><label class="sl">높이<input type="range" min="0" max="15" step=".5" value="${p.h==null?3:p.h}" data-s="h"></label><label class="sl">${ic('rot',16)}<input type="range" min="0" max="359" value="${p.rot||0}" data-s="rot"></label></div>${loc}`;return;}
  if(p.kind==='crew'){const c=crewOf(p.ref)||{};PV.insp.innerHTML=`<div class="r"><div style="flex:1;min-width:0"><b>${esc(c.name)}</b>${loc}</div>${c.phone?`<a class="ib" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`:''}${close}</div>`;return;}
  const c=byId(S.cams,p.ref)||{},op=opOf(c),eq=gearNames(c),angle=Number(cameraFov(p).toFixed(1));
  PV.insp.innerHTML=`<div class="r"><div style="flex:1;min-width:0"><b>CAM ${esc(c.no)}</b> <span style="color:var(--soft)">${esc(rigTxt(c))}${c.shot?' · '+esc(c.shot):''}${op?' · '+esc(op.name):''}</span>${loc}</div>${close}</div>
  ${eq.length?`<div class="eq">${eq.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
  <div class="r"><label class="sl">${ic('rot',16)}방향<input type="range" min="0" max="359" value="${p.rot||0}" data-s="rot"></label><label class="sl">${ic('dist',16)}거리<input type="range" min="5" max="70" value="${Math.round((p.rng==null?.22:p.rng)*100)}" data-s="rng"></label></div>
  <div class="r"><label class="sl">배치도 화각<input type="range" min="0.1" max="${Math.max(140,Math.ceil(angle))}" step=".1" value="${angle}" aria-label="배치도 가로 화각" data-s="fov"></label><output data-plot-angle style="min-width:5ch;text-align:right;font-variant-numeric:tabular-nums">${angle}°</output><button type="button" class="chip" data-i="auto-fov" ${p.fov==null?'disabled':''}>자동 화각</button></div>`;
}
function inspClick(e){
  const sw=e.target.closest('[data-col]');if(sw){let p=byId(S.pins,V.sel);if(p){p=ownPin(p);V.sel=p.id;p.col=Number(sw.dataset.col);touch(p);save();render();}return;}
  const i=e.target.closest('[data-i]');if(!i)return;
  if(i.dataset.i==='auto-fov'){
    const selected=byId(S.pins,V.sel);if(selected?.kind!=='cam')return;
    const p=ownPin(selected);V.sel=p.id;delete p.fov;touch(p);save();render();return;
  }
  if(i.dataset.i==='dup'){const p=byId(S.pins,V.sel);if(p){const q=add('pins',{...p,of:undefined,hide:undefined,part:V.part||p.part||'',ref:'a'+uid(),x:clamp(p.x+.02,0,1),y:clamp(p.y+.02,0,1)});V.sel=q.id;save();render();}return;}
  if(i.dataset.i==='close'){V.sel=null;render();}
  if(i.dataset.i==='del'){const p=byId(S.pins,V.sel);if(p){delPin(p);V.sel=null;save();render();}}
}
function markDown(e){
  const el=e.target.closest('.mk');if(!el||!PV.stage.contains(el))return;
  if(el.dataset.tm){tmDrag(e,el);return;}
  let p=byId(S.pins,el.dataset.id);if(!p)return;
  e.preventDefault();e.stopPropagation();
  const sx=e.clientX,sy=e.clientY;let moved=false;drag={id:p.id};
  const mv=ev=>{if(!moved&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<5)return;if(!moved){p=ownPin(p);drag={id:p.id};}moved=true;const pos=stagePos(ev.clientX,ev.clientY);if(!pos)return;p.x=pos.x;p.y=pos.y;V.sel=p.id;renderMarks();};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);drag=null;if(moved){touch(p);save();}V.sel=p.id;render();};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
function tmDrag(e,el){
  const m=byId(S.tmem,el.dataset.tm),pl=planNow();if(!m||!pl)return;
  e.preventDefault();e.stopPropagation();drag={id:el.dataset.id};let moved=false;
  const mv=ev=>{const pos=stagePos(ev.clientX,ev.clientY);if(!pos)return;moved=true;m.at={...(m.at||{}),[pl.id]:pos};renderMarks();};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);drag=null;if(moved){touch(m);save();}render();};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}

/* ═══ 3D (three.js · 실측 미터 단위) ═══
   X = 3D 화면 하나(플랏 탭의 PV, 콜시트의 보기 전용 뷰어). 같은 코드로 여러 화면에서 쓴다. */
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s);});
async function ensureThree(){if(window.THREE)return true;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');return !!window.THREE;}catch(e){console.warn(e);return false;}}
const planOf=X=>X.plan||planNow();
const pinsOf=X=>X.pins?X.pins():pinsNow();
function initGL(X=PV){
  const T=THREE,R=new T.WebGLRenderer({canvas:X.gl,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.5,4000);
  const ambient=new T.AmbientLight(0xffffff,.85),directional=new T.DirectionalLight(0xffffff,.6);
  directional.position.set(-60,120,80);scene.add(ambient,directional);
  X.G={R,scene,cam,fill:{ambient,directional},world:new T.Group(),shapes:new T.Group()};scene.add(X.G.world);scene.add(X.G.shapes);
  resize3D(X);
}
function resize3D(X=PV){if(!X.G||X.mode!=='3d')return;const r=X.stage.getBoundingClientRect();if(!r.width)return;X.G.R.setSize(r.width,r.height,false);X.G.cam.aspect=r.width/r.height;X.G.cam.updateProjectionMatrix();dirty3(X);}
function disposeGroup(g){
  const geometries=new Set(g.userData.chairs?.geometries),materials=new Set(),maps=new Set();
  delete g.userData.chairs;delete g.userData.lighting;
  g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);});
  g.clear();
  for(const geom of geometries)geom.dispose();
  for(const m of materials){if(m.map)maps.add(m.map);m.dispose();}
  for(const map of maps)map.dispose();
}
function resetOrbit(X=PV){
  const pl=planOf(X);if(!pl)return;
  const r=realOf(pl),hall=pl.gen==='hall',theta=hall?.33:.35,phi=hall?.72:.85;
  let dist=Math.max(r.w,r.h)*1.45;
  if(hall && X.G){
    // 원근 투영에서도 모바일 화면 안에 도면 모서리와 홀 상단이 모두 들어가게 한다.
    const [fw,fh]=mPerFrac(pl),cam=X.G.cam,tanV=Math.tan(cam.fov*Math.PI/360),tanH=tanV*cam.aspect;
    dist=0;
    for(const x of [-fw/2,fw/2])for(const z of [-fh/2,fh/2])for(const y of [0,r.H]){
      const forward=x*Math.sin(theta)+z*Math.cos(theta);
      const depth=forward*Math.sin(phi)+y*Math.cos(phi);
      const horizontal=x*Math.cos(theta)-z*Math.sin(theta),vertical=y*Math.sin(phi)-forward*Math.cos(phi);
      dist=Math.max(dist,depth+1.04*Math.max(Math.abs(horizontal)/tanH,Math.abs(vertical)/tanV));
    }
  }
  Object.assign(X.th,{theta,phi,dist,tx:0,tz:0});
  if(X.seatMenu)X.seatMenu.value='';
}
function seatMenu(X){
  X.seatMenu?.remove();X.seatMenu=null;
  const chairs=X.G.world.userData.chairs;if(!chairs)return;
  const menu=document.createElement('select');menu.className='seat-menu';menu.setAttribute('aria-label','좌석 구역 확대 · 추정 좌석 수');
  const blocks=chairs.blocks.slice().sort((a,b)=>a.label.localeCompare(b.label));
  const total=blocks.reduce((n,b)=>n+b.mesh.count,0);
  menu.add(new Option('전체 '+total.toLocaleString('ko-KR')+'석',''));
  for(const b of blocks)menu.add(new Option(b.label+' · '+b.mesh.count.toLocaleString('ko-KR')+'석',b.label));
  menu.onchange=()=>{
    const block=blocks.find(b=>b.label===menu.value);
    if(block)Object.assign(X.th,{tx:block.x+2.8,tz:block.z-1.8,theta:.30,phi:1.02,dist:13});
    else resetOrbit(X);
    dirty3(X);
  };
  X.stage.append(menu);X.seatMenu=menu;
}
function build3D(X=PV){
  const pl=planOf(X);if(!pl||!window.THREE)return;
  if(!X.G)initGL(X);
  const data=imgOf(pl);if(!data)return;
  const T=THREE,G=X.G,r=realOf(pl),[fw,fh]=mPerFrac(pl);
  disposeGroup(G.world);
  const tex=new T.TextureLoader().load(data,()=>dirty3(X));tex.anisotropy=8;
  const fg=new T.PlaneGeometry(fw,fh);fg.rotateX(-Math.PI/2);fg.translate((.5-(r.box[0]+r.box[2])/2)*fw,0,(.5-(r.box[1]+r.box[3])/2)*fh);
  G.world.add(new T.Mesh(fg,pl.gen==='hall'?new T.MeshPhongMaterial({map:tex,specular:0x080808}):new T.MeshBasicMaterial({map:tex})));
  if(pl.gen==='hall')hallSeating.build(T,pl,tex,G.world,{toM,fromM,mPerFrac,fill:G.fill,interactive:!!X.previsLighting,redraw:()=>dirty3(X)});
  if(pl.real){
    const H=r.H||15,w=r.w,d=r.h,t=.5,wallMat=new T.MeshLambertMaterial({color:0x94a3b8,transparent:true,opacity:pl.gen==='hall'?.045:.2,side:T.DoubleSide,depthWrite:false});
    [[w,t,0,-d/2],[w,t,0,d/2],[t,d,-w/2,0],[t,d,w/2,0]].forEach(([ww,dd,x,z])=>{const g=new T.BoxGeometry(ww,H,dd);g.translate(x,H/2,z);G.world.add(new T.Mesh(g,wallMat));});
    const eg=new T.EdgesGeometry(new T.BoxGeometry(w,H,d));eg.translate(0,H/2,0);G.world.add(new T.LineSegments(eg,new T.LineBasicMaterial({color:0x475569})));
    if(r.pillar){const [px,pz,dia]=r.pillar,cg=new T.CylinderGeometry(dia/2,dia/2,H,20);cg.translate(px-w/2,H/2,pz-d/2);G.world.add(new T.Mesh(cg,new T.MeshLambertMaterial({color:0x6b7280})));}
    for(const z of (pl.gen==='hall'?[]:r.zones||[]))if(z[1]>0){const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute([-w/2,.1,z[1]-d/2,w/2,.1,z[1]-d/2],3));G.world.add(new T.Line(lg,new T.LineBasicMaterial({color:0xdc2626})));}
  }
  if(pl.gen!=='hall'){const span=Math.ceil(Math.max(r.w,r.h)*1.4/10)*10,gh=new T.GridHelper(span,span/10,0x64748b,0x94a3b8);gh.position.y=.06;gh.material.transparent=true;gh.material.opacity=.3;G.world.add(gh);}
  seatMenu(X);
  X.buildFor=ikey(pl)+(pl.real?'r':'');
  if(X.orbitFor!==X.buildFor){X.orbitFor=X.buildFor;resetOrbit(X);}
  shapes3D(pinsOf(X),pl,X);project3D(X);dirty3(X);
}
function shapes3D(ps,pl,X=PV){
  if(!X.G||!window.THREE)return;
  const T=THREE,G=X.G,[fw]=mPerFrac(pl);disposeGroup(G.shapes);
  for(const p of ps){
    const [mx,mz]=toM(pl,p.x,p.y),a=(p.rot||0)*Math.PI/180,op=(!X.nodim&&dimOf(p))?.12:1;
    const mat=(col,o)=>new T.MeshLambertMaterial({color:col,transparent:true,opacity:(o==null?1:o)*op});
    const base=p.kind!=='area'&&pl.gen==='hall'?hallSeating.heightAt(pl,p.x,p.y):0;
    const put=(g,col,o,y,rotY)=>{const m=new T.Mesh(g,mat(col,o));m.position.set(mx,base+(y||0),mz);if(rotY)m.rotation.y=rotY;G.shapes.add(m);};
    if(p.kind==='area'){const h=Math.max(.1,p.h==null?3:p.h),g=new T.BoxGeometry(p.w||10,h,p.d||10);g.translate(0,h/2,0);put(g,new T.Color(ACOL[p.col||0]),.85,0,-a);continue;}
    if(p.kind==='tm'){const g=member3D(p,pl,ps,op);g.scale.setScalar(figScale(X));G.shapes.add(g);continue;}
    if(p.kind==='crew'){const col=0x475569,g=new T.CylinderGeometry(.28,.28,1.4,12);g.translate(0,.7,0);put(g,col);const s=new T.SphereGeometry(.26,12,10);s.translate(0,1.65,0);put(s,col);continue;}
    const cam=byId(S.cams,p.ref);if(!cam)continue;
    const rig=rig0(cam),col=new T.Color(RIGC[rig]),h=RIGH[rig]||1.5;
    const pg=new T.CylinderGeometry(.08,.08,h,8);pg.translate(0,h/2,0);put(pg,col);
    put(new T.BoxGeometry(.6,.45,.8),col,1,h,-a);
    const f=cameraFov(p)*Math.PI/360,R=(p.rng==null?.22:p.rng)*fw,coneY=pl.gen==='hall'?Math.max(base,1.2)+.04:.12,pos=[mx,coneY,mz],idx=[];
    for(let k=0;k<=12;k++){const g=a-f+2*f*k/12;pos.push(mx+Math.sin(g)*R,coneY,mz-Math.cos(g)*R);}
    for(let i=1;i<=12;i++)idx.push(0,i,i+1);
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(idx);
    G.shapes.add(new T.Mesh(geom,new T.MeshBasicMaterial({color:col,transparent:true,opacity:.28*op,side:T.DoubleSide,depthWrite:false})));
  }
}
/* 무대 위 높이: 인원이 서 있는 구역(무대 등)의 높이와 방향. 구역 밖이면 바닥(0) */
function floorAt(ps,pl,mx,mz){
  let out={h:pl.gen==='hall'?hallSeating.heightAt(pl,...fromM(pl,mx,mz)):0,a:0};
  for(const q of ps){if(q.kind!=='area')continue;const [cx,cz]=toM(pl,q.x,q.y),a=(q.rot||0)*Math.PI/180,dx=mx-cx,dz=mz-cz,lx=dx*Math.cos(a)+dz*Math.sin(a),lz=-dx*Math.sin(a)+dz*Math.cos(a),h=q.h==null?3:q.h;
    if(Math.abs(lx)<=(q.w||10)/2&&Math.abs(lz)<=(q.d||10)/2&&h>=out.h)out={h,a};}
  return out;
}
/* 파트 이름으로 소품 고르기: 보컬→마이크 스탠드, 드럼→드럼 세트, 건반→키보드, 기타·베이스→기타 */
const propOf=t=>({D:'drum',PERC:'drum',K:'keys',B:'gtr','A.G':'gtr','E.G':'gtr',V:'mic',WL:'mic'})[partKey(String(t||'').trim())]||'';
/* 화면 표기용 파트 영어 약자: D 드럼 · B 베이스 · K 건반 · A.G 어쿠스틱 · E.G 일렉 · V 보컬 (번호는 유지: EG1 → E.G1) */
const partKey=t=>/드럼|drum|^D\d*$/i.test(t)?'D':/퍼커션|perc|카혼|cajon/i.test(t)?'PERC':/베이스|bass|^B\d*$/i.test(t)?'B':/건반|키보드|keys?\b|^K\d*$|piano|피아노|신스|신디|synth|오르간|organ/i.test(t)?'K'
  :/어쿠스틱|통기타|acoustic|^A\.?G/i.test(t)?'A.G':/일렉|electric|^E\.?G|기타|guitar|gtr/i.test(t)?'E.G':/^WL$|인도|worship ?leader/i.test(t)?'WL':/보컬|vocal|싱어|sing|BGV|코러스|찬양|^V\d*$/i.test(t)?'V':'';
const partCode=t=>{t=String(t||'').trim();const k=partKey(t);return k?(k==='WL'?k:k+((t.match(/\d+/)||[''])[0])):t;};
/* 팀 인원 3D: 그 사람 색의 사람 모양 + 파트 소품. 무대 높이 위에 서고, 무대 앞쪽(+z)을 본다 */
/* KINTEX 무대는 미터 단위 모형과 멤버 라벨을 사용한다. 다른 플랏은 기존 거리별 배율을 사용한다. */
function figScale(X){
  if(planOf(X)?.gen==='hall')return 1;
  const h=X.stage.getBoundingClientRect().height||400;
  return clamp(64*X.th.dist*2*Math.tan(19*Math.PI/180)/(h*1.76),1.4,14);
}
function member3D(p,pl,ps,op){
  const T=THREE,[mx,mz]=toM(pl,p.x,p.y),fl=floorAt(ps,pl,mx,mz),g=new T.Group(),col=new T.Color(mcol(p.m)),D=0x334155,GOLD=0xd4a017;
  const A=(geo,c,x,y,z,rx,rz)=>{const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:c,transparent:op<1,opacity:op}));m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;g.add(m);};
  const k=propOf(p.m.part||''),sit=k==='drum',hip=sit?.5:.88,pants=col.clone().multiplyScalar(.4),SKIN=0xe8bf9a,reach=k&&k!=='drum'?-.7:k==='drum'?-1:0;
  for(const sx of [-.11,.11]){
    if(sit){A(new T.CylinderGeometry(.08,.08,.42,10),pants,sx,hip,.2,Math.PI/2);A(new T.CylinderGeometry(.07,.07,.48,10),pants,sx,.24,.42);}
    else A(new T.CylinderGeometry(.08,.07,.88,10),pants,sx,.44,0);
    A(new T.BoxGeometry(.12,.08,.24),0x111827,sx,.04,sit?.48:.06);
  }
  if(sit)A(new T.CylinderGeometry(.2,.2,.46,14),D,0,.23,-.02);
  A(new T.BoxGeometry(.46,.62,.26),col,0,hip+.33,0);
  for(const sx of [-.3,.3])A(new T.CylinderGeometry(.06,.055,.6,10),col,sx,hip+.34,reach?.16:0,reach);
  A(new T.CylinderGeometry(.06,.06,.1,8),SKIN,0,hip+.69,0);A(new T.SphereGeometry(.14,16,12),SKIN,0,hip+.86,0);
  A(new T.SphereGeometry(.145,16,8,0,Math.PI*2,0,Math.PI/2),0x1f2937,0,hip+.88,-.01);
  if(k==='mic'){A(new T.CylinderGeometry(.18,.18,.03,12),D,0,.015,.5);A(new T.CylinderGeometry(.015,.015,1.5,6),D,0,.75,.5);A(new T.CylinderGeometry(.04,.03,.18,8),D,0,1.5,.42,1.1);}
  if(k==='drum'){A(new T.CylinderGeometry(.28,.28,.4,16),col,0,.3,.75,Math.PI/2);A(new T.CylinderGeometry(.17,.17,.14,14),D,.38,.6,.45);A(new T.CylinderGeometry(.14,.14,.16,14),D,-.12,.8,.55);A(new T.CylinderGeometry(.2,.2,.45,14),D,-.5,.42,.4);
    A(new T.CylinderGeometry(.24,.24,.015,18),GOLD,.6,1.15,.6);A(new T.CylinderGeometry(.26,.26,.015,18),GOLD,-.55,1.25,.75);A(new T.CylinderGeometry(.18,.18,.015,16),GOLD,.55,.95,.15);}
  if(k==='keys'){A(new T.BoxGeometry(1.3,.08,.35),D,0,.95,.5);A(new T.BoxGeometry(1.2,.01,.2),0xf8fafc,0,1,.55);A(new T.BoxGeometry(.05,.9,.3),D,-.55,.45,.5);A(new T.BoxGeometry(.05,.9,.3),D,.55,.45,.5);}
  if(k==='gtr'){A(new T.BoxGeometry(.38,.46,.1),col.clone().multiplyScalar(.6),.05,.95,.3,0,.6);A(new T.BoxGeometry(.75,.06,.04),D,-.38,1.2,.3,0,.6);}
  g.position.set(mx,fl.h,mz);g.rotation.y=-fl.a;g.userData.fig=1;
  return g;
}
function dirty3(X=PV){if(X.raf||!X.G)return;X.raf=requestAnimationFrame(()=>{X.raf=0;draw3(X);});}
function updCam(X=PV){const t=X.th,c=X.G.cam;c.position.set(t.tx+t.dist*Math.sin(t.phi)*Math.sin(t.theta),t.dist*Math.cos(t.phi),t.tz+t.dist*Math.sin(t.phi)*Math.cos(t.theta));c.lookAt(t.tx,0,t.tz);c.updateMatrixWorld();}
function draw3(X=PV){if(!X.G||X.mode!=='3d')return;const f=X.afterDraw?1:figScale(X);for(const o of X.G.shapes.children)if(o.userData.fig)o.scale.setScalar(f);updCam(X);if(!X.cameraFrameOnly){X.G.world.userData.chairs?.update(X.G.cam,X.stage.clientHeight);X.G.R.render(X.G.scene,X.G.cam);project3D(X);}X.afterDraw?.();}
function project3D(X=PV){
  if(!X.G||X.mode!=='3d')return;const pl=planOf(X);if(!pl)return;
  const T=THREE,r=X.stage.getBoundingClientRect(),v=new T.Vector3(),ps=pinsOf(X);X.G.cam.updateMatrixWorld();
  for(const el of $$('.mk',X.m3)){
    const p=byId(ps,el.dataset.id);if(!p)continue;
    const [mx,mz]=toM(pl,p.x,p.y),cam=p.kind==='cam'&&byId(S.cams,p.ref),top=p.kind==='area'?(p.h==null?3:p.h)+.8:p.kind==='crew'?2.3:p.kind==='tm'?floorAt(ps,pl,mx,mz).h+2.05*figScale(X):(RIGH[rig0(cam)]||1.5)+.9;
    const base=pl.gen==='hall'&&(p.kind==='crew'||p.kind==='cam')?hallSeating.heightAt(pl,p.x,p.y):0;
    v.set(mx,top+base,mz).project(X.G.cam);
    el.style.left=((v.x*.5+.5)*r.width)+'px';el.style.top=((-v.y*.5+.5)*r.height)+'px';el.style.display=v.z>1?'none':'';
  }
}
function ray(cx,cy){
  if(!PV.G||!window.THREE)return null;
  const T=THREE,r=PV.gl.getBoundingClientRect(),c=PV.G.cam;c.updateMatrixWorld();
  const pointer=new T.Vector2(((cx-r.left)/r.width)*2-1,1-((cy-r.top)/r.height)*2);
  const picker=new T.Raycaster();picker.setFromCamera(pointer,c);
  if(planNow()?.gen==='hall'){
    const hits=picker.intersectObjects(PV.G.world.children.filter(o=>o.geometry?.type==='ExtrudeGeometry'));
    if(hits.length)return hits[0].point;
  }
  const o=picker.ray.origin,d=picker.ray.direction;
  if(Math.abs(d.y)<1e-5)return null;const t=-o.y/d.y;if(t<0)return null;return {x:o.x+d.x*t,z:o.z+d.z*t};
}
function orbit(dx,dy,pan,X=PV){if(pan){pan3(dx,dy,X);dirty3(X);return;}X.th.theta-=dx*.006;X.th.phi=clamp(X.th.phi-dy*.006,.12,1.5);dirty3(X);}
function pan3(dx,dy,X=PV){const t=X.th,k=t.dist*.0016;t.tx-=(dx*Math.cos(t.theta)+dy*Math.sin(t.theta))*k;t.tz-=(-dx*Math.sin(t.theta)+dy*Math.cos(t.theta))*k;}

/* 콜시트용 보기 전용 3D: 돌리고(드래그) 확대(휠/두 손가락)만 가능 */
const CVS=[];let cvTok=0;
function disposeCV(){cvTok++;for(const X of CVS){try{if(X.ro)X.ro.disconnect();if(X.raf)cancelAnimationFrame(X.raf);if(X.G){disposeGroup(X.G.world);disposeGroup(X.G.shapes);X.G.R.dispose();if(X.G.R.forceContextLoss)X.G.R.forceContextLoss();}}catch(e){}}CVS.length=0;}
function bindOrbit(X){
  const el=X.stage,Pm=new Map();let last=null;
  const snap=()=>{if(Pm.size<2)return null;const [a,b]=[...Pm.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};};
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.zoom,.seat-menu'))return;try{el.setPointerCapture(e.pointerId);}catch(_){}Pm.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,sh:e.shiftKey});last=snap();});
  el.addEventListener('pointermove',e=>{const p=Pm.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;
    if(Pm.size===1)orbit(p.x-ox,p.y-oy,p.b===2||p.sh,X);
    else if(Pm.size===2){const c=snap();if(last){X.th.dist=clamp(X.th.dist*last.d/c.d,10,600);pan3(c.mx-last.mx,c.my-last.my,X);dirty3(X);}last=c;}});
  const up=e=>{Pm.delete(e.pointerId);last=snap();};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();X.th.dist=clamp(X.th.dist/Math.exp(-e.deltaY*.0015),10,600);dirty3(X);},{passive:false});
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
async function mountCV(){
  const tok=cvTok,els=$$('.cv3',$('#main'));if(!els.length)return;
  if(!(await ensureThree())){els.forEach(e=>{e.innerHTML='<div class="empty">3D를 불러오지 못했어요 · 인터넷 확인</div>';});return;}
  if(tok!==cvTok)return;
  for(const el of els){
    const pl=byId(S.plans,el.dataset.plan);if(!pl||!el.isConnected)continue;
    const X={mode:'3d',stage:el,gl:$('canvas',el),m3:$('.m3',el),G:null,th:{theta:.35,phi:.85,dist:190,tx:0,tz:0},buildFor:'',orbitFor:'',plan:pl,nodim:true,pins:()=>[...pinsFor(V.day,V.part,pl.id),...tmPins(pl)]};
    CVS.push(X);
    X.m3.innerHTML=X.pins().map(p=>markHTML(p,{m3:true})).join('');
    bindOrbit(X);build3D(X);
    X.ro=new ResizeObserver(()=>resize3D(X));X.ro.observe(el);
  }
}

/* ═══ 도면 추가 · 편집 ═══ */
function addPlan(){pickImage(async({data,w,h})=>{const pl={id:uid(),name:'도면 '+(S.plans.length+1),w,h,iv:now()};await putImg(pl,data);V.plan=pl.id;saveUI();add('plans',pl);render();});}
function addPlanMenu(){
  if(S.plans.some(p=>p.id==='kintex9')){addPlan();return;}
  const m=modal(`<h3>도면 추가<button class="ib" data-x>${ic('x',16)}</button></h3><div class="btns"><button class="btn" data-up>${ic('image',18)}이미지 올리기</button><button class="btn g" data-kx>KINTEX 9홀</button></div>`);
  $('[data-up]',m.box).onclick=()=>{m.close();addPlan();};
  $('[data-kx]',m.box).onclick=()=>{m.close();delete S.del['kintex9'];ensureKintex();V.plan='kintex9';saveUI();save();render();};
}
function editPlan(){
  const pl=planNow();if(!pl)return;
  const m=modal(`<h3>${esc(pl.name)}<button class="ib" data-x>${ic('x',16)}</button></h3><input class="in" value="${esc(pl.name)}" data-n>
    <div class="btns">${pl.src?'':`<button class="btn g" data-img>${ic('image',18)}교체</button>`}${V.day>1?`<button class="btn g" data-cp>${ic('copy',18)}${V.day-1}일 → ${V.day}일</button>`:''}<button class="btn d" data-del>${ic('trash',18)}</button></div><div class="btns"><button class="btn" data-ok>${ic('check',18)}저장</button></div>`);
  $('[data-ok]',m.box).onclick=()=>{pl.name=$('[data-n]',m.box).value.trim()||pl.name;touch(pl);save();m.close();render();};
  $('[data-del]',m.box).onclick=()=>{m.close();remove('plans',pl.id);V.plan=null;render();};
  const im=$('[data-img]',m.box);if(im)im.onclick=()=>{m.close();pickImage(async({data,w,h})=>{pl.w=w;pl.h=h;pl.iv=now();await putImg(pl,data);touch(pl);save();render();});};
  const cp=$('[data-cp]',m.box);
  if(cp)cp.onclick=()=>{
    for(const x of S.pins.filter(x=>x.plan===pl.id&&x.day===V.day))S.del[x.id]=now();
    S.pins=S.pins.filter(x=>!(x.plan===pl.id&&x.day===V.day));
    const prev=S.cams.filter(c=>c.day===V.day-1),cur=S.cams.filter(c=>c.day===V.day);
    for(const x of S.pins.filter(x=>x.plan===pl.id&&x.day===V.day-1).map(x=>({...x}))){
      if(x.kind==='cam'){const src=byId(prev,x.ref),tgt=src&&cur.find(c=>c.no===src.no&&(c.part||'')===(src.part||''));if(!tgt)continue;x.ref=tgt.id;}
      else if(x.kind==='crew'&&!working(V.day).some(c=>c.id===x.ref))continue;
      x.id=uid();x.day=V.day;touch(x);S.pins.push(x);
    }
    m.close();V.sel=null;save();render();
  };
}

/* ═══ 텍스트 내보내기 ═══ */
const zone=p=>(p.y<.34?'상단':p.y<.67?'중단':'하단')+'-'+(p.x<.34?'좌':p.x<.67?'중앙':'우');
function textOf(tab){
  const n=V.day,L=[],head=t=>{L.push(`${S.proj.title} · ${S.proj.sub} — ${t}`);};
  if(tab==='desk'){const {cue,next,day}=liveInfo();head('감독 데스크 · DAY '+n);L.push('현재 큐 · '+(cue?.title||'시작 대기'),'다음 큐 · '+(next?.title||'없음'),...recentDeskCalls(day).map(l=>l.time+' '+l.type+' '+l.text));
    if(S.proj.comments?.length){L.push('','[현장 코멘트]');for(const c of S.proj.comments)L.push(...[c.topic,c.text,c.response&&'대응 아이디어 · '+c.response,''].filter(x=>x!=null));}}
  if(tab==='call'){const d=dayRec(n);head(`CALL SHEET  DAY ${n}/3${V.part?' '+V.part:''}  ${dateStr(n)}`);
    {const wk=working(n),ab=S.crew.filter(c=>!wk.includes(c));L.push(`장소: ${esc(S.proj.venue||VENUE)}`);L.push(`총원 ${S.crew.length} · 현재원 ${wk.length} · 불참 ${ab.length}${ab.length?' ('+ab.map(c=>c.name||'이름 없음').join(', ')+')':''}`);}
    const ses=S.sched.filter(s=>s.day===n&&(!V.part||partOfTime(s.start)===V.part)).sort(byStart);if(ses.length){L.push('','[일정]');for(const s of ses){const t=byId(S.teams,s.team);L.push(`${s.start||'--:--'}${s.end?'~'+s.end:''}  [${s.kind}] ${s.title}${t?' <'+(t.name||'팀')+'>':''}${s.place?' @'+s.place:''}${s.who?' / '+s.who:''}${s.note?' ('+s.note+')':''}`);if(t)L.push('    '+teamMem(t.id).map(m=>`${m.part?m.part+' ':''}${m.name}`).join(' · '));}}
    L.push('','[카메라]');for(const c of camsFor(n,V.part))L.push(`  CAM ${c.no}${c.part&&!V.part?' ('+c.part+')':''}  ${(opOf(c)||{}).name||'담당 미정'}  ${rigTxt(c)}${gearNames(c).length?'  ['+gearNames(c).join(', ')+']':''}${c.shot?'  '+c.shot:''}${c.note?' ('+c.note+')':''}`);
    for(const pl of S.plans){const ps=pinsFor(n,V.part,pl.id);if(!ps.length)continue;L.push('',`[카메라 플랏 · ${pl.name}] (${pl.real?'미터 기준':'도면 화면 기준'})`);if(pl.real)L.push(`  기준: 도면 좌상단 0m · 가로 ${pl.real.w}m × 세로 ${pl.real.h}m · 높이 ${pl.real.H}m`);for(const p of ps){if(p.kind==='cam'){const c=byId(S.cams,p.ref);if(c)L.push(`  CAM ${c.no} ${rigTxt(c)}${c.shot?' · '+c.shot:''}  ${opOf(c)?opOf(c).name:'담당 미정'}${gearNames(c).length?'  ['+gearNames(c).join(', ')+']':''}  ${where(p)}`);}else if(p.kind==='area')L.push(`  [구역] ${p.name||'구역'} ${p.w||10}×${p.d||10}m 높이 ${p.h==null?3:p.h}m  ${where(p)}`);else{const c=crewOf(p.ref);if(c)L.push(`  ${c.name}  ${where(p)}`);}}}
    if(d.notes)L.push('','[공지]',d.notes);}
  if(tab==='sched'){head(`RUN OF SHOW  DAY ${n}/3${V.part?' '+V.part:''}  ${dateStr(n)}`);for(const s of S.sched.filter(s=>s.day===n&&(!V.part||partOfTime(s.start)===V.part)).sort(byStart))L.push([s.start,s.end,s.kind,s.title,s.place,s.who,s.note].join('\t'));}
  if(tab==='crew'){head('CREW LIST');L.push(['#','이름','번호','장비',DAYN.map(dayLabel).join(' '),'비고'].join('\t'));S.crew.forEach((c,i)=>L.push([i+1,c.name,c.phone,c.wear,DAYN.map(n=>(c.days||[]).includes(n)?'O':'-').join(' '),c.note].join('\t')));}
  if(tab==='teams'){head('TEAMS');for(const t of S.teams){L.push('',`[${t.name||'팀'}]`);for(const m of teamMem(t.id))L.push([MCOL[m.col]?MCOL[m.col][0]:'',m.part,m.name].join('\t'));}}
  if(tab==='gear'){head('EQUIPMENT LIST');for(const cat of [...new Set([...CATS,...S.gear.map(g=>g.cat)])]){const l=S.gear.filter(g=>g.cat===cat);if(!l.length)continue;L.push(`[${cat}]`);for(const g of l)L.push([g.name,'×'+(g.qty==null?1:g.qty),STAT[g.status||'ok'],(ownerOf(g)||{}).name||'',g.note].join('\t'));}}
  if(tab==='cams'){head(`CAMERA LIST  DAY ${n}/3${V.part?' '+V.part:''}`);for(const c of camsFor(n,V.part))L.push([`CAM ${c.no}`,c.part||'공통',(opOf(c)||{}).name||'',rigTxt(c),gearNames(c).join(' + '),c.shot,c.note].join('\t'));}
  if(tab==='plot'){head(`CAMERA PLOT  DAY ${n}/3${V.part?' '+V.part:''} (도면 화면 기준)`);for(const p of pinsNow()){if(p.kind==='cam'){const c=byId(S.cams,p.ref);if(c)L.push(`CAM ${c.no}\t${rigTxt(c)}\t${(opOf(c)||{}).name||''}\t${gearNames(c).join(' + ')}\t${where(p)}`);}else if(p.kind==='area')L.push(`구역\t${p.name||'구역'}\t${p.w||10}×${p.d||10}m\t높이 ${p.h==null?3:p.h}m\t${where(p)}`);else{const c=crewOf(p.ref);if(c)L.push(`${c.name}\t${where(p)}`);}}}
  return L.join('\n');
}

/* ═══ 설정 · 예시 ═══ */
function settings(){
  const hasDemo=S.crew.some(c=>String(c.id).startsWith('demo-'));
  const m=modal(`<h3>현장 설정<button class="ib" data-x>${ic('x',16)}</button></h3>
    <label class="fld"><span>프로젝트</span><input class="in" value="${esc(S.proj.title)}" data-t></label>
    <label class="fld"><span>부제</span><input class="in" value="${esc(S.proj.sub)}" data-s></label>
    <label class="fld"><span>행사장</span><input class="in" data-venue value="${esc(S.proj.venue||VENUE)}"></label><label class="fld"><span>DAY 1 날짜</span><input class="in" type="date" value="${esc(S.proj.date1||'')}" data-d></label>
    <div class="btns"><button class="btn g" data-ex>${ic('dl',18)}백업</button><button class="btn g" data-im>${ic('ul',18)}복원</button><button class="btn g" data-sync>${ic('rot',18)}동기화</button></div>
    <div class="btns"><button class="btn g" data-demo>${ic('wand',18)}예시 불러오기</button>${hasDemo?`<button class="btn d" data-undemo>${ic('trash',18)}예시 삭제</button>`:''}</div>
    <div class="btns"><button class="btn" data-ok>${ic('check',18)}저장</button></div>`);
  $('[data-ok]',m.box).onclick=()=>{S.proj.venue=$('[data-venue]',m.box).value.trim()||VENUE;S.proj.title=$('[data-t]',m.box).value.trim()||'ISAIAH 61';S.proj.sub=$('[data-s]',m.box).value.trim();S.proj.date1=$('[data-d]',m.box).value;S.proj.u=now();const t=todayN();if(t)V.day=t;m.close();save();render();};
  $('[data-ex]',m.box).onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='isaiah61-backup.json';a.click();};
  $('[data-im]',m.box).onclick=()=>{const f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{mergeIn(JSON.parse(await f.files[0].text()));m.close();save();render();}catch(e){console.warn(e);}};f.click();};
  $('[data-sync]',m.box).onclick=()=>{m.close();if(room)pollRoom();else pull();};
  $('[data-demo]',m.box).onclick=()=>{m.close();loadDemo();};
  const ud=$('[data-undemo]',m.box);if(ud)ud.onclick=()=>{m.close();removeDemo();};
}
async function loadDemo(){
  if(S.crew.some(c=>String(c.id).startsWith('demo-')))return;
  ensureKintex();
  const A=(col,o)=>{const it=touch({...o});S[col].push(it);return it;};
  const P=[['김도윤','무전기 · 인컴'],['한서진','무전기 · 인컴'],['서민아','무전기 · 인컴'],['이서준','FX6 · 트라이포드'],['박민재','A7S III · 트라이포드'],['최유진','RS3 Pro 짐벌'],['정하린','지미집 6m'],['한지우','FX6 · 핸드헬드 리그',[1,3]],['오세린','다나돌리 세트',[2,3]],['강태오','무전기 · 인컴'],['윤서아','무전기 · CCU'],['장도현','레코더'],['임도현','무전기 · 무선 마이크'],['송지안','노트북 · CG'],['문가온','무전기 · 인컴']];
  const crew={};
  P.forEach((p,i)=>{crew[p[0]]=A('crew',{id:'demo-c'+i,name:p[0],phone:'010-0000-'+String(1000+i),wear:p[1],days:p[2]||[1,2,3],note:''});});
  const G=[['카메라','FX6',3,'ok','이서준'],['카메라','A7S III',2,'ok','박민재'],['렌즈','24-70mm f2.8',3,'ok'],['렌즈','70-200mm f2.8',2,'ok'],['짐벌','RS3 Pro',2,'check','최유진'],['트라이포드·리그','트라이포드 (판 헤드)',4,'ok'],['트라이포드·리그','지미집 6m',1,'ok','정하린'],['트라이포드·리그','다나돌리 세트',1,'check','오세린'],
    ['모니터','17" 모니터',2,'ok','윤서아'],['스위칭','ATEM Mini Extreme',1,'ok','강태오'],['음향','무선 마이크 세트',8,'miss','임도현'],['통신','인컴 벨트팩',12,'ok','서민아'],['통신','무전기',14,'ok'],['배터리','V-마운트 배터리',16,'miss'],['케이블','SDI 50m',6,'ok'],['케이블','SDI 25m',8,'ok']];
  G.forEach((g,i)=>A('gear',{id:'demo-g'+i,cat:g[0],name:g[1],qty:g[2],status:g[3],owner:g[4]?crew[g[4]].id:'',note:''}));
  const SC=[['06:30','08:00','셋업','로드인 · 카메라/케이블 셋업','메인홀','전 부서',''],['08:00','09:30','리허설','런스루 · 카메라 블로킹','메인홀','카메라·스위칭','콜 용어 확인'],['10:00','11:30','본행사','오프닝 워십','메인홀','전 부서','와이드 → 인도자 클로즈업'],['11:30','13:00','식사','점심 · 배터리 교체','로비','',''],['13:00','14:30','본행사','말씀 1','메인홀','전 부서','70% 미디엄·클로즈'],['19:00','21:00','본행사','저녁 집회','메인홀','전 부서',''],['21:00','22:30','철수','장비 철수','메인홀','카메라·스테이지','']];
  for(const d of DAYN)SC.forEach((s,i)=>A('sched',{id:`demo-s${d}${i}`,day:d,start:s[0],end:s[1],kind:s[2],title:d===1?s[3]:s[3].replace('오프닝 워십','세션 '+d).replace('말씀 1','말씀 '+d),place:s[4],who:s[5],note:s[6]}));
  const CM=[[1,'트라이포드','후방 중앙 (FOH)','','이서준','와이드',58,73.5,0,['demo-g0','demo-g2','demo-g5']],[2,'트라이포드','무대 좌측 전방','','박민재','미디엄',75,28,305,['demo-g1','demo-g3','demo-g5']],[3,'짐벌','객석 통로','','최유진','인서트',40,65,5,['demo-g0','demo-g2','demo-g4']],[4,'지미집','무대 우측 전방','','정하린','와이드',20,26,62,['demo-g1','demo-g2','demo-g6']]];
  const ex={1:[[5,'핸드헬드','무대 앞 이동','','한지우','군중',45,30,0,['demo-g0','demo-g2']],[6,'핸드헬드','객석 통로','','박민재','군중',58,48,0,['demo-g1','demo-g2'],'저녁']],2:[[5,'다나돌리','무대 앞 레일','','오세린','클로즈업',49.5,24,0,['demo-g1','demo-g2','demo-g7']]],3:[[5,['핸드헬드','짐벌'],'무대 앞 이동','','한지우','군중',40,30,0,['demo-g0','demo-g2','demo-g4']],[6,'다나돌리','무대 앞 레일','','오세린','클로즈업',58,24,0,['demo-g1','demo-g2','demo-g7']]]};
  const K=(xm,ym)=>fromM(KINTEX,xm-49.5,ym-66);
  for(const d of DAYN){
    [...CM,...ex[d]].forEach(c=>{
      const cam=A('cams',{id:`demo-m${d}${c[0]}`,day:d,part:c[10]||'',no:c[0],rigs:[].concat(c[1]),rig:[].concat(c[1])[0],gear:c[9]||[],pos:c[2],op:crew[c[4]].id,shot:c[5],note:''}),[fx,fy]=K(c[6],c[7]);
      A('pins',{id:'demo-p'+cam.id,plan:'kintex9',day:d,part:c[10]||'',kind:'cam',ref:cam.id,x:fx,y:fy,rot:c[8]});
    });
  }
  [['강태오',60,114],['한서진',38,114],['윤서아',49.5,114],['김도윤',27,114],['임도현',49.5,106]].forEach(([nm,xm,ym],i)=>{const [fx,fy]=K(xm,ym);for(const d of DAYN)A('pins',{id:`demo-q${d}${i}`,plan:'kintex9',day:d,kind:'crew',ref:crew[nm].id,x:fx,y:fy,rot:0});});
  V.plan='kintex9';V.tab='call';V.day=1;saveUI();save();render();
}
function removeDemo(){
  const isD=it=>String(it.id).startsWith('demo-');
  for(const c of COLS){for(const it of S[c])if(isD(it)||it.plan==='demo-plan')S.del[it.id]=now();S[c]=S[c].filter(it=>!(isD(it)||it.plan==='demo-plan'));}
  if(V.plan==='demo-plan')V.plan=null;V.sel=null;save();render();
}

const isHallPlan=p=>p?.gen==='hall';
const schedulePart=s=>partOfTime(s.start||s.sortTime);
function hallView(place=''){return /무대|워십|강단/.test(place)?'platform':/객석|FOH/.test(place)?'seats':'all';}
function hallLink(place='',context='',label='3D 보기',venue=S.proj.venue||VENUE){
  const view=hallView(place,venue);
  return view?`<button type="button" class="loc-3d noprint" data-hall="${view}" data-context="${esc(context||place||venue)}" aria-label="${esc((context||place||venue)+' 3D 보기')}">${esc(label)}</button>`:'';
}
function cameraLenses(c){return (c?.gear||[]).map(id=>byId(S.gear,id)).filter(g=>g&&g.cat==='렌즈');}
function cameraOptics(c,p){return CameraOptics.initial(c?.optics,cameraLenses(c),p?.fov);}
// 각 배치의 수동 화각이 없을 때만 렌즈 또는 리그의 기본 화각을 사용한다.
function cameraFov(p){
  const angle=Number(p.fov);
  if(angle>0&&angle<180)return angle;
  const c=byId(S.cams,p.ref);
  return isHallPlan(byId(S.plans,p.plan))||c?.optics?CameraOptics.angles(cameraOptics(c,p)).horizontal:(RIGF[rig0(c)]??40);
}
function lensCheckButton(){
  return planNow()?'<button type="button" class="loc-3d noprint" data-hall="lenses">렌즈별 화각 · FX3 노출</button>':'';
}
function cameraLink(c,label='화각 미리보기'){
  return `<button type="button" class="loc-3d noprint" data-hall="cameras" data-camera="${esc(c.id)}" data-context="${esc(camName(c)+(c.pos?' · '+c.pos:''))}" aria-label="${esc(camName(c)+' '+label)}">${esc(label)}</button>`;
}
function locationField(input,place,context,venueOnly=false){
  const link=hallLink(place,context,'3D 보기',venueOnly?'':S.proj.venue);
  return `<div class="location-field" data-location-field="${venueOnly?'venue':'area'}" data-location-context="${esc(context||'')}">${input}<span>${link}</span></div>`;
}
function updateLocationField(input){
  const wrap=input.closest('[data-location-field]');
  if(wrap)wrap.lastElementChild.innerHTML=hallLink(input.value,wrap.dataset.locationContext,'3D 보기',wrap.dataset.locationField==='venue'?'':S.proj.venue);
}
function assignedLocations(cams){
  return cams.map(c=>cameraLink(c,camName(c)+' · 3D')).filter(Boolean).join(' ');
}
const leadersOf=s=>(s.leaders||[]).map(id=>byId(S.tmem,id)).filter(Boolean);
const leaderNames=s=>leadersOf(s).map(m=>m.name||m.part+' 담당 미정').join(' · ');
function hallData(requestedCamera=''){
 const pl=previewPlan(requestedCamera),performers=tmPins(pl),song=byId(S.songs,dayRec(V.day).song);
 const members=performers.map(({m,x,y})=>({...m,x,y}));
 const cameras=pl?pinsFor(V.day,V.part,pl.id).filter(p=>p.kind==='cam').map(p=>{const c=byId(S.cams,p.ref);return {...p,no:c.no,pos:c.pos,operator:opOf(c)?.name||'',optics:cameraOptics(c,p),exposure:c.exposure,lenses:cameraLenses(c),height:p.cameraView?.height??RIGH[rig0(c)]??1.6,tilt:p.cameraView?.tilt};}):[];
 return {members,performers,cameras,pl,requestedCamera,viewer,active:song&&song.segment===dayRec(V.day).cue?song.leaders:[],saveCamera:viewer?null:saveCameraPreview};
}
function saveCameraPreview(pinId,settings){
 const c=byId(S.cams,settings.ref);let p=byId(S.pins,pinId);
 if(viewer||!c||!p||p.ref!==c.id)return false;
 const previous=cameraOptics(c,p),optics={...CameraOptics.normalize(settings),lensId:settings.lensId||''};
 p=ownPin(p);if(V.sel===pinId)V.sel=p.id;
 if(previous.focal!==optics.focal||previous.sensorWidth!==optics.sensorWidth||previous.lensId!==optics.lensId)delete p.fov;
 p.rot=settings.rot;p.cameraView={height:settings.height,tilt:settings.tilt};touch(p);
 c.optics=optics;c.exposure=FX3.normalize(settings.exposure);touch(c);
 finish('촬영 프리뷰',`CAM ${c.no} · ${c.optics.focal}mm 설정`);
 return {id:p.id};
}

function previewPlan(cameraId){
  const p=S.pins.find(p=>p.day===V.day&&p.kind==='cam'&&p.ref===cameraId&&inPart(p.part,V.part));
  return byId(S.plans,p?.plan)||planNow();
}
function openVenue(link){
  const details=hallData(link.dataset.camera||'');if(!details.pl){toast('플랏에서 도면을 추가하세요.');return;}
  const pl=details.pl;
  details.coords=p=>{const [x,z]=toM(pl,p.x,p.y);return {x,z};};
  details.elevation=(x,z)=>floorAt(pinsFor(V.day,V.part,pl.id),pl,x,z).h;
  const f=isHallPlan(pl)?hallSeating.fraction(pl,367,170):[.5,.2];
  const [x,z]=toM(pl,...f);details.target={x,z,y:details.elevation(x,z)+1.3};
  // 미배치 카메라와 렌즈 비교용 시점은 공유 플랏에 핀을 만들지 않는다.
  const unplaced=link.dataset.camera&&!details.cameras.some(c=>c.ref===link.dataset.camera);
  if(!details.cameras.length||unplaced||link.dataset.hall==='lenses'){
    const c=unplaced?byId(S.cams,link.dataset.camera):null;
    const hall=isHallPlan(pl),[fx,fy]=hall?hallSeating.fraction(pl,307,523):[.45,.75];
    const [px,pz]=toM(pl,fx,fy),height=1.6,aim=CameraOptics.aim({x:px,z:pz,y:details.elevation(px,pz)+height},details.target);
    const lenses=S.gear.filter(g=>g.cat==='렌즈');
    const ref='@lens-check';
    details.cameras.unshift({ref,x:fx,y:fy,height,...aim,lenses,exposure:c?.exposure,optics:CameraOptics.initial(c?.optics,c?cameraLenses(c):lenses.slice(0,1)),
      temporary:true,label:c?camName(c)+' · 가상 시점':'가상 시점',pos:hall?'좌측 FOH 기준 · 무대 중앙 방향':'도면 뒤쪽 기준 · 무대 방향'});
    details.requestedCamera=ref;
  }
  details.pins=[...pinsFor(V.day,V.part,pl.id).filter(p=>p.kind!=='cam'),...details.performers];
  details.makeReference=()=>{
    const figure=member3D({x:f[0],y:f[1],m:{col:4}},pl,details.pins,1);
    const bounds=new THREE.Box3().setFromObject(figure);
    figure.scale.setScalar(1.7/(bounds.max.y-bounds.min.y));
    return figure;
  };
  details.build=build3D;details.dispose=disposeGroup;details.redraw=dirty3;details.resize=resize3D;details.bind=bindOrbit;
  VenueView.open(ensureThree,link.dataset.hall||'all',link.dataset.context||'',details);
}
function sourcePanel(){
  const links=S.sources||[];
  return `<details class="source-panel"><summary>행사 자료 · ${links.length}개</summary><div class="source-links">${links.map(l=>`<a href="${esc(safeURL(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.name)}</a>${viewer?'':`<button class="chip" data-del="sources" data-id="${l.id}">삭제</button>`}`).join('')}${viewer?'':'<button class="chip" data-new-source>자료 링크 추가</button>'}</div></details>`;
}
const safeURL=v=>{try{const u=new URL(v);return u.protocol==='https:'?u.href:'';}catch{return '';}};
function cueSignals(c){
 const fields=[['LED',c.led],['SOUND',c.sound],['LIGHT',c.light],['CAM',c.camera]];
 return `<div class="cue-signals">${fields.filter(([,v])=>v).map(([k,v])=>`<span><small>${k}</small>${esc(v)}</span>`).join('')}</div>`;
}
function programView(all){
 const rows=all.filter(s=>!V.part||schedulePart(s)===V.part),current=dayRec(V.day).cue;
 return `<div class="program-head"><h2>전체 진행</h2><span>현장 진행 순서</span></div><div class="program-list">${rows.map((s,i)=>`<article class="program-row ${s.id===current?'current':''}"><div class="program-time"><b>${esc(s.start||'순서 진행')}</b><small>${s.end?'– '+esc(s.end):s.rt?esc(s.rt)+'분':s.timeGroup?esc(s.timeGroup):''}</small></div><div class="program-content"><div class="program-title"><h3>${esc(s.title)}</h3>${viewer?'':`<button class="chip" data-cue-current="${s.id}" aria-pressed="${s.id===current}" aria-label="${esc(s.title)} ${s.id===current?'현재 큐 취소':'현재 큐로 지정'}">${s.id===current?'진행 중 · 취소':'현재 큐'}</button>`}</div><p>${esc(s.who||'')}${s.who&&s.note?' · ':''}${esc(s.note||'')}</p>${cueSignals(s)}${(S.songs||[]).some(x=>x.segment===s.id)?`<div class="program-songs">${S.songs.filter(x=>x.segment===s.id).sort((a,b)=>a.order-b.order).map(x=>`<button data-song-view="${x.id}">${esc(x.title)}<small>${esc(leaderNames(x))}</small></button>`).join('')}</div>`:''}<div class="program-place">${esc(s.place)} ${s.place?hallLink(s.place,s.title):''}</div>${viewer?'':`<details class="signal-edit"><summary>진행 지시 수정</summary><div>${[['rt','분량(분)'],['led','LED'],['sound','음향'],['light','조명'],['camera','녹화']].map(([k,label])=>`<label>${label}${inp('sched',s,k)}</label>`).join('')}</div></details>`}</div></article>`).join('')}</div>`;
}
function songList(editable=true){
 const groups=rowsToday().map(s=>[s.id,s.title]),day=dayRec(V.day);
 return `<section class="song-list"><h2>송리스트</h2>${editable&&!viewer?'<button class="chip" data-new-song>곡 추가</button>':''}${groups.filter(([id])=>S.songs.some(s=>s.segment===id)).map(([id,label])=>{const songs=S.songs.filter(s=>s.segment===id).sort((a,b)=>a.order-b.order);return `<details ${day.cue===id?'open':''}><summary>${label} <span>${songs.length}곡</span></summary>${songs.map(s=>`<div class="song-row ${day.song===s.id?'current':''}"><b class="song-number">${String(s.order).padStart(2,'0')}</b><button class="song-title" data-song-view="${s.id}"><strong>${esc(s.title)}</strong><small>${esc(leaderNames(s))}</small></button><span class="key-tag">${esc(s.key||'키 미정')}</span>${editable&&!viewer?`<button class="chip" data-song-current="${s.id}" aria-label="${esc(s.title)} 현재 곡으로 지정">${day.song===s.id?'현재 곡':'곡 지정'}</button>`:''}</div>`).join('')}</details>`;}).join('')}</section>`;
}
function performancePanel(cue){

 const day=dayRec(V.day),selected=byId(S.songs,day.song),song=selected&&selected.segment===cue?.id?selected:null;
 const list=S.songs.filter(x=>x.segment===cue?.id).sort((a,b)=>a.order-b.order),next=song?list[list.indexOf(song)+1]:list[0];
 return `<section class="performance-panel"><div><small>${song?'현재 곡':'곡별 촬영 준비'}</small><h2>${esc(song?.title||cue?.title||'송리스트 · 인도자 · 배치')}</h2><p>${song?esc(leaderNames(song))+' <span class="key-tag">'+esc(song.key||'키 미정')+'</span>':list.length?list.length+'곡 · 세부 시작 시각 미정':S.songs.filter(s=>rowsToday().some(c=>c.id===s.segment)).length+'곡'}</p>${song?`<p class="song-form">${esc(song.form)}</p>`:''}</div><div class="performance-actions">${song?`<button class="ctl" data-song-view="${song.id}">곡 상세 ↗</button>`:''}${next&&!viewer?`<button class="ctl" data-song-current="${next.id}">${song?'다음 곡':'첫 곡 지정'} · ${esc(next.title)} →</button>`:''}${hallLink('중앙 플로어',song?leaderNames(song):'찬양팀 배치','인원 배치 3D ↗')}<button class="ctl" data-source-view>전체 큐시트 ↗</button></div></section>`;
}
function songDialog(id){
 const song=byId(S.songs,id);if(!song)return;
 const refs=safeURL(song.media)?`<a href="${esc(safeURL(song.media))}" target="_blank" rel="noopener noreferrer">참고 음원 ↗</a>`:'';
 const head=`<p>${esc(leaderNames(song))} · ${esc(byId(S.sched,song.segment)?.title||'')}</p>${hallLink('중앙 플로어',leaderNames(song),'인도자 배치 3D 보기')}${refs}`;
 if(viewer){modal(`<h3>${esc(song.title)}<button class="ib" data-x aria-label="닫기">×</button></h3>${head}<p>키 · ${esc(song.key||'미정')}</p><p class="song-form">${esc(song.form||'송폼 미정')}</p>`);return;}
 showForm(song.title,head+field('곡명','title',song.title)+field('키','key',song.key,'text',false)+field('참고 음원 주소','media',song.media,'url',false)+`<label class="fld"><span>인도자 (여러 명 선택 가능)</span><select class="in" name="leaders" multiple size="4">${S.tmem.map(m=>`<option value="${m.id}" ${(song.leaders||[]).includes(m.id)?'selected':''}>${esc(m.name||m.part+' 담당 미정')}</option>`).join('')}</select></label><label class="fld"><span>송폼 · 현장 메모</span><textarea class="in" rows="4" name="form">${esc(song.form)}</textarea></label>`,f=>{song.title=f.get('title').trim();song.key=f.get('key').trim();song.media=safeURL(f.get('media'));song.leaders=f.getAll('leaders');song.form=f.get('form');touch(song);finish('곡 수정',song.title);});
}

const cmd=(id,label,cls='')=>`<button type="button" class="ctl ${cls}" data-act="${id}">${label}</button>`;
const camName=c=>c?'CAM '+String(c.no).padStart(2,'0'):'미지정';
const safeNumber=n=>Number.isFinite(Number(n))?Number(n):0;
const rowsToday=()=>S.sched.filter(s=>s.day===V.day).sort(byStart);
// Older rooms can contain switching events in their activity history.
const recentDeskCalls=day=>(day.calls||[]).filter(l=>l.type!=='대기 지정'&&l.type!=='카메라 전환').slice(-5);
function liveInfo(){
 const day=dayRec(V.day), rows=rowsToday(),cue=byId(rows,day.cue),next=rows[cue?rows.indexOf(cue)+1:0];
 const cams=camsFor(V.day,cue?schedulePart(cue):'');
 return {day,rows,cue,next,cams};
}
function panel(title,act=''){return `<div class="ph"><h2>${title}</h2><div class="actions">${act}</div></div>`;}
function floorDiagram(cams,day){
 const pl=planNow();if(!pl)return '<div class="empty">플랏에서 도면을 등록하세요.</div>';
 const ratio=pl.w/pl.h,W=800,H=440;
 const scale=Math.min(W/pl.w,H/pl.h),pw=pl.w*scale,ph=pl.h*scale,ox=(W-pw)/2,oy=(H-ph)/2;
 const xy=p=>[ox+safeNumber(p.x)*pw,oy+safeNumber(p.y)*ph];
 const cue=byId(S.sched,day.cue),pins=pinsFor(V.day,cue?schedulePart(cue):'',pl.id);
 const custom=imgOf(pl);
 const areas=pins.filter(p=>p.kind==='area');
 const shapes=areas.filter(p=>!isHallPlan(pl)||p.id!=='stage1').map(p=>{const [x,y]=xy(p),[wm,hm]=mPerFrac(pl),w=(p.w||10)/wm*pw,h=(p.d||5)/hm*ph;return `<g transform="translate(${x} ${y}) rotate(${safeNumber(p.rot)})"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="#181818" stroke="#fff" stroke-width="1.5"/><path d="M${-w/2} ${h/2-4}h${w}" stroke="#fff"/><text class="area-text" y="5" text-anchor="middle">${esc(p.name||'구역')}</text></g>`;}).join('');
 const team=stageTeam(pl);
 const members=team?teamMem(team.id).filter(m=>m.at?.[pl.id]).map(m=>{
   const [x,y]=xy(m.at[pl.id]),label=esc([m.part,m.name].filter(Boolean).join(' · '));
   return `<circle class="stage-member" cx="${x}" cy="${y}" r="2.6" fill="${mcol(m)}" stroke="#262729" stroke-width=".9" role="img" aria-label="${label}"><title>${label}</title></circle>`;
 }).join(''):'';
 const markers=pins.filter(p=>p.kind==='cam'&&cams.some(c=>c.id===p.ref)).map(p=>{
   const c=byId(cams,p.ref),[x,y]=xy(p);
   const length=clamp((p.rng??.22)*pw,14,400),side=length*Math.tan(cameraFov(p)*Math.PI/360);
   return `<g transform="translate(${x} ${y})"><g transform="rotate(${safeNumber(p.rot)})"><path d="M0 0 L${-side} ${-length} Q0 ${-length*1.13} ${side} ${-length}Z" fill="none" stroke="#fff" stroke-width="1.5"/></g><rect x="-23" y="-12" width="46" height="24" rx="4" fill="#181818" stroke="#fff"/><text fill="#fff" text-anchor="middle" y="4" class="marker">C${String(c.no).padStart(2,'0')}</text></g>`;}).join('');
 return `<svg class="floor" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(pl.name)} 카메라 배치도"><defs><pattern id="draftGrid" patternUnits="userSpaceOnUse" width="24" height="24"><path d="M0 3V0h3" fill="none" stroke="#fff" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="#000"/><rect x="${ox}" y="${oy}" width="${pw}" height="${ph}" fill="url(#draftGrid)" stroke="#fff"/>${custom?`<image x="${ox}" y="${oy}" width="${pw}" height="${ph}" href="${esc(custom)}"/>`:''}${shapes}${markers}${members}</svg>`;
}
function setupEventArt(){
  const video=$('#event-art video'), toggle=$('[data-film-toggle]'), expand=$('[data-film-expand]');
  function playbackLabel(){
    const label=video.paused?'배경 재생':'배경 일시정지';
    toggle.setAttribute('aria-label',label);toggle.title=label;
    toggle.classList.toggle('playing',!video.paused);
  }
  function cinema(on){
    document.body.classList.toggle('art-cinema',on);
    const label=on?'전체 화면 닫기':'배경 전체 화면';
    expand.setAttribute('aria-label',label);expand.title=label;
    expand.setAttribute('aria-pressed',String(on));
  }
  const play=()=>video.play().catch(playbackLabel);
  video.addEventListener('play',playbackLabel);video.addEventListener('pause',playbackLabel);
  toggle.onclick=()=>video.paused?play():video.pause();
  expand.onclick=()=>{
    if(document.body.classList.contains('art-cinema')){
      cinema(false);
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    }else{
      cinema(true);
      // The page-sized view also works in browsers without document fullscreen.
      document.documentElement.requestFullscreen?.()?.catch(()=>{});
    }
  };
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)cinema(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('art-cinema'))cinema(false);});
  playbackLabel();cinema(false);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play();
}
function deskComments(){
 const rows=S.proj.comments||[];
 const items=rows.map(c=>`<article class="desk-comment" data-comment-id="${esc(c.id)}">
   <div>${c.topic?`<h3>${esc(c.topic)}</h3>`:''}<p>${esc(c.text)}</p>
   ${c.response?`<div class="comment-response"><strong>대응 아이디어</strong><p>${esc(c.response)}</p></div>`:''}</div>
   ${viewer?'':`<div class="comment-actions noprint"><button class="chip" data-edit-comment="${esc(c.id)}">수정</button><button class="chip" data-del="comments" data-id="${esc(c.id)}" aria-label="코멘트 삭제">삭제</button></div>`}
 </article>`).join('');
 return `<section id="desk-comments" class="detail-list desk-comments" tabindex="-1" aria-label="현장 코멘트">${panel('현장 코멘트',viewer?'':cmd('new-comment','＋ 코멘트 작성'))}
 ${items||'<p class="quiet">아직 등록된 코멘트가 없습니다.</p>'}</section>`;
}
function editDeskComment(comment){
 const original={...comment};
 const m=showForm(comment?'현장 코멘트 수정':'현장 코멘트 작성',
  field('구간 또는 주제 (선택)','topic',original.topic,'text',false)+
  `<label class="fld"><span>코멘트</span><textarea class="in" name="text" required rows="4">${esc(original.text)}</textarea></label>
   <label class="fld"><span>대응 아이디어 (선택)</span><textarea class="in" name="response" rows="3">${esc(original.response)}</textarea></label>`,f=>{
   if(viewer)throw Error('편집 권한이 필요합니다.');
   const values=Object.fromEntries(['topic','text','response'].map(k=>[k,f.get(k).trim()]));
   if(!values.text)throw Error('코멘트를 입력하세요.');
   const rows=(S.proj.comments ||= []);
   if(comment){
     const current=byId(rows,original.id);if(!current)throw Error('팀에서 이 코멘트를 삭제했습니다.');
     for(const key of Object.keys(values))if(values[key]!==(original[key]??''))current[key]=values[key];
     touch(current);
   }else rows.unshift(touch({id:crypto.randomUUID(),...values}));
   touch(S.proj);save();render();
  });
 m.box.querySelector('[name="text"]').focus();
}
function renderDesk(main){
 const {day,cue,next,cams}=liveInfo();
 const button=(action,label,style='')=>viewer?'':cmd(action,label,style);
 const log=recentDeskCalls(day).reverse();
 const meter=(label,value)=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`;

 if(!$('.desk-overview',main)){
   main.innerHTML=`<div class="workspace"><section class="field event-field" aria-label="촬영 감독 데스크">
     <div class="desk-overview"><div class="scene-head"></div><aside class="locator"></aside><dl class="telemetry"></dl></div>
   </section><div data-desk-details></div></div>`;
 }
 $('.scene-head',main).innerHTML=`<h1>${esc(S.proj.title)}</h1><p>${esc(S.proj.venue||VENUE)}</p><p class="event-date">${esc(dateStr(V.day))}</p>`;
 $('.locator',main).innerHTML=`<button class="hall-entry" data-hall="all"><span>${esc(planNow()?.name||'행사장')}</span><strong>공간 3D 보기 ↗</strong></button>${lensCheckButton()}<button type="button" class="loc-3d noprint" data-jump-comments>현장 코멘트</button><details class="hall-floor" ${V.floorOpen?'open':''}><summary>카메라 배치도</summary>${floorDiagram(cams,day)}${button('plot','배치 편집 ↗','map-open')}</details>`;
 $('.telemetry',main).innerHTML=`<div><dt>현장 시각</dt><dd id="clk">${clockText()}</dd></div>${meter('다음 큐',next?.title||'없음')}${meter('다음 큐 시작',next?.start||'—')}`;
 $('[data-desk-details]',main).innerHTML=`${performancePanel(cue)}<div class="field-details">${deskComments()}<section class="detail-list">${panel('카메라 배정',button('camera','배정 수정 ↗'))}<div class="opslist">${cams.map(c=>`<div class="oprow"><b class="camnum">C${String(c.no).padStart(2,'0')}</b><div><strong>${esc(c.shot||'샷 미지정')}</strong><small>${esc(c.pos||rigTxt(c))} · ${esc(opOf(c)?.name||'담당 미정')}</small></div>${cameraLink(c)}</div>`).join('')||'<p class="quiet">카메라 탭에서 등록하세요.</p>'}</div></section>
 <section class="detail-list">${panel('현장 지시',button('note','＋ 지시 등록'))}${day.notes?`<p class="notice"><b>공지</b> ${esc(day.notes)}</p>`:''}${log.map(l=>`<div class="logrow"><time>${esc(l.time)}</time><b>${esc(l.type)}</b><span>${esc(l.text)}</span></div>`).join('')||'<p class="quiet">등록한 지시와 큐 전환 기록이 여기에 표시됩니다.</p>'}</section></div>`;
}
function record(type,text){
 const day=dayRec(V.day);day.calls=[...(day.calls||[]),{id:uid(),time:clockText(),type,text}].slice(-120);touch(day);
}
function finish(type,text){record(type,text);save();render();}
function showForm(title,fields,submit,label='저장'){
 const m=modal(`<form><h3>${esc(title)}<button type="button" class="ib" data-x aria-label="닫기">×</button></h3>${fields}<p class="formerr" role="alert"></p><div class="btns"><button class="btn" type="submit">${esc(label)}</button></div></form>`);
 const form=$('form',m.box);form.onsubmit=async e=>{e.preventDefault();const b=$('[type=submit]',form);b.disabled=true;try{await submit(new FormData(form));m.close();}catch(err){$('.formerr',form).textContent=err.message||'다시 시도해주세요.';}finally{b.disabled=false;}};
 return m;
}
const field=(label,name,value='',type='text',required=true)=>`<label class="fld"><span>${label}</span><input class="in" type="${type}" name="${name}" value="${esc(value)}" ${required?'required':''} maxlength="200"></label>`;
const options=(rows,id,label)=>rows.map(r=>`<option value="${esc(r.id)}" ${r.id===id?'selected':''}>${esc(label(r))}</option>`).join('');
function shiftSchedule(){
 const {rows,cue,next}=liveInfo();if(!rows.length){V.tab='sched';render();return;}
 const first=next||cue||rows[0];
 showForm('런다운 시간 조정',`<label class="fld"><span>이 큐부터 이후 일정을 함께 이동</span><select name="id" class="in">${options(rows,first.id,r=>r.start+' '+r.title)}</select></label><label class="fld"><span>이동할 분 (지연 +, 당김 −)</span><input class="in" name="minutes" type="number" required min="-240" max="240" value="5"></label>`,f=>{
 const shift=Number(f.get('minutes')),changed=rows.slice(rows.findIndex(r=>r.id===f.get('id'))),updates=[];
 for(const r of changed){const item={};for(const k of ['start','end','sortTime']){if(!r[k])continue;const [h,m]=r[k].split(':').map(Number),t=h*60+m+shift;if(t<0||t>=1440)throw Error('날짜를 넘기는 일정은 일정 탭에서 개별 수정하세요.');item[k]=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}updates.push(item);}
 changed.forEach((r,i)=>touch(Object.assign(r,updates[i])));finish('시간 조정',changed[0].title+'부터 '+changed.length+'개 큐 · '+(shift>0?'+':'')+shift+'분');
 });
}
function quickCue(){
 const {rows,cue}=liveInfo();
 if(!rows.length){V.tab='sched';render();return;}
 const first=cue||rows[0];
 const m=showForm('진행 큐 수정',`<label class="fld"><span>수정할 큐</span><select class="in" name="id">${options(rows,first.id,r=>(r.start||'')+' '+r.title)}</select></label>`+field('큐 이름','title',first.title)+locationField(field('장소','place',first.place,'text',false),first.place,first.title)+field('시작','start',first.start,'time',false)+field('종료','end',first.end,'time',false)+field('촬영 지시','note',first.note,'text',false)+'<label class="checkbox"><input type="checkbox" name="current"> 이 큐를 현재 큐로 지정</label>',f=>{
 if(f.get('end')&&f.get('start')&&f.get('end')<f.get('start'))throw Error('종료 시간을 시작 이후로 지정하세요.');
 const s=byId(S.sched,f.get('id'));Object.assign(s,{title:f.get('title').trim(),place:f.get('place').trim(),start:f.get('start'),end:f.get('end'),note:f.get('note')});touch(s);
 if(f.has('current'))dayRec(V.day).cue=s.id;finish('큐 수정',s.title);
 });const form=$('form',m.box);form.elements.id.onchange=e=>{const s=byId(rows,e.target.value);for(const k of ['start','end','title','note','place'])form.elements[k].value=s[k]||'';form.elements.place.closest('[data-location-field]').dataset.locationContext=s.title;updateLocationField(form.elements.place);};
}
function quickCamera(){
 const {cams}=liveInfo();if(!cams.length){V.tab='cams';render();return;}
 const first=cams[0],m=showForm('카메라 배정 수정',`<label class="fld"><span>카메라</span><select class="in" name="id">${options(cams,first.id,camName)}</select></label><label class="fld"><span>오퍼레이터</span><select class="in" name="op"><option value="">담당 미정</option>${options(working(V.day),first.op,c=>c.name)}</select></label>`+locationField(field('촬영 위치','pos',first.pos,'text',false),first.pos,camName(first))+field('샷 지시','shot',first.shot,'text',false),f=>{const c=byId(S.cams,f.get('id'));Object.assign(c,{pos:f.get('pos'),op:f.get('op'),shot:f.get('shot')});touch(c);finish('배정 수정',camName(c)+' · '+(c.shot||c.pos||'배정 변경'));});
 const form=$('form',m.box);form.elements.id.onchange=e=>{const c=byId(cams,e.target.value);for(const k of ['op','pos','shot'])form.elements[k].value=c[k]||'';form.elements.pos.closest('[data-location-field]').dataset.locationContext=camName(c);updateLocationField(form.elements.pos);};
}
function deskAction(a){
 if(viewer)return;const {day,next}=liveInfo();
 if(a==='advance'&&next){day.cue=next.id;finish('큐 진행',next.title);}
 if(a==='delay')shiftSchedule();if(a==='cue')quickCue();if(a==='camera')quickCamera();if(a==='plot'){V.tab='plot';render();}
 if(a==='new-comment')editDeskComment();
 if(a==='note')showForm('현장 지시 등록','<label class="fld"><span>전체 촬영팀에게 표시할 내용</span><textarea name="text" class="in" required maxlength="400" rows="3" placeholder="예: 2번 카메라, 연단 우측으로 이동"></textarea></label>',f=>{const t=f.get('text').trim();if(!t)throw Error('지시 내용을 입력하세요.');finish('감독 지시',t);},'팀에 표시');
}
function lockFields(main){main.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=!el.matches('[data-hall],[data-cs3],[data-cvz],[data-song-view],[data-source-view],[data-jump-comments],.seat-menu'));}
function wireDesk(){
 $('#main').addEventListener('toggle',e=>{if(e.target.matches('.hall-floor')&&e.target.isConnected)V.floorOpen=e.target.open;},true);
 document.addEventListener('click',e=>{
   const link=e.target.closest('[data-hall]');
   if(link)openVenue(link);
 });
 document.addEventListener('input',e=>{if(e.target.matches('[data-location-field] input'))updateLocationField(e.target);});
 $('#rooms').hidden=viewer||!!room&&!owner;$('#rooms').onclick=roomsDialog;$('#share').onclick=share;$('#share').textContent=viewer?'팀 보기 링크':'팀 공유';
 if(room)$('.brand').href=editorKey?editURL(room,editorKey):roomURL(room,viewing);
 else if(sharedField)$('.brand').href=fieldURL(sharedField);
 $('#main').addEventListener('click',e=>{
   if(e.target.closest('[data-jump-comments]')){
     const section=$('#desk-comments');section.focus({preventScroll:true});section.scrollIntoView({block:'start'});return;
   }
   const btn=e.target.closest('[data-act]');
   if(viewer)return;
   const edit=e.target.closest('[data-edit-comment]');
   if(edit){const c=byId(S.proj.comments||[],edit.dataset.editComment);if(c)editDeskComment(c);return;}
   if(btn)deskAction(btn.dataset.act);
   if(e.target.closest('[data-new-source]'))showForm('행사 자료 추가',field('자료명','name')+field('자료 주소','url','','url'),f=>{const url=safeURL(f.get('url'));if(!url)throw Error('HTTPS 주소를 입력하세요.');add('sources',{name:f.get('name').trim(),url});render();});
   if(e.target.closest('[data-new-song]')){
     const rows=rowsToday();if(!rows.length){toast('큐시트에 곡을 연결할 큐를 먼저 추가하세요.');return;}
     showForm('곡 추가',field('곡명','name')+`<label class="fld"><span>연결할 큐</span><select name="cue" class="in">${options(rows,dayRec(V.day).cue,r=>r.title||'제목 미정')}</select></label>`,f=>{const segment=f.get('cue');add('songs',{title:f.get('name').trim(),segment,order:1+Math.max(0,...S.songs.filter(s=>s.segment===segment).map(s=>s.order||0)),leaders:[]});render();});
   }
 });
}


/* ═══ 렌더 · 이벤트 ═══ */
const VIEWS={call:vCall,sched:vSched,crew:vCrew,teams:vTeams,gear:vGear,cams:vCams};
function render(){
  if(drag){pendR=true;return;}
  document.body.classList.toggle('poster-desk', V.tab==='desk');
  document.body.dataset.tab=V.tab;document.body.classList.toggle('viewer',viewer);
  $('#share').textContent=viewer?'팀 보기 링크':'팀 공유';$('#rooms').hidden=viewer||!!room&&!owner;
  const tab=TABS.find(t=>t.k===V.tab)||TABS[0];
  const filterParts=['call','sched','cams','plot'].includes(V.tab);
  const filter=filterParts ? `<div class="days parts" aria-label="시간대">${[['','전체'],...PARTS.map(p=>[p,p])].map(([value,label])=>`<button data-part="${value}" aria-pressed="${V.part===value}" class="${V.part===value?'on':''}">${label}</button>`).join('')}</div>` : '';
  $('#bar').innerHTML=`<button class="nav-toggle" aria-controls="tabs" aria-expanded="false">${ic(tab.i,17)}${tab.n}<span aria-hidden="true">⌄</span></button>`+(!['crew','gear','teams'].includes(V.tab)?`<select class="day-switch" aria-label="행사 날짜">${DAYN.map(n=>`<option value="${n}" ${V.day===n?'selected':''}>DAY ${n} · ${esc(dayLabel(n))}</option>`).join('')}</select>`:'')+filter;
  const tool=(key,label,icon,disabled=false)=>`<button data-bar="${key}" ${disabled?'disabled':''}>${ic(icon,16)}${label}</button>`;
  $('#tool-actions').innerHTML=[
    tool('theme',effDark()?'밝은 화면':'어두운 화면',effDark()?'sun':'moon'),
    ...(viewer?[]:[tool('undo','실행 취소','undo',!H.u.length),tool('redo','다시 실행','redo',!H.r.length)]),
    tool('copy','텍스트 복사','copy'),tool('print','인쇄','print'),
    ...(viewer?[]:[tool('cog','현장 설정','cog')])
  ].join('');
  $('#tabs').classList.remove('expanded');
  $('#tabs').innerHTML=TABS.filter(t=>!viewer||t.k!=='plot').map(t=>`<button class="${t.k===V.tab?'on':''}" ${t.k===V.tab?'aria-current="page"':''} data-tab="${t.k}">${ic(t.i,22)}${t.n}</button>`).join('');
  const main=$('#main');
  disposeCV();
  if(V.tab==='plot'){
    main.className='fill';
    if(main.firstChild!==PV.el){main.replaceChildren(PV.el);requestAnimationFrame(()=>fit());}
    updatePV();
  }else{
    const st=main.scrollTop,ae=document.activeElement,keep=ae&&ae.dataset&&ae.dataset.id&&{id:ae.dataset.id,k:ae.dataset.k};
    main.className='';
    if(V.tab==='desk')renderDesk(main);else main.innerHTML=VIEWS[V.tab]();
    main.scrollTop=st;
    if(viewer)lockFields(main);if(V.tab==='call'&&V.cs3)mountCV();
    if(V.focus){const el=$(`[data-id="${V.focus}"][data-k="${V.focusK||'name'}"]`,main);if(el)el.focus();V.focus=null;}
  }
}
function addRow(col,b){
  let it;
  if(col==='crew')it=add('crew',{name:'',phone:'',wear:'',days:[1,2,3],note:''});
  if(col==='teams')it=add('teams',{name:'',done:false});
  if(col==='tmem')it=add('tmem',{team:b.dataset.team,col:teamMem(b.dataset.team).length%MCOL.length,part:'',name:''});
  if(col==='gear'){V.lastCat=b.dataset.cat;it=add('gear',{cat:b.dataset.cat,name:'',qty:1,owner:'',status:'ok',note:''});}
  if(col==='sched')it=add('sched',{day:V.day,start:V.part?PART0[V.part]:'',end:'',kind:'본행사',title:'',place:'',who:'',note:''});
  if(col==='cams'){const no=Math.max(0,...S.cams.filter(c=>c.day===V.day).map(c=>c.no||0))+1;it=add('cams',{day:V.day,part:V.part,no,rigs:['트라이포드'],rig:'트라이포드',gear:[],pos:'',op:'',shot:'',note:''});}
  V.focus=it.id;V.focusK=col==='tmem'?'part':col==='crew'||col==='teams'?'name':col==='sched'?'title':col==='cams'?'op':'name';render();
}
let revision='',sending=false,pending=false,polling=false,baseDoc=null,sharingBusy=false;
const ROOM_API=window.ISAIAH_ROOM_API||'';
const endpoint=ROOM_API?new URL('api/rooms/'+room,ROOM_API).href:'';
function statusLabel(t){$('#status').textContent=t;}
const authHeaders=()=>owner?{'X-Director-Key':access.key}:editorKey?{'X-Editor-Key':editorKey}:{};
const syncLabel=()=>viewer?(editorKey?'편집 링크 만료 · 보기 전용':'팀 보기 · 동기화됨'):'공동 편집 · 동기화됨';
const busyEditing=()=>drag||$('.ov')||$('.hall-dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'');
function resetHistory(){H.u=[];H.r=[];H.c=snap();}
function checkRole(r){
 if(!viewer&&r.headers.get('X-Cue-Role')==='viewer'){
  viewer=true;pending=false;if(V.tab==='plot')V.tab='desk';document.querySelectorAll('.ov').forEach(el=>el.remove());document.querySelectorAll('dialog[open]').forEach(el=>el.close());
  if(S){render();toast('편집 링크가 만료되어 보기 전용으로 전환됐습니다.',4000);}
 }
}

function queueRoomSave(){pending=true;persist();void pushRoom();}
async function pushRoom(){
 if(!room||viewer||sending||sharingBusy||!pending)return;
 sending=true;statusLabel('저장 중');
 try{
   let conflicts=0;while(pending){
     const body=snap();
     const r=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json',...authHeaders(),'X-Cue-Revision':revision},body});
     if(r.status===409){if(++conflicts>2)throw Error();
       const latest=await fetch(endpoint,{headers:authHeaders()});if(!latest.ok)throw Error();
       checkRole(latest);if(viewer)throw Error('편집 링크 만료 · 보기 전용');
       const remote=await latest.json();mergeRoom(remote);baseDoc=structuredClone(remote);revision=latest.headers.get('X-Cue-Revision');resetHistory();persist();if(!busyEditing())render();continue;
     }
     if(!r.ok){if(r.status===403){checkRole(new Response(null,{headers:{'X-Cue-Role':'viewer'}}));throw Error('편집 링크 만료 · 보기 전용');}if(r.status===413)throw Error('파일이 너무 큽니다 · 도면 크기를 줄여주세요');throw Error();}
     revision=r.headers.get('X-Cue-Revision');baseDoc=JSON.parse(body);pending=body!==snap();persist();
   }
   statusLabel(syncLabel());
 }catch(e){statusLabel(/도면|편집 링크/.test(e.message)?e.message:'기기에 보관 · 전송 재시도');}finally{sending=false;}
}
function mergeRoom(rem){
  if(baseDoc){const merged=CueSync.merge(baseDoc,S,rem);S=merged.doc;if(merged.conflicts)toast('같은 항목의 동시 수정은 마지막 저장 내용을 반영합니다.',3500);return;}
  // Compatibility with unsent edits cached before field-level rebasing existed.
  const tomb={...S.del};for(const [k,v] of Object.entries(rem.del||{}))tomb[k]=Math.max(tomb[k]||0,v);
  for(const c of COLS)S[c]=mergeRows(S[c],rem[c],tomb);
  S.del=tomb;S.proj=mergeProject(rem.proj,tomb);
}
async function pollRoom(){
 if(!room||sending||polling||sharingBusy)return;if(pending&&!viewer){void pushRoom();return;}
 polling=true;const base=revision;
 try{const r=await fetch(endpoint,{headers:{...authHeaders(),'X-Cue-Revision':base}});checkRole(r);
 if(r.status!==204){if(!r.ok)throw Error();const doc=await r.json();if(base!==revision||(!viewer&&pending)||sending)return;
 if(!viewer&&busyEditing()){statusLabel('새 변경 있음 · 입력 완료 후 반영');return;}
 S=doc;baseDoc=structuredClone(doc);pending=false;for(const c of COLS)S[c]||=[];revision=r.headers.get('X-Cue-Revision');resetHistory();persist();render();}
 statusLabel(syncLabel());}catch{statusLabel('연결 끊김 · 재연결 중');}finally{polling=false;}
}

async function openApp(){
 if(room){
   if(!ROOM_API)throw Error('보호된 공유 현장에 연결할 수 없습니다.');
   if(!/^[a-f0-9]{48}$/.test(room))throw Error('현장 링크를 확인하세요.');
   let cached;try{cached=JSON.parse(localStorage.getItem(roomCache));}catch{}
   try{
     const response=await fetch(endpoint,{headers:authHeaders()});if(!response.ok)throw Error();
     if(response.headers.get('X-Cue-Role')==='viewer')viewer=true;
     const remote=await response.json();pending=!viewer&&!!cached?.pending;
     if(pending){S=cached.doc;baseDoc=cached.base;mergeRoom(remote);}else S=remote;
     revision=response.headers.get('X-Cue-Revision');baseDoc=structuredClone(remote);
   }catch{if(!cached?.doc)throw Error('공유 현장을 불러오지 못했습니다. 주소와 연결을 확인하세요.');
     S=cached.doc;revision=cached.revision;baseDoc=cached.base;pending=!viewer&&!!cached.pending;}
 }
 for(const col of COLS)S[col]||=[];
 boot();
 if(room){statusLabel(syncLabel());if(pending)void pushRoom();}
 if(owner&&hash.has('share')){history.replaceState(null,'',roomURL(room));void share();}
}
async function portableDoc(){
 const doc=structuredClone(S);
 if(room)return doc;
 const keys=[...doc.plans.filter(p=>!p.gen&&!p.src).map(ikey),...doc.tmem.filter(m=>m.iv).map(m=>'tm-'+m.id+'@'+m.iv)];
 for(const id of keys){
   if(doc.assets.some(a=>a.id===id))continue;
   let data=IMG[id]||await idb.get(id);
   if(!data&&DB){const r=await DB.from(SB.table).select('content').eq('id',SB.row+'-img-'+id).maybeSingle();data=r.data?.content?.d;}
   if(!data)throw Error('도면 또는 인원 사진을 불러온 후 다시 공유하세요.');
   doc.assets.push({id,data,u:now()});
 }
 return doc;
}
const randomKey=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
function remember(id,key,title,editKey){const list=registry(),previous=list.find(r=>r.id===id),rooms=list.filter(r=>r.id!==id);rooms.unshift({...previous,id,key,title,...(editKey===undefined?{}:{editKey})});localStorage.setItem('isaiah61.rooms',JSON.stringify(rooms));}
function roomURL(id,team=false){return location.origin+location.pathname+'#room='+id+(team?'&team=1':'');}
function editURL(id,key){return roomURL(id)+'&edit='+key;}
function moveTo(url){
 const next=new URL(url,location.href);
 if(next.origin===location.origin&&next.pathname===location.pathname&&next.search===location.search){history.pushState(null,'',next);location.reload();}
 else location.assign(next);
}
addEventListener('hashchange',()=>location.reload());
function register(){
 showForm('새 현장 등록',field('행사명','title',S.proj.title)+field('행사장','venue',S.proj.venue||VENUE)+field('첫날','date',S.proj.date1,'date')+
 '<label class="fld"><span>준비 자료</span><select name="base" class="in"><option value="copy">현재 현장 자료 복사</option><option value="blank">빈 현장</option></select></label><label class="fld"><span>행사장 도면 (선택)</span><input type="file" name="floor" accept="image/*"></label>',async f=>{
   const doc=f.get('base')==='copy'?await portableDoc():fresh();for(const c of COLS)doc[c]||=[];
   doc.proj={...doc.proj,title:f.get('title').trim(),venue:f.get('venue').trim(),date1:f.get('date'),u:now()};
   for(const d of doc.days){d.calls=[];d.cue='';d.song='';d.u=now();}
   const file=f.get('floor');
   if(file?.size){const im=await shrink(file,1600),pl={id:uid(),name:doc.proj.venue,w:im.w,h:im.h,iv:now(),u:now()};doc.plans.unshift(pl);doc.assets.push({id:ikey(pl),data:im.data,u:now()});}
   else if(!doc.plans.length&&/KINTEX|킨텍스/i.test(doc.proj.venue))doc.plans.push({...KINTEX,u:now()});
   const id=randomKey(24),key=randomKey(32);
   if(!ROOM_API){
     if(!DB)throw Error('온라인 연결 후 현장을 등록하세요.');
     const created=await DB.from(SB.table).insert({id:'isaiah61-field-'+id,content:doc,rev:1,updated_at:new Date().toISOString()});
     if(created.error)throw Error('새 현장을 저장하지 못했습니다.');
     localStorage.setItem('isaiah61.fields',JSON.stringify([{id,title:doc.proj.title},...savedFields()]));
     moveTo(fieldURL(id));return;
   }
   const response=await fetch(new URL('api/rooms/'+id,ROOM_API),{method:'PUT',headers:{'X-Director-Key':key,'X-Cue-Revision':'new','Content-Type':'application/json'},body:JSON.stringify(doc)});
   if(!response.ok)throw Error('현장을 저장하지 못했습니다.');
   remember(id,key,doc.proj.title);moveTo(roomURL(id));
 },'현장 만들기');
}
function roomsDialog(){
 const rooms=ROOM_API?registry():savedFields(),m=modal(`<h3>현장 관리<button class="ib" data-x>×</button></h3><p class="quiet">${room?'현재 행사와 장소를 수정하거나, 같은 포맷으로 새 현장을 만드세요.':'현재 자료를 바탕으로 행사명과 장소를 등록하세요.'}</p><div class="btns">${cmd('new','＋ 새 현장 등록','accent')}${cmd('edit','현재 현장 설정')}</div><div class="roomlist"><a href="./">ISAIAH 61 기본 현장</a>${rooms.map(r=>`<a href="${ROOM_API?roomURL(r.id):fieldURL(r.id)}" data-room="${r.id}">${esc(r.title)} ↗</a>`).join('')}</div>`);
 m.box.onclick=e=>{const a=e.target.closest('[data-act],[data-room]');if(!a)return;e.preventDefault();m.close();if(a.dataset.room){moveTo(ROOM_API?roomURL(a.dataset.room):fieldURL(a.dataset.room));return;}if(a.dataset.act==='edit')settings();else register();};
}
async function flushSaves(){
 for(let i=0;sending&&i<50;i++)await new Promise(r=>setTimeout(r,100));
 if(sending)throw Error('저장 중입니다. 잠시 후 다시 시도하세요.');
 if(pending)await pushRoom();
 if(pending)throw Error('변경 내용이 아직 전송되지 않았습니다. 연결을 확인해주세요.');
}
async function updateSharing(enabled,key){
 await flushSaves();sharingBusy=true;
 try{
  for(let i=0;i<4;i++){
   const r=await fetch(endpoint,{headers:authHeaders()});if(!r.ok)throw Error('공유 상태를 불러오지 못했습니다.');
   const doc=await r.json(),rev=r.headers.get('X-Cue-Revision');
   const response=await fetch(endpoint+'/sharing',{method:'PUT',headers:{...authHeaders(),...(key?{'X-Editor-Key':key}:{}),'Content-Type':'application/json','X-Cue-Revision':rev},body:JSON.stringify({enabled})});
   if(response.status===409)continue;
   if(!response.ok)throw Error('공유 권한을 변경하지 못했습니다.');
   S=doc;baseDoc=structuredClone(doc);revision=response.headers.get('X-Cue-Revision');pending=false;resetHistory();persist();render();
   remember(room,access.key,S.proj.title,enabled?key:'');statusLabel(syncLabel());return;
  }
  throw Error('팀원이 저장 중입니다. 잠시 후 다시 시도하세요.');
 }finally{sharingBusy=false;}
}
async function share(){
 if(!ROOM_API){
   const url=fieldURL(sharedField);
   const m=modal(`<h3>팀 공유<button class="ib" data-x aria-label="닫기">×</button></h3><p>이 주소로 접속한 팀원은 같은 현장을 열고 함께 편집할 수 있습니다.</p><label class="fld"><span>현재 현장 공동 편집 주소</span><input readonly class="in" value="${esc(url)}"></label><div class="btns"><button class="btn" data-copy-link>주소 복사</button></div>`);
   $('[data-copy-link]',m.box).onclick=()=>copyText(url);return;
 }
 if(!room){
  showForm('팀과 공동 편집',`<p class="quiet">현재 큐시트, 크루, 카메라·렌즈와 배치를 그대로 온라인 현장에 저장합니다. 편집 링크를 받은 팀원은 로그인 없이 함께 수정할 수 있습니다.</p><p class="share-caption">${esc(S.proj.title)} · ${esc(S.proj.venue)}</p>`,async()=>{
   const id=randomKey(24),key=randomKey(32),editKey=randomKey(32),doc=await portableDoc();
   const r=await fetch(new URL('api/rooms/'+id,ROOM_API),{method:'PUT',headers:{'X-Director-Key':key,'X-Editor-Key':editKey,'X-Cue-Revision':'new','Content-Type':'application/json'},body:JSON.stringify(doc)});
   if(!r.ok)throw Error(r.status===413?'자료 크기를 줄여 다시 시도하세요.':'공동 편집 현장을 만들지 못했습니다. 연결을 확인해주세요.');
   remember(id,key,doc.proj.title,editKey);moveTo(roomURL(id)+'&share=1');
  },'공동 편집 시작');return;
 }
 const m=modal(`<h3>팀 공유<button class="ib" data-x aria-label="닫기">×</button></h3><div class="share-content"><p class="quiet">공유 링크를 준비하고 있습니다.</p></div>`),body=$('.share-content',m.box);
 let key=editorKey||registry().find(r=>r.id===room)?.editKey||'',enabled=!viewer&&!!key;
 const draw=()=>{
  const editable=!viewer&&enabled&&!!key,url=editable?editURL(room,key):roomURL(room,true);
  body.innerHTML=`<span class="share-role">${editable?'팀 에디터 · 공동 편집':'팀 뷰어 · 보기 전용'}</span><p class="quiet">${editable?'이 링크를 받은 팀원은 큐시트·크루·카메라·렌즈·배치를 함께 수정할 수 있습니다. 변경은 약 2초마다 자동으로 반영됩니다.':'보기 링크로는 같은 현장의 내용을 확인할 수 있습니다.'}</p>${owner&&enabled&&!key?'<p class="quiet">이 기기에 편집 링크가 없습니다. 새 링크를 발급하면 이전 편집 링크는 만료됩니다.</p>':''}<label class="fld"><span>${editable?'팀 편집 링크':'팀 보기 링크'}</span><input class="in share-url" aria-label="${editable?'팀 편집 주소':'팀 보기 주소'}" readonly value="${esc(url)}"></label><div class="btns">${cmd('copy',editable?'편집 링크 복사':'보기 링크 복사','accent')}${owner&&!editable?cmd('enable',enabled?'새 편집 링크 발급':'팀 편집 링크 만들기'):''}</div><p class="quiet share-caption">${editable?'링크를 전달받은 사람도 수정할 수 있으므로 함께 작업할 팀원에게만 공유하세요.':'편집하려면 소유자에게 편집 링크를 받으세요.'}</p>${owner?`<details class="share-options"><summary>공유 관리</summary><button class="btn" data-share-action="view">보기 전용 링크 복사</button>${enabled?'<button class="btn" data-share-action="rotate">편집 링크 새로 발급</button><button class="btn" data-share-action="disable">팀 편집 끄기</button><p class="quiet">새로 발급하거나 끄면 이전 편집 링크로는 수정할 수 없습니다.</p>':''}</details>`:''}<p class="formerr" role="alert"></p>`;
  body.onclick=async e=>{
   const b=e.target.closest('[data-act],[data-share-action]');if(!b)return;
   const action=b.dataset.act||b.dataset.shareAction;
   if(action==='copy'){await copyText(url);return;}if(action==='view'){await copyText(roomURL(room,true));return;}
   b.disabled=true;
   try{const next=action==='disable'?'':randomKey(32);await updateSharing(action!=='disable',next);key=next;enabled=!!next;draw();}
   catch(error){$('.formerr',body).textContent=error.message;b.disabled=false;}
  };
 };
 try{
  if(owner){const r=await fetch(endpoint+'/sharing',{headers:{...authHeaders(),...(key?{'X-Editor-Key':key}:{})}});if(!r.ok)throw Error('공유 상태를 확인하지 못했습니다. 다시 시도해주세요.');const data=await r.json();enabled=data.enabled;if(!data.matches)key='';}
  if(m.o.isConnected)draw();
 }catch(error){body.textContent=error.message;}
}

function boot(){
  buildPV();
  applyTheme(localStorage.getItem(THEME_KEY)||'dark');
  if(!room&&!sharedField&&ensureKintex())persist();
  DAYN.forEach(dayRec);H.c=snap();
  const main=$('#main');
  $('#bar').onchange=e=>{if(e.target.matches('.day-switch')){V.day=Number(e.target.value);V.sel=null;V.armed=null;saveUI();render();}};
  wireDesk();
  $('#bar').addEventListener('click',e=>{
    const pt=e.target.closest('[data-part]');if(pt){V.part=pt.dataset.part;V.sel=null;V.armed=null;saveUI();render();return;}
    const toggle=e.target.closest('.nav-toggle');
    if(toggle){
      const expanded=$('#tabs').classList.toggle('expanded');
      toggle.setAttribute('aria-expanded',String(expanded));
      if(expanded)$('#tabs [aria-current="page"]').focus();
    }
  });
  const tools=$('#tools');
  const closeNav=()=>{$('#tabs').classList.remove('expanded');$('.nav-toggle')?.setAttribute('aria-expanded','false');};
  $('#tabs').addEventListener('focusout',e=>{
    if(e.relatedTarget && !e.relatedTarget.closest('#tabs,.nav-toggle'))closeNav();
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('#tools'))tools.open=false;
    if(!e.target.closest('.nav-toggle,#tabs'))closeNav();
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(tools.open){tools.open=false;tools.querySelector('summary').focus();}
    if($('#tabs').classList.contains('expanded')){closeNav();$('.nav-toggle').focus();}
  });
  tools.addEventListener('click',e=>{
    if(e.target.closest('button'))tools.open=false;
    const b=e.target.closest('[data-bar]');if(!b)return;
    if(viewer && !['print','copy','theme'].includes(b.dataset.bar))return;
    if(b.dataset.bar==='theme'){applyTheme(effDark()?'light':'dark');render();return;}
    if(b.dataset.bar==='undo')undoRedo(false);
    if(b.dataset.bar==='redo')undoRedo(true);
    if(b.dataset.bar==='copy')copyText(textOf(V.tab));
    if(b.dataset.bar==='print')print();
    if(b.dataset.bar==='cog')settings();
  });
  $('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){const mobile=$('#tabs').classList.contains('expanded');V.tab=b.dataset.tab;V.sel=null;V.armed=null;saveUI();render();if(mobile)$('.nav-toggle').focus();}});

  main.addEventListener('click',e=>{
    const sv=e.target.closest('[data-song-view]');if(sv){songDialog(sv.dataset.songView);return;}
    const sr=e.target.closest('[data-source-view]');if(sr){V.tab='sched';render();return;}
    const sc=e.target.closest('[data-song-current]');if(sc&&!viewer){const song=byId(S.songs,sc.dataset.songCurrent);if(song){const day=dayRec(V.day);day.song=song.id;day.cue=song.segment;touch(day);finish('현재 곡',song.title);}return;}
    const qc=e.target.closest('[data-cue-current]');if(qc&&!viewer){const day=dayRec(V.day),id=qc.dataset.cueCurrent,title=byId(S.sched,id)?.title||'',cancel=day.cue===id;day.cue=cancel?'':id;day.song='';touch(day);finish(cancel?'현재 큐 취소':'현재 큐',title);return;}
    if(V.tab==='plot')return;
    const c3=e.target.closest('[data-cs3]');if(c3){V.cs3=c3.dataset.cs3==='1';saveUI();render();return;}
    const cz=e.target.closest('[data-cvz]');
    if(cz){const X=CVS.find(x=>x.stage===cz.closest('.cv3'));if(X){if(cz.dataset.cvz==='fit')resetOrbit(X);else X.th.dist=clamp(X.th.dist/(cz.dataset.cvz==='in'?1.3:1/1.3),10,600);dirty3(X);}return;}
    if(viewer)return;
    const st=e.target.closest('[data-st]');if(st){V.team=st.dataset.st||null;render();return;}
    const tp=e.target.closest('[data-tp]');if(tp){const m=byId(S.tmem,tp.dataset.tp);if(m)pickImage(async({data})=>{const iv=now();await putK('tm-'+m.id+'@'+iv,data);m.iv=iv;touch(m);save();render();},400);return;}
    const mk=e.target.closest('[data-mk]');
    if(mk){const t=byId(S.teams,mk.dataset.mk);if(!t)return;const ms=teamMem(t.id);if(!ms.length){toast('인원을 먼저 추가하세요');return;}
      const pl=planNow();t.done=true;touch(t);V.team=t.id;
      if(pl){autoPlace(t,pl,true);S.proj.stageTeamByPlan={...S.proj.stageTeamByPlan,[pl.id]:t.id};touch(S.proj);}save();
      if(!pl){render();toast('팀 생성 · 플랏에 도면을 올리면 무대에 배치돼요',2400);return;}
      V.tab='plot';saveUI();render();toast(`${t.name||'팀'} · 무대에 ${ms.length}명 배치 — 끌어서 위치 조정`,2600);return;}
    const ms=e.target.closest('[data-ms]');if(ms){pickMulti(ms.dataset.ms,byId(S.cams,ms.dataset.id));return;}
    const ad=e.target.closest('[data-add]');if(ad){addRow(ad.dataset.add,ad);return;}
    const dl=e.target.closest('[data-del]');
    if(dl){
      if(!dl.classList.contains('arm')){const label=dl.innerHTML;dl.classList.add('arm');dl.textContent=dl.dataset.del==='comments'?'삭제 확인':'삭제';setTimeout(()=>{if(dl.isConnected){dl.classList.remove('arm');dl.innerHTML=label;}},2200);return;}
      remove(dl.dataset.del,dl.dataset.id);render();return;
    }
    const tg=e.target.closest('[data-tg]');
    if(tg){const it=byId(S[tg.dataset.tg],tg.dataset.id),n=Number(tg.dataset.d);const was=(it.days||[]).includes(n);it.days=was?it.days.filter(x=>x!==n):[...(it.days||[]),n].sort();touch(it);save();render();
      if(tg.dataset.tg==='crew'){const nc=S.cams.filter(c=>c.day===n&&c.op===it.id).length,np=S.pins.filter(p=>p.day===n&&p.kind==='crew'&&p.ref===it.id).length;
        if(nc||np)toast(`${it.name||'이름 없음'} · ${dayLabel(n)} ${was?'제외':'다시 포함'} — 카메라 담당 ${nc} · 배치도 ${np} ${was?'숨김':'복원'}`,2600);}
      return;}
    const cp2=e.target.closest('[data-copypart]');
    if(cp2&&V.part){
      const prev=PARTS[PARTS.indexOf(V.part)-1],src=S.cams.filter(c=>c.day===V.day&&c.part===prev);
      if(!src.length){toast(`${prev} 전용 카메라가 없어요 (공통은 이미 함께 보여요)`,2400);return;}
      for(const c of src){const nc={...c,id:uid(),part:V.part};touch(nc);S.cams.push(nc);
        for(const p of S.pins.filter(p=>p.kind==='cam'&&p.ref===c.id&&(p.part===prev||!p.part))){const np={...p,id:uid(),ref:nc.id,part:V.part,of:undefined};touch(np);S.pins.push(np);}}
      save();render();toast(`${prev} → ${V.part} 카메라 ${src.length}대 복사`);return;
    }
    const cd=e.target.closest('[data-copyday]');
    if(cd&&V.day>1){
      for(const c of S.cams.filter(c=>c.day===V.day)){S.del[c.id]=now();}
      S.cams=S.cams.filter(c=>c.day!==V.day);
      for(const c of S.cams.filter(c=>c.day===V.day-1).map(c=>({...c}))){c.id=uid();c.day=V.day;if(c.op&&!working(V.day).some(w=>w.id===c.op))c.op='';touch(c);S.cams.push(c);}
      save();render();
    }
  });
  main.addEventListener('change',e=>{
    if(viewer)return;const t=e.target,c=t.dataset.c;if(!c)return;
    const it=byId(S[c],t.dataset.id);if(!it)return;
    let v=t.value;if(t.type==='number')v=Number(v)||0;
    it[t.dataset.k]=v;touch(it);save();
    if(t.dataset.re)render();
  });
  addEventListener('keydown',e=>{
    if(viewer)return;const k=e.key.toLowerCase();
    if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();undoRedo(e.shiftKey);return;}
    if(e.ctrlKey&&k==='y'){e.preventDefault();undoRedo(true);return;}
    if(e.key==='Escape'&&V.tab==='plot'&&(V.sel||V.armed)){V.sel=null;V.armed=null;render();}});
  addEventListener('resize',()=>{if(V.tab==='plot')fit();});
  setInterval(()=>{const e=document.getElementById('clk');if(e)e.textContent=clockText();},1000);
  render();initSync();
  window.__i61={S:()=>S,V,render,putImg,PV};
}
setupEventArt();
openApp().catch(e=>{$('#main').textContent=e.message;});
})();
