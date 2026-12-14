import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { createServer } from '../server.mjs';

const data = JSON.parse(await readFile(new URL('../public/cards.json', import.meta.url), 'utf8'));
const registry = JSON.parse(await readFile(new URL('../docs/source-registry.json', import.meta.url), 'utf8'));

test('selected stories have exact quotes, authors, dates and traceable sources', () => {
  assert.ok(data.cards.length >= 10 && data.cards.length <= 15);
  assert.equal(new Set(data.cards.map(c => c.id)).size, data.cards.length);
  const usedQuotes = new Set();
  for (const card of data.cards) {
    const entry = registry.entries.find(e => e.cardId === card.id);
    assert.ok(entry, card.id);
    assert.deepEqual(card.sources, entry.sources.map(s => s.id));
    assert.equal(card.sourceLabels.length, card.sources.length);
    if (!card.quote) continue;
    const source = entry.sources.find(s => s.id === card.quoteSource);
    assert.ok(source, card.id);
    assert.ok(source.text.includes(card.quote), `Exact quote: ${card.id}`);
    assert.equal(card.quoteAuthor, source.author);
    assert.equal(card.quoteDate, source.date);
    assert.ok(!usedQuotes.has(card.quoteSource), 'Quote must not repeat');
    usedQuotes.add(card.quoteSource);
  }
});

test('statistics match the recorded monthly counts', () => {
  const months = [353,290,389,180,306,189,97,204,60,123,179,159,108];
  assert.equal(months.reduce((sum, n) => sum + n, 0), 2637);
  const february = data.cards.find(c => c.id === 'february');
  assert.deepEqual(february.months, months.slice(1, -1));
  assert.equal(Math.max(...february.months), Number(february.accent));
  assert.equal(data.cards.find(c => c.id === 'together').accent.replaceAll(' ', ''), '2637');
});

test('local server serves the report and keeps export and internal sources private', async t => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const route of ['/', '/app.js', '/styles.css', '/cards.json']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, route);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    await response.arrayBuffer();
  }
  for (const route of ['/history/result.json', '/docs/source-registry.json', '/package.json', '/src/analyze.js', '/%2e%2e/history/result.json', '/..%2fhistory/result.json']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 404, route);
    await response.arrayBuffer();
  }
  assert.equal((await fetch(base + '/cards.json', { method: 'POST' })).status, 405);
});
