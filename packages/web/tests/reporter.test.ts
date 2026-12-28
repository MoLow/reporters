import { test } from 'node:test';
import assert from 'node:assert';
import web from '../src/index.ts';
import { internals } from '../src/open.ts';
import { createTreeStore } from '@reporters/tree-core';
import type { TestEvent } from '@reporters/tree-core';

const events: TestEvent[] = [
  { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
  { type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, details: { duration_ms: 1, error: new Error('x') } } },
];

async function collect(source: TestEvent[] = events): Promise<string[]> {
  const out: string[] = [];
  // open:false keeps it a pure emitter regardless of the ambient TTY.
  for await (const chunk of web(source, { open: false })) out.push(chunk);
  return out;
}

test('web yields one JSON-safe NDJSON wire line per event', async () => {
  const out = await collect();
  assert.strictEqual(out.length, 2);
  const parsed = out.map((line) => JSON.parse(line));
  assert.strictEqual(parsed[0].type, 'test:start');
  assert.strictEqual(parsed[1].type, 'test:pass');
  // Error was flattened to a serializable shape.
  assert.strictEqual(parsed[1].data.details.error.message, 'x');
});

test('web emits no HTML and every line ends with a newline', async () => {
  const out = await collect();
  for (const line of out) {
    assert.doesNotMatch(line, /<!doctype|<script/i);
    assert.match(line, /\n$/);
  }
});

test('web preserves native CLI and programmatic configuration through wire and store replay', async () => {
  const origArgv = process.execArgv;
  process.execArgv = ['--experimental-test-tag-filter=ignored-cli-filter'];
  try {
    for (const mode of ['cli', 'run', 'file']) {
      const config = { type: 'test:config', data: { mode, testTagFilters: ['smoke && !slow', 'api || unit'] } };
      const out = await collect([config, ...events]);
      const parsed = out.map((line) => JSON.parse(line));
      assert.strictEqual(parsed.length, 3, 'one wire event per source event, with no synthetic metadata');
      assert.strictEqual(parsed[0].type, 'test:config');
      assert.deepStrictEqual(parsed[0].data.testTagFilters, config.data.testTagFilters);
      assert.strictEqual(parsed[1].type, 'test:start');
      const store = createTreeStore();
      for (const event of parsed) store.apply(event);
      assert.deepStrictEqual(store.getSnapshot().tagFilters, config.data.testTagFilters);
      assert.strictEqual(store.getSnapshot().counts.total, 1);
    }
  } finally {
    process.execArgv = origArgv;
  }
});

test('CLI flags alone do not synthesize configuration or tag-filter metadata', async () => {
  const origArgv = process.execArgv;
  process.execArgv = ['--experimental-test-tag-filter=smoke', '--experimental-test-tag-filter', '!slow'];
  try {
    for (const source of [events, [{ type: 'test:config', data: {} }, ...events]]) {
      const parsed = (await collect(source)).map((line) => JSON.parse(line));
      assert.deepStrictEqual(parsed.map((event) => event.type), source.map((event) => event.type));
      const store = createTreeStore();
      for (const event of parsed) store.apply(event);
      assert.strictEqual(store.getSnapshot().tagFilters, undefined);
    }
  } finally {
    process.execArgv = origArgv;
  }
});
test('web with open:true and no file destination serves + opens, and keeps stdout quiet', async () => {
  const origOpen = internals.openInBrowser;
  let opened: string | undefined;
  internals.openInBrowser = (u) => { opened = u; };
  try {
    const out: string[] = [];
    // stdin isn't a TTY under `node --test`, so the server shuts down at the end.
    for await (const chunk of web(events, { open: true })) out.push(chunk);
    // No file destination → the browser is the only view; nothing is written to stdout.
    assert.strictEqual(out.length, 0);
    assert.match(opened!, /^http:\/\/127\.0\.0\.1:\d+\/\?src=\/run\.ndjson&poll=250$/);
  } finally {
    internals.openInBrowser = origOpen;
  }
});

test('web with open:true and a file destination serves + opens AND writes NDJSON to the file', async () => {
  const origOpen = internals.openInBrowser;
  const origArgv = process.execArgv;
  let opened: string | undefined;
  internals.openInBrowser = (u) => { opened = u; };
  process.execArgv = [...origArgv, '--test-reporter-destination=run.ndjson'];
  try {
    const out: string[] = [];
    for await (const chunk of web(events, { open: true })) out.push(chunk);
    // A file destination exists → NDJSON is still emitted (to the file) while serving.
    assert.strictEqual(out.length, 2);
    assert.match(opened!, /\/\?src=\/run\.ndjson&poll=250$/);
  } finally {
    internals.openInBrowser = origOpen;
    process.execArgv = origArgv;
  }
});

test('an empty-message cause still yields a real message after the viewer store replay', async () => {
  // A DOMException cause (AbortSignal.timeout's TimeoutError) crossing the test-runner
  // process-isolation IPC deserializes with an empty message but an intact stack; the
  // viewer must surface the stack's first line, not an empty string.
  const cause = new Error('');
  cause.stack = 'TimeoutError: The operation was aborted due to timeout\n    at Timeout._onTimeout';
  const wrapper = new Error('The operation was aborted due to timeout');
  // @ts-expect-error test cause shape
  wrapper.cause = cause;
  const failing: TestEvent[] = [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:fail', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, details: { duration_ms: 1, error: wrapper } } },
  ];
  const out: string[] = [];
  for await (const chunk of web(failing, { open: false })) out.push(chunk);
  const store = createTreeStore();
  for (const line of out) store.apply(JSON.parse(line));
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.error?.message, 'TimeoutError: The operation was aborted due to timeout');
});

test('web declares under-mux defaults so mux drives it as a pure emitter', () => {
  const defaults = (web as unknown as Record<symbol, unknown>)[Symbol.for('reporters.mux.defaultOptions')];
  assert.deepStrictEqual(defaults, { open: false });
});

test('web with open:false stays a pure emitter and opens nothing', async () => {
  const origOpen = internals.openInBrowser;
  let opened = false;
  internals.openInBrowser = () => { opened = true; };
  try {
    const out: string[] = [];
    for await (const chunk of web(events, { open: false })) out.push(chunk);
    assert.strictEqual(out.length, 2);
    assert.strictEqual(opened, false);
  } finally {
    internals.openInBrowser = origOpen;
  }
});
