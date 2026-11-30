// Rectilinear lens, effective sensor width, and a fixed 16:9 recording gate.
const CameraOptics = (() => {
  const aspect=16/9,rad=Math.PI/180;
  const valid=v=>v!==null&&v!==''&&Number.isFinite(Number(v));
  const bounded=(v,fallback,min,max)=>valid(v)?Math.max(min,Math.min(max,Number(v))):fallback;
  const normalize=o=>({focal:bounded(o?.focal,35,8,600),sensorWidth:bounded(o?.sensorWidth,36,4.8,60)});
  function angles(options){
    const {focal,sensorWidth}=normalize(options);
    return {horizontal:2*Math.atan(sensorWidth/(2*focal))/rad,vertical:2*Math.atan(sensorWidth/aspect/(2*focal))/rad};
  }
  function frame(distance,options){const o=normalize(options),width=Math.max(0,distance)*o.sensorWidth/o.focal;return {width,height:width/aspect};}
  function direction(yaw,tilt){const a=yaw*rad,b=tilt*rad;return {x:Math.sin(a)*Math.cos(b),y:Math.sin(b),z:-Math.cos(a)*Math.cos(b)};}
  function aim(from,to){const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;return {rot:(Math.atan2(dx,-dz)/rad+360)%360,tilt:Math.atan2(dy,Math.hypot(dx,dz))/rad};}
  function lensRange(name){
    const m=String(name||'').match(/(\d+(?:\.\d+)?)\s*(?:[-–—~]\s*(\d+(?:\.\d+)?))?\s*mm\b/i);
    if(!m)return null;const min=Number(m[1]),max=Number(m[2]||m[1]);
    return min>=8&&max>=min&&max<=600?{min,max}:null;
  }
  function initial(saved,lenses=[],legacyAngle){
    const lens=lenses.find(l=>l.id===saved?.lensId)||(lenses.length===1?lenses[0]:null),range=lensRange(lens?.name);
    const oldAngle=Number(legacyAngle),legacy=!saved&&!range&&oldAngle>=10&&oldAngle<=140;
    const o=normalize(saved||{focal:legacy?Math.round(36/(2*Math.tan(oldAngle*rad/2))*10)/10:range?Math.max(range.min,Math.min(range.max,35)):35});
    return {...o,lensId:lens?.id||'',legacy,saved:valid(saved?.focal)&&valid(saved?.sensorWidth)};
  }
  return {aspect,normalize,angles,frame,direction,aim,lensRange,initial};
})();
