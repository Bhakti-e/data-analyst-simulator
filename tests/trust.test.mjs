import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>readFileSync(join(root,name),'utf8');
const rootFiles=readdirSync(root);

const uiScripts=[
  'analyst-browser.js','browser-reference.js','analyst-tableau.js','analyst-colab.js','analyst-notebook.js',
  'dashboard-studio.js','analyst-word.js','analyst-presentations.js','sheets.js','workbook-ribbon.js',
  'workbook-view.js','data-prep.js','desktop-shell.js','analyst-code.js','team-chat.js',
  'avighna-conference-tv.js','avighna-conference-deck.js'
];
const uiStyles=[
  'style.css','analyst-browser.css','analyst-tableau.css','analyst-colab.css','analyst-notebook.css',
  'analyst-word.css','analyst-presentations.css','analyst-code.css','data-prep.css','desktop-shell.css','team-chat.css'
];

const names='VS Code|Visual Studio Code|PowerPoint|Power BI|Tableau|Google Colab|Jupyter|Word|Excel';
const brands=/VS ?Code|VS CODE|Visual Studio|PowerPoint|Power ?BI|Tableau|Colab\b|Jupyter|ChatGPT|OpenAI|Microsoft|Google|\bExcel\b|\bWord\b|Chrome\b|Outlook/;
// Allowed: one-line "similar to X" help text, and the plain text-editor setting "Word wrap".
const allowed=new RegExp('[Ss]imilar to (?:'+names+')|Word wrap','g');
const oldName=text=>text.replace(allowed,'').match(brands)?.[0];

/* String and template literal contents of a script. Comments and regular expressions are skipped,
   so search patterns that match what a player types are not treated as interface text. */
function literals(source){
  const found=[];
  let i=0;
  function code(inTemplate){
    let previous='',depth=0;
    while(i<source.length){
      const c=source[i],next=source[i+1];
      if(c==='/'&&next==='/'){while(i<source.length&&source[i]!=='\n')i++;continue;}
      if(c==='/'&&next==='*'){i=source.indexOf('*/',i+2)+2||source.length;continue;}
      if(c==='\''||c==='"'){
        let text='';i++;
        while(i<source.length&&source[i]!==c&&source[i]!=='\n'){if(source[i]==='\\')text+=source[i++];text+=source[i++];}
        i++;found.push(text);previous='a';continue;
      }
      if(c==='`'){i++;template();previous='a';continue;}
      if(c==='/'&&(previous===''||'(,=:[!&|?{};+-*%<>^~'.includes(previous)||/(?:return|typeof|case)\s*$/.test(source.slice(Math.max(0,i-8),i)))){
        let inClass=false;i++;
        while(i<source.length&&source[i]!=='\n'){
          const r=source[i];
          if(r==='\\'){i+=2;continue;}
          if(r==='[')inClass=true;else if(r===']')inClass=false;else if(r==='/'&&!inClass)break;
          i++;
        }
        i++;previous='a';continue;
      }
      if(c==='{')depth++;
      if(c==='}'){if(inTemplate&&!depth){i++;return;}depth--;}
      if(!/\s/.test(c))previous=c;
      i++;
    }
  }
  function template(){
    let text='';
    while(i<source.length&&source[i]!=='`'){
      if(source[i]==='\\'){text+=source[i]+source[i+1];i+=2;continue;}
      if(source[i]==='$'&&source[i+1]==='{'){i+=2;code(true);continue;}
      text+=source[i++];
    }
    i++;found.push(text);
  }
  code(false);
  return found;
}

/* Visible text and spoken or hover attributes of a page. */
function pageText(html){
  const clean=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<style[\s\S]*?<\/style>/g,'');
  const attributes=[...clean.matchAll(/\s(?:title|aria-label|placeholder|alt|data-placeholder|content)="([^"]*)"/g)].map(m=>m[1]);
  const text=clean.split(/<[^>]*>/).map(part=>part.trim()).filter(Boolean);
  return [...text,...attributes];
}

test('the literal reader sees interface text and ignores comments and patterns',()=>{
  const sample="// Word\n/* Excel */ const a=/power bi/i.test(q)?'one':`two ${b('three')} four`;const c=x/2+'five';";
  assert.deepEqual(literals(sample),['one','three','two  four','five']);
  assert.ok(literals(read('analyst-browser.js')).includes('Practice Assistant'));
});

test('no advertisement, paid access or reply limit remains',()=>{
  const banned=/advertis|av-office-ad|data-av-ad|ad space|paid access|practice limit|work-coach-limit|guided replies left/i;
  // privacy.html is left out because it states that there is no advertising.
  for(const name of [...uiScripts,...uiStyles,'classic.html'])assert.doesNotMatch(read(name),banned,name);
  assert.ok(!existsSync(join(root,'office-ad-rail.css')));
});

test('pages show no third-party product names',()=>{
  for(const name of ['classic.html','privacy.html'])
    for(const text of pageText(read(name)))assert.equal(oldName(text),undefined,name+': '+text.slice(0,120));
});

test('scripts and styles show no third-party product names',()=>{
  for(const name of uiScripts)
    for(const text of literals(read(name)))assert.equal(oldName(text),undefined,name+': '+text.slice(0,120));
  for(const name of uiStyles)
    for(const match of read(name).matchAll(/content:\s*(["'])(.*?)\1/g))assert.equal(oldName(match[2]),undefined,name+': '+match[2]);
});

test('the bundled app names and coach text use the new names',()=>{
  const bundle=read('analyst.bundle.js');
  const start=bundle.indexOf('const $=Y, icons='),end=bundle.indexOf('@license',start);
  assert.ok(start>0&&end>start);
  for(const text of literals(bundle.slice(start,bundle.lastIndexOf('/**',end))))assert.equal(oldName(text),undefined,text.slice(0,120));
  for(const old of ['VS Code','A Word note','a Word note','Google Colab','Jupyter Notebook'])assert.ok(!bundle.includes(old),old);
});

test('every desktop app key still exists',()=>{
  const html=read('classic.html');
  const keys=['dashboard','analysis','files','prep','teamChat','notebook','reporting','sheets','slides','notepad','docs','browser','mail','bin','paint','colab','tableau'];
  const present=[...html.matchAll(/<button[^>]*data-launch="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual([...present].sort(),[...keys].sort());
  const map=read('analyst.bundle.js').match(/apps=\{(prep:[^}]*)\}/);
  assert.ok(map);
  for(const [,key] of map[1].matchAll(/(\w+):'/g))assert.ok(present.includes(key),key);
});

test('local links and assets in the pages resolve to files',()=>{
  for(const page of ['classic.html','privacy.html']){
    const links=[...read(page).matchAll(/\s(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(link=>!/^(?:[a-z]+:|#|\/\/)/i.test(link));
    assert.ok(links.length,page);
    for(const link of links)assert.ok(existsSync(join(root,link.split(/[?#]/)[0])),page+': '+link);
  }
  assert.match(read('classic.html'),/href="\.\/privacy\.html"/);
});

test('the privacy page names every external host found in the code',()=>{
  // Names that appear only as XML namespaces, a structured-data vocabulary or text inside bundled libraries.
  const neverContacted=new Set(['www.w3.org','schemas.openxmlformats.org','schema.org','discourse.threejs.org','github.com']);
  const privacy=read('privacy.html'),hosts=new Set();
  for(const name of rootFiles.filter(n=>/\.(?:js|css|html|json)$/.test(n)&&n!=='privacy.html'))
    for(const match of read(name).matchAll(/(?:https?|wss?):\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi))hosts.add(match[1].toLowerCase());
  for(const host of hosts)if(!neverContacted.has(host))assert.ok(privacy.includes(host),host);
  // micropip downloads from the Python Package Index without naming it in our code.
  if(rootFiles.some(n=>n.endsWith('-worker.js')&&read(n).includes('micropip')))
    for(const host of ['pypi.org','files.pythonhosted.org'])assert.ok(privacy.includes(host),host);
  assert.ok(!privacy.includes('\u2014'),'no em dashes');
});

test('basic accessibility hooks are present',()=>{
  const html=read('classic.html');
  assert.match(html,/id="scene" role="region" aria-label="[^"]+"/);
  for(const [,attributes] of html.matchAll(/<button([^>]*data-key="[wasd]"[^>]*)>/g))assert.match(attributes,/aria-label=/);
  assert.match(read('style.css'),/prefers-reduced-motion:\s*reduce/);
});
