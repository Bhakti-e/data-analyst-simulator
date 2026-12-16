/* Small local OOXML workbook exporter. ZIP method 0, no external dependencies. */
window.AvighnaSheetXlsx=(()=>{
 const encoder=new TextEncoder(), string=s=>encoder.encode(s);
 const escape=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
 const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
 const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n;});
 const crc=data=>{let c=0xffffffff;for(const b of data)c=(c>>>8)^table[(c^b)&255];return (c^0xffffffff)>>>0;};
 function zip(entries){
  let size=0,cs=0, offset=0;const blocks=[],central=[];
  for(const [file,contents] of Object.entries(entries)){
   const n=string(file),data=string(contents), check=crc(data);
   const head=new Uint8Array(30+n.length), h=new DataView(head.buffer);
   h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,check,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,n.length,true);head.set(n,30);
   blocks.push(head,data);size+=head.length+data.length;
   const index=new Uint8Array(46+n.length),c=new DataView(index.buffer);
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,check,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,n.length,true);c.setUint32(42,offset,true);index.set(n,46);
   central.push(index);cs+=index.length;offset=size;
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,central.length,true);e.setUint16(10,central.length,true);e.setUint32(12,cs,true);e.setUint32(16,size,true);
  return new Blob([...blocks,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 }
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main', rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships', pack='http://schemas.openxmlformats.org/package/2006/relationships';
 function build(workbook, calc, isSafeFormula){
  const sheets=workbook.cells;
  const overrides=sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('');
  const entries={
   '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+overrides+'</Types>'),
   '_rels/.rels':xml('<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
   'xl/workbook.xml':xml('<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+sheets.map((_,i)=>'<sheet name="'+escape(workbook.names[i])+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'),
   'xl/_rels/workbook.xml.rels':xml('<Relationships xmlns="'+pack+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="styles" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>'),
   'xl/styles.xml':xml('<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2E9A8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>')
  };
  const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  // Only elements produced by the simulator's formula grammar become XLSX formula nodes.
  const columns=Array.from({length:100},(_,i)=>{let a='';for(i++;i>0;i=Math.floor((i-1)/26))a=String.fromCharCode(65+(i-1)%26)+a;return a;});
  sheets.forEach((cells,index)=>{
   const meta=workbook.meta[index]||{}, rows=[];
   for(let row=1;row<=100;row++){
    const content=[];
    for(const col of columns){
     const a=col+row, data=cells[a]??'', style=(Number(meta.format?.[a])||0)+(meta.merge?.[a]?4:0);
     if(!data&&!style)continue;
     const att=' r="'+a+'"'+(style?' s="'+style+'"':'');
     if(data.startsWith('=')&&isSafeFormula?.(data)){
      const v=calc(index,a);
      if(!['#FORMULA!','#VALUE!','#DIV/0!','#CYCLE!','#REF!'].includes(v)){
       const type=numeric.test(v)?'':v==='TRUE'||v==='FALSE'?' t="b"':' t="str"';
       content.push('<c'+att+type+'><f>'+escape(data.slice(1))+'</f><v>'+escape(type===' t="b"'?(v==='TRUE'?'1':'0'):v)+'</v></c>');continue;
      }
     }
     content.push(numeric.test(data)&&Number.isFinite(Number(data))?'<c'+att+'><v>'+escape(data)+'</v></c>':'<c'+att+' t="inlineStr"><is><t xml:space="preserve">'+escape(data)+'</t></is></c>');
    }
    if(content.length||meta.heights?.[row])rows.push('<row r="'+row+'"'+(meta.heights?.[row]?' ht="'+Math.round(meta.heights[row]*.75)+'" customHeight="1"':'')+'>'+content.join('')+'</row>');
   }
   const widths=Object.entries(meta.widths||{}).map(([col,px])=>{const i=columns.indexOf(col)+1;return '<col min="'+i+'" max="'+i+'" width="'+Math.round(px/7)+'" customWidth="1"/>';});
   const merged=Object.entries(meta.merge||{}).map(([a,b])=>'<mergeCell ref="'+a+':'+b+'"/>');
   entries['xl/worksheets/sheet'+(index+1)+'.xml']=xml('<worksheet xmlns="'+ns+'">'+(widths.length?'<cols>'+widths.join('')+'</cols>':'')+'<sheetData>'+rows.join('')+'</sheetData>'+(merged.length?'<mergeCells count="'+merged.length+'">'+merged.join('')+'</mergeCells>':'')+'</worksheet>');
  });
  return zip(entries);
 }
 return {build};
})();
