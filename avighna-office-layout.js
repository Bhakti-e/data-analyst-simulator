/* AVIGHNA office addition: role-neutral Three.js architecture and furniture. */
window.AvighnaOfficeLayout = (() => {
  const FRONT=9.32, EAST=19.34, MID=1.03, R=.22;
  const WIDTH=EAST+9, CENTER=(EAST-9)/2;
  const bounds=Object.freeze({minX:-8.65,maxX:EAST-.29,minZ:-7.63,maxZ:7.63});
  const rows=[-4,0,4], cols=[-5,1,5];
  function build(T,scene,{role,camera,canvas,active=()=>true}={}){
    const design=new T.Group();design.name='AVIGHNA • Rooms and passage';scene.add(design);
    let enabled=true;const onFloor=()=>enabled&&active();
    const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.77,...options});
    const navy=mat(0x253746),frame=mat(0x24383a),white=mat(0xf1e8dc),divider=mat(0xe9daca),warm=mat(0xd59e79),panel=mat(0xdbc1ad),mineral=mat(0x9eac9c),desk=mat(0xf4e0bf);
    const glass=new T.MeshPhysicalMaterial({color:0xa4c6cf,roughness:.16,metalness:.04,opacity:.19,transparent:true,depthWrite:false,side:T.DoubleSide});
    const light=new T.MeshBasicMaterial({color:0xfff5e5});
    const ceiling=mat(0xf0eee5,{emissive:0xddd6c7,emissiveIntensity:.38});
    const warmWall=mat(0xf2dfcd,{emissive:0x583824,emissiveIntensity:.12});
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
    const carpetMap=grain('#344c74','#92abd22a','#132f542a');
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
      // The old spare tabletop has no collision and clips into the rebuilt touchdown station.
      if(almost(p.x,-5)&&almost(p.y,.82)&&almost(p.z,6.1)&&almost(w,2.5)&&almost(d,1.5)){o.visible=false;continue;}
      if(w>17.5&&d>15.5&&((p.y<.01)||(p.y>3.5))){
        o.scale.x*=WIDTH/w;o.position.x=CENTER;if(p.y>3.5)o.material=ceiling;continue;
      }
      if(w>17.5&&h>3&&Math.abs(p.z)>7.8){
        o.scale.x*=WIDTH/w;o.position.x=CENTER;o.material=white;continue;
      }
      if((p.x>8.76&&p.x<9.14)||(role==='engineering'&&p.x>10.9&&p.x<13.1&&p.y<2.3)){
        o.position.x+=EAST-8.95;continue;
      }
      if(role==='engineering'&&p.z>=-7.16&&p.z<=-6.15&&p.x>=-7.4&&p.x<=-4.0){o.visible=false;continue;}
      if(p.y<.038&&p.y>0&&(!almost(w,18,.15))){o.visible=false;continue;}
      if(atPod(o)){
        if((almost(w,2.45,.025)&&almost(d,1.13))||(almost(w,2.42)&&h<.09))o.material=wood;
        if(w>2.2&&w<2.5&&h<.34&&h>.025&&d<.085&&p.y>1.04){o.material=divider;if(h>.20){o.scale.y*=.73;o.position.y-=.035;}}
        if(almost(w,.55,.035)&&(almost(h,.11,.045)||almost(h,.57,.04)))o.material=navy;
      }
    }
    const fl=new T.Mesh(new T.PlaneGeometry(WIDTH,15.94),carpetMat);fl.position.set(CENTER,.035,0);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;design.add(fl);
    // Pale low partitions and plants give the work pods a distinct silhouette from classroom rows.
    // Same pointed blades and visible stems as the west-wing plants.
    const foliage=[0x284c37,0x3a6347,0x527a50,0x6b915a].map(c=>mat(c,{side:T.DoubleSide,roughness:.56}));
    const twig=mat(0x577448),clay=mat(0xa47663),ceramic=mat(0xe6e2d6),earth=mat(0x574738);
    const leafG=new T.BufferGeometry(),points=[],indices=[],up=new T.Vector3(0,1,0);
    const stemGeometry=new T.CylinderGeometry(.55,1,1,6);
    for(let i=0;i<=10;i++){
      const u=i/10,w=.29*Math.pow(Math.sin(Math.PI*u),.90);
      for(const v of [-1,0,1])points.push(u,-.22*u*u+.082*(1-Math.abs(v))*Math.sin(Math.PI*u),w*v);
      if(i)for(let j=0;j<2;j++){const a=(i-1)*3+j,b=i*3+j;indices.push(a,a+1,b,b,a+1,b+1);}
    }
    leafG.setAttribute('position',new T.Float32BufferAttribute(points,3));leafG.setIndex(indices);leafG.computeVertexNormals();
    function cylinder(top,bottom,height,x,y,z,m,name){
      const o=new T.Mesh(new T.CylinderGeometry(top,bottom,height,14),m);
      o.position.set(x,y,z);o.name=name;design.add(o);return o;
    }
    function stem(a,b,width){
      const delta=b.clone().sub(a),o=new T.Mesh(stemGeometry,twig);
      o.scale.set(width,delta.length(),width);o.position.copy(a.clone().lerp(b,.5));
      o.quaternion.setFromUnitVectors(up,delta.normalize());o.name='Botanical branch';design.add(o);
    }
    function plant(x,y,z,size){
      const pot=size>.125?clay:ceramic;
      cylinder(size*.68,size*.49,size*1.34,x,y+size*.67,z,pot,'Botanical pot');
      const rim=new T.Mesh(new T.TorusGeometry(size*.646,size*.046,6,18),pot);
      rim.position.set(x,y+size*1.31,z);rim.rotation.x=-Math.PI/2;design.add(rim);
      cylinder(size*.59,size*.59,.021,x,y+size*1.331,z,earth,'Plant soil');
      const root=new T.Vector3(x,y+size*1.31,z),tip=new T.Vector3(x+.11*size,y+size*3.94,z+.13*size);
      stem(root,tip,size*.086);
      for(let i=0;i<12;i++){
       const angle=i*2.399+z*.85,u=i/11,height=y+size*(2.18+u*1.75),len=size*(.98+((i*7)%5)*.11);
       const a=new T.Vector3(x+u*.09*size,height,z+u*.11*size);
       const b=new T.Vector3(x+Math.cos(angle)*size*.43,height+size*(.22+.16*Math.sin(i*1.48)),z+Math.sin(angle)*size*.43);
       stem(a,b,size*.027);
       const m=new T.Mesh(leafG,foliage[i%4]);m.position.copy(b);m.rotation.order='YXZ';
       m.rotation.set((i%5-2)*.24,-angle,.24-.28*Math.cos(i*1.09));m.scale.set(len,len,len*.84);m.name='Pointed botanical leaf';design.add(m);
      }
    }
    // Retire the old polygonal floor plants in the underlying scenes.
    for(const o of scene.children){
      if(!o.isMesh||o.position.y<.08||o.position.y>1.5)continue;
      const p=o.position;
      if((Math.abs(Math.abs(p.x)-7.7)<.42&&Math.abs(Math.abs(p.z)-6.8)<.38)||
         (Math.abs(p.x-8.10)<.31&&Math.abs(p.z)<.31))o.visible=false;
    }
    plant(8.20,.035,-7.35,.26);plant(-7.76,.035,-6.66,.27);
    for(const z of rows)for(const x of cols){
      // Low rear dividers, not a wall; screen viewing lines remain open from either aisle.
      if(role!=='engineering')box(2.41,.27,.056,x,1.05,z-.51,divider);
      box(.042,.17,.41,x-1.16,1.005,z-.275,divider);
      plant(x-1.01,.914,z-.39,.072);
    }
    // Grounded solid outer shell segments at the extension seam, and dressed room floors.
    box(EAST-8.85,.13,15.98,(EAST+8.85)/2,3.61,0,ceiling);
    box(EAST-8.85,3.48,.16,(EAST+8.85)/2,1.73,-7.96,white);
    box(EAST-8.85,3.48,.16,(EAST+8.85)/2,1.73,7.96,white);
    box(EAST-FRONT,3.46,.12,(EAST+FRONT)/2,1.73,MID,white);
    const passageMat=mat(0x8f9b9b,{roughness:.92});
    box(FRONT-6.53,.009,15.84,(FRONT+6.53)/2,.043,0,passageMat);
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
      const doorMax=doorMin+1.27,managerOnly=room.title==='Manager';room.doorMin=doorMin;room.doorMax=doorMax;room.blinds=[];room.managerOnly=managerOnly;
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
      if(!managerOnly)box(.13,.09,span,FRONT-.082,2.76,mid,frame);
      for(const [l,u] of [[lo,doorMin],[doorMax,hi]]){
        if(u-l<.35)continue;
        const z=(l+u)/2;let rail=null;
        if(managerOnly){
          box(.10,.08,u-l-.065,FRONT+.096,2.827,z,frame).name='Manager glass blind track';
          rail=box(.062,.037,u-l-.073,FRONT+.096,2.725,z,frame);rail.name='Manager glass blind rail';
        }
        const blind=new T.Mesh(unit,blindMat);blind.position.set(FRONT+(managerOnly?.096:-.075),managerOnly?2.757:2.67,z);
        blind.scale.set(.023,.06,u-l-(managerOnly?.075:.12));
        if(managerOnly){blind.name='Manager glass wall privacy blind';blind.bottomRail=rail;}
        design.add(blind);room.blinds.push(blind);
      }
      room.blind=room.blinds[0];room.blindGoal=0;
      const inside=true,side=1;
      const control=box(.093,.24,.16,FRONT+side*.115,1.14,doorMax+.17,mineral);
      const switchFace=box(.017,.1,.088,FRONT+side*.165,1.14,doorMax+.17,light);
      if(!managerOnly)nearData({room,kind:'blind',x:FRONT+side*.115,z:doorMax+.17,inside,meshes:[control,switchFace]});
      const pivot=new T.Group();pivot.position.set(FRONT,0,doorMin+.04);design.add(pivot);
      const door=box(.082,2.69,1.16,0,1.362,.58,doorWood,pivot);door.castShadow=true;
      const handle1=box(.16,.044,.16,-.082,1.10,1.055,frame,pivot);
      const handle2=box(.16,.044,.16,.082,1.10,1.055,frame,pivot);
      box(.10,.055,1.22,FRONT,2.76,(doorMin+doorMax)/2,frame);
      const panel=sign(room.title,room.sub,FRONT-.081,2.42,(doorMin+doorMax)/2,1.40);
      room.pivot=pivot;room.doorGoal=0;room.closeQueued=false;
      nearData({room,kind:'door',x:FRONT,z:(doorMin+doorMax)/2,meshes:[door,handle1,handle2,panel]});
      rooms.push(room);fixtures.push({room,door:[doorMin,doorMax],blind:[longest[0],longest[1]]});
    }
    front({title:'Conference',sub:'Sprint kickoff & review'},-7.92,MID,-4.95);
    front({title:'Manager',sub:'Office & check-ins'},MID,7.92,3.41);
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
    // Conference: a wider walk-around, eight seats and warm acoustic treatment.
    const confX=14.45, confZ=-3.52;
    table(confX,confZ,1.72,4.05,desk);
    for(const z of [-5.00,-4.02,-3.04,-2.06]){chair(confX-1.24,z,-Math.PI/2);chair(confX+1.24,z,Math.PI/2);}
    for(const x of [confX-.43,confX+.43]){box(.08,.12,.08,x,.91,confZ,mineral);}
    // Put the TV on the north wall, clear of direct eastern window light.
    box(8.75,3.03,.10,(EAST+FRONT)/2,1.53,-7.79,warmWall);
    for(let i=0;i<18;i++)box(.095,2.22,.08,FRONT+.63+i*.145,1.68,-7.72,i%3===0?wood:warm);
    box(3.65,1.93,.16,14.55,1.89,-7.68,frame);
    const deckMap=texture(640,340,(c,w,h)=>{
      c.fillStyle='#18383e';c.fillRect(0,0,w,h);
      c.fillStyle='#79d6bd';c.font='bold 28px system-ui';c.fillText('AVIGHNA  /  TEAM REVIEW',45,80);
      c.fillStyle='#f7f5e8';c.font='bold 48px system-ui';c.fillText('Sprint room',45,151);
      c.font='23px system-ui';c.fillText('Goals    •    Demo    •    Next steps',46,212);
      c.fillStyle='#39645f';c.fillRect(46,253,504,20);
    });
    const deckSlide=new T.Mesh(new T.PlaneGeometry(3.47,1.76),new T.MeshBasicMaterial({map:deckMap}));
    deckSlide.position.set(14.55,1.89,-7.595);design.add(deckSlide);
    // A separate room computer drives the wall-mounted display; the desk remains outside the door swing.
    const terminalX=11.42,terminalZ=-3.52;
    table(terminalX,terminalZ,.75,1.19,desk);
    // Open laptop on the presenter work surface, facing west toward the player.
    box(.38,.029,.68,terminalX-.08,.861,terminalZ,frame);
    box(.29,.012,.58,terminalX-.12,.883,terminalZ,navy);
    box(.077,.385,.68,terminalX+.12,1.067,terminalZ,frame);
    const terminalMap=texture(512,282,(c,w,h)=>{
      c.fillStyle='#173235';c.fillRect(0,0,w,h);c.fillStyle='#2c5349';c.fillRect(0,0,w,45);
      c.fillStyle='#d6eee3';c.font='700 22px system-ui';c.fillText('CONFERENCE ROOM COMPUTER',20,29);
      c.fillStyle='#fcf2dc';c.font='700 59px system-ui';c.fillText('Conference TV',21,121);
      c.fillStyle='#a8e0cb';c.font='500 32px system-ui';c.fillText('Conference inbox  ·  Downloads',21,188);
    });
    const terminal=new T.Mesh(new T.PlaneGeometry(.633,.342),new T.MeshBasicMaterial({map:terminalMap}));
    terminal.position.set(terminalX+.078,1.067,terminalZ);terminal.rotation.y=-Math.PI/2;terminal.name='Conference laptop screen';design.add(terminal);
    const audience=[], audienceNames=role==='engineering'?['Rohan','Nisha','Meera','Kabir']:['Vikram','Ananya','Isha','Arjun'];
    for(const [i,z] of [-5.00,-4.02,-3.04,-2.06].entries()){
      const actor=window.AvighnaOfficePeople?.createActor(T,{name:audienceNames[i],seated:true});
      if(actor){actor.position.set(confX+1.24,0,z);actor.rotation.y=Math.PI/2;actor.visible=false;actor.name='Conference audience: '+audienceNames[i];design.add(actor);audience.push(actor);}
    }
    // A physical retrospective board alongside the display, avoiding the laptop and walkways.
    box(4.85,1.65,.10,14.33,1.85,MID-.16,frame);
    const retroBoard=new T.Mesh(new T.PlaneGeometry(4.73,1.54),new T.MeshBasicMaterial({color:0xffffff}));
    retroBoard.name='Agile retrospective whiteboard';retroBoard.position.set(14.33,1.85,MID-.225);retroBoard.rotation.y=Math.PI;design.add(retroBoard);
    const standingTeam=[],seatedTeam=[];
    const attendees=role==='engineering'?['Rohan','Nisha','Meera','Kabir','Asha','Samira']:['Vikram','Ananya','Isha','Arjun','Asha','Samira'];
    for(const [i,name] of attendees.entries())for(const seated of [false,true]){const a=window.AvighnaOfficePeople?.createActor(T,{name,seated});if(!a)continue;a.visible=false;a.name=(seated?'Meeting seated: ':'Stand-up: ')+name;const side=i<4?1:-1;const z=[-5,-4.02,-3.04,-2.06][i%4];a.position.set(seated?confX+side*1.24:confX+side*2.02,0,z);a.rotation.y=side*Math.PI/2;design.add(a);(seated?seatedTeam:standingTeam).push(a);}
    const facilitator=window.AvighnaOfficePeople?.createActor(T,{name:'Ananya'});
    if(facilitator){facilitator.name='Retrospective facilitator';facilitator.visible=false;design.add(facilitator);}
    const presenter={position:[10.28,1.58,-3.52],target:[15.65,1.25,-4.65],portrait:[10.02,1.60,-3.52]};
    const tv=window.AvighnaConferenceTV?.mount(T,{screen:deckSlide,terminal,camera,active:onFloor,front:FRONT,roomMaxZ:MID,canvas,presenter,audience,retroBoard,facilitator,standingTeam,seatedTeam});
    const daylight=window.AvighnaOfficeDaylight?.mount(T,{scene,design,camera,canvas,active:onFloor,east:EAST,mid:MID,front:FRONT,deckSlide:tv?null:deckSlide});
    // The glass beside the manager is independent of the artwork on the rear wall.
    const sideBlinds=[], sideTop=3.246, sideSill=.58, sideX=EAST-.37;
    const sideLo=MID+.10,sideHi=7.74,sideSpan=(sideHi-sideLo)/3;
    for(let i=0;i<3;i++){
      const z=sideLo+(i+.5)*sideSpan;
      box(.11,.084,sideSpan-.035,sideX,sideTop+.035,z,frame).name='Manager side glass blind track';
      const panel=box(.023,.052,sideSpan-.06,sideX,sideTop-.026,z,blindMat);panel.name='Manager side glass blind';
      const rail=box(.05,.037,sideSpan-.055,sideX-.012,sideTop-.052,z,frame);rail.name='Manager side glass blind rail';
      sideBlinds.push({panel,rail});
    }
    // Manager cabin: invitation to sit and a softer third material.
    const manager=window.AvighnaManagerCabin?.mount(T,{parent:design,x:15.58,z:6.33,enabled:onFloor});
    table(15.58,5.22,2.67,1.16,manager?mat(0x725141):wood);
    if(!manager)chair(15.58,6.36,0);
    else block(15.22,15.94,5.97,6.71);
    chair(14.89,4.05,Math.PI);chair(16.23,4.05,Math.PI);
    box(.68,.37,.071,16.40,1.119,5.38,frame);box(.16,.17,.10,16.40,.935,5.38,frame);
    manager?.mountDesk({x:16.40,y:1.119,z:5.38});
    for(const z of [2.25,3.15,4.05])box(.065,1.18,.70,EAST-.28,1.62,z,panel);
    const plantX=EAST-.76;
    plant(plantX,0,6.87,.26);plant(plantX,0,-.73,.25);plant(7.55,.049,7.27,.16);
    block(plantX-.23,plantX+.23,6.64,7.1);block(plantX-.23,plantX+.23,-.96,-.50);block(7.40,7.70,7.12,7.42);
    for(const item of [[confX,confZ,3.68,4.76],[15.43,4.87,3.19,3.42]]){
      const [x,z,w,d]=item;
      for(const u of [-1,1]){
        box(.13,.065,d,x+u*w/2,3.39,z,light);
        box(w,.065,.13,x,3.39,z+u*d/2,light);
        box(.04,.15,.04,x+u*w/2,3.49,z-u*d*.36,frame);
      }
      const glow=new T.PointLight(0xffead5,20,8,2);
      glow.position.set(x,3.16,z);design.add(glow);
    }
    const pods=window.AvighnaOfficePods?.build(T,scene,{role,design});
    const lounge=window.AvighnaOfficeLounge?.mount(T,scene,{role,design,pods});
    const sparePeople=window.AvighnaOfficePeople?.populateSpareSeats(T,scene,{role,pods});
    const casualSeat=lounge?.seats[1],guest=casualSeat?window.AvighnaOfficePeople?.createActor(T,{name:'Aditi',role:'Operations Coordinator',shirt:0x5b7771,seated:true}):null;
    if(guest&&casualSeat){guest.position.set(casualSeat.x,casualSeat.y,casualSeat.z);guest.rotation.y=casualSeat.facing;guest.userData.avighnaCoworker={name:'Aditi',role:'Operations Coordinator'};scene.add(guest);}

    const photoFinish=window.AvighnaOfficePhotoFinish?.mount(T,scene,{role,design,pods});
    const westWing=window.AvighnaOfficeWestWing?.mount(T,{scene,design,camera,canvas,active:onFloor});
    const fullBounds=westWing?{...bounds,minX:westWing.minX}:bounds;
    const open=room=>room.doorGoal>0;
    const covering=room=>room.blindGoal>0;
    const word=a=>a.kind==='door'?(a.room.closeQueued?'Step clear to close door':(open(a.room)?'Close ':'Open ')+a.room.title.toLowerCase()+' door'):(covering(a.room)?'Raise ':'Lower ')+a.room.title.toLowerCase()+' blinds';
    const reachableSide=a=>!a.inside||(camera&&camera.position.x>FRONT+.27&&camera.position.x<EAST-.05&&camera.position.z<MID-.06);
    const doorwayBusy=room=>!!camera&&Math.abs(camera.position.x-FRONT)<.31&&camera.position.z>room.doorMin-.18&&camera.position.z<room.doorMax+.18;
    function flip(a){
      if(!reachableSide(a))return false;
      if(a.kind==='door'){
        if(open(a.room)&&doorwayBusy(a.room)){a.room.closeQueued=true;return true;}
        a.room.closeQueued=false;a.room.doorGoal=open(a.room)?0:1.38;
      }else a.room.blindGoal=covering(a.room)?0:1;
      return true;
    }
    function nearest(kind){
      if(!camera)return null;
      const p=camera.position;
      return targets.filter(a=>(!kind||a.kind===kind)&&reachableSide(a)).reduce((best,a)=>{
        const d=Math.hypot(a.x-p.x,a.z-p.z);
        return d<=(a.kind==='door'?2.55:2.05)&&(!best||d<best.d)?{a,d}:best;
      },null)?.a||null;
    }
    const buttons=[];
    if(canvas&&camera){
      const hud=document.createElement('div');hud.className='av-office-room-controls';hud.hidden=true;
      Object.assign(hud.style,{position:'fixed',right:'clamp(12px,3vw,34px)',top:'max(100px,14vh)',zIndex:'22',display:'none',flexDirection:'column',gap:'6px'});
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
        const hit=ray.intersectObjects(hits,false).find(h=>h.distance<3.05&&reachableSide(h.object.userData.layoutAction));
        const a=hit?.object?.userData?.layoutAction;
        if(a&&Math.hypot(camera.position.x-a.x,camera.position.z-a.z)<(a.kind==='door'?2.65:2.2))flip(a);
      };
      canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);
      design.userData.unbind=()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);hud.remove();};
      design.userData.hud=hud;
    }
    function clear(x,z){
      if(x<fullBounds.minX||x>fullBounds.maxX||z<fullBounds.minZ||z>fullBounds.maxZ)return false;
      if(westWing&&!westWing.clear(x,z))return false;
      if(x<bounds.minX)return !!westWing;
      if(pods&&!pods.clear(x,z))return false;
      if(lounge&&!lounge.clear(x,z))return false;
      if(solids.some(o=>x>o.x0-R&&x<o.x1+R&&z>o.z0-R&&z<o.z1+R))return false;
      for(const o of rooms){
        const t=o.pivot.rotation.y,u=Math.sin(t),v=Math.cos(t),a=x-FRONT,b=z-(o.doorMin+.04);
        const along=Math.max(0,Math.min(1.17,a*u+b*v));
        if(Math.hypot(a-along*u,b-along*v)<R+.052)return false;
      }
      return true;
    }
    function update(dt=.016){
      tv?.update();daylight?.update(dt);westWing?.update(dt);manager?.update(dt);if(onFloor()){sparePeople?.update(dt);guest?.userData.update?.(dt);}if(daylight)tv?.setGlare(.23*(1-daylight.amount));
      const blend=Math.min(1,dt*7);
      for(const {panel,rail} of sideBlinds){
        const target=manager?.privacyClosed?sideTop-sideSill:.052;
        const h=panel.scale.y+(target-panel.scale.y)*blend;
        panel.scale.y=h;panel.position.y=sideTop-h/2;rail.position.y=sideTop-h;
      }
      for(const o of rooms){
        if(o.managerOnly)o.blindGoal=manager?.privacyClosed?1:0;
        if(o.closeQueued&&!doorwayBusy(o)){o.closeQueued=false;o.doorGoal=0;}
        o.pivot.rotation.y+=(o.doorGoal-o.pivot.rotation.y)*blend;
        for(const blind of o.blinds){
          const top=o.managerOnly?2.787:2.70;
          const h=blind.scale.y+(o.blindGoal*(o.managerOnly?2.61:2.52)+.06-blind.scale.y)*blend;
          blind.scale.y=h;blind.position.y=top-h/2;
          if(blind.bottomRail)blind.bottomRail.position.y=top-h;
        }
      }
      if(buttons.length){
        let any=false;for(const {kind,button} of buttons){const a=onFloor()&&!document.body.classList.contains('av-presenting')?nearest(kind):null;
          button.hidden=!a;if(a){any=true;const title=word(a);if(button.textContent!==title)button.textContent=title;}}
        const hud=design.userData.hud;hud.hidden=!any;hud.style.display=any?'flex':'none';
      }
    }
    return {bounds:fullBounds,clear,update,roomFixtures:fixtures,daylight,tv,westWing,photoFinish,manager,sideBlinds,lounge,sparePeople,guest,
      setActive(next){enabled=!!next;if(!enabled&&design.userData.hud){design.userData.hud.hidden=true;design.userData.hud.style.display='none';}},
      interact(kind){const a=onFloor()?nearest(kind):null;return !!a&&flip(a);},
      dispose(){daylight?.dispose();design.userData.unbind?.();design.removeFromParent();}};
  }
  return {build};
})();
