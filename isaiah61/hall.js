const VenueView=(()=>{
  function open(loadThree,view="all",context="",details={}) {
    if(document.querySelector('.hall-dialog'))return;
    const dialog=document.createElement('dialog');
    dialog.className='hall-dialog';dialog.setAttribute('aria-labelledby','hall-title');
    dialog.innerHTML=`<div class="hall-workspace"><div class="hall-scene"><div class="hall-frame" tabindex="0" aria-label="행사장 3D 모형. 방향키로 회전, 더하기와 빼기로 확대와 축소"></div>
      <header><div><span>ISAIAH 61</span><h2 id="hall-title">행사장 배치</h2>${details.pl.gen==='hall'?'<select data-hall-light aria-label="행사장 조명 장면"><option value="all">전체 점등</option><option value="stage">무대 조명만</option></select>':''}</div><button type="button" class="hall-close" aria-label="공간 보기 닫기">×</button></header>
      <footer><div class="hall-views" aria-label="시점 선택"><button data-view="all" aria-pressed="true">전체</button><button data-view="platform" aria-pressed="false">무대</button><button data-view="floor" aria-pressed="false">무대 정면</button><button data-view="plan" aria-pressed="false">평면</button><button data-view="seats" aria-pressed="false">객석</button><button type="button" data-camera-mode aria-pressed="false">카메라 · FX3</button></div><div class="hall-zoom"><button data-scale="1.18" aria-label="모형 확대">＋</button><button data-scale=".85" aria-label="모형 축소">−</button></div></footer>
      <p class="hall-status" role="status">모형을 불러오는 중…</p></div><aside class="hall-camera-panel" aria-label="카메라 화각 미리보기" hidden></aside></div>
      <details class="hall-info"><summary>배치 기준</summary><p>구역 크기와 단차는 도면 비율에 따른 추정값입니다.${details.pl.gen==='hall'?' 커브드 스크린은 무대 폭의 92%로 가정했습니다.':''}</p></details>`;
    dialog.querySelector('#hall-title').textContent=details.pl.name;
    if(context){
      const detail=document.createElement('p');detail.className='hall-context';detail.textContent=context;
      dialog.querySelector('header>div').append(detail);
    }
    document.body.append(dialog);dialog.showModal();
    const frame=dialog.querySelector('.hall-frame'),status=dialog.querySelector('.hall-status');
    let release=()=>{};
    dialog.querySelector('.hall-close').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{release();dialog.remove();},{once:true});
    (async()=>{
      try{
        if(!await loadThree())throw Error('load');
        if(!dialog.open)return;
        release=interactive(window.THREE,dialog,frame,view,details);status.hidden=true;
      }catch{
        status.textContent='3D 화면을 열 수 없습니다. 플랏의 2D 도면을 확인하세요.';
        dialog.querySelector('footer').hidden=true;
      }
    })();
  }
  function interactive(T,dialog,frame,view,details) {
    const gl=document.createElement('canvas');gl.className='gl';gl.classList.toggle('hall-plot',details.pl.gen==='hall');frame.append(gl);
    const X={stage:frame,gl,m3:document.createElement('div'),mode:'3d',plan:details.pl,
      th:{},nodim:true,previsLighting:true,pins:()=>details.pins,afterDraw:null};
    details.build(X);
    const {scene,cam,world,R}=X.G;cam.layers.enable(2);cam.layers.enable(3);
    const reset={...X.th},paint=()=>details.redraw(X);
    const preview=HallPrevis.mount(T,{dialog,frame,scene,model:world,paint,details,setFrameOnly:value=>{X.cameraFrameOnly=value;},start:view==='cameras'||view==='lenses'});
    X.afterDraw=()=>{if(!X.cameraFrameOnly)preview.beforeDraw(cam,frame.clientWidth,frame.clientHeight);preview.draw();};
    const zoneButtons=dialog.querySelectorAll('[data-view]');
    const screen=world.getObjectByName('커브드 와이드 LED 스크린');
    const screenBounds=screen&&new T.Box3().setFromObject(screen);
    function fitScreen(){
      const t=X.th,spot=new T.Vector3(t.tx,0,t.tz);
      const direction=new T.Vector3().setFromSphericalCoords(1,t.phi,t.theta);
      const right=new T.Vector3().crossVectors(cam.up,direction).normalize();
      const up=new T.Vector3().crossVectors(direction,right);
      const tanV=Math.tan(cam.fov*Math.PI/360),tanH=tanV*frame.clientWidth/Math.max(1,frame.clientHeight);
      for(const x of [screenBounds.min.x,screenBounds.max.x])for(const y of [screenBounds.min.y,screenBounds.max.y])for(const z of [screenBounds.min.z,screenBounds.max.z]){
        const p=new T.Vector3(x,y,z).sub(spot),depth=p.dot(direction);
        t.dist=Math.max(t.dist,depth+1.14*Math.abs(p.dot(right))/tanH,depth+1.55*Math.abs(p.dot(up))/tanV);
      }
    }
    const select=id=>{
      Object.assign(X.th,reset);
      const t=details.target;
      if(id==='platform'||id==='floor'){
        Object.assign(X.th,{tx:t.x,tz:t.z,dist:id==='platform'?45:28,theta:.04,phi:id==='platform'?.78:1.14});
        if(screenBounds)fitScreen();
      }
      if(id==='seats')Object.assign(X.th,{tz:23,dist:76,phi:.73});
      if(id==='plan')Object.assign(X.th,{theta:0,phi:.006});
      if(X.seatMenu)X.seatMenu.value='';
      zoneButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===id)));paint();
    };
    zoneButtons.forEach(b=>b.onclick=()=>select(b.dataset.view));
    dialog.querySelectorAll('[data-scale]').forEach(b=>b.onclick=()=>{X.th.dist=Math.max(10,Math.min(600,X.th.dist/Number(b.dataset.scale)));paint();});
    frame.onkeydown=e=>{const d={ArrowLeft:[-.08,0],ArrowRight:[.08,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]}[e.key];
      if(d){X.th.theta+=d[0];X.th.phi=Math.max(.006,Math.min(1.5,X.th.phi+d[1]));}
      else if(['+','=','-'].includes(e.key))X.th.dist=Math.max(10,Math.min(600,X.th.dist*(e.key==='-'?1.18:.85)));else return;
      e.preventDefault();paint();
    };
    details.bind(X);
    const ro=new ResizeObserver(()=>details.resize(X));ro.observe(frame);
    select(view==='cameras'?'platform':view==='lenses'?'all':view);
    return ()=>{X.mode='closed';ro.disconnect();cancelAnimationFrame(X.raf);X.afterDraw=null;preview.dispose();
      details.dispose(world);details.dispose(X.G.shapes);R.dispose();R.forceContextLoss();};
  }
  return {open};
})();
