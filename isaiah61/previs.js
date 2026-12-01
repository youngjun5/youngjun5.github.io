// Camera-position previews share the hall geometry and the plot's persisted pins.
const HallPrevis = (() => {
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function mount(T,{dialog,frame,scene,model,paint,details,setFrameOnly,start=false}){
    const panel=dialog.querySelector('.hall-camera-panel'),toggle=dialog.querySelector('[data-camera-mode]');
    const cameras=details.cameras||[],drafts=new Map(),originals=new Map(),bodies=new Map(),markers=new Map();
    let active=null,opened=false,previewRenderer=null,previewCamera=null,frustum=null,disposed=false,previewWidth=0,capture=null,captureCleanup=null;
    const rig=model.userData.lighting,lightSelect=dialog.querySelector('[data-hall-light]');
    const lights=rig?{mode:'all',moving:false}:null;
    let motionTimer=0,phase=0,lastTick=0,motionOverride=null;
    function tick(){
      const now=performance.now();
      if(!document.hidden){phase+=Math.min((now-lastTick)/1000,.25);rig.update(phase);paint();}
      lastTick=now;
    }
    function setMotion(value){
      clearInterval(motionTimer);lights.moving=value;
      if(value){lastTick=performance.now();motionTimer=setInterval(tick,80);}
    }
    function sceneMode(mode){
      if(!lights)return;lights.mode=mode;rig.setMode(mode);
      if(lightSelect)lightSelect.value=mode;
      setMotion(motionOverride??(mode==='stage'&&!matchMedia('(prefers-reduced-motion: reduce)').matches));
      refreshExposure();paint();
    }
    if(lightSelect)lightSelect.onchange=()=>sceneMode(lightSelect.value);
    const layer=document.createElement('div');layer.className='hall-camera-markers';frame.after(layer);
    const group=new T.Group();scene.add(group);
    const bodyGeo=new T.BoxGeometry(.42,.25,.4),postGeo=new T.CylinderGeometry(.035,.045,1,8),lensGeo=new T.CylinderGeometry(.1,.1,.2,14);
    lensGeo.rotateX(Math.PI/2);
    const bodyMat=new T.MeshStandardMaterial({color:0xc2ced0,roughness:.6}),postMat=new T.MeshStandardMaterial({color:0x657478});
    const options=details.members||[];
    const cameraName=c=>c.label||'CAM '+c.no;
    const focalStops=[16,24,35,50,70,85,135,200];
    const reference=details.makeReference();reference.traverse(o=>o.layers.set(4));scene.add(reference);
    const at=details.coords;
    const eye=c=>{const d=drafts.get(c.ref),p=at(c);return {...p,y:details.elevation(p.x,p.z)+d.height};};
    function makeDraft(c){
      const p=at(c),height=clamp(Number(c.height)||1.6,.3,6),ground=details.elevation(p.x,p.z);
      return {...CameraOptics.normalize(c.optics),exposure:FX3.normalize(c.exposure),lensId:c.optics?.lensId||'',rot:((Number(c.rot)||0)%360+360)%360,height,
        tilt:Number.isFinite(c.tilt)?clamp(c.tilt,-85,85):CameraOptics.aim({...p,y:ground+height},details.target).tilt,
        saved:!!c.optics?.saved,legacy:!!c.optics?.legacy,dirty:false};
    }
    for(const c of cameras){
      const d=makeDraft(c);drafts.set(c.ref,d);originals.set(c.ref,{...d});
      const rig=new T.Group(),body=new T.Group(),post=new T.Mesh(postGeo,postMat),box=new T.Mesh(bodyGeo,bodyMat),lens=new T.Mesh(lensGeo,postMat);
      lens.position.z=-.3;body.add(box,lens);rig.add(post,body);rig.traverse(o=>o.layers.set(2));group.add(rig);bodies.set(c.ref,{rig,post,body});
      const b=document.createElement('button');b.type='button';b.textContent=cameraName(c);b.setAttribute('aria-label',`${cameraName(c)} 화각 미리보기`);b.setAttribute('aria-pressed','false');
      b.onclick=()=>{choose(c.ref);show(true);};layer.append(b);markers.set(c.ref,b);
    }
    panel.innerHTML=`<div class="previs-heading"><div><span>촬영 전 프리뷰</span><h3>화각 · 노출</h3></div><span class="previs-format">16:9</span></div>
      <div class="previs-camera-list" aria-label="미리볼 카메라">${cameras.map(c=>`<button type="button" data-preview-camera="${esc(c.ref)}" aria-pressed="false">${esc(cameraName(c))}</button>`).join('')}</div>
      <div class="previs-empty" ${cameras.length?'hidden':''}>플랏에 카메라를 배치하면 해당 위치의 예상 화면을 볼 수 있습니다.</div>
      <div class="previs-content" hidden><div class="previs-monitor" role="group" tabindex="0" aria-label="카메라 구도 조정" aria-description="드래그 또는 방향키로 좌우·상하 회전, 휠 또는 더하기와 빼기 키로 렌즈 줌"><div class="previs-canvas"></div><div class="previs-guides" aria-hidden="true"></div><div class="previs-monitor-label"><strong data-frame-label></strong><span>3D 예상 프레임</span></div></div>
      <p class="previs-gesture-hint">드래그로 좌우·상하 회전 · 휠로 렌즈 줌</p>
      <div class="previs-metrics"><span data-angle-h></span><span data-angle-v></span></div><p class="previs-location" data-position></p><div class="previs-controls">${FX3.markup(rig)}
      <label class="previs-assigned" ${cameras.some(c=>c.lenses?.length)?'':'hidden'}><span data-lens-list-title>배정 렌즈</span><select data-assigned-lens aria-label="배정 렌즈"></select><small data-lens-note></small></label>
      <form class="previs-form" novalidate><div class="previs-field-row"><label>초점거리 <span>mm</span><input name="focal" type="number" min="8" max="600" step=".1" inputmode="decimal" aria-label="렌즈 초점거리 mm" required></label>
      <label class="previs-sensor">센서 · 기록 영역<select data-sensor aria-label="센서 기록 영역"><option value="36">풀프레임 · 36mm</option><option value="23.5">APS-C · 23.5mm</option><option value="17.3">MFT · 17.3mm</option><option value="custom">촬상 가로 직접 입력</option></select></label></div>
      <label class="previs-custom" hidden>실제 촬상 가로 (mm)<input name="sensorWidth" type="number" min="4.8" max="60" step=".01" inputmode="decimal" aria-label="실제 촬상 가로 mm" required></label>
      <input class="previs-focal-slider" type="range" min="8" max="200" step="1" aria-label="초점거리 빠른 조정" data-focal-slider>
      <div class="previs-focal-presets" aria-label="초점거리 예시"></div>
      <label>바라볼 대상<select data-aim aria-label="바라볼 대상"><option value="">현재 방향 유지</option><option value="center">무대 중앙</option>${options.map(m=>`<option value="${esc(m.id)}">${esc([m.name||'담당 미정',m.part].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>
      <label class="previs-reference"><input type="checkbox" data-reference>무대 중앙에 1.7m 인물 표시</label>
      <details class="previs-adjust"><summary>높이 · 좌우 · 상하 조정</summary><div class="previs-pose-fields"><label>바닥 위 높이 (m)<input name="height" type="number" min=".3" max="6" step=".1" aria-label="카메라 높이 m" required></label><label>좌우 방향 (°)<input name="rot" type="number" min="0" max="359.9" step=".1" aria-label="카메라 좌우 방향" required></label><label>상하 각도 (°)<input name="tilt" type="number" min="-85" max="85" step=".1" aria-label="카메라 상하 각도" required></label></div></details>
      <div class="previs-actions">${details.saveCamera?'<button type="submit" class="previs-save">이 카메라에 저장</button>':''}<button type="button" data-restore>저장값 복원</button></div></form>
      <p class="previs-state" role="status"></p><button type="button" class="previs-export" data-export>예상 화면 크게 보기</button>
      <p class="previs-note">좌석배치도 기반 모형 · 실측 전<br>화각은 초점거리와 촬상 가로로 계산합니다. 실제 카메라의 영상 크롭을 반영해 입력하세요. 노출의 기준은 ISO 800 · F2.8 · 1/50초입니다. 조명 배치와 밝기는 현장 실측 전의 추정값입니다.</p></div></div>`;
    const q=s=>panel.querySelector(s),form=q('form'),field=n=>form.elements.namedItem(n);
    const monitor=q('.previs-canvas'),state=q('.previs-state'),save=q('.previs-save'),sensor=q('[data-sensor]');
    let renderHost=monitor;
    const round=v=>Math.round(v*10)/10;
    const selectedRange=d=>CameraOptics.lensRange(active?.lenses?.find(l=>l.id===d.lensId)?.name);
    function syncFocalRange(d){
      const range=selectedRange(d),slider=q('[data-focal-slider]');
      field('focal').min=range?.min??8;field('focal').max=range?.max??600;
      slider.min=field('focal').min;slider.max=range?.max??Math.max(200,d.focal);
      slider.step=range&&(range.min%1||range.max%1)?'.1':'1';
      slider.disabled=!!range&&range.min===range.max;slider.value=d.focal;
    }
    function focalButtons(){
      const r=selectedRange(drafts.get(active.ref));
      const stops=r?[...new Set([r.min,...focalStops.filter(f=>f>r.min&&f<r.max),r.max])]:focalStops;
      q('.previs-focal-presets').innerHTML=stops.map(f=>`<button type="button" data-focal="${f}">${f}mm</button>`).join('');
    }
    function lensNote(){
      const d=drafts.get(active.ref),lens=active.lenses?.find(l=>l.id===d.lensId),range=CameraOptics.lensRange(lens?.name);
      q('[data-lens-note]').textContent=lens?(range?`렌즈 범위 ${range.min}${range.max!==range.min?'–'+range.max:''}mm${d.focal<range.min||d.focal>range.max?' · 선택 초점거리는 범위 밖':''}`:'초점거리를 직접 입력하세요.'):'';
    }
    function syncControls(){
      if(!active)return;const d=drafts.get(active.ref);
      for(const n of ['focal','sensorWidth','height','rot','tilt'])field(n).value=n==='rot'?round(d[n])%360:round(d[n]);
      field('sensorWidth').value=d.sensorWidth;
      sensor.value=['36','23.5','17.3'].includes(String(d.sensorWidth))?String(d.sensorWidth):'custom';q('.previs-custom').hidden=sensor.value!=='custom';
      syncFocalRange(d);
      q('[data-aim]').value='';lensNote();update();
    }
    function refreshExposure(){
      if(!active)return;
      for(const root of [panel,capture])if(root)FX3.sync(root,drafts.get(active.ref).exposure,lights);
    }
    function bindExposure(root){
      root.addEventListener('change',e=>{
        const key=e.target.dataset.fx3;if(!active||!key)return;
        const d=drafts.get(active.ref);d.exposure=FX3.change(d.exposure,key,e.target.value);d.dirty=true;update();
      });
      root.addEventListener('click',e=>{
        const b=e.target.closest('[data-light-mode],[data-light-motion]');if(!lights||!b)return;
        if(b.hasAttribute('data-light-mode'))sceneMode(b.dataset.lightMode);
        else{motionOverride=!lights.moving;setMotion(motionOverride);refreshExposure();paint();}
      });
    }
    bindExposure(panel);
    function update(){
      if(!active)return;const d=drafts.get(active.ref),a=CameraOptics.angles(d);
      refreshExposure();
      q('[data-frame-label]').textContent=`${cameraName(active)} · ${d.focal}mm`;
      if(capture){capture.querySelector('[data-capture-title]').textContent=`${cameraName(active)} · ${d.focal}mm 예상 화면`;capture.querySelector('[data-capture-pose]').textContent=`좌우 ${round(d.rot)%360}° · 상하 ${round(d.tilt)}°`;capture.querySelector('[data-capture-state]').textContent=(details.viewer||active.temporary)?'내 미리보기에서만 변경됩니다.':d.dirty?'카메라 설정 변경 · 저장 전':'현재 카메라 설정';const button=capture.querySelector('[data-capture-save]');if(button)button.disabled=!form.checkValidity();}
      q('[data-angle-h]').textContent=`가로 ${a.horizontal.toFixed(1)}°`;q('[data-angle-v]').textContent=`세로 ${a.vertical.toFixed(1)}°`;
      q('[data-position]').textContent=[active.pos||'도면에 배치된 위치',active.operator].filter(Boolean).join(' · ');
      panel.querySelectorAll('[data-focal]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.focal)===d.focal)));
      const valid=form.checkValidity();if(save){save.hidden=!!active.temporary;save.disabled=!valid||!!active.temporary;}
      state.textContent=!valid?'입력값의 범위를 확인하세요.':active.temporary?'가상 시점 · 미리보기에만 적용':details.viewer?'팀 보기 · 변경은 내 미리보기에만 적용':d.dirty?'미리보기 변경 · 저장 전':d.saved?'저장된 카메라 설정':d.legacy?'기존 화각 기준 예시 · 센서와 렌즈 확인 후 저장':'예시 설정 · 센서와 렌즈 확인 후 저장';
      q('[data-restore]').textContent=originals.get(active.ref).saved?'저장값 복원':'예시값 복원';
      lensNote();updateGeometry();paint();
    }
    function choose(ref){
      active=cameras.find(c=>c.ref===ref)||null;q('.previs-content').hidden=!active;
      q('.previs-empty').hidden=!!active;
      if(!active)q('.previs-empty').textContent=cameras.length?'이 카메라는 현재 도면에 배치되지 않았습니다. 플랏에서 배치한 뒤 다시 열어주세요.':'플랏에 카메라를 배치하면 해당 위치의 예상 화면을 볼 수 있습니다.';
      panel.querySelectorAll('[data-preview-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.previewCamera===ref)));
      markers.forEach((b,id)=>b.setAttribute('aria-pressed',String(id===ref&&opened)));
      if(!active){if(frustum)frustum.visible=false;paint();return;}
      const listTitle=active.temporary?'현장 렌즈':'배정 렌즈';
      q('[data-lens-list-title]').textContent=listTitle;q('[data-assigned-lens]').setAttribute('aria-label',listTitle);
      q('.previs-assigned').hidden=!active.lenses?.length;
      q('[data-assigned-lens]').innerHTML='<option value="">직접 설정</option>'+(active.lenses||[]).map(l=>`<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
      q('[data-assigned-lens]').value=drafts.get(ref).lensId;focalButtons();
      syncControls();
    }
    function createRenderer(){
      if(previewRenderer)return;
      previewRenderer=new T.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true});previewRenderer.setPixelRatio(Math.min(devicePixelRatio||1,2));previewRenderer.outputEncoding=T.sRGBEncoding;
      previewRenderer.toneMapping=T.ACESFilmicToneMapping;previewRenderer.toneMappingExposure=.96;previewRenderer.setClearColor(0x172022);monitor.append(previewRenderer.domElement);
      previewRenderer.domElement.setAttribute('aria-hidden','true');
      previewCamera=new T.PerspectiveCamera(30,CameraOptics.aspect,.05,1000);previewCamera.layers.enable(4);
    }
    function show(value){
      opened=value;dialog.classList.toggle('is-previs',opened);panel.hidden=!opened;toggle.setAttribute('aria-pressed',String(opened));
      if(opened){try{createRenderer();}catch{q('.previs-empty').hidden=false;q('.previs-empty').textContent='카메라 화면을 불러오지 못했습니다. 3D를 닫고 다시 열어주세요.';q('.previs-content').hidden=true;}}
      markers.forEach((b,id)=>b.setAttribute('aria-pressed',String(active?.ref===id&&opened)));if(frustum)frustum.visible=opened&&!!active;
      paint();
    }
    const referenceToggle=q('[data-reference]');reference.visible=referenceToggle.checked=!options.length;
    referenceToggle.onchange=()=>{reference.visible=referenceToggle.checked;paint();};
    toggle.onclick=()=>show(!opened);
    panel.querySelectorAll('[data-preview-camera]').forEach(b=>b.onclick=()=>choose(b.dataset.previewCamera));
    q('.previs-focal-presets').onclick=e=>{
      const b=e.target.closest('[data-focal]');if(!active||!b)return;
      const d=drafts.get(active.ref);d.focal=Number(b.dataset.focal);d.dirty=true;syncControls();
    };
    q('[data-focal-slider]').oninput=e=>{if(!active)return;const d=drafts.get(active.ref);d.focal=Number(e.target.value);d.dirty=true;field('focal').value=d.focal;update();};
    form.oninput=e=>{
      if(!active||!e.target.name)return;const el=e.target;if(!el.checkValidity()){update();return;}
      const d=drafts.get(active.ref);d[el.name]=Number(el.value);d.dirty=true;
      if(el.name==='focal'){syncFocalRange(d);}
      if(['rot','tilt','height'].includes(el.name))q('[data-aim]').value='';update();
    };
    sensor.onchange=()=>{
      if(sensor.value==='custom'){q('.previs-custom').hidden=false;field('sensorWidth').focus();return;}
      const d=drafts.get(active.ref);d.sensorWidth=Number(sensor.value);d.dirty=true;syncControls();
    };
    q('[data-assigned-lens]').onchange=e=>{
      const d=drafts.get(active.ref);d.lensId=e.target.value;d.dirty=true;const r=CameraOptics.lensRange(active.lenses.find(l=>l.id===d.lensId)?.name);
      if(r)d.focal=clamp(d.focal,r.min,r.max);focalButtons();syncControls();
    };
    q('[data-aim]').onchange=e=>{
      if(!e.target.value)return;const m=options.find(m=>m.id===e.target.value),d=drafts.get(active.ref);
      const pos=m?at(m):null;const target=pos?{...pos,y:details.elevation(pos.x,pos.z)+1.55}:details.target;
      Object.assign(d,CameraOptics.aim(eye(active),target),{dirty:true});d.tilt=clamp(d.tilt,-85,85);field('rot').value=round(d.rot);field('tilt').value=round(d.tilt);update();
    };
    q('[data-restore]').onclick=()=>{drafts.set(active.ref,{...originals.get(active.ref)});q('[data-assigned-lens]').value=drafts.get(active.ref).lensId;focalButtons();syncControls();};
    // Turn the actual camera from its placed position; the hall overview remains independent.
    function turn(dx,dy,surface,fine=false){
      if(!active||disposed||!opened)return;const d=drafts.get(active.ref),a=CameraOptics.angles(d),scale=fine?.25:1;
      d.rot=((d.rot-dx/Math.max(surface.clientWidth,1)*Math.max(25,a.horizontal)*scale)%360+360)%360;
      d.tilt=clamp(d.tilt+dy/Math.max(surface.clientHeight,1)*Math.max(14,a.vertical)*scale,-85,85);d.dirty=true;
      field('rot').value=round(d.rot)%360;field('tilt').value=round(d.tilt);q('[data-aim]').value='';update();
    }
    function zoom(delta){
      if(!active||disposed||!opened)return;const d=drafts.get(active.ref);
      const range=selectedRange(d);d.focal=round(clamp(d.focal*Math.exp(-clamp(delta,-300,300)*.0015),range?.min??8,range?.max??600));d.dirty=true;
      field('focal').value=d.focal;syncFocalRange(d);update();
    }
    function bindNavigation(surface){
      let pointer=null;
      const down=e=>{if(!active||!opened||pointer||e.button!==0)return;e.preventDefault();surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};surface.classList.add('is-dragging');};
      const move=e=>{if(!pointer||pointer.id!==e.pointerId)return;e.preventDefault();const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;if(dx||dy)turn(dx,dy,surface,e.shiftKey);};
      const end=e=>{if(!pointer||pointer.id!==e.pointerId)return;const id=pointer.id;pointer=null;surface.classList.remove('is-dragging');if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);};
      const wheel=e=>{if(!active||!opened||e.ctrlKey)return;e.preventDefault();zoom(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?surface.clientHeight:1));};
      const key=e=>{const directions={ArrowLeft:[12,0],ArrowRight:[-12,0],ArrowUp:[0,12],ArrowDown:[0,-12]};if(directions[e.key])turn(...directions[e.key],surface,e.shiftKey);else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?80:-80);else return;e.preventDefault();e.stopPropagation();};
      const events={pointerdown:down,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,keydown:key};
      for(const [name,fn] of Object.entries(events))surface.addEventListener(name,fn);surface.addEventListener('wheel',wheel,{passive:false});
      return ()=>{if(pointer)end({pointerId:pointer.id});for(const [name,fn] of Object.entries(events))surface.removeEventListener(name,fn);surface.removeEventListener('wheel',wheel);};
    }
    const stopNavigation=bindNavigation(q('.previs-monitor'));
    form.onsubmit=e=>{
      e.preventDefault();if(!active||active.temporary||!details.saveCamera||!form.reportValidity())return;
      const d=drafts.get(active.ref),result=details.saveCamera(active.id,{...d,ref:active.ref});
      if(!result){state.textContent='카메라 배치가 변경되었습니다. 창을 다시 열어 확인하세요.';return;}
      active.id=result.id;d.saved=true;d.dirty=false;originals.set(active.ref,{...d});update();state.textContent='카메라 설정 저장됨 · 배치도에 반영';
      if(capture)capture.querySelector('[data-capture-state]').textContent='카메라 설정 저장됨 · 배치도에 반영';
    };
    function freeFrustum(){if(!frustum)return;scene.remove(frustum);frustum.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});frustum=null;}
    function updateGeometry(){
      for(const c of cameras){const d=drafts.get(c.ref),p=eye(c),b=bodies.get(c.ref),base=details.elevation(p.x,p.z),v=CameraOptics.direction(d.rot,d.tilt);
        b.rig.position.set(p.x,base,p.z);b.post.scale.y=d.height;b.post.position.y=d.height/2;b.body.position.y=d.height;
        const cam=new T.PerspectiveCamera();cam.position.set(p.x,p.y,p.z);cam.lookAt(p.x+v.x,p.y+v.y,p.z+v.z);b.body.quaternion.copy(cam.quaternion);
      }
      freeFrustum();if(!active)return;
      const d=drafts.get(active.ref),p=eye(active),v=CameraOptics.direction(d.rot,d.tilt),a=CameraOptics.angles(d),cam=new T.PerspectiveCamera(a.vertical,CameraOptics.aspect,.05,1000);
      cam.position.set(p.x,p.y,p.z);cam.lookAt(p.x+v.x,p.y+v.y,p.z+v.z);cam.updateMatrixWorld();
      const distance=clamp(Math.hypot(p.x,p.z)+2,5,16),size=CameraOptics.frame(distance,d);
      const tip=new T.Vector3(p.x,p.y,p.z),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new T.Vector3(x*size.width/2,y*size.height/2,-distance).applyMatrix4(cam.matrixWorld));
      const lines=[],faces=[];
      for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];lines.push(...tip.toArray(),...a.toArray(),...a.toArray(),...b.toArray());faces.push(...tip.toArray(),...a.toArray(),...b.toArray());}
      frustum=new T.Group();const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3));
      frustum.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xf3f6ee,transparent:true,opacity:.8,depthTest:false})));
      const volume=new T.BufferGeometry();volume.setAttribute('position',new T.Float32BufferAttribute(faces,3));frustum.add(new T.Mesh(volume,new T.MeshBasicMaterial({color:0xd5e8e5,transparent:true,opacity:.055,side:T.DoubleSide,depthWrite:false})));
      frustum.traverse(o=>o.layers.set(3));frustum.visible=opened;scene.add(frustum);
    }
    function beforeDraw(camera,w,h){
      camera.updateMatrixWorld();
      for(const c of cameras){const p=eye(c),point=new T.Vector3(p.x,p.y+.65,p.z).project(camera),b=markers.get(c.ref);
        b.hidden=point.z>1||point.z< -1||Math.abs(point.x)>.98||Math.abs(point.y)>.9;
        b.style.left=((point.x+1)*w/2)+'px';b.style.top=((1-point.y)*h/2)+'px';
      }
    }
    function draw(outputWidth=0){
      if(disposed||!opened||!active||!previewRenderer||!previewCamera)return;
      const w=outputWidth||renderHost.clientWidth;if(!w)return;const h=w/CameraOptics.aspect;
      if(previewWidth!==w){previewWidth=w;previewRenderer.setSize(w,h,false);}
      const d=drafts.get(active.ref),p=eye(active),v=CameraOptics.direction(d.rot,d.tilt);
      previewRenderer.toneMappingExposure=.96*FX3.gains(d.exposure).display;
      previewCamera.fov=CameraOptics.angles(d).vertical;previewCamera.updateProjectionMatrix();previewCamera.position.set(p.x,p.y,p.z);previewCamera.lookAt(p.x+v.x,p.y+v.y,p.z+v.z);
      // Overview labels, camera icons and the viewing volume are not part of the captured frame.
      const roofs=[];model.traverse(o=>{if(o.userData.roof){roofs.push([o,o.visible]);o.visible=true;}});
      previewCamera.updateMatrixWorld();model.userData.chairs?.update(previewCamera,h);previewRenderer.render(scene,previewCamera);for(const [o,v] of roofs)o.visible=v;
    }
    q('[data-export]').onclick=()=>{
      if(!previewRenderer||!active||capture)return;
      capture=document.createElement('dialog');capture.className='previs-capture';capture.setAttribute('aria-label','카메라 예상 프레임');
      capture.innerHTML=`<header><strong data-capture-title></strong><button type="button" aria-label="예상 프레임 닫기">×</button></header><div class="previs-monitor" role="group" tabindex="0" aria-label="큰 화면 카메라 구도 조정" aria-description="드래그 또는 방향키로 회전, 휠 또는 더하기와 빼기 키로 렌즈 줌"><div class="previs-canvas"></div><div class="previs-guides" aria-hidden="true"></div><div class="previs-monitor-label"><span>16:9 · 3D 예상 프레임</span><span data-capture-pose></span></div></div><p class="previs-gesture-hint">드래그로 좌우·상하 회전 · 휠로 렌즈 줌 · Shift로 미세 조정</p>${FX3.markup(rig)}<div class="previs-capture-actions"><p data-capture-state role="status"></p>${details.saveCamera&&!active.temporary?'<button type="button" data-capture-save>이 카메라에 저장</button>':''}<button type="button" data-capture-restore>카메라 설정 복원</button></div><p class="previs-note">현장 배치도 기반 3D 예상 프레임 · 실측 전</p>`;
      bindExposure(capture);
      capture.querySelector('header button').onclick=()=>capture.close();
      const surface=capture.querySelector('.previs-monitor'),stop=bindNavigation(surface),observer=new ResizeObserver(paint);
      renderHost=capture.querySelector('.previs-canvas');renderHost.append(previewRenderer.domElement);observer.observe(surface);
      capture.querySelector('[data-capture-save]')?.addEventListener('click',()=>form.requestSubmit());
      capture.querySelector('[data-capture-restore]').onclick=()=>q('[data-restore]').click();
      captureCleanup=()=>{setFrameOnly(false);stop();observer.disconnect();if(!disposed){monitor.append(previewRenderer.domElement);renderHost=monitor;paint();}capture?.remove();capture=null;captureCleanup=null;};
      capture.addEventListener('close',()=>captureCleanup?.(),{once:true});document.body.append(capture);capture.showModal();setFrameOnly(true);update();surface.focus({preventScroll:true});paint();
    };
    choose(details.requestedCamera||cameras[0]?.ref);updateGeometry();show(start);
    const resize=new ResizeObserver(paint);resize.observe(panel);
    return {beforeDraw,draw,dispose(){disposed=true;clearInterval(motionTimer);stopNavigation();captureCleanup?.();resize.disconnect();freeFrustum();scene.remove(group,reference);details.dispose(reference);bodyGeo.dispose();postGeo.dispose();lensGeo.dispose();bodyMat.dispose();postMat.dispose();previewRenderer?.dispose();previewRenderer?.forceContextLoss();layer.remove();}};
  }
  return {mount};
})();
