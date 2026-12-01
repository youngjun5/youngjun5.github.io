// Concept rig in metres, positioned from the mapped stage and venue footprint.
const ConferenceLighting=(()=>{
  function build(T,world,room,stage,fill,interactive){
    const group=new T.Group();group.name='컨퍼런스 조명';world.add(group);
    const {left,right,back,front}=stage,center=(left+right)/2,half=(right-left)/2;
    const trim=Math.min(room.H-.9,13.1),frontZ=front+4,rearZ=back+2.8;
    const dark=new T.MeshPhongMaterial({color:0x25282c,specular:0x383c42,shininess:30});
    const alloy=new T.MeshPhongMaterial({color:0x6c7276,specular:0x798085,shininess:36});
    const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
    function batch(name,geometry,material,matrices){
      const obj=new T.InstancedMesh(geometry,material,matrices.length);obj.name=name;
      matrices.forEach((m,i)=>obj.setMatrixAt(i,m));group.add(obj);return obj;
    }
    const rails=[],rod=new T.CylinderGeometry(1,1,1,6),dummy=new T.Object3D();
    function bar(a,b,r){
      const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
      dummy.position.copy(p).lerp(q,.5);dummy.scale.set(r,v.length(),r);
      dummy.quaternion.setFromUnitVectors(up,v.normalize());dummy.updateMatrix();rails.push(dummy.matrix.clone());
    }
    for(const z of [frontZ,rearZ]){
      for(const [dy,dz] of [[0,-.22],[0,.22],[.34,0]])bar([left,trim+dy,z+dz],[right,trim+dy,z+dz],.044);
      for(let i=0;i<18;i++){
        const x=left+(right-left)*i/18,next=left+(right-left)*(i+1)/18;
        for(const sign of [-1,1])bar([x,trim+(i%2)*.34,z+(i%2?0:sign*.22)],[next,trim+((i+1)%2)*.34,z+(i%2?sign*.22:0)],.024);
      }
      for(const x of [left+2,center,right-2])bar([x,trim+.34,z],[x,room.H,z],.024);
    }
    batch('무대 전·후면 트러스',rod,alloy,rails);
    const houseBody=[],houseLens=[];
    for(let row=0;row<5;row++)for(let col=0;col<4;col++){
      const x=room.w*(col-1.5)*.22,z=-room.h*.43+row*room.h*.205;
      houseBody.push(new T.Matrix4().makeTranslation(x,room.H-.52,z));
      houseLens.push(new T.Matrix4().makeTranslation(x,room.H-.69,z));
    }
    const ceilingLamp=new T.MeshBasicMaterial({color:0xfff7e6});
    batch('객석 하이베이 · 하우징',new T.CylinderGeometry(.3,.52,.32,16),dark,houseBody);
    batch('객석 하이베이 · 발광부',new T.CylinderGeometry(.45,.45,.035,16),ceilingLamp,houseLens);
    if(interactive){
      const enclosure=new T.Mesh(new T.BoxGeometry(room.w+.1,room.H+.2,room.h+.1),new T.MeshPhongMaterial({color:0x4e5054,side:T.BackSide,shininess:2}));
      enclosure.position.y=room.H/2;enclosure.layers.set(4);group.add(enclosure);
      // Camera-only surfaces frame the LED wall and give the stage wash a backdrop.
      const width=Math.min(room.w-.8,right-left+22),height=trim-.9;
      const drape=new T.PlaneGeometry(width,height,Math.ceil(width*6),1);
      const pos=drape.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setZ(i,.105*Math.cos(pos.getX(i)*Math.PI*2/.84));
      drape.computeVertexNormals();
      const curtain=new T.Mesh(drape,new T.MeshPhongMaterial({color:0x15171c,specular:0x060608,shininess:4}));
      curtain.position.set(center,height/2,back-.8);curtain.layers.set(4);group.add(curtain);
      const spans=[];
      for(let z=-room.h/2+3;z<room.h/2;z+=9)spans.push(new T.Matrix4().makeTranslation(0,room.H-.22,z));
      const girders=batch('천장 보',new T.BoxGeometry(room.w,.42,.24),dark,spans);girders.layers.set(4);
    }
    const bodyGeo=new T.CylinderGeometry(.25,.31,.62,16),yokeGeo=new T.BoxGeometry(.09,.43,.12),baseGeo=new T.BoxGeometry(.8,.18,.43);
    const lensGeo=new T.CylinderGeometry(.225,.225,.038,20);
    const barrelGeo=new T.CylinderGeometry(.225,.175,.45,20),diodeGeo=new T.CylinderGeometry(.057,.057,.025,10);
    const rimGeo=new T.CylinderGeometry(.316,.33,.075,20);
    const coneGeo=new T.ConeGeometry(1,1,40,1,true);coneGeo.translate(0,-.5,0);
    // Faint shafts give the heads a visible direction while the real spotlights illuminate the surfaces.
    const movable=[];
    function fixture(kind,x,z,color,power,angle,targetX,targetZ,phase=0){
      const y=trim-.48;
      const base=new T.Mesh(baseGeo,dark);base.position.set(x,trim-.05,z);group.add(base);
      for(const dx of [-.36,.36]){const arm=new T.Mesh(yokeGeo,dark);arm.position.set(x+dx,trim-.28,z);group.add(arm);}
      const head=new T.Group();head.name=kind;head.position.set(x,y,z);group.add(head);
      head.add(new T.Mesh(bodyGeo,dark));
      const lensMaterial=new T.MeshBasicMaterial({color});
      if(kind==='LED 워시'){
        const rim=new T.Mesh(rimGeo,dark);rim.position.y=-.32;head.add(rim);
        const diodes=new T.InstancedMesh(diodeGeo,lensMaterial,7);
        for(let i=0;i<7;i++){const a=i*Math.PI/3,r=i===6?0:.17;diodes.setMatrixAt(i,new T.Matrix4().makeTranslation(r*Math.cos(a),-.366,r*Math.sin(a)));}
        head.add(diodes);
      }else{
        const profile=kind==='프론트 프로파일';
        if(profile){const barrel=new T.Mesh(barrelGeo,dark);barrel.position.y=-.49;head.add(barrel);}
        const face=new T.Mesh(lensGeo,lensMaterial);face.position.y=profile?-.73:-.32;
        if(profile)face.scale.set(.71,1,.71);
        head.add(face);
      }
      let spot,beam;
      if(interactive){
        spot=new T.SpotLight(color,power,48,angle,.64,1);spot.position.copy(head.position);group.add(spot,spot.target);
        if(kind==='무빙헤드'){
          const mat=new T.ShaderMaterial({
            uniforms:{tint:{value:new T.Color(color)},density:{value:.095}},
            vertexShader:'varying float height; varying vec3 eye; varying vec3 normalV; void main(){height=-position.y;vec4 mv=modelViewMatrix*vec4(position,1.);eye=-mv.xyz;normalV=normalMatrix*normal;gl_Position=projectionMatrix*mv;}',
            fragmentShader:[
              'uniform vec3 tint; uniform float density; varying float height; varying vec3 eye; varying vec3 normalV;',
              'void main(){float side=abs(dot(normalize(normalV),normalize(eye)));float fade=pow(1.-height,1.12)*smoothstep(0.,.055,height);gl_FragColor=vec4(tint, density*fade*pow(side,.48));',
              '#include <tonemapping_fragment>','#include <encodings_fragment>','}'
            ].join('\n'),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.FrontSide
          });
          beam=new T.Mesh(coneGeo,mat);beam.name='무빙헤드 빔';group.add(beam);
        }
      }
      const point=new T.Vector3(),dir=new T.Vector3();
      function aim(tx,tz){
        point.set(tx,1.3,tz);dir.copy(point).sub(head.position);const length=dir.length();dir.normalize();
        head.quaternion.setFromUnitVectors(down,dir);
        if(spot)spot.target.position.copy(point);
        if(beam){beam.position.copy(head.position).addScaledVector(dir,.34);beam.quaternion.copy(head.quaternion);const h=length-.34,r=h*Math.tan(angle*.80);beam.scale.set(r,h,r);}
      }
      aim(targetX,targetZ);
      if(beam)movable.push({beam,aim,targetX,targetZ,phase});
    }
    for(const i of [-1,0,1])fixture('프론트 프로파일',center+i*half*.72,frontZ,0xffe5cc,2.25,.35,center+i*half*.48,front-2.2);
    for(const i of [-1,1]){
      fixture('LED 워시',center+i*half*.88,rearZ,i<0?0x8bbafa:0xb5a0e7,2.15,.62,center+i*half*.61,front);
      fixture('무빙헤드',center+i*half*.55,rearZ,i<0?0x86b8ff:0xffcf96,3.2,.20,center+i*half*.20,front+2,i<0?0:2.4);
    }
    if(!interactive){coneGeo.dispose();return;}
    function update(seconds){
      for(const m of movable)m.aim(m.targetX+Math.sin(seconds*.43+m.phase)*half*.43,m.targetZ+Math.cos(seconds*.34+m.phase)*2.8);
    }
    function setMode(mode){
      const all=mode==='all';fill.ambient.intensity=all?.83:.045;fill.directional.intensity=all?.59:.035;
      ceilingLamp.color.setHex(all?0xfff7e6:0x25272a);
      for(const m of movable)m.beam.material.uniforms.density.value=all?.06:.17;
    }
    world.userData.lighting={setMode,update};setMode('all');update(0);
  }
  return {build};
})();
