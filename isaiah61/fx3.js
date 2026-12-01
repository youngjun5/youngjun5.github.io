// Relative exposure at fixed scene luminance. Both monitor views share one display transform.
const FX3 = (() => {
  const isoValues=[80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000,12800,16000,20000,25600,32000,40000,51200,64000,80000,102400];
  const choices={
    mode:['iso','cine'],iso:isoValues,base:[800,12800],monitor:['ei','record'],
    aperture:[1.4,1.6,1.8,2,2.2,2.5,2.8,3.2,3.5,4,4.5,5,5.6,6.3,7.1,8,9,10,11,13,14,16,18,20,22],
    shutter:[4,5,6,8,10,13,15,20,24,25,30,40,48,50,60,80,100,120,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000]
  };
  const defaults={mode:'iso',iso:800,base:800,ei:800,aperture:2.8,shutter:50,monitor:'ei'};
  function eiValues(base){return isoValues.filter(n=>n>=base/4&&n<=base*4);}
  function normalize(input={}){
    const result={...defaults};
    for(const [key,values] of Object.entries(choices)){
      const value=typeof defaults[key]==='number'?Number(input?.[key]):input?.[key];
      if(values.includes(value))result[key]=value;
    }
    result.ei=eiValues(result.base).includes(Number(input?.ei))?Number(input.ei):result.base;
    return result;
  }
  function gains(s){
    const cine=s.mode==='cine';
    const record=((cine?s.base:s.iso)/800)*(50/s.shutter)*(2.8/s.aperture)**2;
    return {record,display:record*(cine&&s.monitor==='ei'?s.ei/s.base:1)};
  }
  const valueLabels={iso:'수동 ISO',cine:'Cine EI',ei:'EI 모니터',record:'기록 기준'};
  const optionText=(key,v)=>key==='shutter'?'1/'+v+'초':key==='aperture'?'F'+v:valueLabels[v]||v;
  const options=(key,values)=>values.map(v=>'<option value="'+v+'">'+optionText(key,v)+'</option>').join('');
  const field=(key,label)=>'<label data-fx-field="'+key+'">'+label+'<select data-fx3="'+key+'">'+options(key,choices[key]||[])+'</select></label>';
  function markup(rig){
    return '<section class="fx3-controls" aria-label="조명과 카메라 노출">'+
      (rig?'<div class="fx3-scenes" role="group" aria-label="행사장 조명"><button type="button" data-light-mode="all">전체 점등</button><button type="button" data-light-mode="stage">무대 조명만</button><button type="button" data-light-motion></button></div>':'')+
      '<div class="fx3-title"><strong>Sony FX3</strong><output data-fx-meter></output></div><div class="fx3-grid">'+
      field('mode','촬영 모드')+field('iso','ISO')+field('base','베이스 ISO')+field('ei','노출 지수 (EI)')+
      field('aperture','조리개')+field('shutter','셔터스피드')+field('monitor','표시 기준')+'</div><p class="fx3-hint" data-fx-hint hidden>EI 모니터는 노출 지수를 반영합니다. 기록 기준 화면은 베이스 ISO의 밝기를 보여줍니다.</p></section>';
  }
  function sync(root,s,lights){
    const cine=s.mode==='cine';
    const ei=root.querySelector('[data-fx3="ei"]');
    if(ei.dataset.base!==String(s.base)){ei.innerHTML=options('ei',eiValues(s.base));ei.dataset.base=s.base;}
    for(const el of root.querySelectorAll('[data-fx3]')){
      const key=el.dataset.fx3;
      el.value=String(s[key]);
      el.parentElement.hidden=key==='iso'?cine:['base','ei','monitor'].includes(key)&&!cine;
    }
    root.querySelector('[data-fx-hint]').hidden=!cine;
    const stops=n=>{const ev=Math.log2(n);return (ev>0?'+':'')+ev.toFixed(1).replace('-0.0','0.0')+' EV';};
    const {record,display}=gains(s);
    root.querySelector('[data-fx-meter]').textContent=(cine?'화면 '+stops(display)+' · 기록 ':'기준 대비 ')+stops(record);
    if(lights){
      for(const b of root.querySelectorAll('[data-light-mode]'))b.setAttribute('aria-pressed',String(b.dataset.lightMode===lights.mode));
      const motion=root.querySelector('[data-light-motion]');
      motion.textContent=lights.moving?'무빙 정지':'무빙 재생';
      motion.setAttribute('aria-label',lights.moving?'무빙헤드 움직임 정지':'무빙헤드 움직임 재생');
    }
  }
  function change(s,key,value){
    const next={...s,[key]:value};
    if(key==='base')next.ei=eiValues(Number(value))[eiValues(s.base).indexOf(s.ei)];
    return normalize(next);
  }
  return {normalize,gains,markup,sync,change};
})();
