(function () {
  "use strict";
  const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const R="http://schemas.openxmlformats.org/package/2006/relationships";
  const O="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const enc=new TextEncoder();
  const esc=(s)=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu,"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
  const names=new Set(["DIV","P","H1","H2","H3","H4","BLOCKQUOTE","PRE","LI"]);
  const C=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
  function crc(bytes){let c=0xffffffff;for(const b of bytes)c=C[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  const bin=(n)=>{const u=new Uint8Array(n);const v=new DataView(u.buffer);return {u,w16:(p,x)=>v.setUint16(p,x,true),w32:(p,x)=>v.setUint32(p,x,true)};};
  function zip(parts){
    const local=[], central=[];let total=0, size=0;
    for(const [key,value] of Object.entries(parts)){
      const n=enc.encode(key),b=enc.encode(value),c=crc(b),h=bin(30),d=bin(46);
      h.w32(0,0x04034b50);h.w16(4,20);h.w16(6,0x800);h.w16(12,33);h.w32(14,c);h.w32(18,b.length);h.w32(22,b.length);h.w16(26,n.length);
      d.w32(0,0x02014b50);d.w16(4,20);d.w16(6,20);d.w16(8,0x800);d.w16(14,33);d.w32(16,c);d.w32(20,b.length);d.w32(24,b.length);d.w16(28,n.length);d.w32(42,total);
      local.push(h.u,n,b);central.push(d.u,n);total+=30+n.length+b.length;size+=46+n.length;
    }
    const e=bin(22),count=Object.keys(parts).length;
    e.w32(0,0x06054b50);e.w16(8,count);e.w16(10,count);e.w32(12,size);e.w32(16,total);
    return new Blob([...local,...central,e.u],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
  }
  function format(node, f){
    if(node.nodeType!==1)return f;
    const tag=node.tagName,s=node.style||{},next={...f};
    if(tag==="B"||tag==="STRONG"||/bold|[6-9]00/.test(s.fontWeight||""))next.b=true;
    if(tag==="EM"||tag==="I"||s.fontStyle==="italic")next.i=true;
    if(tag==="U"||(s.textDecorationLine||"").includes("underline"))next.u=true;
    if(tag==="S"||tag==="STRIKE"||(s.textDecorationLine||"").includes("line-through"))next.s=true;
    const font=(s.fontFamily||node.getAttribute("face")||"").split(",")[0].replace(/['"]/g,"").trim();
    if(/^[\w .-]{1,34}$/.test(font))next.font=font;
    const size=(s.fontSize||"").match(/^(\d+(?:\.\d+)?)(pt|px)$/i);
    if(size)next.size=Math.round(Math.min(96,Math.max(8,Number(size[1])*(size[2].toLowerCase()==="px"?.75:1)))*2);
    return next;
  }
  function run(content,f,kind){
    const p=(f.b?"<w:b/>":"")+(f.i?"<w:i/>":"")+(f.u?'<w:u w:val="single"/>':"")+(f.s?"<w:strike/>":"")+(f.font?'<w:rFonts w:ascii="'+esc(f.font)+'" w:hAnsi="'+esc(f.font)+'"/>':"")+(f.size?'<w:sz w:val="'+f.size+'"/>':"");
    return "<w:r>"+(p?"<w:rPr>"+p+"</w:rPr>":"")+(kind==="br"?"<w:br/>":'<w:t xml:space="preserve">'+esc(content)+"</w:t>")+"</w:r>";
  }
  function inline(n,f){
    if(n.nodeType===3)return (n.nodeValue||"").split(/\r\n?|\n/).map((t,i)=>(i?run("",f,"br"):"")+(t?run(t,f):"")).join("");
    if(n.nodeType!==1||/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|IMG|NOSCRIPT|TEMPLATE)$/.test(n.tagName))return "";
    if(n.tagName==="BR")return run("",f,"br");
    return Array.from(n.childNodes).map(x=>inline(x,format(n,f))).join("");
  }
  function collect(root){
    const out=[];
    function add(body,node,bullet,extra){
      const s=node?.style?.textAlign||node?.getAttribute?.("align")||"";
      const a=({left:"left",center:"center",right:"right",justify:"both"})[s];
      const h=(node?.tagName||"").match(/^H([1-4])$/);
      const p=(h?'<w:pStyle w:val="Heading'+h[1]+'"/>':"")+(a?'<w:jc w:val="'+a+'"/>':"")+(extra||"");
      out.push("<w:p>"+(p?"<w:pPr>"+p+"</w:pPr>":"")+(bullet?run(bullet,{}):"")+body+"</w:p>");
    }
    function blocks(parent){
      let pending="";
      function flush(){if(pending){add(pending,parent);pending="";}}
      for(const n of parent.childNodes){
        if(n.nodeType===1&&/^(UL|OL)$/.test(n.tagName)){
          flush();let i=0;
          for(const li of n.children)if(li.tagName==="LI"){
            const v=Array.from(li.childNodes).filter(x=>!/^(UL|OL)$/.test(x.tagName||"")).map(x=>inline(x,format(li,{}))).join("");
            add(v,li,n.tagName==="OL"?String(++i)+". ":"• ");
          }
        }else if(n.nodeType===1&&names.has(n.tagName)){
          flush();
          if(n.tagName==="DIV"&&Array.from(n.children).some(c=>names.has(c.tagName)||/^(UL|OL)$/.test(c.tagName)))blocks(n);
          else add(inline(n,{}),n);
        }else if(n.nodeType===1&&n.tagName==="HR"){
          flush();add("",n,"",'<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="808080"/></w:pBdr>');
        }else pending+=inline(n,{});
      }
      flush();
    }
    if(typeof root==="string")for(const line of root.split(/\r\n?|\n/))add(run(line,{}),null);
    else if(root?.childNodes)blocks(root);
    return out.join("")||"<w:p/>";
  }
  function create(source,options={}){
    const portrait=options.orientation!=="landscape",size=options.paper==="A4"?[11906,16838]:[12240,15840];
    const margin=options.margins==="narrow"?720:options.margins==="wide"?2160:1440;
    const rel=(entries)=>head+'<Relationships xmlns="'+R+'">'+entries+'</Relationships>';
    const doc=head+'<w:document xmlns:w="'+W+'"><w:body>'+collect(source)+'<w:sectPr><w:pgSz w:w="'+size[portrait?0:1]+'" w:h="'+size[portrait?1:0]+'"'+(portrait?"":' w:orient="landscape"')+'/><w:pgMar w:top="'+margin+'" w:right="'+margin+'" w:bottom="'+margin+'" w:left="'+margin+'" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const styles=head+'<w:styles xmlns:w="'+W+'"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+[1,2,3,4].map((i)=>'<w:style w:type="paragraph" w:styleId="Heading'+i+'"><w:name w:val="heading '+i+'"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="'+(i-1)+'"/></w:pPr><w:rPr><w:b/><w:sz w:val="'+[0,32,28,24,22][i]+'"/></w:rPr></w:style>').join("")+'</w:styles>';
    return zip({
      "[Content_Types].xml":head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
      "_rels/.rels":rel('<Relationship Id="rId1" Type="'+O+'officeDocument" Target="word/document.xml"/>'),
      "word/document.xml":doc,
      "word/_rels/document.xml.rels":rel('<Relationship Id="rId1" Type="'+O+'styles" Target="styles.xml"/>'),
      "word/styles.xml":styles
    });
  }
  function download(source,name,options){
    const safe=String(name||"Untitled").replace(/\.docx$/i,"").replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_").trim().slice(0,85)||"Untitled";
    const u=URL.createObjectURL(create(source,options));const a=document.createElement("a");a.href=u;a.download=safe+".docx";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
  }
  globalThis.AvighnaDocx={create,download};
})();
