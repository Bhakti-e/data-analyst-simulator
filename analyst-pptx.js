/* Local PowerPoint OOXML presentation exporter. ZIP method 0; no external dependencies. */
window.AvighnaPptx=(()=>{
 const encoder=new TextEncoder(), string=s=>encoder.encode(s);
 const escape=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
 const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
 const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n;});
 const crc=data=>{let c=0xffffffff;for(const b of data)c=(c>>>8)^table[(c^b)&255];return (c^0xffffffff)>>>0;};
 function zip(entries){
  let size=0,cs=0, offset=0;const blocks=[],central=[];
  for(const [file,contents] of Object.entries(entries)){
   const n=string(file),data=contents instanceof Uint8Array?contents:string(contents), check=crc(data);
   const head=new Uint8Array(30+n.length), h=new DataView(head.buffer);
   h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,check,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,n.length,true);head.set(n,30);
   blocks.push(head,data);size+=head.length+data.length;
   const index=new Uint8Array(46+n.length),c=new DataView(index.buffer);
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,check,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,n.length,true);c.setUint32(42,offset,true);index.set(n,46);
   central.push(index);cs+=index.length;offset=size;
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,central.length,true);e.setUint16(10,central.length,true);e.setUint32(12,cs,true);e.setUint32(16,size,true);
  return new Blob([...blocks,...central,end],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
 }
 const p='http://schemas.openxmlformats.org/presentationml/2006/main', A='http://schemas.openxmlformats.org/drawingml/2006/main', r='http://schemas.openxmlformats.org/officeDocument/2006/relationships', pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 const namespaces=' xmlns:p="'+p+'" xmlns:a="'+A+'" xmlns:r="'+r+'"';
 const width=12192000,height=6858000;let xScale=1;const sx=v=>Math.round(v*xScale);
 const text=(v,n=1800)=>typeof v==='string'?v.slice(0,n).replace(/[\uFFFE\uFFFF]/g,''):'';
 const shapeTree='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
 const relationships=entries=>xml('<Relationships xmlns="'+pkg+'">'+entries.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+r+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>');
 const pRoot=(tag,body,attrs='')=>xml('<p:'+tag+namespaces+attrs+'>'+body+'</p:'+tag+'>');
 const rgb=v=>'<a:srgbClr val="'+v+'"/>';
 const solid=v=>'<a:solidFill>'+rgb(v)+'</a:solidFill>';
 const colors={blank:['FFFFFF','FFFFFF','242424','496171','FFFFFF'],summary:['F6F8FA','25475E','142A3C','496171','DCE8EE'],evidence:['F7FAF9','187763','1A352E','4D6760','D8ECE7'],action:['FAF7FC','714767','2D2232','655169','EDDFEA']};
 const safeHex=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||'')?v.slice(1).toUpperCase():d;
 function box(id,name,x,y,w,h,content,size,color,extra={}){
  const props='<p:spPr><a:xfrm><a:off x="'+sx(x)+'" y="'+y+'"/><a:ext cx="'+sx(w)+'" cy="'+h+'"/></a:xfrm><a:prstGeom prst="'+(extra.geom||'rect')+'"><a:avLst/></a:prstGeom>'+(extra.fill?solid(extra.fill):'<a:noFill/>')+'<a:ln>'+(extra.outline?solid(extra.outline):'<a:noFill/>')+'</a:ln></p:spPr>';
  const align={left:'l',center:'ctr',right:'r',justify:'just'}[extra.align]||'l';const font=escape(extra.font||'Aptos');const paragraphs=content.split(/\r\n?|\n/).slice(0,18).map(v=>'<a:p><a:pPr algn="'+align+'"/><a:r><a:rPr lang="en-US" sz="'+size+'" b="'+(extra.bold?'1':'0')+'" i="'+(extra.italic?'1':'0')+'"'+(extra.underline?' u="sng"':'')+(extra.strike?' strike="sngStrike"':'')+'>'+solid(color)+'<a:latin typeface="'+font+'"/></a:rPr><a:t xml:space="preserve">'+escape(v)+'</a:t></a:r><a:endParaRPr lang="en-US"/></a:p>').join('');
  const body=content?'<p:txBody><a:bodyPr wrap="square" anchor="t"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+paragraphs+'</p:txBody>':'';
  return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+name+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'+props+body+'</p:sp>';
 }
 const clrMap='<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
 const clrOverride='<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>';
 const themeColors={dk1:'172436',lt1:'FFFFFF',dk2:'263B4C',lt2:'EBF0F2',accent1:'25475E',accent2:'187763',accent3:'714767',accent4:'E2A631',accent5:'3C6F98',accent6:'85454C',hlink:'1B6395',folHlink:'714767'};
 const trio=s=>s.repeat(3);
 const theme=xml('<a:theme xmlns:a="'+A+'" name="AVIGHNA Practice"><a:themeElements><a:clrScheme name="Practice">'+Object.entries(themeColors).map(([k,v])=>'<a:'+k+'>'+rgb(v)+'</a:'+k+'>').join('')+'</a:clrScheme><a:fontScheme name="Practice">'+['major','minor'].map(n=>'<a:'+n+'Font><a:latin typeface="Aptos"/><a:ea typeface=""/><a:cs typeface=""/></a:'+n+'Font>').join('')+'</a:fontScheme><a:fmtScheme name="Practice"><a:fillStyleLst>'+trio('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>')+'</a:fillStyleLst><a:lnStyleLst>'+trio('<a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>')+'</a:lnStyleLst><a:effectStyleLst>'+trio('<a:effectStyle><a:effectLst/></a:effectStyle>')+'</a:effectStyleLst><a:bgFillStyleLst>'+trio('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>')+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>');
 const cSld=body=>'<p:cSld><p:spTree>'+shapeTree+body+'</p:spTree></p:cSld>';
 function picture(id,o,rel){const x=sx(width*Number(o.x||0)/100),y=Math.round(height*Number(o.y||0)/100),w=sx(width*Number(o.w||25)/100),h=Math.round(height*Number(o.h||20)/100);return '<p:pic><p:nvPicPr><p:cNvPr id="'+id+'" name="Picture '+id+'"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="'+rel+'"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="'+x+'" y="'+y+'"/><a:ext cx="'+w+'" cy="'+h+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';}
 function ink(id,o){const points=(Array.isArray(o.points)?o.points:[]).slice(0,180);if(points.length<2)return '';const coords=points.map(p=>'<a:pt x="'+Math.round(Math.min(100,Math.max(0,Number(p[0])||0))*1000)+'" y="'+Math.round(Math.min(100,Math.max(0,Number(p[1])||0))*1000)+'"/>');return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="Ink '+id+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+sx(width)+'" cy="'+height+'"/></a:xfrm><a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="100000" h="100000" fill="none"><a:moveTo>'+coords[0]+'</a:moveTo>'+coords.slice(1).map(p=>'<a:lnTo>'+p+'</a:lnTo>').join('')+'</a:path></a:pathLst></a:custGeom><a:noFill/><a:ln w="25400">'+solid(safeHex(o.outline,'B7472A'))+'</a:ln></p:spPr></p:sp>';}
 function makeSlide(slide,i,title,imageRefs){
  const layout=Object.hasOwn(colors,slide?.layout)?slide.layout:'summary';
  const [defaultBg,accent,dark,sub,surface]=colors[layout], bg=safeHex(slide?.background,defaultBg), body=text(slide?.body), evidence=text(slide?.evidence,440), action=text(slide?.action,300), ts=slide?.titleStyle||{}, bs=slide?.bodyStyle||{};
  const hasCards=!!(evidence||action), wide=10980000;
  let shapes=box(2,'Banner',0,0,width,180000,'',100,accent,{fill:accent})
    +box(3,'Section',580000,350000,wide,380000,layout.toUpperCase()+'  /  '+(i+1),1150,accent,{bold:true})
    +box(4,'Slide title',580000,850000,wide,1200000,text(slide?.title,160)||title,(Number(ts.size)||36)*100,safeHex(ts.color,dark),{bold:ts.bold!==false,...ts})
    +box(5,'Main content',580000,2150000,wide,hasCards?2450000:3950000,body,(Number(bs.size)||21)*100,safeHex(bs.color,dark),bs);
  if(evidence)shapes+=box(6,'Evidence',580000,4750000,action?5300000:wide,1490000,'EVIDENCE\n'+evidence,1560,sub,{fill:surface});
  if(action)shapes+=box(7,'Recommendation',evidence?6280000:580000,4750000,evidence?5300000:wide,1490000,'RECOMMENDATION\n'+action,1560,sub,{fill:surface});
  shapes+=box(8,'Footer',580000,6380000,wide,350000,'AVIGHNA  /  ANALYST PRACTICE',1000,accent,{bold:true});
  for(const [j,o] of (Array.isArray(slide?.shapes)?slide.shapes.slice(0,12):[]).entries()){if(o.type==='picture'&&imageRefs[j]){shapes+=picture(10+j,o,imageRefs[j]);continue;}if(o.type==='ink'){shapes+=ink(10+j,o);continue;}const geom={rect:'rect',ellipse:'ellipse',triangle:'triangle',line:'rect',text:'rect',table:'rect'}[o.type]||'rect', label=text(o.label,500);shapes+=box(10+j,'Shape '+(j+1),Math.round(width*Number(o.x||0)/100),Math.round(height*Number(o.y||0)/100),Math.max(5000,Math.round(width*Number(o.w||20)/100)),Math.max(5000,Math.round(height*Number(o.type==='line'?.35:o.h||15)/100)),label,1450,'242424',{geom,fill:o.type==='text'?undefined:safeHex(o.type==='line'?o.outline:o.fill,'D9E7F5'),outline:o.type==='text'?undefined:safeHex(o.outline,'4979A8')});}
  if(slide?.footer||slide?.showDate||slide?.showNumber)shapes+=box(40,'Slide footer',580000,6180000,wide,300000,[text(slide.footer,150),slide.showDate?new Date().toLocaleDateString():'',slide.showNumber?String(i+1):''].filter(Boolean).join(' · '),1150,'666666');
  const effect={fade:'<p:fade/>',push:'<p:push dir="l"/>',wipe:'<p:wipe dir="l"/>',split:'<p:split orient="horz" dir="out"/>',cut:'<p:cut/>'}[slide?.transition]||'';const transition=effect||slide?.advance==='after'?'<p:transition'+(slide?.advance==='after'?' advClick="0" advTm="'+Math.max(1000,Math.min(300000,Math.round(Number(slide.advanceSeconds||5)*1000)))+'"':'')+'>'+effect+'</p:transition>':'';
  return pRoot('sld','<p:cSld><p:bg><p:bgPr>'+solid(bg)+'<a:effectLst/></p:bgPr></p:bg><p:spTree>'+shapeTree+shapes+'</p:spTree></p:cSld>'+clrOverride+transition,slide?.hidden?' show="0"':'');
 }
 function build(deck){
  xScale=deck?.slideSize==='standard'?.75:1;
  const title=text(deck?.title,160)||'Practice Presentation';
  const slides=Array.isArray(deck?.slides)&&deck.slides.length?deck.slides.slice(0,24):[{title,body:''}];
  const content='application/vnd.openxmlformats-officedocument.';
  const override=(path,type)=>'<Override PartName="/'+path+'" ContentType="'+content+type+'+xml"/>';
  const parts=override('ppt/presentation.xml','presentationml.presentation.main')+override('ppt/slideMasters/slideMaster1.xml','presentationml.slideMaster')+override('ppt/slideLayouts/slideLayout1.xml','presentationml.slideLayout')+override('ppt/theme/theme1.xml','theme')+slides.map((_,i)=>override('ppt/slides/slide'+(i+1)+'.xml','presentationml.slide')).join('');
  const entries={
   '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>'+parts+'</Types>'),
   '_rels/.rels':relationships([['rId1','officeDocument','ppt/presentation.xml']]),
   'ppt/presentation.xml':pRoot('presentation','<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+slides.map((_,i)=>'<p:sldId id="'+(256+i)+'" r:id="rId'+(i+2)+'"/>').join('')+'</p:sldIdLst><p:sldSz cx="'+sx(width)+'" cy="'+height+'"/><p:notesSz cx="6858000" cy="9144000"/>'),
   'ppt/_rels/presentation.xml.rels':relationships([['rId1','slideMaster','slideMasters/slideMaster1.xml'],...slides.map((_,i)=>['rId'+(i+2),'slide','slides/slide'+(i+1)+'.xml'])]),
   'ppt/slideMasters/slideMaster1.xml':pRoot('sldMaster',cSld('')+clrMap+'<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>'),
   'ppt/slideMasters/_rels/slideMaster1.xml.rels':relationships([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','theme','../theme/theme1.xml']]),
   'ppt/slideLayouts/slideLayout1.xml':pRoot('sldLayout',cSld('')+clrOverride,' type="blank" preserve="1"'),
   'ppt/slideLayouts/_rels/slideLayout1.xml.rels':relationships([['rId1','slideMaster','../slideMasters/slideMaster1.xml']]),
   'ppt/theme/theme1.xml':theme
  };
  slides.forEach((s,i)=>{const refs={},rels=[['rId1','slideLayout','../slideLayouts/slideLayout1.xml']];for(const [j,o] of (Array.isArray(s?.shapes)?s.shapes.slice(0,12):[]).entries()){if(o.type!=='picture'||typeof o.src!=='string'||o.src.length>18000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.src))continue;try{const name='image-'+(i+1)+'-'+(j+1)+'.jpeg',id='rId'+(rels.length+1);entries['ppt/media/'+name]=Uint8Array.from(atob(o.src.split(',')[1]),c=>c.charCodeAt(0));refs[j]=id;rels.push([id,'image','../media/'+name]);}catch{}}entries['ppt/slides/slide'+(i+1)+'.xml']=makeSlide(s,i,title,refs);entries['ppt/slides/_rels/slide'+(i+1)+'.xml.rels']=relationships(rels);});
  return zip(entries);
 }
 function download(deck,filename){
  const name=(text(filename,90)||text(deck?.title,90)||'Presentation').replace(/\.pptx$/i,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim()||'Presentation';
  const url=URL.createObjectURL(build(deck)),link=document.createElement('a');link.download=name+'.pptx';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 return {build,download};
})();
