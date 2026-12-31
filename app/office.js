// The walkable office. Nothing here loads until someone chooses to walk in.
import { $, el } from './dom.js';

// In order: later files look for the earlier ones.
const FILES = ['avighna-workspace.js', 'avighna-office-people.js', 'avighna-conference-deck.js', 'avighna-conference-tv.js', 'avighna-office-daylight.js',
  'avighna-office-pods.js', 'avighna-cafeteria-people.js', 'avighna-office-west-wing.js', 'avighna-office-photo-finish.js', 'avighna-manager-cabin.js',
  'avighna-office-lounge.js', 'avighna-office-layout.js', 'avighna-office-conversation.js'];
const ENGINE = 'office-engine.js';

// Walking needs a keyboard, a mouse and room to look around.
export function canWalk() {
  if (!window.matchMedia('(min-width: 761px) and (pointer: fine)').matches) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

const once = name => new Promise((resolve, reject) => {
  const script = el('script', { src: new URL('../' + name, import.meta.url).href });
  script.onload = resolve;
  script.onerror = () => { script.remove(); reject(new Error(name)); };
  document.head.append(script);
});
// A dropped request gets a second try, and a file that arrived is never loaded twice.
const loaded = new Map();
const file = name => {
  if (!loaded.has(name)) loaded.set(name, once(name).catch(() => once(name)).catch(error => { loaded.delete(name); throw error; }));
  return loaded.get(name);
};
const load = () => Promise.all([file(ENGINE), FILES.reduce((before, name) => before.then(() => file(name)), Promise.resolve())]);

const shade = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// The carpet, in the site's sea shades instead of the old royal blue.
function carpet({ T, scene }) {
  const floor = [];
  scene.traverse(item => { if (item.geometry?.type === 'PlaneGeometry' && item.position.y === 0.035 && item.geometry.parameters.height > 15) floor.push(item); });
  const old = floor[0]?.material.map;
  if (!old) return;
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const pen = canvas.getContext('2d');
  pen.fillStyle = shade('--sea-600'); pen.fillRect(0, 0, 256, 256);
  const flecks = ['--sea-500', '--sea-700', '--sea-750'].map(shade);
  for (let i = 0; i < 5000; i++) { pen.fillStyle = flecks[i % 3]; pen.fillRect(Math.random() * 256, Math.random() * 256, 2, 1); }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.copy(old.repeat);
  for (const item of floor) item.material.map = map;
}

// The wall sign, in the site's own colours and display face.
function sign({ T, scene }) {
  const board = scene.children.find(item => item.material?.map && item.position.y === 2.42 && Math.abs(item.position.z + 7.815) < 0.001);
  if (!board) return;
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 264 });
  const pen = canvas.getContext('2d');
  pen.fillStyle = shade('--sea-800'); pen.fillRect(0, 0, 1024, 264);
  pen.fillStyle = shade('--coral-400'); pen.fillRect(0, 246, 1024, 18);
  pen.fillStyle = shade('--paper-50');
  pen.font = '600 104px "Bodoni Moda", Georgia, serif'; pen.fillText('AVIGHNA', 60, 140);
  pen.font = '28px "Space Mono", monospace'; pen.fillText('DATA TEAM', 66, 200);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  board.material.map = map;
}

let started = null;
// Resolves once the office is on screen. `active` says whether it should draw and take keys.
export function enter(active) {
  return started ??= (async () => {
    await load();
    await document.fonts?.ready;
    const office = await window.AvighnaOfficeEngine.start($('officeScene'), active, { leadActive: active });
    sign(office);
    carpet(office);
    return office;
  })().catch(error => { started = null; $('officeScene').replaceChildren(); throw error; });
}
