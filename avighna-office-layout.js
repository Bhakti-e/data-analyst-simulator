/* AVIGHNA office addition: role-neutral Three.js architecture and furniture. */
window.AvighnaOfficeLayout = (() => {
  const FRONT=8.68, EAST=15.10, MID=-.32, R=.22;
  const bounds=Object.freeze({minX:-8.65,maxX:14.80,minZ:-7.63,maxZ:7.63});
  const rows=[-4,0,4], cols=[-5,1,5];
  function build(T,scene,{role,camera,canvas,active=()=>true}={}){
    const design=new T.Group();design.name='AVIGHNA • Rooms and passage';scene.add(design);
    let enabled=true;const onFloor=()=>enabled&&active();
    const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.77,...options});
    const navy=mat(0x253746),frame=mat(0x24383a),white=mat(0xf1e8dc),divider=mat(0xe9daca),warm=mat(0xd59e79),panel=mat(0xdbc1ad),mineral=mat(0x9eac9c),desk=mat(0xf4e0bf);
    const glass=new T.MeshPhysicalMaterial({color:0xa4c6cf,roughness:.16,metalness:.04,opacity:.19,transparent:true,depthWrite:false,side:T.DoubleSide});
    const light=new T.MeshBasicMaterial({color:0xfff3dc});
    const unit=new T.BoxGeometry(1,1,1),geometries=new Map();
    function box(w,h,d,x,y,z,m,parent=design){
      const id=[w,h,d].join('/');if(!geometries.has(id))geometries.set(id,new T.BoxGeometry(w,h,d));
      const o=new T.Mesh(geometries.get(id),m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;
    }
    function texture(w,h,draw){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      draw(c.getContext('2d'),w,h);
      const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
    }
    function grain(bg,lite,shade,wood=false){
      const map=texture(128,64,(c,w,h)=>{
        c.fillStyle=bg;c.fillRect(0,0,w,h);
        let seed=317;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
        for(let i=0;i<(wood?59:2400);i++){const x=rand()*w,y=rand()*h;c.fillStyle=i%2?lite:shade;
          if(wood)c.fillRect(0,y,rand()*w+w/2,.36+rand()*.6);else c.fillRect(x,y,1.3,.6+rand());}
      });map.wrapS=map.wrapT=T.RepeatWrapping;return map;
    }
    const wood=mat(0xffffff,{map:grain('#dcc2a0','#faf0d251','#a9865e54',true)});
    const doorWood=mat(0xffffff,{map:grain('#c39c71','#f3d7ab43','#94684445',true)});
    const carpetMap=grain('#263d66','#92abd25e','#0c234c69');
    carpetMap.repeat.set(17,12);
    const carpetMat=mat(0xffffff,{map:carpetMap});
    const almost=(a,b,n=.018)=>Math.abs(a-b)<n;
    const atPod=(o)=>cols.some(x=>Math.abs(o.position.x-x)<1.23)&&rows.some(z=>Math.abs(o.position.z-z)<1.55);
    // Reuse existing room bones and office hardware. Restrict overrides to furniture/shell matches;
    // no changes to screen or engraved monitor textures.
    for(const o of [...scene.children]){
      if(!o.isMesh) continue;
      const p=o.position,g=o.geometry?.parameters||{},w=(g.width||0)*o.scale.x,h=(g.height||0)*o.scale.y,d=(g.depth||0)*o.scale.z;
      if(o===design)continue;
      if(w>17.5&&d>15.5&&((p.y<.01)||(p.y>3.5))){
        o.scale.x*=24.10/w;o.position.x=3.05;continue;
      }
      if(w>17.5&&h>3&&Math.abs(p.z)>7.8){
        o.scale.x*=24.10/w;o.position.x=3.05;o.material=white;continue;
      }
      if((p.x>8.76&&p.x<9.14)||(role==='engineering'&&p.x>10.9&&p.x<13.1&&p.y<2.3)){
        o.position.x+=6.15;continue;
      }
      if(role==='engineering'&&p.z>=-7.16&&p.z<=-6.15&&p.x>=-7.4&&p.x<=-4.0){o.visible=false;continue;}
      if(p.y<.038&&p.y>0&&(!almost(w,18,.15))){o.visible=false;continue;}
      if(atPod(o)){
        if((almost(w,2.45,.025)&&almost(d,1.13))||(almost(w,2.42)&&h<.09))o.material=wood;
        if(w>2.2&&w<2.5&&h<.34&&h>.025&&d<.085&&p.y>1.04){o.material=divider;if(h>.20){o.scale.y*=.73;o.position.y-=.035;}}
        if(almost(w,.55,.035)&&(almost(h,.11,.045)||almost(h,.57,.04)))o.material=navy;
      }
    }
    const fl=new T.Mesh(new T.PlaneGeometry(24.1,15.94),carpetMat);fl.position.set(3.04,.035,0);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;design.add(fl);
    // Pale low partitions and plants give the work pods a distinct silhouette from classroom rows.
    const trunk=mat(0x79694f),pot=mat(0xe6e2d6),soil=mat(0x6e6856),greens=[0x4a6b44,0x5f804a,0x78975b].map(c=>mat(c));
    const leafG=new T.SphereGeometry(1,8,6);
    function plant(x,y,z,size){
      const geo=new T.CylinderGeometry(size*.82,size*.63,size*1.24,9);
      const potMesh=new T.Mesh(geo,pot);potMesh.position.set(x,y+size*.62,z);design.add(potMesh);
      const ground=new T.Mesh(new T.CircleGeometry(size*.69,9),soil);ground.rotation.x=-Math.PI/2;ground.position.set(x,y+size*1.245,z);design.add(ground);
      box(size*.14,size*2,size*.14,x,y+size*2.18,z,trunk);
      for(let i=0;i<7;i++){const ang=i*2.399,leaf=new T.Mesh(leafG,greens[i%3]);leaf.scale.set(size*.61,size*.25,size*.41);
       leaf.position.set(x+size*.53*Math.cos(ang),y+size*(2.3+(i%3)*.36),z+size*.53*Math.sin(ang));leaf.rotation.set(i*.24,ang,i%2?.42:-.42);design.add(leaf);}
    }
    for(const z of rows)for(const x of cols){
      // Low rear dividers, not a wall; screen viewing lines remain open from either aisle.
      if(role!=='engineering')box(2.41,.27,.056,x,1.05,z-.51,divider);
      box(.042,.17,.41,x-1.16,1.005,z-.275,divider);
      plant(x-1.01,.914,z-.39,.057);
    }
    // Grounded solid outer shell segments at the extension seam, and dressed room floors.
    box(6.09,.13,15.98,12.05,3.61,0,white);
    box(6.26,3.48,.16,12.0,1.73,-7.96,white);
    box(6.26,3.48,.16,12.0,1.73,7.96,white);
    box(EAST-FRONT,3.46,.12,(EAST+FRONT)/2,1.73,MID,white);
    const passageMat=mat(0x8f9b9b,{roughness:.92});
    box(2.05,.009,15.84,7.59,.043,0,passageMat);
    for(const z of [-5.9,-1.9,2.1,6.1]){
      box(.31,.05,2.15,7.58,3.45,z,frame);box(.23,.025,2.05,7.58,3.414,z,light);
    }
    const fixtures=[],rooms=[],targets=[],solids=[];
    const block=(x0,x1,z0,z1)=>solids.push({x0,x1,z0,z1});
    function sign(title,sub,x,y,z,w=1.40){
      const map=texture(512,128,(c,W,H)=>{c.fillStyle='#253f41';c.fillRect(0,0,W,H);c.fillStyle='#f4f1e8';c.font='700 46px system-ui';c.fillText(title,15,56);c.fillStyle='#c5dbd4';c.font='400 28px system-ui';c.fillText(sub,15,103);});
      const o=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map}));o.position.set(x,y,z);o.rotation.y=-Math.PI/2;design.add(o);return o;
    }
    const blindMap=texture(32,128,(c,w,h)=>{c.fillStyle='#e9dfcf';c.fillRect(0,0,w,h);for(let i=0;i<h;i+=8){c.fillStyle='#fff0dd';c.fillRect(0,i,w,2);c.fillStyle='#b6a797';c.fillRect(0,i+6,w,1);}});
    const blindMat=mat(0xffffff,{map:blindMap,side:T.DoubleSide});
    const nearData=(action)=>{targets.push(action);for(const m of action.meshes)m.userData.layoutAction=action;};
    function front(room,lo,hi,doorMin){
      const doorMax=doorMin+1.27;room.doorMin=doorMin;room.doorMax=doorMax;
      box(.13,.105,hi-lo,FRONT,2.91,(hi+lo)/2,frame);
      for(const section of [[lo,doorMin],[doorMax,hi]]){
        const [l,u]=section,w=u-l,mid=(u+l)/2;
        if(w<.25)continue;
        box(.064,2.72,w-.06,FRONT,1.44,mid,glass).renderOrder=8;
        box(.11,.11,w,FRONT,.075,mid,frame);
        for(const z of [l,u])box(.125,2.84,.08,FRONT,1.46,z,frame);
        if(w>2.25)box(.1,2.76,.052,FRONT,1.42,mid,frame);
        block(FRONT-.055,FRONT+.055,l,u);
      }
      const longest=(doorMin-lo>hi-doorMax)?[lo,doorMin]:[doorMax,hi];
      const span=longest[1]-longest[0]-.12,mid=(longest[1]+longest[0])/2;
      box(.13,.09,span,FRONT-.082,2.76,mid,frame);
      const blind=new T.Mesh(unit,blindMat);
      blind.position.set(FRONT-.075,2.67,mid);blind.scale.set(.023,.06,span-.04);design.add(blind);room.blind=blind;room.blindGoal=0;
      const control=box(.093,.24,.16,FRONT-.115,1.14,doorMax+.17,mineral);
      const switchFace=box(.017,.1,.088,FRONT-.165,1.14,doorMax+.17,light);
      nearData({room,kind:'blind',x:FRONT,z:doorMax+.17,meshes:[blind,control,switchFace]});
      const pivot=new T.Group();pivot.position.set(FRONT,0,doorMin+.04);design.add(pivot);
      const door=box(.082,2.69,1.16,0,1.362,.58,doorWood,pivot);door.castShadow=true;
      const handle1=box(.16,.044,.16,-.082,1.10,1.055,frame,pivot);
      const handle2=box(.16,.044,.16,.082,1.10,1.055,frame,pivot);
      box(.10,.055,1.22,FRONT,2.76,(doorMin+doorMax)/2,frame);
      const panel=sign(room.title,room.sub,FRONT-.081,2.42,(doorMin+doorMax)/2,1.40);
      room.pivot=pivot;room.doorGoal=0;
      nearData({room,kind:'door',x:FRONT,z:(doorMin+doorMax)/2,meshes:[door,handle1,handle2,panel]});
      rooms.push(room);fixtures.push({room,door:[doorMin,doorMax],blind:[longest[0],longest[1]]});
    }
    front({title:'Conference',sub:'Sprint kickoff & review'},-7.92,MID,-5.53);
    front({title:'Manager',sub:'Office & check-ins'},MID,7.92,2.19);
    block(FRONT,EAST,MID-.06,MID+.06);
    function table(x,z,w,d,m){
      box(w,.105,d,x,.793,z,m);
      for(const vx of [-1,1])for(const vz of [-1,1])box(.095,.76,.095,x+vx*(w/2-.16),.38,z+vz*(d/2-.16),frame);
      block(x-w/2,x+w/2,z-d/2,z+d/2);
    }
    function chair(x,z,angle=0){
      const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;design.add(g);
      box(.49,.075,.48,0,.44,0,navy,g);box(.49,.47,.065,0,.70,.233,navy,g);
      box(.07,.38,.07,0,.22,0,frame,g);
      box(.46,.07,.074,0,.055,0,frame,g);box(.074,.07,.46,0,.055,0,frame,g);
      block(x-.24,x+.24,z-.24,z+.24);
    }
    table(12.32,-4.70,1.45,2.90,desk);
    for(const z of [-5.66,-4.71,-3.75]){chair(11.22,z,-Math.PI/2);chair(13.42,z,Math.PI/2);}
    for(const x of [11.75,12.89]){box(.08,.12,.08,x,.91,-4.65,mineral);}
    box(.10,1.30,2.28,14.91,1.81,-4.66,frame);
    box(.105,1.14,2.12,14.854,1.81,-4.66,new T.MeshBasicMaterial({color:0x30414c}));
    for(let i=0;i<3;i++)box(.055,1.68,.60,14.91,1.68,-6.79+i*.71,i===1?warm:panel);
    table(12.62,4.36,2.20,.97,wood);
    chair(12.62,5.36,0);chair(12.03,3.40,Math.PI);chair(13.19,3.40,Math.PI);
    box(.78,.42,.071,12.64,1.145,4.48,frame);box(.16,.19,.10,12.64,.94,4.48,frame);
    plant(14.48,0,6.96,.23);plant(14.48,0,-1.02,.23);plant(7.55,.049,7.27,.16);
    block(14.26,14.7,6.74,7.18);block(14.26,14.7,-1.24,-.80);block(7.40,7.70,7.12,7.42);
    for(const item of [[12.15,-4.69,2.66,3.48],[12.15,4.09,2.26,2.96]]){
      const [x,z,w,d]=item;
      for(const u of [-1,1]){
        box(.105,.067,d,x+u*w/2,3.39,z,light);
        box(w,.067,.105,x,3.39,z+u*d/2,light);
        box(.036,.12,.036,x+u*w/2,3.473,z-u*d*.36,frame);
      }
    }
    const open=room=>room.doorGoal>0;
    const covering=room=>room.blindGoal>0;
    const word=a=>a.kind==='door'?(open(a.room)?'Close ':'Open ')+a.room.title.toLowerCase()+' door':(covering(a.room)?'Raise ':'Lower ')+a.room.title.toLowerCase()+' blinds';
    function flip(a){
      if(a.kind==='door'){
        if(open(a.room)&&camera&&Math.abs(camera.position.x-FRONT)<.45&&camera.position.z>a.room.doorMin-.13&&camera.position.z<a.room.doorMax+.13)return false;
        a.room.doorGoal=open(a.room)?0:1.38;
      }else a.room.blindGoal=covering(a.room)?0:1;
      return true;
    }
    function nearest(kind){
      if(!camera)return null;
      const p=camera.position;
      return targets.filter(a=>!kind||a.kind===kind).reduce((best,a)=>{
        const d=Math.hypot(a.x-p.x,a.z-p.z);
        return d<=2.05&&(!best||d<best.d)?{a,d}:best;
      },null)?.a||null;
    }
    const buttons=[];
    if(canvas&&camera){
      const hud=document.createElement('div');hud.className='av-office-room-controls';hud.hidden=true;
      Object.assign(hud.style,{position:'fixed',right:'clamp(12px,3vw,34px)',top:'max(100px,14vh)',zIndex:'5',display:'none',flexDirection:'column',gap:'6px'});
      for(const kind of ['door','blind']){
        const button=document.createElement('button');button.type='button';button.hidden=true;
        Object.assign(button.style,{background:'#163642',color:'#eef6f3',border:'1px solid #698d8c',borderRadius:'5px',padding:'9px 12px',font:'600 13px system-ui',minHeight:'44px'});
        button.onclick=()=>{const a=nearest(kind);if(onFloor()&&a)flip(a);};
        hud.append(button);buttons.push({kind,button});
      }
      document.body.append(hud);
      let start=null;
      const ray=new T.Raycaster(),cursor=new T.Vector2(),hits=targets.flatMap(a=>a.meshes);
      const down=e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId};};
      const up=e=>{
        const begin=start;start=null;
        if(!onFloor()||begin?.id!==e.pointerId||Math.hypot(begin.x-e.clientX,begin.y-e.clientY)>9)return;
        const r=canvas.getBoundingClientRect();
        if(!r.width||!r.height)return;
        cursor.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
        ray.setFromCamera(cursor,camera);
        const hit=ray.intersectObjects(hits,false).find(h=>h.distance<2.7);
        const a=hit?.object?.userData?.layoutAction;
        if(a&&Math.hypot(camera.position.x-a.x,camera.position.z-a.z)<2.2)flip(a);
      };
      canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);
      design.userData.unbind=()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);hud.remove();};
      design.userData.hud=hud;
    }
    function clear(x,z){
      if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)return false;
      if(solids.some(o=>x>o.x0-R&&x<o.x1+R&&z>o.z0-R&&z<o.z1+R))return false;
      for(const o of rooms){
        const t=o.pivot.rotation.y,u=Math.sin(t),v=Math.cos(t),a=x-FRONT,b=z-(o.doorMin+.04);
        const along=Math.max(0,Math.min(1.17,a*u+b*v));
        if(Math.hypot(a-along*u,b-along*v)<R+.052)return false;
      }
      return true;
    }
    function update(dt=.016){
      const blend=Math.min(1,dt*7);
      for(const o of rooms){
        o.pivot.rotation.y+=(o.doorGoal-o.pivot.rotation.y)*blend;
        const h=o.blind.scale.y+(o.blindGoal*2.52+.06-o.blind.scale.y)*blend;
        o.blind.scale.y=h;o.blind.position.y=2.70-h/2;
      }
      if(buttons.length){
        let any=false;for(const {kind,button} of buttons){const a=onFloor()?nearest(kind):null;
          button.hidden=!a;if(a){any=true;const title=word(a);if(button.textContent!==title)button.textContent=title;}}
        const hud=design.userData.hud;hud.hidden=!any;hud.style.display=any?'flex':'none';
      }
    }
    return {bounds,clear,update,roomFixtures:fixtures,
      setActive(next){enabled=!!next;if(!enabled&&design.userData.hud){design.userData.hud.hidden=true;design.userData.hud.style.display='none';}},
      interact(kind){const a=onFloor()?nearest(kind):null;return !!a&&flip(a);},
      dispose(){design.userData.unbind?.();design.removeFromParent();}};
  }
  return {build};
})();
