(() => {
  const app = document.getElementById('app-paint');
  if (!app) return;
  const canvas = app.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ink = app.querySelector('#ink');
  const size = app.querySelector('#brushSize');
  const undo = app.querySelector('#undoSketch');
  const redo = app.querySelector('#redoSketch');
  const info = app.querySelector('#paintHint');
  const tools = [...app.querySelectorAll('[data-paint-tool]')];
  const colors = [
    ['Black','#202020'], ['White','#ffffff'], ['Red','#c92637'], ['Orange','#e67922'],
    ['Yellow','#f2c632'], ['Green','#278756'], ['Blue','#226abe'], ['Purple','#7b46a7']
  ];
  const palette = app.querySelector('#paintPalette');
  const back = [], forward = [];
  let tool = 'pencil', active = null;
  const snapshot = () => ctx.getImageData(0, 0, canvas.width, canvas.height);
  function white() { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  function controls() {
    undo.disabled = !back.length;
    redo.disabled = !forward.length;
    app.querySelector('#paintSize').textContent = size.value + ' px';
    tools.forEach(b => b.setAttribute('aria-pressed', b.dataset.paintTool === tool));
    [...palette.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.color === ink.value));
  }
  function select(next) {
    tool = next;
    info.textContent = next[0].toUpperCase() + next.slice(1) + ' selected';
    controls();
  }
  function color(hex) {
    ink.value = hex;
    if (tool === 'eraser') select('pencil');
    controls();
  }
  colors.forEach(([name,hex]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'paint-color';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.dataset.color = hex;
    button.style.setProperty('--paint-color', hex);
    button.onclick = () => color(hex);
    palette.append(button);
  });
  tools.forEach(b => b.onclick = () => select(b.dataset.paintTool));
  ink.oninput = () => color(ink.value);
  size.oninput = controls;
  function remember(image) {
    back.push(image);
    if (back.length > 12) back.shift();
    forward.length = 0;
    controls();
  }
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * canvas.width / rect.width, (event.clientY - rect.top) * canvas.height / rect.height];
  }
  const freehand = mode => ['pencil','brush','eraser'].includes(mode);
  function mark(stroke, from, to) {
    const [x,y] = from, [a,b] = to;
    ctx.strokeStyle = stroke.mode === 'eraser' ? '#fff' : stroke.color;
    ctx.lineWidth = stroke.mode === 'brush' ? stroke.width * 2 : stroke.width;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    if (stroke.mode === 'rectangle') ctx.rect(x,y,a-x,b-y);
    else if (stroke.mode === 'ellipse') {
      if (x !== a && y !== b) ctx.ellipse((x+a)/2,(y+b)/2,Math.abs(a-x)/2,Math.abs(b-y)/2,0,0,Math.PI*2);
      else { ctx.moveTo(x,y); ctx.lineTo(a+.01,b); }
    } else { ctx.moveTo(x,y); ctx.lineTo(a+.01,b); }
    ctx.stroke();
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || active) return;
    const start = point(e);
    active = {id:e.pointerId, start, last:start, before:snapshot(), mode:tool, color:ink.value, width:Number(size.value)};
    canvas.setPointerCapture(e.pointerId);
    if (freehand(tool)) mark(active,start,start);
  });
  canvas.addEventListener('pointermove', e => {
    if (active?.id !== e.pointerId) return;
    const next = point(e);
    if (!freehand(active.mode)) ctx.putImageData(active.before,0,0);
    mark(active,freehand(active.mode) ? active.last : active.start,next);
    active.last = next;
  });
  canvas.addEventListener('pointerup', e => {
    if (active?.id !== e.pointerId) return;
    if (!freehand(active.mode)) {
      ctx.putImageData(active.before,0,0);
      mark(active,active.start,point(e));
    }
    remember(active.before);
    active = null;
  });
  for (const name of ['pointercancel','lostpointercapture']) canvas.addEventListener(name,e => {
    if (active?.id !== e.pointerId) return;
    ctx.putImageData(active.before,0,0);
    active = null;
  });
  undo.onclick = () => {
    if (active || !back.length) return;
    forward.push(snapshot());
    ctx.putImageData(back.pop(),0,0);
    controls();
  };
  redo.onclick = () => {
    if (active || !forward.length) return;
    back.push(snapshot());
    ctx.putImageData(forward.pop(),0,0);
    controls();
  };
  app.querySelector('#clearSketch').onclick = () => {
    if (active) return;
    remember(snapshot());
    white();
    info.textContent = 'Canvas cleared. Undo is available.';
  };
  // Treat a completed touch tap as one activation, even after canvas drags.
  for (const button of app.querySelectorAll('button')) {
    let touchId = null;
    button.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') touchId = event.pointerId;
    });
    button.addEventListener('pointercancel', () => { touchId = null; });
    button.addEventListener('pointerup', event => {
      if (event.pointerId !== touchId) return;
      touchId = null;
      if (button.contains(document.elementFromPoint(event.clientX,event.clientY))) button.click();
    });
    button.addEventListener('click', event => {
      if (event.isTrusted && event.pointerType === 'touch') event.stopImmediatePropagation();
    }, true);
  }
  window.avighnaAnalystPaint = {reset() {
    active = null;
    back.length = forward.length = 0;
    size.value = 3;
    ink.value = '#202020';
    white();
    select('pencil');
  }};
  window.avighnaAnalystPaint.reset();
})();
