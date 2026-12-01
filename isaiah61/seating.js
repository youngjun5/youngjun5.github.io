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
  const deckHeight=1.2;
  const stageBar={left:240,right:494,back:143,front:193};
  const {left,right,back,front:downstage}=stageBar;
  region('STAGE', ivory, deckHeight, [367,169], polygon([[337,108],[397,108],[397,back],[right,back],[right,downstage],[397,downstage],[397,309],[337,309],[337,downstage],[left,downstage],[left,back],[337,back]]));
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
  // 한 쌍씩 배정해 좌우 대칭을 보존한다. 중앙 블록도 중심선 양쪽을 쌍으로 센다.
  const seatPairs = [['A','B'],['C1','E1'],['C2','E2'],['D','D'],
    ['F1','H1'],['F2','H2'],['F3','H3'],['G1','G1'],['G2','G2'],['G3','G3']];
  const pairTarget = 5000;
  let chairLayout;
  function seatRows(left, right, pitch) {
    const r=regions.find(r=>r.label===left);
    const xs=[], ys=[];
    for(const [, ...args] of r.commands)for(let i=0;i<args.length;i+=2){xs.push(args[i]);ys.push(args[i+1]);}
    const xmin=Math.min(...xs), xmax=Math.min(367,Math.max(...xs)), ymin=Math.min(...ys), ymax=Math.max(...ys);
    const bend=left==='A'?.0016:left.startsWith('C')?.0011:.00052;
    const stepZ=pitch*1.6, span=x=>bend*(x-367)**2;
    const labelHalf=r.label.length===1?13:20;
    const rows=[];
    for(let z=ymin;z<=ymax+span(xmin);z+=stepZ){
      let run=[];
      for(let x=367-pitch/2; x>=xmin; x-=pitch){
        if(x>xmax)continue;
        const y=z-span(x), slope=-2*bend*(x-367), angle=Math.atan(slope);
        // 금형의 네 모서리와 여유 폭을 도면 안에서 검사한다 (도면 1px ≈ 0.153m).
        const c=Math.cos(angle),s=Math.sin(angle);
        const fits=(Math.abs(x-r.anchor[0])>labelHalf+2.5 || Math.abs(y-r.anchor[1])>15.5) &&
          [-1,1].every(i=>[-1,1].every(j=>hit.isPointInPath(r.path,x+i*1.8*c-j*2.1*s,y+i*1.8*s+j*2.1*c)));
        if(fits)run.push({x,y,angle});
        else if(run.length){rows.push({left,right,seats:run});run=[];}
      }
      if(run.length)rows.push({left,right,seats:run});
    }
    return rows;
  }
  function seatsByRegion() {
    if(chairLayout)return chairLayout;
    // 도면 비율에서 좌우 약 0.54m, 앞뒤 약 0.86m. 실제 지정석 번호는 제공되지 않았다.
    const rows=seatPairs.flatMap(([l,r])=>seatRows(l,r,3.5));
    const capacity=rows.reduce((sum,row)=>sum+row.seats.length,0);
    let assigned=0;
    for(const row of rows){
      const share=row.seats.length*pairTarget/capacity;
      row.count=Math.floor(share);row.remainder=share-row.count;assigned+=row.count;
    }
    const byRemainder=rows.slice().sort((a,b)=>b.remainder-a.remainder);
    for(let i=0;i<pairTarget-assigned;i++)byRemainder[i].count++;
    const layout=new Map();
    for(const [l,r] of seatPairs){layout.set(l,[]);layout.set(r,[]);}
    for(const row of rows){
      const start=Math.floor((row.seats.length-row.count)/2);
      for(const seat of row.seats.slice(start,start+row.count)){
        layout.get(row.left).push(seat);
        layout.get(row.right).push({x:734-seat.x,y:seat.y,angle:-seat.angle});
      }
    }
    chairLayout=layout;
    return layout;
  }

  function buildChairs(T,pl,world,toM) {
    const layout=seatsByRegion(), geometry=plasticChairGeometry(T);
    const material=new T.MeshPhongMaterial({color:0x567782,specular:0x53666c,shininess:34,side:T.DoubleSide});
    // 전체 보기에서는 좌판과 등판의 윤곽만 그려 작은 화면의 부하를 줄인다.
    const distant=new T.BufferGeometry();
    distant.setAttribute('position',new T.Float32BufferAttribute([
      -.21,.43,-.20,.21,.43,-.20,-.21,.43,.16,.21,.43,.16,
      -.19,.79,.21,.19,.79,.21,-.18,0,.17,.18,0,.17
    ],3));distant.setIndex([0,2,1,1,2,3,2,4,3,3,4,5,2,6,0,3,1,7]);distant.computeVertexNormals();
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
    const ctx=shadowCanvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,6,32,32,32);
    fade.addColorStop(0,'rgba(0,0,0,.32)');fade.addColorStop(.55,'rgba(0,0,0,.20)');fade.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
    const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});
    const shadowShape=new T.PlaneGeometry(.61,.66);shadowShape.rotateX(-Math.PI/2);shadowShape.translate(.025,.008,.025);
    const transform=new T.Object3D(), blocks=[];
    const frustum=new T.Frustum(),vp=new T.Matrix4();
    world.userData.chairs={
      geometries:[geometry,distant],blocks,
      update(cam,screenHeight){
        vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
        const detailDistance=screenHeight*.46/(2*Math.tan(cam.fov*Math.PI/360)*10);
        for(const {mesh,shadow,bounds} of blocks){
          mesh.visible=frustum.intersectsBox(bounds);
          if(mesh.visible){
            shadow.visible=bounds.distanceToPoint(cam.position)<detailDistance;
            mesh.geometry=shadow.visible?geometry:distant;
          }
        }
      }
    };
    for(const [label,seats] of layout){
      const r=regions.find(r=>r.label===label),mesh=new T.InstancedMesh(distant,material,seats.length);
      const bounds=new T.Box3();
      mesh.name='좌석 '+label;mesh.userData.section=label;
      // r128의 인스턴스 컬링은 개별 의자가 아닌 원본 형상만 참조한다.
      mesh.frustumCulled=false;
      seats.forEach(({x,y,angle},i)=>{
        const [mx,mz]=toM(pl,...fraction(pl,x,y));
        transform.position.set(mx,r.height,mz);transform.rotation.y=-angle;transform.updateMatrix();
        mesh.setMatrixAt(i,transform.matrix);bounds.expandByPoint(transform.position);
      });
      mesh.instanceMatrix.needsUpdate=true;world.add(mesh);
      const shadow=new T.InstancedMesh(shadowShape,shadowMat,seats.length);
      shadow.instanceMatrix=mesh.instanceMatrix;shadow.frustumCulled=false;mesh.add(shadow);
      bounds.expandByScalar(.82);
      const [x,z]=toM(pl,...fraction(pl,...r.anchor));
      blocks.push({label,mesh,shadow,bounds,x,z});
    }
  }
  // 한 장으로 이어지는 곡면 좌판·등판. 등판 윗부분에는 손잡이 구멍을 남긴다.
  function plasticChairGeometry(T) {
    const positions=[],indices=[];
    const vertex=(x,y,z)=>{positions.push(x,y,z);return positions.length/3-1;};
    const quad=(a,b,c,d)=>indices.push(a,b,d,b,c,d);
    const columns=[-1,-.77,-.34,.34,.77,1];
    const bands=[
      // 반폭, 중심 높이, 앞뒤 위치, 가장자리 들림, 가장자리의 전후 변화
      [.185,.395,-.216,.010,.025],[.226,.435,-.192,.016,.024],
      [.226,.417,.052,.031,-.012],[.203,.446,.148,.032,-.026],
      [.201,.510,.180,.010,-.036],[.211,.690,.215,.003,-.053],
      [.191,.747,.222,.000,-.052],[.186,.789,.224,-.018,-.051]
    ];
    const skin=bands.map(([w,y,z,lift,sweep])=>columns.map(t=>vertex(t*w,y+t*t*lift,z+t*t*sweep)));
    for(let j=0;j<skin.length-1;j++)for(let k=0;k<columns.length-1;k++){
      if(j===5 && k===2)continue;
      quad(skin[j][k],skin[j+1][k],skin[j+1][k+1],skin[j][k+1]);
    }
    // 바깥 테두리에 두께를 주고 각진 하단을 둥근 등판과 연결한다.
    const rim=[];
    for(let k=0;k<columns.length;k++)rim.push(skin[0][k]);
    for(let j=1;j<skin.length;j++)rim.push(skin[j][columns.length-1]);
    for(let k=columns.length-2;k>=0;k--)rim.push(skin[skin.length-1][k]);
    for(let j=skin.length-2;j>0;j--)rim.push(skin[j][0]);
    const lip=rim.map(i=>vertex(positions[i*3],positions[i*3+1],positions[i*3+2]));
    const underside=rim.map(i=>vertex(positions[i*3]*.99,positions[i*3+1]-.018,positions[i*3+2]+.012));
    for(let i=0;i<rim.length;i++){const next=(i+1)%rim.length;quad(lip[i],lip[next],underside[next],underside[i]);}
    // 네 다리는 바닥 쪽으로 벌어지며 아래로 갈수록 가늘어진다.
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const ring=(x,y,z,hx,hz)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([dx,dz])=>vertex(x+dx*hx,y,z+dz*hz));
      const foot=ring(sx*.204,.003,sz*.186,.013,.016), hip=ring(sx*.169,.44,sz*.13,.030,.031);
      for(let k=0;k<4;k++){const next=(k+1)%4;quad(foot[k],foot[next],hip[next],hip[k]);}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  function buildStageScreen(T,pl,world,toM,redraw){
    const [leftX,backZ]=toM(pl,...fraction(pl,stageBar.left,stageBar.back));
    const [rightX,frontZ]=toM(pl,...fraction(pl,stageBar.right,stageBar.front));
    const deckDepth=frontZ-backZ,halfWidth=(rightX-leftX)*.92/2;
    // The tips sweep downstage around a roughly 60° arc across the stage bar.
    const sag=deckDepth*.62,radius=(halfWidth**2+sag**2)/(2*sag);
    const halfAngle=Math.asin(halfWidth/radius),arcWidth=2*radius*halfAngle;
    const trim=.09,base=.32,faceWidth=arcWidth-2*trim,faceHeight=faceWidth/4.5;
    const segments=64,thickness=.32;
    const screen=new T.Group();
    screen.name='커브드 와이드 LED 스크린';
    // The rear extension of the T-stage supports the centre cabinet behind the stage bar.
    screen.position.set((leftX+rightX)/2,deckHeight,backZ+.12);

    // The audience is at +Z. Both wings curl downstage and the cabinet stands on the deck.
    const footprint=new T.Shape();
    for(let i=0;i<=segments;i++){
      const a=(i/segments*2-1)*halfAngle,x=radius*Math.sin(a),z=radius*(1-Math.cos(a));
      if(i===0)footprint.moveTo(x,-z);else footprint.lineTo(x,-z);
    }
    for(let i=segments;i>=0;i--){
      const a=(i/segments*2-1)*halfAngle;
      footprint.lineTo((radius+thickness)*Math.sin(a),(radius+thickness)*Math.cos(a)-radius);
    }
    footprint.closePath();
    const shell=new T.ExtrudeGeometry(footprint,{depth:base+faceHeight+trim,bevelEnabled:false});
    shell.rotateX(-Math.PI/2);
    screen.add(new T.Mesh(shell,new T.MeshLambertMaterial({color:0x252629})));

    const face=new T.PlaneGeometry(1,1,segments,8),vertices=face.attributes.position;
    const colors=[];
    for(let i=0;i<vertices.count;i++){
      const u=vertices.getX(i),v=vertices.getY(i)+.5,a=u*faceWidth/radius;
      vertices.setXYZ(i,radius*Math.sin(a),base+v*faceHeight,radius*(1-Math.cos(a))+.012);
      const wash=Math.exp(-((u+.24)**2/.14+(v-.85)**2/.34));
      const light=.71+.17*v+.24*wash;
      colors.push(.31*light,.365*light,.39*light+.012*v);
    }
    vertices.needsUpdate=true;face.computeVertexNormals();
    face.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    // The four-by-two cabinet atlas is mipmapped so individual diodes resolve only up close.
    const cabinet=new T.TextureLoader().load('media/led-cabinets.png',redraw);
    cabinet.wrapS=cabinet.wrapT=T.RepeatWrapping;
    cabinet.repeat.set(Math.round(faceWidth/.5)/4,Math.round(faceHeight)/2);
    const panel=new T.Mesh(face,new T.MeshPhongMaterial({
      map:cabinet,vertexColors:true,color:0x616771,emissiveMap:cabinet,emissive:0x252d33,specular:0x0c1014,shininess:12
    }));
    panel.name='스크린 발광면';screen.add(panel);world.add(screen);
  }

  // 단면과 상판 UV가 2D 도면과 같은 경로·같은 좌표 변환을 사용한다.
  function build(T,pl,texture,world,{toM,fromM,mPerFrac,redraw,fill,interactive}) {
    const [fw,fh]=mPerFrac(pl);
    const top = new T.MeshPhongMaterial({map:texture,specular:0x080808});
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
    buildStageScreen(T,pl,world,toM,redraw);
    const [left,back]=toM(pl,...fraction(pl,stageBar.left,stageBar.back));
    const [right,front]=toM(pl,...fraction(pl,stageBar.right,stageBar.front));
    ConferenceLighting.build(T,world,pl.real,{left,right,back,front},fill,interactive);
    buildChairs(T,pl,world,toM);
  }
  return {paint,build,heightAt,fraction,floor};
})();
