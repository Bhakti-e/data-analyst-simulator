window.avighnaAnalystPaint = (() => {
  let reset=()=>{};
  function mount() {
    const panel=document.getElementById('app-paint'), canvas=document.getElementById('sketchPad');
    if (!panel || !canvas || panel.dataset.paintReady) return;
    const w=canvas.width, h=canvas.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    panel.dataset.paintReady='true';
    const tools=[['pencil','✎','Pencil'],['brush','●','Brush'],['eraser','◇','Eraser'],['fill','◕','Fill'],['text','A','Text']];
    const shapes=[['line','╱','Line'],['arrow','➚','Arrow'],['rectangle','▭','Rectangle'],['ellipse','◯','Ellipse'],['triangle','△','Triangle']];
    const palette=['#20242a','#ffffff','#fa444b','#ff8b38','#f4d241','#50ad62','#178d92','#2485e0','#454cc4','#8f41c7','#ec69a0','#925529'];
    const choice=([tool,glyph,label])=>`<button type="button" data-paint-tool="${tool}" title="${label}" aria-label="${label}" aria-pressed="false"><span aria-hidden="true">${glyph}</span><small>${label}</small></button>`;
    panel.innerHTML=`<div class="pp-menu"><strong>Untitled · Paint</strong><details><summary>File</summary><div><button type="button" data-action="new">New drawing</button></div></details><details><summary>Edit</summary><div><button type="button" data-action="undo">Undo</button><button type="button" data-action="redo">Redo</button></div></details><details><summary>View</summary><div><button type="button" data-action="fit">Fit canvas</button><button type="button" data-action="actual">Actual size</button></div></details></div>
      <div class="pp-ribbon" aria-label="Paint tool groups">
        <fieldset><legend>History</legend><button type="button" data-action="undo" title="Undo (Ctrl+Z)">↶<small>Undo</small></button><button type="button" data-action="redo" title="Redo (Ctrl+Y)">↷<small>Redo</small></button></fieldset>
        <fieldset><legend>Tools</legend>${tools.map(choice).join('')}</fieldset>
        <fieldset><legend>Brushes</legend><label>Size <select aria-label="Stroke size"><option value="2">2 px</option><option value="5">5 px</option><option value="8" selected>8 px</option><option value="16">16 px</option><option value="28">28 px</option></select></label></fieldset>
        <fieldset><legend>Shapes</legend>${shapes.map(choice).join('')}</fieldset>
        <fieldset class="pp-colors"><legend>Colors</legend><input type="color" aria-label="Custom color" value="#294975"><div>${palette.map(c=>`<button type="button" class="pp-swatch" aria-label="Color ${c}" title="${c}" data-swatch="${c}" style="--swatch:${c}"></button>`).join('')}</div></fieldset>
      </div>
      <form class="pp-text" hidden><label>Canvas text <input aria-label="Canvas text" maxlength="100" type="text" placeholder="Type text, then tap the canvas"></label><button type="submit">Apply</button></form>
      <div class="pp-stage"><div class="pp-paper"></div></div>
      <footer class="pp-status"><span>${w} × ${h} px</span><output aria-live="polite" class="pp-notice">Sketch for fun · not saved</output><div><button type="button" data-action="minus" aria-label="Zoom out">−</button><button type="button" data-action="fit" class="pp-percent" aria-label="Fit canvas">100%</button><button type="button" data-action="plus" aria-label="Zoom in">+</button></div></footer>`;
    const q=s=>panel.querySelector(s), all=s=>[...panel.querySelectorAll(s)];
    const stage=q('.pp-stage'), sheet=q('.pp-paper'), input=q('.pp-text input'), color=q('input[type="color"]'), size=q('select'), notice=q('.pp-notice');
    sheet.append(canvas);
    const history=[], future=[];
    let tool='brush', text='', drag, fit=true, zoom=1;
    const snapshot=()=>ctx.getImageData(0,0,w,h);
    const restore=frame=>ctx.putImageData(frame,0,0);
    const white=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);};
    const refresh=()=>{for(const b of all('[data-action="undo"]'))b.disabled=!history.length;for(const b of all('[data-action="redo"]'))b.disabled=!future.length;};
    const commit=before=>{history.push(before);if(history.length>24)history.shift();future.length=0;refresh();};
    function updateZoom(){
      if(fit&&stage.clientWidth&&stage.clientHeight)zoom=Math.min(1,Math.max(.1,Math.min((stage.clientWidth-24)/w,(stage.clientHeight-24)/h)));
      sheet.style.width=Math.round(w*zoom)+'px';
      q('.pp-percent').textContent=Math.round(zoom*100)+'%';
    }
    new ResizeObserver(updateZoom).observe(stage);
    const nav=panel.parentElement.querySelector(':scope > nav');
    if(nav)new ResizeObserver(()=>{
      const height=nav.getBoundingClientRect().height;
      if(height)panel.style.setProperty('--paint-nav-height',height+'px');
    }).observe(nav);
    function select(t){
      tool=t;
      for(const b of all('[data-paint-tool]'))b.setAttribute('aria-pressed',String(b.dataset.paintTool===t));
      q('.pp-text').hidden=t!=='text';
      canvas.dataset.tool=t;
      if(t==='text'){notice.value='Enter text, then tap a location to place it.';input.focus();}
    }
    panel.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.paintTool)select(b.dataset.paintTool);
      if(b.dataset.swatch)color.value=b.dataset.swatch;
      const a=b.dataset.action;
      if(!a||drag)return;
      const menu=b.closest('details');if(menu)menu.open=false;
      if(a==='undo'&&history.length){future.push(snapshot());restore(history.pop());refresh();}
      if(a==='redo'&&future.length){history.push(snapshot());restore(future.pop());refresh();}
      if(a==='new'&&confirm('Clear this drawing? You can undo this.')){const before=snapshot();white();commit(before);}
      if(a==='fit'||a==='actual'||a==='minus'||a==='plus'){fit=a==='fit';if(!fit)zoom=a==='actual'?1:Math.min(3,Math.max(.1,zoom+(a==='minus'?-.15:.15)));updateZoom();if(fit)stage.scrollTo(0,0);}
    });
    // Activate a completed touch tap once, including immediately after drawing.
    for(const b of all('button')){
      let touchId=null;
      b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchId=e.pointerId;});
      b.addEventListener('pointercancel',()=>{touchId=null;});
      b.addEventListener('pointerup',e=>{
        if(e.pointerId!==touchId)return;
        touchId=null;
        if(!b.disabled&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))b.click();
      });
      b.addEventListener('click',e=>{
        if(e.isTrusted&&e.pointerType==='touch'&&e.detail>0)e.stopImmediatePropagation();
      },true);
    }
    q('.pp-text').addEventListener('submit',e=>{e.preventDefault();text=input.value;input.blur();notice.value=text?'Tap the canvas to place your text.':'Enter text first.';});
    panel.addEventListener('keydown',e=>{
      if(e.target.matches('input,textarea,select')||!(e.ctrlKey||e.metaKey))return;
      const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;e.preventDefault();q(`[data-action="${k==='y'||e.shiftKey?'redo':'undo'}"]`).click();
    });
    const coords=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(w-1,(e.clientX-r.left)*w/r.width)),Math.max(0,Math.min(h-1,(e.clientY-r.top)*h/r.height))];};
    function stroke(a,b,kind){
      const [x,y]=a,[u,v]=b;const n=Number(size.value);
      ctx.strokeStyle=kind==='eraser'?'#fff':color.value;ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=kind==='pencil'?1:kind==='eraser'?n*2:n;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
      if(kind==='rectangle')ctx.rect(x,y,u-x,v-y);
      else if(kind==='ellipse')ctx.ellipse((x+u)/2,(y+v)/2,Math.abs(u-x)/2,Math.abs(v-y)/2,0,0,Math.PI*2);
      else if(kind==='triangle'){ctx.moveTo((x+u)/2,y);ctx.lineTo(u,v);ctx.lineTo(x,v);ctx.closePath();}
      else {ctx.moveTo(x,y);ctx.lineTo(u+(x===u&&y===v?.01:0),v);
        if(kind==='arrow'){const angle=Math.atan2(v-y,u-x), len=Math.max(13,2*n);for (const offset of [-.55,.55]){ctx.moveTo(u,v);ctx.lineTo(u-len*Math.cos(angle+offset),v-len*Math.sin(angle+offset));}}}
      ctx.stroke();
    }
    function fill(x,y){
      const image=snapshot(), px=new Uint32Array(image.data.buffer), at=Math.floor(y)*w+Math.floor(x), from=px[at];
      const c=Number('0x'+color.value.slice(1)), rgba=(0xff000000|((c&255)<<16)|(c&0xff00)|(c>>16))>>>0;
      if(from===rgba)return false;
      const stack=[at]; px[at]=rgba;
      while(stack.length){const i=stack.pop(), col=i%w;
        for(const j of [col?i-1:-1,col<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<px.length&&px[j]===from){px[j]=rgba;stack.push(j);}
      }
      ctx.putImageData(image,0,0);return true;
    }
    const free=new Set(['pencil','brush','eraser']);
    canvas.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0)return;
      e.preventDefault();const a=coords(e), before=snapshot();
      if(tool==='fill'){if(fill(...a))commit(before);return;}
      if(tool==='text'){text=input.value.trim();if(!text){input.focus();return;}input.blur();ctx.font=Math.max(18,Number(size.value)*3)+'px system-ui';ctx.textBaseline='top';ctx.fillStyle=color.value;ctx.fillText(text,...a);commit(before);return;}
      canvas.setPointerCapture(e.pointerId);drag={a,last:a,before,id:e.pointerId,tool};
      if(free.has(tool))stroke(a,a,tool);
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const b=coords(e);
      if(free.has(drag.tool))stroke(drag.last,b,drag.tool);
      else{restore(drag.before);stroke(drag.a,b,drag.tool);}
      drag.last=b;
    });
    canvas.addEventListener('pointerup',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const d=drag;drag=null;
      if(!free.has(d.tool)){restore(d.before);stroke(d.a,coords(e),d.tool);}
      commit(d.before);
    });
    for(const name of ['pointercancel','lostpointercapture']) canvas.addEventListener(name,e=>{if(drag&&drag.id===e.pointerId){restore(drag.before);drag=null;}});
    reset=()=>{drag=null;history.length=0;future.length=0;input.value='';text='';fit=true;zoom=1;size.value='8';color.value='#294975';for(const menu of all('details'))menu.open=false;white();refresh();select('brush');updateZoom();notice.value='Sketch for fun · not saved';};
    reset();
  }
  return {mount,reset:()=>reset()};
})();

window.avighnaAnalystPaint.mount();
