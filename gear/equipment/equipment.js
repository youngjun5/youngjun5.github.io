'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const icons = {
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
    stack:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>',
    edit:'<path d="m14 5 5 5M4 20l5-1L21 7a2 2 0 0 0-4-4L5 15z"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
    left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
    close:'<path d="m5 5 14 14M19 5 5 19"/>',image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 4 3 3-4 5 6"/>',
    expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
    note:'<path d="M4 4h16v12H9l-5 4z"/><path d="M8 8h8M8 12h5"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML=icon(el.dataset.icon));
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const clean = value => String(value || '').replace(/\s+/g,' ').trim();
  const safeImage = url => /^(https?:\/\/|data:image\/(?:jpeg|png|webp|gif);base64,)/i.test(url);
  const labels = {Camera:'카메라',Lens:'렌즈',Sound:'음향',Light:'조명',Monitor:'모니터',Battery:'전원',Grip:'그립',Support:'스탠드',Filter:'필터','HDMI/USB':'케이블',ETC:'기타'};
  const hero = '219a3c6b95f481bc9589ffda628b5ace';
  const scene = '219a3c6b95f481b78e7fe09290a6959f_0.jpg';
  const portable = $('snapshot').textContent.trim() ? JSON.parse($('snapshot').textContent) : null;
  const solo = Boolean(portable || new URLSearchParams(location.search).has('solo'));
  const prefix = 'gear-equipment-';
  const storageKey = (portable ? 'care.deck.file.' : 'care.deck.preview.')+'notes';
  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}}
  function store(key,value){localStorage.setItem(key,JSON.stringify(value));}
  const marks = new Set(read('care.equipment.bookmarks',[]));
  const notes = Object.assign(Object.create(null),portable?.notes);
  if(solo){
    for(const [id,row] of Object.entries(read(storageKey,{}))){
      if(!notes[id] || row.rev>notes[id].rev)notes[id]=row;
    }
  }
  const exportShell=portable ? document.documentElement.cloneNode(true) : null;
  let base=[], guide={}, custom={}, ordered=[], displayed=[], active='', draftId='', draftRev=null, draftPhoto='', onlySaved=false, group='', noteChanged=false, photoChanged=false, editorReady=false;
  let noteRead=0;
  const lookup=new Map();
  function mergeCustom(other){
    for(const [key,v] of Object.entries(other?.items || {})){
      if(!custom[key] || Number(v.u)>=Number(custom[key].u)) custom[key]=v;
    }
  }
  const name = e => guide[e.id]?.name || clean(e.name);
  const kind = e => guide[e.id]?.kind || labels[e.cat] || e.cat;
  const purpose = e => guide[e.id]?.function || '새로 등록한 장비예요. 팀 코멘트에서 사용 용도를 확인해 주세요.';
  const links = e => (guide[e.id]?.related || []).map(id=>lookup.get(id)).filter(Boolean);
  function photo(e){
    if(notes[e.id]?.content?.photo) return notes[e.id].content.photo;
    if(e.id===hero) return portable ? portable.hero : 'sony-a7-iv.jpg';
    const src=e.imgs?.[0];
    if(!src){
      const product=guide[e.id]?.productImage;
      return product ? (portable ? portable.images[product] : product) : '';
    }
    if(safeImage(src)) return src;
    if(e.custom || /[/:\\]/.test(src)) return '';
    return portable ? portable.images[src] || '' : '../images/'+encodeURIComponent(src);
  }
  function compile(){
    const added=Object.values(custom).filter(x=>!x.del && x.id && x.name).sort((a,b)=>a.c-b.c)
      .map(x=>({...x,custom:true,imgs:x.img ? [x.img] : []}));
    const all=[...base,...added]
      .filter(e=>!guide[e.id]?.hidden)
      .map(e=>guide[e.id]?.catalogName ? {...e,name:guide[e.id].catalogName} : e);
    lookup.clear();all.forEach(e=>lookup.set(e.id,e));
    const first=[hero,'219a3c6b95f481b3bd00d26fe02111bd','219a3c6b95f4817297f5d4d450362547'];
    const last=['219a3c6b95f4816189d2cc50de6f30d1','219a3c6b95f4817ca731f96b4deb2489'];
    ordered=[...first.map(k=>lookup.get(k)),...all.filter(e=>!first.includes(e.id)&&!last.includes(e.id)),...last.map(k=>lookup.get(k))].filter(Boolean);
    $('category').innerHTML='<option value="">전체 장비</option>'+[...new Set(ordered.map(e=>e.cat))].map(c=>'<option value="'+escape(c)+'">'+escape(labels[c] || c)+'</option>').join('');
    $('category').value=group;
    applyCollection();
  }
  function applyCollection(){
    displayed=ordered.filter(e=>(!group||e.cat===group)&&(!onlySaved||marks.has(e.id)));
    if(!displayed.some(e=>e.id===active)) active=displayed[0]?.id || '';
    render();
  }
  function move(amount){
    if(!displayed.length) return;
    let i=displayed.findIndex(e=>e.id===active);
    active=displayed[(i+amount+displayed.length)%displayed.length].id;
    render();
  }
  function jump(id){
    if(!lookup.has(id))return;
    if(!displayed.some(e=>e.id===id)){group='';onlySaved=false;$('category').value='';displayed=ordered;}
    active=id;render();
  }
  function chip(e){return '<button class="chip" data-jump="'+escape(e.id)+'">'+escape(name(e))+'</button>';}
  function visual(e){
    const src=photo(e);
    return src ? '<img class="'+(e.id===hero?'cover':'')+'" src="'+escape(src)+'" alt="'+escape(name(e))+'">' : icon('image')+'<span>사진 미등록</span>';
  }
  function cardMarkup(e,center,onShelf=false){
    const rel=links(e), memo=notes[e.id]?.content?.note;
    return '<div class="visual'+(!photo(e)?' empty':'')+'">'+visual(e)+
      (center?'<div class="phototools"><button data-action="detail">'+icon('expand')+' 크게 보기</button><button class="mark" data-action="mark" aria-label="북마크" aria-pressed="'+marks.has(e.id)+'">'+icon('bookmark')+'</button></div>':'')+'</div>'+
      '<div class="cardinfo"><div class="cardhead"><h2>'+escape(name(e))+'</h2><span class="catlabel">'+escape(e.cat)+'</span></div><p class="function">'+escape(purpose(e))+'</p>'+
      '<div class="relatedline"><span class="field">함께 쓰는 장비</span>'+rel.slice(0,2).map(r=>center?chip(r):'<span class="chip">'+escape(name(r))+'</span>').join('')+(!rel.length?'<span class="field">등록 전</span>':'')+'</div>'+
      (center?'<button class="commentline" data-action="note">'+icon('note')+'<span>'+escape(memo || '팀 코멘트 작성')+'</span>'+icon('right')+'</button>':'<div class="commentline">'+icon('note')+'<span>'+escape(memo || '팀 코멘트')+'</span></div>')+'</div>'+
      (center?'':'<button class="sideopen" tabindex="'+(onShelf?'0':'-1')+'" aria-label="'+escape(name(e))+' 카드 보기" data-jump="'+escape(e.id)+'"></button>');
  }
  function render(fromScroll=false){
    const n=displayed.length, i=displayed.findIndex(e=>e.id===active);
    const nodes=new Map([...$('deck').children].map(x=>[x.dataset.id,x]));
    const positions=n===1?[0]:n===2?[0,1]:n===3?[-1,0,1]:n===4?[-1,0,1,2]:[-2,-1,0,1,2];
    $('dots').replaceChildren();
    for(const d of n ? positions : []){
      const e=displayed[(i+d+n)%n];let node=nodes.get(e.id);
      if(!node){node=document.createElement('article');node.className='card';node.dataset.id=e.id;$('deck').append(node);}
      nodes.delete(e.id);
      const center=d===0;
      if(!fromScroll || node.dataset.pos===undefined || (node.dataset.pos==='0')!==center){
        node.innerHTML=cardMarkup(e,center);
      }
      node.dataset.pos=d;node.style.setProperty('--slot',d);
      const dot=document.createElement('button');dot.className='dot';dot.dataset.jump=e.id;
      dot.setAttribute('aria-label',name(e));dot.setAttribute('aria-current',String(!d));$('dots').append(dot);
    }
    for(const el of nodes.values())el.remove();
    $('collection').textContent=(onlySaved?'북마크 · ':'')+(labels[group]||group||'전체 장비');
    $('position').textContent=String(i+1).padStart(3,'0')+' / '+String(n).padStart(3,'0');
    $('topcount').textContent=ordered.length+' ITEMS';
    $('load').hidden=n>0;$('load').textContent='표시할 장비가 없어요.';
    for(const id of ['prev','next'])$(id).disabled=n<2;
    $('comment').disabled=!n;
    $('spread').disabled=!n;
    if(!fromScroll && !shelfOpen())alignDeck(i,n);
    if(shelfOpen())refreshShelf();
    if($('library').open)results();
  }
  function results(){
    const q=clean($('query').value).toLowerCase();
    const list=displayed.filter(e=>[name(e),e.name,kind(e),purpose(e)].join(' ').toLowerCase().includes(q));
    $('resultcount').textContent=list.length+'개 장비';
    $('bookmarkfilter').setAttribute('aria-pressed',String(onlySaved));
    $('results').innerHTML=list.map(e=>{
      const src=photo(e);
      return '<button class="result" data-jump="'+escape(e.id)+'">'+(src?'<img loading="lazy" class="thumb" alt="" src="'+escape(src)+'">':'<span class="thumb">'+icon('image')+'</span>')+
        '<span class="result-copy"><strong>'+escape(name(e))+'</strong><small>'+escape(kind(e))+'</small></span></button>';
    }).join('')||'<p>조건에 맞는 장비가 없어요.</p>';
  }
  function library(saved){
    if(!ordered.length)return;
    onlySaved=saved;group='';$('category').value='';$('query').value='';applyCollection();
    openLibrary();
  }
  function openLibrary(){
    if(!ordered.length)return;
    $('query').value='';
    results();
    $('library').showModal();
    $('query').focus();
  }

  const shelf=$('shelf');
  let shelfSize=1,shelfIndex=0,shelfPageCount=0,shelfFrame=0;
  function shelfOpen(){return !shelf.hidden;}

  function drawShelf(page){
    const size=shelfSize,items=displayed.length;
    shelfIndex=page;
    const pages=$('shelf-pages');
    // Only the visible group and its two neighbors need photos in the DOM.
    const first=Math.max(0,page-1),last=Math.min(shelfPageCount-1,page+1);
    for(const panel of [...pages.children]){
      const number=Number(panel.dataset.page);
      if(number<first || number>last)panel.remove();
      else panel.inert=number!==page;
    }
    for(let number=first;number<=last;number++){
      if(pages.querySelector('[data-page="'+number+'"]'))continue;
      const panel=document.createElement('div');
      panel.className='shelf-page';panel.dataset.page=number;
      panel.style.left=(number*100)+'cqw';panel.inert=number!==page;
      const batch=displayed.slice(number*size,(number+1)*size);
      for(const item of batch){
        const card=document.createElement('article');
        card.className='card shelf-card';card.dataset.id=item.id;
        card.innerHTML=cardMarkup(item,false,true);
        panel.append(card);
      }
      pages.append(panel);
    }
    const begin=page*size+1,end=Math.min(items,(page+1)*size);
    $('position').textContent=(begin===end?String(begin):begin+'–'+end)+' / '+items;
    $('prev').disabled=page===0;$('next').disabled=page>=shelfPageCount-1;
  }
  function refreshShelf(anchor=active){
    if(!shelfOpen())return;
    if(!displayed.length){toggleShelf(false);return;}
    const cardWidth=parseFloat(getComputedStyle($('deck').firstElementChild).width);
    const gap=Math.min(26,Math.max(10,shelf.clientWidth*.016));
    const margin=Math.min(36,Math.max(12,shelf.clientWidth*.02));
    const cols=Math.max(1,Math.floor((shelf.clientWidth-2*margin+gap)/(cardWidth+gap)));
    const rows=cols===1 && shelf.clientHeight>=490 ? 2 : 1;
    shelfSize=cols*rows;
    shelfPageCount=Math.ceil(displayed.length/shelfSize);
    const page=Math.floor(Math.max(0,displayed.findIndex(e=>e.id===anchor))/shelfSize);
    shelf.style.setProperty('--cols',cols);
    shelf.style.setProperty('--rows',rows);
    shelf.dataset.rows=rows;
    $('shelf-track').style.width=(100*shelfPageCount)+'%';
    $('shelf-stops').innerHTML='<i></i>'.repeat(shelfPageCount);
    $('shelf-pages').replaceChildren();
    drawShelf(page);
    shelf.scrollLeft=page*shelf.clientWidth;
  }
  function toggleShelf(open){
    if(open && !displayed.length)return;
    shelf.hidden=!open;
    document.querySelector('.gallery').classList.toggle('is-spread',open);
    $('spread').setAttribute('aria-expanded',String(open));
    $('spread-label').textContent=open?'접기':'펼쳐보기';
    $('prev').setAttribute('aria-label',open?'이전 카드 묶음':'이전 장비');
    $('next').setAttribute('aria-label',open?'다음 카드 묶음':'다음 장비');
    if(open)refreshShelf();
    else{
      cancelAnimationFrame(shelfFrame);shelfFrame=0;
      $('shelf-pages').replaceChildren();
      render();
    }
  }
  function turn(amount){
    if(!shelfOpen()){move(amount);return;}
    const page=Math.max(0,Math.min(shelfPageCount-1,shelfIndex+amount));
    shelf.scrollTo({left:page*shelf.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  shelf.addEventListener('scroll',()=>{
    if(!shelfOpen() || shelfFrame)return;
    shelfFrame=requestAnimationFrame(()=>{
      shelfFrame=0;
      if(!shelfOpen())return;
      const page=Math.max(0,Math.min(shelfPageCount-1,Math.round(shelf.scrollLeft/shelf.clientWidth)));
      if(page!==shelfIndex){
        active=displayed[page*shelfSize].id;
        drawShelf(page);
      }
    });
  },{passive:true});
  new ResizeObserver(()=>{if(shelfOpen())refreshShelf();}).observe(shelf);
  async function api(params,options={}){
    const cfg=window.gearConfig;
    const res=await fetch(cfg.url+'/rest/v1/'+cfg.table+'?'+params,{...options,headers:{apikey:cfg.anon,Authorization:'Bearer '+cfg.anon,'Content-Type':'application/json',Prefer:'return=representation'},signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw new Error(String(res.status));
    return res.json();
  }
  const rowFilter=id=>'id=eq.'+encodeURIComponent(prefix+id);
  async function readRemote(id){
    const rows=await api(rowFilter(id)+'&select=id,rev,content');
    return rows[0] || null;
  }
  function detailImage(e){
    const box=$('detailvisual');box.classList.toggle('empty',!draftPhoto&&!photo(e));
    box.innerHTML=draftPhoto?'<img alt="등록할 장비 사진" src="'+escape(draftPhoto)+'">':visual(e);
  }
  function editorContent(row){
    draftRev=row?.rev ?? null;draftPhoto=row?.content?.photo || '';$('note').value=row?.content?.note || '';
    detailImage(lookup.get(draftId));
  }
  async function details(focusNote){
    const e=lookup.get(active);if(!e)return;
    const seq=++noteRead;draftId=e.id;noteChanged=false;photoChanged=false;editorReady=solo;
    $('detailname').textContent=name(e);$('detailtype').textContent=kind(e);
    $('description').textContent=purpose(e);
    $('detailspec').textContent=[guide[e.id]?.name?'등록명 '+clean(e.name):'',e.loc?'보관 위치 '+e.loc:'',e.stage,e.status].filter(Boolean).join(' · ');
    $('matches').innerHTML=links(e).map(chip).join('') || '<span class="muted">등록된 연관 장비가 없어요.</span>';
    $('photo').value='';editorContent(notes[e.id]);
    $('credit').innerHTML=(/^https?:\/\//i.test(e.ref||'')?'<a target="_blank" rel="noopener" href="'+escape(e.ref)+'">장비 참고 자료 ↗</a>　':'')+(e.id===hero?'<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Sony_A7_IV_(ILCE-7M4)_-_by_Henry_S%C3%B6derlund_(51739988735).jpg">사진 Henry Söderlund</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a> · 축소·화면 자르기':'');
    if(guide[e.id]?.source){
      const source=document.createElement('a');source.href=guide[e.id].source;source.target='_blank';source.rel='noopener';source.textContent=guide[e.id].sourceLabel || '제조사 제품 사진 ↗';$('credit').append(source);
    }
    $('savestatus').textContent=solo?'이 브라우저에 저장돼요.':'팀 코멘트를 불러오는 중…';
    $('save').disabled=!editorReady;$('detail').showModal();
    if(focusNote)$('note').focus();
    if(solo)return;
    try{
      const row=await readRemote(e.id);if(seq!==noteRead || !$('detail').open)return;
      if(row)notes[e.id]=row;else delete notes[e.id];
      draftRev=row?.rev ?? null;
      if(!noteChanged)$('note').value=row?.content?.note || '';
      if(!photoChanged){draftPhoto=row?.content?.photo || '';detailImage(e);}
      editorReady=true;$('save').disabled=false;$('savestatus').textContent='저장하면 팀원이 같은 카드에서 볼 수 있어요.';
    }catch{if(seq===noteRead){$('savestatus').textContent='팀 저장소에 연결하지 못했어요. 저장을 누르면 다시 연결해요.';$('save').disabled=false;}}
  }
  async function save(e){
    e.preventDefault();const id=draftId,seq=noteRead,content={note:$('note').value.trim(),photo:draftPhoto};$('save').disabled=true;
    try{
      if(!solo&&!editorReady){
        const latest=await readRemote(id);
        if(latest && latest.rev!==draftRev)throw new Error('conflict');
        editorReady=true;
      }
      let row={id:prefix+id,rev:Math.max(Date.now(),Number(draftRev)+1),content,updated_at:new Date().toISOString()};
      if(solo){const local={...read(storageKey,{}),[id]:row};store(storageKey,local);}
      else{
        const rows=draftRev===null ? await api('',{method:'POST',body:JSON.stringify(row)}) :
          await api(rowFilter(id)+'&rev=eq.'+draftRev,{method:'PATCH',body:JSON.stringify(row)});
        if(!rows.length)throw new Error('conflict');
        row=rows[0];
      }
      notes[id]=row;render();
      if(seq===noteRead){draftRev=row.rev;noteChanged=false;photoChanged=false;$('savestatus').textContent=solo?'이 브라우저에 저장했어요.':'팀 카드에 저장했어요.';}
    }catch(err){if(seq===noteRead)$('savestatus').textContent=['409','conflict'].includes(err.message)?'다른 팀원이 먼저 수정했어요. 작성한 내용을 복사하고 카드를 다시 열어 주세요.':'저장하지 못했어요. 연결 또는 저장 공간을 확인하고 다시 눌러 주세요.';}
    finally{if(seq===noteRead)$('save').disabled=false;}
  }
  $('photo').onchange=async()=>{
    const file=$('photo').files[0],seq=noteRead;if(!file)return;
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=url;await img.decode();if(seq!==noteRead)return;
      const scale=Math.min(1,960/Math.max(img.width,img.height)),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='#ede7da';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      draftPhoto=canvas.toDataURL('image/jpeg',.82);photoChanged=true;detailImage(lookup.get(draftId));$('savestatus').textContent='저장을 누르면 사진이 반영돼요.';
    }catch{if(seq===noteRead)$('savestatus').textContent='사진을 열 수 없어요. JPG 또는 PNG로 다시 선택해 주세요.';}
    finally{URL.revokeObjectURL(url);}
  };
  $('note').oninput=()=>{noteChanged=true;};$('noteform').onsubmit=save;
  document.addEventListener('click',ev=>{
    const el=ev.target.closest('button');if(!el)return;
    if(el.dataset.jump){
      el.closest('dialog')?.close();
      if(shelfOpen())toggleShelf(false);
      jump(el.dataset.jump);return;
    }
    if(el.classList.contains('close')){el.closest('dialog').close();return;}
    if(el.dataset.action==='mark'){
      if(marks.has(active))marks.delete(active);else marks.add(active);
      try{store('care.equipment.bookmarks',[...marks]);}catch{}applyCollection();
    }
    if(el.dataset.action==='note'||el.dataset.action==='detail')details(el.dataset.action==='note');
  });
  $('browse').onclick=$('search').onclick=()=>library(false);$('saved').onclick=()=>library(true);
  $('catalog').onclick=()=>openLibrary();
  $('spread').onclick=()=>toggleShelf(!shelfOpen());
  $('comment').onclick=()=>details(true);
  $('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
  $('category').onchange=()=>{group=$('category').value;applyCollection();};
  $('bookmarkfilter').onclick=()=>{onlySaved=!onlySaved;applyCollection();};$('query').oninput=results;
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
  $('detail').addEventListener('close',()=>{noteRead++;});
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='ArrowRight'){e.preventDefault();turn(1);}
    if(e.key==='ArrowLeft'){e.preventDefault();turn(-1);}
    if(e.key==='Escape' && shelfOpen()){toggleShelf(false);$('spread').focus();}
    if(e.key==='/'){e.preventDefault();library(false);}
  });
  const viewport=$('viewport'),runway=$('runway'),deck=$('deck');
  let pitch=0, trackCount=-1, settleTimer=0, scrollFrame=0;
  const wrap=(value,count)=>((value%count)+count)%count;

  function alignDeck(index,count){
    // One stop is the exposed part of a card. Three copies allow swiping
    // through the first or last card in either direction without a hard stop.
    const width=viewport.clientWidth;
    const newPitch=Math.max(90,Math.min(190,Math.round(width*.29)));
    const resized=pitch!==newPitch;
    pitch=newPitch;
    if(resized || trackCount!==count){
      trackCount=count;
      const stops=count>1?3*count:0;
      runway.style.setProperty('--travel',Math.max(0,stops-1)*pitch+'px');
      runway.style.setProperty('--pitch',pitch+'px');
      $('stops').innerHTML='<i></i>'.repeat(stops);
      viewport.scrollLeft=count>1?(count+index)*pitch:0;
    }else if(count>1){
      const nearest=Math.round(viewport.scrollLeft/pitch);
      if(wrap(nearest,count)!==index){
        const copies=[index,index+count,index+2*count];
        const target=copies.reduce((a,b)=>Math.abs(a-nearest)<=Math.abs(b-nearest)?a:b);
        viewport.scrollLeft=target*pitch;
      }
    }
    deck.classList.remove('panning');
    deck.style.removeProperty('--pan');
  }
  function followScroll(){
    scrollFrame=0;
    const count=displayed.length;
    if(shelfOpen() || count<2 || !pitch)return;
    const progress=Math.max(0,Math.min(count*3-1,viewport.scrollLeft/pitch));
    const stop=Math.round(progress);
    deck.classList.add('panning');
    deck.style.setProperty('--pan',progress-stop);
    const next=displayed[wrap(stop,count)].id;
    if(active!==next){active=next;render(true);}
  }
  function settleDeck(){
    const count=displayed.length;
    if(shelfOpen() || count<2 || !pitch)return;
    const progress=viewport.scrollLeft/pitch,stop=Math.round(progress);
    if(Math.abs(progress-stop)*pitch>1)return;
    // Only recenter at rest so native trackpad and touch momentum can finish.
    if(stop<count || stop>=count*2)viewport.scrollLeft=(count+wrap(stop,count))*pitch;
    followScroll();
    deck.classList.remove('panning');
    deck.style.removeProperty('--pan');
  }
  viewport.addEventListener('scroll',()=>{
    if(!scrollFrame)scrollFrame=requestAnimationFrame(followScroll);
    clearTimeout(settleTimer);
    settleTimer=setTimeout(settleDeck,180);
  },{passive:true});
  viewport.addEventListener('scrollend',settleDeck);
  new ResizeObserver(()=>{if(!shelfOpen() && displayed.length)alignDeck(displayed.findIndex(e=>e.id===active),displayed.length);}).observe(viewport);
  async function localJSON(url){const r=await fetch(url);if(!r.ok)throw Error();return r.json();}
  async function start(){
    if(portable){
      base=portable.base;guide=portable.guide;mergeCustom(portable.custom);
      document.querySelector('.home').href='https://youngjun5.github.io/';
      document.querySelector('.parent').href='https://youngjun5.github.io/';
      const snapshotExport=document.createElement('button');snapshotExport.textContent='코멘트 포함 파일 저장';snapshotExport.className='attach';
      snapshotExport.onclick=()=>{
        const visibleNotes=Object.fromEntries(Object.entries(notes).filter(([id])=>lookup.has(id)));
        const text=JSON.stringify({...portable,notes:visibleNotes}).replaceAll('<','\\u003c');
        const doc=exportShell.cloneNode(true);doc.querySelector('#snapshot').textContent=text;
        doc.querySelectorAll('dialog').forEach(d=>d.removeAttribute('open'));
        doc.querySelectorAll('[data-export]').forEach(d=>d.remove());
        const blob=new Blob(['<!doctype html>\n'+doc.outerHTML],{type:'text/html;charset=utf-8'});
        const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='CARE EQUIPMENT.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
      };
      snapshotExport.dataset.export='';$('library').querySelector('.sheet').append(snapshotExport);
    }else{
      [base,guide]=await Promise.all([localJSON('../gear_data.json'),localJSON('guide.json')]);
      mergeCustom(read('gear:custom',null));
    }
    const bg=portable?portable.images[scene]:'../images/'+scene;
    document.documentElement.style.setProperty('--scene','url("'+bg+'")');compile();
    if(!solo){
      await Promise.allSettled([
        api('id=eq.gear-custom&select=content').then(rows=>{mergeCustom(rows[0]?.content);compile();}),
        api('id=like.'+prefix+'*&select=id,rev,content').then(rows=>{
          for(const row of rows){const id=row.id.slice(prefix.length);if(!notes[id]||row.rev>notes[id].rev)notes[id]=row;}render();
        })
      ]);
    }
  }
  start().catch(()=>{$('load').hidden=false;$('load').textContent='장비 목록을 불러오지 못했어요. 페이지를 새로 열어 주세요.';});
})();
