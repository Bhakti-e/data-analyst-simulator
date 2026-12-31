import test from 'node:test';
import assert from 'node:assert/strict';
import { read, run, slice, loadReview } from './helpers-ledger.mjs';

const { window } = loadReview();
const audit = window.AvighnaAuditReview;
const good = 'Hi Vikram, there are 3 extra rows from repeated order IDs in the ledger.';
const unmet = ({ message = good, expected = 3, choice = 'check' } = {}) => [...audit.check({ message, expected, choice }).unmet];

// Runs the shipped Send handler with the page and storage stubbed out.
function send(body, { choice = 'check', ticked = [], evidence = { actual: 3, code: 'SELECT 3' }, reviews } = {}) {
  const handler = slice(read('analyst.bundle.js'), 'Y("sendReview").onclick=', 'function fM(');
  const button = {}, noop = () => {}, events = [];
  const page = run(read('note-review.js'), {
    window: { AvighnaAuditMessage: { subject: 'Ledger audit handoff', choice, ticked, attachments: [] } },
    $e: 0, Pt: [], Ze: { evidence, reviews },
    Y: id => id === 'sendReview' ? button : { value: id === 'reviewTo' ? 'senior' : body },
    Cn: noop, Gs: noop, Cc: noop, Ou: noop, im: noop,
    document: { dispatchEvent: event => events.push(event.type) }, Event: class { constructor(type) { this.type = type; } }
  });
  run(read('audit-handoff.js'), page);
  run(handler, page);
  button.onclick();
  return { review: page.Ze.reviews?.at(-1), records: page.Pt, status: page.Ze.status, events };
}

test('four next steps, one right, and the right one is not listed first', () => {
  assert.equal(audit.options.length, 4);
  assert.deepEqual([...audit.options].filter(item => item.correct).map(item => item.id), ['check']);
  assert.notEqual(audit.options[0].id, 'check');
  const wrong = audit.options.filter(item => !item.correct);
  assert.equal(new Set(wrong.map(item => item.consequence)).size, wrong.length);
});

test('each wrong next step is rejected with its own consequence', () => {
  for (const item of audit.options.filter(item => !item.correct)) {
    assert.deepEqual(unmet({ choice: item.id }), ['choice'], item.id);
    const { review, records } = send(good, { choice: item.id });
    assert.equal(review.approved, false);
    assert.ok(review.feedback.includes(item.label) && review.feedback.includes(item.consequence), item.id);
    assert.ok(!review.feedback.includes(audit.option('check').label), 'feedback must not hand over the answer');
    assert.equal(records.length, 0);
  }
  assert.deepEqual(unmet({ choice: '' }), ['choice']);
  assert.deepEqual(unmet({ choice: 'made-up' }), ['choice']);
});

test('the right next step with the stated count is approved', () => {
  for (const message of [
    good,
    'Vikram, I found three repeated rows when I compared the order IDs.',
    'My query shows the ledger is carrying 3 more rows than it should.',
    'Orders 11, 13 and 33 each appear twice, so 3 rows are extra here.'
  ]) assert.deepEqual(unmet({ message }), [], message);
});

test('a missing or wrong count is rejected', () => {
  for (const message of [
    'Hi Vikram, there are some repeated order IDs in the sales ledger.',
    'Hi Vikram, there are 5 extra rows from repeated order IDs in the ledger.',
    'Hi Vikram, the ledger is overstated by 2,700 because of repeated order IDs.',
    'Hi Vikram, I found twenty-three repeated order IDs in the sales ledger.'
  ]) assert.deepEqual(unmet({ message }), ['count'], message);
});

test('the count used only to name an order is not a statement of it', () => {
  for (const message of [
    'Hi Vikram, order 3 looks repeated in the sales ledger this month.',
    'Hi Vikram, please look at order ID 3 in the sales ledger.',
    'Hi Vikram, the row for #3 looks repeated in the sales ledger.',
    'Hi Vikram, orders 1, 2 and 3 look repeated in the sales ledger.',
    'Hi Vikram, the IDs: 3, 11 and 13 look repeated in the ledger.'
  ]) assert.deepEqual(unmet({ message }), ['count'], message);
});

test('very short notes and repeated filler are rejected', () => {
  for (const message of [
    '3 extra rows.',
    '3 extra rows, please check them.',
    '3 extra rows extra rows extra rows extra rows',
    '3 rows bananas banana bananas banana bananas banana bananas banana'
  ]) assert.deepEqual(unmet({ message }), ['detail'], message);
});

test('every unmet item is listed at once', () => {
  assert.deepEqual(unmet({ message: 'hello', choice: 'delete' }), ['choice', 'count', 'detail']);
  // Without a verified count there is nothing to compare the email with.
  assert.deepEqual(unmet({ message: 'hello', expected: null, choice: '' }), ['evidence', 'choice', 'detail']);
  const all = send('hello', { choice: 'publish' }).review.feedback;
  assert.equal(all.split('\n•').length - 1, 3);
  assert.ok(all.includes(audit.option('publish').consequence));
  const noEvidence = send('hello', { choice: '', evidence: null }).review.feedback;
  for (const [code, text] of audit.requirements) assert.equal(noEvidence.includes(text), code !== 'count', code);
});

test('passing the checks does not send before the self-review is finished', () => {
  const held = send(good, { ticked: null });
  assert.equal(held.review, undefined);
  assert.equal(held.records.length, 0);
  assert.match(held.status, /self-review/);
  assert.ok(!held.events.includes('avighna:audit-mailed'));
});

test('approval states what was checked and records the self-review', () => {
  const ticked = ['It says how you found them'];
  const { review, records, events } = send(good, { ticked });
  assert.equal(review.approved, true);
  assert.match(review.feedback, /3 extra rows/);
  assert.ok(review.feedback.includes(audit.option('check').label));
  assert.match(review.feedback, /not your wording/);
  assert.doesNotMatch(review.feedback, /Model email|Hi Vikram/);
  assert.equal(records.length, 1);
  const saved = records[0].review;
  assert.equal(records[0].code, 'SELECT 3');
  assert.deepEqual([saved.choice, saved.selfReviewed, [...saved.ticked]], ['check', true, ticked]);
  assert.equal(saved.notes, good);
  assert.ok(events.includes('avighna:audit-mailed'));
});

test('free text is not judged, only flagged for the player to compare', () => {
  const message = good + ' Delete them and publish the report today.';
  assert.deepEqual(unmet({ message }), []);
  assert.equal(send(message).review.approved, true);
  const warned = audit.assess(message, 3);
  assert.equal(warned.ready, true);
  assert.equal(warned.warnings.length, 1);
  assert.match(warned.warnings[0], /matches the next step/);
  assert.equal(audit.assess(good, 3).warnings.length, 0);
});

test('the checklist has four points and the model email passes the checks', () => {
  const report = audit.assess(audit.model(3), 3);
  assert.equal(report.items.length, 4);
  assert.ok(report.items.every(item => item.spotted));
  assert.equal(report.warnings.length, 0);
  assert.deepEqual(unmet({ message: audit.model(3) }), []);
  assert.equal(audit.assess(good.replace('3', '5'), 3).items[0].spotted, false);
});

test('the rules in the form are the ones checked', () => {
  assert.deepEqual([...audit.requirements].map(([code]) => code), ['evidence', 'choice', 'count', 'detail']);
  assert.match(read('classic.html'), /<fieldset id="simMailNext"[^>]*><legend>What should happen next\?<\/legend>/);
  const html = read('classic.html');
  // Deferred scripts run in order, so the panel and length check exist before Mail can call them.
  assert.ok(html.indexOf('<script defer src="./note-review.js') > 0);
  assert.ok(html.indexOf('note-review.js') < html.indexOf('analyst-mail.js'), 'note-review.js loads first');
});

test('old saved reviews and records still report', () => {
  const old = { feedback: 'Approved. Old wording.', approved: true, result: 3 };
  const { review } = send(good, { reviews: [old] });
  assert.equal(review.approved, true);
  const report = run(slice(read('analyst.bundle.js'), 'function $p(s){', 'var Y=s=>'), {}).$p;
  const entry = extra => ({
    createdAt: new Date(0).toISOString(), complete: false, validated: 1, impact: null,
    entries: [{ title: 'Audit', tool: 'SQL', status: 'Validated', record: { at: 'now', code: 'SELECT 3', actual: 3,
      review: { format: 'email', title: 'Ledger audit handoff', notes: 'note', action: 'Do it.', feedback: 'ok', manager: 'hold', ...extra } } }]
  });
  const before = String(report(entry({})));
  assert.match(before, /Recommendation: Do it\./);
  assert.doesNotMatch(before, /self-reviewed/);
  const after = String(report(entry({ selfReviewed: true, ticked: ['It says how you found them'] })));
  assert.match(after, /Chosen next step: Do it\./);
  assert.match(after, /self-reviewed, not graded/);
  assert.match(after, /Ticked checklist: It says how you found them/);
});
