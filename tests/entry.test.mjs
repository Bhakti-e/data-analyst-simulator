// The front page, the old version beside it, and what a static host has to serve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const size = name => statSync(new URL(name, root)).size;

test('the front page is the training month and links to the old version and privacy', () => {
  const page = read('index.html');
  assert.match(page, /src="\.\/app\/app\.js"/);
  for (const link of ['./classic.html?workplace=1', './privacy.html']) assert.ok(page.includes(`href="${link}"`), link);
  assert.match(read('classic.html'), /data-launch="dashboard"/);
  assert.match(read('app/app.js'), /has\('workday'\)\) location\.replace\('\.\/classic\.html'/);
});

test('every address is relative, so the site works from a subfolder', () => {
  const files = ['index.html', ...readdirSync(new URL('app/', root), { recursive: true }).filter(name => /\.(js|css)$/.test(name)).map(name => 'app/' + name)];
  for (const name of files) assert.doesNotMatch(read(name), /(?:src|href|srcset)="\/|url\(["']?\/|from '\/|fetch\('/, name);
  for (const [, path] of read('index.html').matchAll(/(?:src|href|srcset)="(\.\/[^"]+)"/g)) assert.ok(existsSync(new URL(path, root)), path);
  for (const [, path] of read('app/tokens.css').matchAll(/url\("([^"]+)"\)/g)) assert.ok(existsSync(new URL(path, new URL('app/', root))), path);
  assert.ok(existsSync(new URL('.nojekyll', root)));
});

test('pictures and fonts stay small, and the font licences ship with them', () => {
  assert.ok(size('app/home.webp') < 70_000);
  assert.ok(size('app/home-phone.webp') < 30_000);
  assert.ok(size('app/fonts/bodoni-moda-600.woff2') + size('app/fonts/space-mono-400.woff2') < 36_000);
  for (const name of ['bodoni-moda', 'space-mono']) assert.match(read(`app/fonts/${name}-LICENSE.txt`), /SIL Open Font License/i);
});

test('the 3D office loads only when someone walks in, from files that both versions share', () => {
  const page = read('index.html'), office = read('app/office.js');
  assert.match(page, /id="landingOffice"/);
  assert.doesNotMatch(page, /office-engine|avighna-office/);
  assert.match(office, /canWalk/);
  for (const [, name] of office.matchAll(/'([\w-]+\.js)'/g)) {
    assert.ok(existsSync(new URL(name, root)), name);
    assert.ok(read('classic.html').includes('./' + name), name + ' in the old version');
  }
  assert.match(read('office-engine.js'), /window\.AvighnaOfficeEngine=\{start:/);
  assert.ok(size('analyst.bundle.js') < 60_000, 'the 3D engine is not shipped twice');
});

test('the logo is a small vector file, and the browser icon has a picture fallback', () => {
  const page = read('index.html');
  assert.match(page, /rel="icon" href="\.\/app\/logo-small\.svg"/);
  assert.match(page, /rel="apple-touch-icon" href="\.\/app\/logo-180\.png"/);
  assert.ok(size('app/logo.svg') + size('app/logo-small.svg') < 5_000);
  assert.ok(size('app/logo-180.png') < 12_000);
});
