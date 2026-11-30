/* 좌석배치도 원본 좌표(742 × 928). 기둥 중심을 기존 홀의 실측 좌표에 맞춘다. */
const hallSeating = (() => {
  const scale = 1.53;
  const center = [367, 473];
  const front = '#d5a650', rear = '#87683e', ivory = '#f2e6cd', floor = '#151619';
  const regions = [];
  function region(label, color, height, anchor, commands) {
    const path = new Path2D();
    for (const [op, ...args] of commands) path[op](...args);
    path.closePath();
    regions.push({label, color, height, anchor, commands, path});
  }
  function polygon(points) {
    return points.map(([x,y], i) => [i ? 'lineTo' : 'moveTo', x, y]);
  }
  function mirror(commands) {
    return commands.map(([op, ...args]) => [op, ...args.map((v,i) => i % 2 ? v : 734-v)]);
  }
  function pair(left, right, anchor, commands) {
    region(left, front, .12, anchor, commands);
    region(right, front, .12, [734-anchor[0],anchor[1]], mirror(commands));
  }
  region('STAGE', ivory, 1.2, [367,169], polygon([[337,108],[397,108],[397,143],[494,143],[494,193],[397,193],[397,309],[337,309],[337,193],[240,193],[240,143],[337,143]]));
  pair('A','B',[266,261],polygon([[213,212],[316,212],[325,222],[325,304],[320,309],[242,309],[222,294],[204,274],[202,230]]));
  pair('C1','E1',[206,376],[...polygon([[131,325],[216,325],[255,355],[255,447]]),['quadraticCurveTo',173,417,113,357]]);
  pair('C2','E2',[162,482],[...polygon([[89,418],[106,373]]),['quadraticCurveTo',169,432,255,463],...[[255,502],[227,533],[96,533],[89,518]].map(p=>['lineTo',...p])]);
  function rectangle(x,y,w,h) { return polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]); }
  region('D',front,.12,[367,390],rectangle(267,326,200,127));
  region('FOH',floor,.85,[307,523],rectangle(268,498,79,49));
  region('FOH',floor,.85,[427,523],rectangle(388,498,79,49));

  // 후방 세 열이 같은 곡선을 따라가도록 통로 양쪽 경계를 같은 식으로 만든다.
  const curve = (x,mid) => mid - .00052*(x-367)**2;
  function edge(x1,x2,mid) {
    const cx=(x1+x2)/2;
    return ['quadraticCurveTo',cx,curve(x1,mid)-.00104*(x1-367)*(cx-x1),x2,curve(x2,mid)];
  }
  for (const [letter,x1,x2] of [['F',77,255],['G',267,467],['H',479,657]]) {
    for (let i=0;i<3;i++) {
      const top=[557,652,740][i], bottom=[643,731,823][i], cx=(x1+x2)/2;
      const yTop=x=>i===0?top:curve(x,top), yBot=x=>i===2?bottom:curve(x,bottom);
      region(letter+(i+1),rear,[.35,.7,1.05][i],[cx,(yTop(cx)+yBot(cx))/2],[
        ['moveTo',x1,yTop(x1)],i===0?['lineTo',x2,top]:edge(x1,x2,top),
        ['lineTo',x2,yBot(x2)],i===2?['lineTo',x1,bottom]:edge(x2,x1,bottom)
      ]);
    }
  }
  const hit = document.createElement('canvas').getContext('2d');
  function origin(pl) {
    const r=pl.real, b=r.box;
    return [(b[0]+r.pillar[0]/r.w*(b[2]-b[0]))*pl.w,(b[1]+r.pillar[1]/r.h*(b[3]-b[1]))*pl.h];
  }
  function fraction(pl,x,y) {
    const [cx,cy]=origin(pl);
    return [(cx+(x-center[0])*scale)/pl.w,(cy+(y-center[1])*scale)/pl.h];
  }
  function heightAt(pl,fx,fy) {
    const [cx,cy]=origin(pl), x=(fx*pl.w-cx)/scale+center[0], y=(fy*pl.h-cy)/scale+center[1];
    return regions.find(r=>hit.isPointInPath(r.path,x,y))?.height || 0;
  }
  function paint(ctx,pl) {
    const [cx,cy]=origin(pl);
    ctx.save();
    ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.translate(-center[0],-center[1]);
    for(const [radius,width,color] of [[298,11,'#555452'],[283,2,ivory]]) {
      ctx.beginPath();ctx.arc(367,371,radius,Math.PI,2*Math.PI);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(const r of regions) {
      ctx.fillStyle=r.color;ctx.fill(r.path);
      if(r.label==='FOH'){
        ctx.save();ctx.setLineDash([4,3]);ctx.strokeStyle='#d8c49c';ctx.lineWidth=1.5;ctx.stroke(r.path);ctx.restore();
      }
      ctx.fillStyle=r.color===rear||r.label==='FOH'?ivory:'#281a0c';
      ctx.font='bold '+(r.label==='FOH'?14:25)+'px sans-serif';ctx.fillText(r.label,...r.anchor);
    }
    ctx.fillStyle=ivory;ctx.fillRect(354,460,26,26);
    ctx.font='bold 12px sans-serif';ctx.fillText('기둥',367,496);
    ctx.restore();
  }
  // 단면과 상판 UV가 2D 도면과 같은 경로·같은 좌표 변환을 사용한다.
  function build(T,pl,texture,world,{toM,fromM,mPerFrac}) {
    const [fw,fh]=mPerFrac(pl);
    const top = new T.MeshBasicMaterial({map:texture});
    for(const r of regions) {
      const shape=new T.Shape();
      for(const [op,...args] of r.commands) {
        const pts=[];
        for(let i=0;i<args.length;i+=2){
          const [x,z]=toM(pl,...fraction(pl,args[i],args[i+1]));pts.push(x,-z);
        }
        shape[op](...pts);
      }
      shape.closePath();
      const geometry=new T.ExtrudeGeometry(shape,{depth:r.height,bevelEnabled:false,curveSegments:24});
      geometry.rotateX(-Math.PI/2);
      const pos=geometry.attributes.position, uv=geometry.attributes.uv;
      const [fx0,fy0]=fromM(pl,0,0);
      for(let i=0;i<pos.count;i++)uv.setXY(i,fx0+pos.getX(i)/fw,1-fy0-pos.getZ(i)/fh);
      const side=new T.MeshLambertMaterial({color:r.label==='FOH'?'#9c8864':r.color});
      world.add(new T.Mesh(geometry,[top,side]));
    }
  }
  return {paint,build,heightAt,fraction,floor};
})();
