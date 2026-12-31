import { test } from 'node:test';
import assert from 'node:assert';
import { createTreeStore } from '../src/store.ts';
import type { TestEvent } from '../src/types.ts';

function apply(store: ReturnType<typeof createTreeStore>, events: TestEvent[]) {
  for (const event of events) store.apply(event);
}

test('only native test:config supplies tag-filter metadata, without creating test nodes', () => {
  const store = createTreeStore();
  assert.strictEqual(store.getSnapshot().tagFilters, undefined);
  store.apply({ type: 'reporters:run', data: { tagFilters: ['legacy'] } } as unknown as TestEvent);
  store.apply({ type: 'test:diagnostic', data: { testTagFilters: ['not-config'] } });
  assert.strictEqual(store.getSnapshot().tagFilters, undefined);
  store.apply({ type: 'test:config', data: { testTagFilters: ['smoke && !flaky', 'aws-*'] } });
  const snapshot = store.getSnapshot();
  assert.deepStrictEqual(snapshot.tagFilters, ['smoke && !flaky', 'aws-*']);
  assert.strictEqual(snapshot.counts.total, 0);
  assert.deepStrictEqual(snapshot.root.children, []);
  assert.strictEqual(snapshot.summary, undefined);
});

test('empty, missing or malformed config filters cannot leave stale tag-filter metadata', () => {
  const store = createTreeStore();
  for (const testTagFilters of [undefined, [], null, 'smoke', ['smoke', 42]]) {
    store.apply({ type: 'test:config', data: { testTagFilters: ['previous'] } });
    store.apply({ type: 'test:config', data: { testTagFilters } } as unknown as TestEvent);
    assert.deepStrictEqual(store.getSnapshot().tagFilters, Array.isArray(testTagFilters) && !testTagFilters.length ? [] : undefined);
  }
});

test('a single passing top-level test builds root > file > test', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 'adds', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:pass', data: { name: 'adds', nesting: 0, file: '/a.test.js', testId: 1, details: { duration_ms: 5 } } },
  ]);

  const { root } = store.getSnapshot();
  assert.strictEqual(root.children.length, 1);

  const fileNode = root.children[0];
  assert.strictEqual(fileNode.type, 'file');
  assert.strictEqual(fileNode.file, '/a.test.js');
  assert.strictEqual(fileNode.children.length, 1);

  const testNode = fileNode.children[0];
  assert.strictEqual(testNode.type, 'test');
  assert.strictEqual(testNode.name, 'adds');
  assert.strictEqual(testNode.status, 'passed');
  assert.strictEqual(testNode.durationMs, 5);
});

test('nested suite with subtests aggregates counts on the suite, not double-counting', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 'math', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:start', data: { name: 'adds', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1 } },
    { type: 'test:pass', data: { name: 'adds', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1, details: { duration_ms: 1 } } },
    { type: 'test:start', data: { name: 'subtracts', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1 } },
    { type: 'test:fail', data: { name: 'subtracts', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1, details: { duration_ms: 1, error: new Error('boom') } } },
    { type: 'test:fail', data: { name: 'math', nesting: 0, file: '/a.test.js', testId: 1, parentId: undefined, details: { duration_ms: 3, type: 'suite' } } },
  ]);

  const { root, counts } = store.getSnapshot();
  const suite = root.children[0].children[0];
  assert.strictEqual(suite.type, 'suite');
  assert.strictEqual(suite.children.length, 2);
  assert.deepStrictEqual(
    { passed: suite.counts.passed, failed: suite.counts.failed, total: suite.counts.total },
    { passed: 1, failed: 1, total: 2 },
  );
  // overall counts the two leaves, not the suite itself
  assert.deepStrictEqual({ passed: counts.passed, failed: counts.failed, total: counts.total }, { passed: 1, failed: 1, total: 2 });
});

test('failed test carries the unwrapped cause error', () => {
  const store = createTreeStore();
  const cause = new Error('actual failure');
  const wrapper = new Error('wrapper');
  // @ts-expect-error test cause shape
  wrapper.cause = cause;
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:fail', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, details: { error: wrapper } } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.status, 'failed');
  assert.strictEqual(node.error?.message, 'actual failure');
});

test('failureType comes off the wrapper, which is where the runner puts it', () => {
  const store = createTreeStore();
  // node:test's own synthetic failures wrap a bare string, so unwrapping to the
  // cause first would lose the classification entirely.
  const rollup = Object.assign(new Error('3 subtests failed'), {
    code: 'ERR_TEST_FAILURE', failureType: 'subtestsFailed', cause: '3 subtests failed',
  });
  const real = Object.assign(new Error('wrapper'), {
    code: 'ERR_TEST_FAILURE', failureType: 'testCodeFailure', cause: new Error('actual failure'),
  });
  apply(store, [
    { type: 'test:start', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:start', data: { name: 't', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1 } },
    { type: 'test:fail', data: { name: 't', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1, details: { error: real } } },
    { type: 'test:fail', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, details: { error: rollup } } },
  ]);
  const suite = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(suite.error?.failureType, 'subtestsFailed');
  assert.strictEqual(suite.error?.message, '3 subtests failed');
  assert.strictEqual(suite.children[0].error?.failureType, 'testCodeFailure');
  assert.strictEqual(suite.children[0].error?.message, 'actual failure', 'unwrapping to the cause still wins for the message');
});

test('an error with no failureType leaves the field off', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:fail', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, details: { error: new Error('boom') } } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.ok(!('failureType' in node.error!), 'logs written before the wire carried it stay unannotated');
});

test('empty-message cause falls back to the stack first line', () => {
  const store = createTreeStore();
  // A DOMException cause (e.g. AbortSignal.timeout's TimeoutError) crossing the
  // child-process IPC boundary deserializes as an Error whose message/name getters
  // were lost (own-property snapshot), while the stack string keeps the real text.
  const cause = new Error('');
  cause.stack = 'TimeoutError: The operation was aborted due to timeout\n    at Timeout._onTimeout';
  const wrapper = new Error('The operation was aborted due to timeout');
  // @ts-expect-error test cause shape
  wrapper.cause = cause;
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:fail', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, details: { error: wrapper } } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.error?.message, 'TimeoutError: The operation was aborted due to timeout');
});

test('a cause rebuilt as a null-prototype object takes its message from the inspect hook', () => {
  const store = createTreeStore();
  // The shapes node:test's deserializeError gives a custom-inspected or circular cause.
  const inspected = { __proto__: null, [Symbol.for('nodejs.util.inspect.custom')]: () => 'ApiException { code: 500 }' };
  const circular = { __proto__: null, [Symbol.for('nodejs.util.inspect.custom')]: () => '[Circular object]' };
  const wrap = (cause: unknown) => Object.assign(new Error('wrapper'), { cause });
  apply(store, [
    { type: 'test:fail', data: { name: 'a', nesting: 0, file: '/a.test.js', testId: 1, details: { error: wrap(inspected) } } },
    { type: 'test:fail', data: { name: 'b', nesting: 0, file: '/a.test.js', testId: 2, details: { error: wrap(circular) } } },
    { type: 'test:complete', data: { name: 'b', nesting: 0, file: '/a.test.js', testId: 2, details: { passed: false, error: wrap(circular) } } },
  ]);
  const [a, b] = store.getSnapshot().root.children[0].children;
  assert.strictEqual(a.error?.message, 'ApiException { code: 500 }');
  assert.strictEqual(b.error?.message, '[Circular object]');
});

test('a null-prototype cause with no usable inspect hook falls back to its object tag', () => {
  const store = createTreeStore();
  const custom = Symbol.for('nodejs.util.inspect.custom');
  const causes = [
    Object.create(null),
    { __proto__: null, [custom]: () => 42 },
    { __proto__: null, [custom]: () => { throw new Error('hook failed'); } },
  ];
  apply(store, causes.map((cause, i) => ({
    type: 'test:fail' as const,
    data: {
      name: `t${i}`, nesting: 0, file: '/a.test.js', testId: i + 1, details: { error: Object.assign(new Error('wrapper'), { cause }) },
    },
  })));
  const messages = store.getSnapshot().root.children[0].children.map((node) => node.error?.message);
  assert.deepStrictEqual(messages, ['[object Object]', '[object Object]', '[object Object]']);
});

test('skip maps to its own status; todo status is reserved for failing todos', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:pass', data: { name: 's', nesting: 0, file: '/a.test.js', testId: 1, skip: true } },
    { type: 'test:pass', data: { name: 'green', nesting: 0, file: '/a.test.js', testId: 2, todo: true } },
    { type: 'test:fail', data: { name: 'red', nesting: 0, file: '/a.test.js', testId: 3, todo: 'evaluating', details: { error: new Error('boom') } } },
  ]);
  const [s, green, red] = store.getSnapshot().root.children[0].children;
  assert.strictEqual(s.status, 'skipped');
  // A todo that actually passes reports as passed — it is a candidate to
  // un-todo — and keeps its todo marker; a failing todo is the expected
  // state and must not fail the run.
  assert.strictEqual(green.status, 'passed');
  assert.strictEqual(green.todo, true);
  assert.strictEqual(red.status, 'todo');
  assert.strictEqual(red.error?.message, 'boom');
});

test('test:complete resolves a todo result ahead of the buffered pass/fail', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:complete', data: { name: 'green', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, todo: true, details: { passed: true } } },
    { type: 'test:complete', data: { name: 'red', nesting: 0, file: '/a.test.js', testId: 2, parentId: 0, todo: true, details: { passed: false, error: new Error('boom') } } },
  ]);
  const [green, red] = store.getSnapshot().root.children[0].children;
  assert.strictEqual(green.status, 'passed');
  assert.strictEqual(red.status, 'todo');
});

test('diagnostics attach to the last started test at that file+nesting', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:diagnostic', data: { message: 'hello', nesting: 0, file: '/a.test.js', level: 'info' } },
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.deepStrictEqual(node.messages, [{ kind: 'diagnostic', message: 'hello', level: 'info' }]);
});

test('stdout and stderr attach to the file node', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:stdout', data: { file: '/a.test.js', message: 'out\n' } },
    { type: 'test:stderr', data: { file: '/a.test.js', message: 'err\n' } },
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
  ]);
  const fileNode = store.getSnapshot().root.children[0];
  assert.deepStrictEqual(fileNode.stdout, ['out\n']);
  assert.deepStrictEqual(fileNode.stderr, ['err\n']);
});

test('overall summary is captured from the root test:summary', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:summary', data: { file: undefined, success: true, duration_ms: 12, counts: { passed: 1, failed: 0, tests: 1 } } },
  ]);
  const { summary } = store.getSnapshot();
  assert.strictEqual(summary?.success, true);
  assert.strictEqual(summary?.durationMs, 12);
  assert.strictEqual(summary?.counts.passed, 1);
});

test('under isolation, a per-file summary does not overwrite the overall summary', () => {
  const store = createTreeStore();
  apply(store, [
    // a file-level wrapper marks the run as isolated (multi-process / --test)
    { type: 'test:dequeue', data: { name: 'a.test.js', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:summary', data: { file: '/a.test.js', success: false, duration_ms: 1, counts: {} } },
  ]);
  assert.strictEqual(store.getSnapshot().summary, undefined);
});

test('without file wrappers (no --test), the single file summary is the overall summary', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:summary', data: { file: '/a.test.js', success: true, duration_ms: 9, counts: { passed: 1 } } },
  ]);
  assert.strictEqual(store.getSnapshot().summary?.success, true);
  assert.strictEqual(store.getSnapshot().summary?.durationMs, 9);
});

test('with testId but no parentId, hierarchy falls back to the nesting stack', () => {
  // Models a Node build that emits testId but not parentId (e.g. 26.2.x).
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1 } },
    { type: 'test:start', data: { name: 'child', nesting: 1, file: '/a.test.js', testId: 2 } },
    { type: 'test:pass', data: { name: 'child', nesting: 1, file: '/a.test.js', testId: 2 } },
    { type: 'test:pass', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, details: { type: 'suite' } } },
  ]);
  const suite = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(suite.name, 'suite');
  assert.strictEqual(suite.children.length, 1);
  assert.strictEqual(suite.children[0].name, 'child');
});

test('test:complete finalizes tests in execution order, before the buffered pass', () => {
  // test:complete is execution-ordered; a later-declared test that finishes
  // first must show done while the earlier one is still running (the live-order
  // guarantee that test:pass — declaration-ordered — cannot provide).
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', data: { name: 'slow', nesting: 0, file: '/t.test.js', testId: 1, parentId: 0 } },
    { type: 'test:dequeue', data: { name: 'fast', nesting: 0, file: '/t.test.js', testId: 2, parentId: 0 } },
    { type: 'test:complete', data: { name: 'fast', nesting: 0, file: '/t.test.js', testId: 2, parentId: 0, details: { passed: true, duration_ms: 5 } } },
  ]);
  const [slow, fast] = store.getSnapshot().root.children[0].children;
  assert.strictEqual(slow.status, 'running');
  assert.strictEqual(fast.status, 'passed');
  assert.strictEqual(fast.durationMs, 5);
});

test('test:complete carries failure and skip/todo status', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:complete', data: { name: 'boom', nesting: 0, file: '/t.test.js', testId: 1, parentId: 0, details: { passed: false, error: new Error('nope') } } },
    { type: 'test:complete', data: { name: 'skipped', nesting: 0, file: '/t.test.js', testId: 2, parentId: 0, skip: true, details: { passed: true } } },
    { type: 'test:complete', data: { name: 'todo', nesting: 0, file: '/t.test.js', testId: 3, parentId: 0, todo: true, details: { passed: false } } },
  ]);
  const [boom, skipped, todo] = store.getSnapshot().root.children[0].children;
  assert.strictEqual(boom.status, 'failed');
  assert.strictEqual(boom.error?.message, 'nope');
  assert.strictEqual(skipped.status, 'skipped');
  assert.strictEqual(todo.status, 'todo');
});

test('tests appear as running from dequeue, before start/pass arrive', () => {
  // Concurrent tests are all dequeued eagerly (before their reportOrder turn),
  // so the live tree must show them running immediately from dequeue alone.
  const store = createTreeStore();
  store.apply({ type: 'test:dequeue', data: { name: 'slow', nesting: 0, file: '/t.test.js', testId: 1, parentId: 0 } });
  store.apply({ type: 'test:dequeue', data: { name: 'fast', nesting: 0, file: '/t.test.js', testId: 2, parentId: 0 } });
  const file = store.getSnapshot().root.children[0];
  assert.strictEqual(file.children.length, 2);
  assert.deepStrictEqual(file.children.map((c) => [c.name, c.status]), [['slow', 'running'], ['fast', 'running']]);
});

test('the file wrapper completion carries the file wall-clock onto the file node', () => {
  // Concurrent tests inside a file sum to far more than the file's real
  // duration; the wrapper's test:complete measures the actual wall-clock.
  const store = createTreeStore();
  apply(store, [
    { type: 'test:enqueue', data: { name: 'a.test.js', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:complete', data: { name: 'fast', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0, details: { passed: true, duration_ms: 500 } } },
    { type: 'test:complete', data: { name: 'slow', nesting: 0, file: '/x/a.test.js', testId: 2, parentId: 0, details: { passed: true, duration_ms: 600 } } },
    { type: 'test:complete', data: { name: 'a.test.js', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0, details: { passed: true, duration_ms: 700 } } },
  ]);
  const fileNode = store.getSnapshot().root.children[0];
  assert.strictEqual(fileNode.type, 'file');
  assert.strictEqual(fileNode.durationMs, 700);
});

test('a file wrapper pass carries the wall-clock but never overrides the completion detail', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/x/a.test.js', testId: 1, details: { duration_ms: 50 } } },
    { type: 'test:pass', data: { name: 'a.test.js', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0, details: { duration_ms: 80 } } },
  ]);
  assert.strictEqual(store.getSnapshot().root.children[0].durationMs, 80);

  const withComplete = createTreeStore();
  apply(withComplete, [
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/x/a.test.js', testId: 1, details: { duration_ms: 50 } } },
    { type: 'test:complete', data: { name: 'a.test.js', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0, details: { passed: true, duration_ms: 70 } } },
    { type: 'test:pass', data: { name: 'a.test.js', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0, details: { duration_ms: 90 } } },
    { type: 'test:summary', data: { file: '/x/a.test.js', success: true, duration_ms: 95, counts: {} } },
  ]);
  assert.strictEqual(withComplete.getSnapshot().root.children[0].durationMs, 70);
});

test('a per-file summary carries the file wall-clock when no wrapper completion has detail', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', data: { name: 'a.test.js', nesting: 0, file: '/x/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/x/a.test.js', testId: 1, details: { duration_ms: 50 } } },
    { type: 'test:summary', data: { file: '/x/a.test.js', success: true, duration_ms: 90, counts: {} } },
  ]);
  const fileNode = store.getSnapshot().root.children[0];
  assert.strictEqual(fileNode.durationMs, 90);
});

test('REPL-shaped events without file or nesting build under the <repl> group', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:enqueue', data: { name: 'eager', testId: 3, parentId: 0 } },
    { type: 'test:complete', data: { name: 'eager', testId: 3, parentId: 0, details: { passed: true } } },
    { type: 'test:start', data: { name: 'outer', testId: 1, parentId: 0 } },
    { type: 'test:start', data: { name: 'inner', nesting: 1, testId: 2, parentId: 1 } },
    { type: 'test:pass', data: { name: 'inner', nesting: 1, testId: 2, parentId: 1 } },
    { type: 'test:pass', data: { name: 'outer', testId: 1, parentId: 0 } },
    { type: 'test:diagnostic', data: { message: 'note' } },
  ]);
  const { root } = store.getSnapshot();
  assert.strictEqual(root.children.length, 1);
  const group = root.children[0];
  assert.strictEqual(group.name, '<repl>');
  assert.deepStrictEqual(group.children.map((c) => [c.name, c.status]), [['eager', 'passed'], ['outer', 'passed']]);
  const outer = group.children[1];
  assert.deepStrictEqual(outer.children.map((c) => c.name), ['inner']);
});

test('subscribe is notified on apply and stops after unsubscribe', () => {
  const store = createTreeStore();
  let calls = 0;
  const unsubscribe = store.subscribe(() => { calls += 1; });
  store.apply({ type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1 } });
  assert.strictEqual(calls, 1);
  unsubscribe();
  store.apply({ type: 'test:pass', data: { name: 'u', nesting: 0, file: '/a.test.js', testId: 2 } });
  assert.strictEqual(calls, 1);
});

test('a leaf test stays a test when its dequeue wrongly reports the parent suite type (nodejs/node dequeue bug)', () => {
  // Node's processPendingSubtests dequeues queued subtests with the PARENT's
  // reportedType, so a plain test() queued inside a describe() dequeues as
  // type 'suite'. The terminal events carry the test's real type — trust them.
  const store = createTreeStore();
  apply(store, [
    { type: 'test:enqueue', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, type: 'suite' } },
    { type: 'test:dequeue', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, type: 'suite' } },
    { type: 'test:enqueue', data: { name: 'first', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1, type: 'test' } },
    { type: 'test:enqueue', data: { name: 'queued', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1, type: 'test' } },
    { type: 'test:complete', data: { name: 'first', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1, details: { duration_ms: 1, type: 'test', passed: true } } },
    { type: 'test:dequeue', data: { name: 'queued', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1, type: 'suite' } },
    { type: 'test:complete', data: { name: 'queued', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1, details: { duration_ms: 1, type: 'test', passed: true } } },
    { type: 'test:complete', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, details: { duration_ms: 2, type: 'suite', passed: true } } },
    { type: 'test:start', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:start', data: { name: 'first', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1 } },
    { type: 'test:pass', data: { name: 'first', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1, details: { duration_ms: 1, type: 'test' } } },
    { type: 'test:start', data: { name: 'queued', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1 } },
    { type: 'test:pass', data: { name: 'queued', nesting: 1, file: '/a.test.js', testId: 3, parentId: 1, details: { duration_ms: 1, type: 'test' } } },
    { type: 'test:pass', data: { name: 'suite', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, details: { duration_ms: 2, type: 'suite' } } },
  ]);
  const suite = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(suite.type, 'suite');
  assert.deepStrictEqual(suite.children.map((c) => [c.name, c.type, c.status]), [
    ['first', 'test', 'passed'],
    ['queued', 'test', 'passed'],
  ]);
});

test('testId-free results settle the node type from details.type (v22-shaped)', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 'group', nesting: 0, file: '/a.test.js' } },
    { type: 'test:start', data: { name: 'leaf', nesting: 1, file: '/a.test.js' } },
    { type: 'test:pass', data: { name: 'leaf', nesting: 1, file: '/a.test.js', details: { duration_ms: 1, type: 'test' } } },
    { type: 'test:pass', data: { name: 'group', nesting: 0, file: '/a.test.js', details: { duration_ms: 2, type: 'suite' } } },
  ]);
  const group = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(group.type, 'suite');
  assert.deepStrictEqual(group.children.map((c) => [c.name, c.type]), [['leaf', 'test']]);
});

test('stamped events record when each test started and the stream clock', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:enqueue', t: 1000, data: { name: 'a.test.js', file: '/a.test.js', nesting: 0, testId: 1, parentId: 0 } },
    { type: 'test:dequeue', t: 1005, data: { name: 'a.test.js', file: '/a.test.js', nesting: 0, testId: 1, parentId: 0 } },
    { type: 'test:enqueue', t: 1010, data: { name: 'slow', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
    { type: 'test:dequeue', t: 2000, data: { name: 'slow', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
  ]);
  const snapshot = store.getSnapshot();
  assert.deepStrictEqual(snapshot.clock, { firstT: 1000, lastT: 2000 });
  const leaf = snapshot.root.children[0].children[0];
  assert.strictEqual(leaf.name, 'slow');
  assert.strictEqual(leaf.status, 'running');
  assert.strictEqual(leaf.startedAt, 2000, 'startedAt is the stamp of the event that set it running');
});

test('a buffered declaration start never moves startedAt off the eager dequeue stamp', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', t: 500, data: { name: 't', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
    { type: 'test:start', t: 9000, data: { name: 't', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
  ]);
  const leaf = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(leaf.startedAt, 500);
});

test('a replayed dequeue (re-read stream) keeps the original start stamp', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', t: 500, data: { name: 't', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
    { type: 'test:dequeue', t: 900, data: { name: 't', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
  ]);
  const leaf = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(leaf.startedAt, 500);
});

test('a finish whose start was never seen backdates startedAt by its duration', () => {
  // testId-free result with no prior start (head-truncated log / mid-run attach).
  const stackStore = createTreeStore();
  apply(stackStore, [
    { type: 'test:pass', t: 5000, data: { name: 't', nesting: 0, file: '/a.test.js', details: { duration_ms: 1200, type: 'test' } } },
  ]);
  assert.strictEqual(stackStore.getSnapshot().root.children[0].children[0].startedAt, 3800);

  // Same for an execution-ordered completion that is the test's first sighting.
  const completeStore = createTreeStore();
  apply(completeStore, [
    { type: 'test:complete', t: 5000, data: { name: 't', nesting: 0, file: '/a.test.js', testId: 2, parentId: 0, details: { duration_ms: 1200, passed: true, type: 'test' } } },
  ]);
  assert.strictEqual(completeStore.getSnapshot().root.children[0].children[0].startedAt, 3800);
});

test('consecutive first-sighting finishes stay distinct tests', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:pass', t: 5000, data: { name: 'alpha', nesting: 0, file: '/a.test.js', details: { duration_ms: 1200, type: 'test' } } },
    { type: 'test:pass', t: 5300, data: { name: 'beta', nesting: 0, file: '/a.test.js', details: { duration_ms: 300, type: 'test' } } },
  ]);
  const leaves = store.getSnapshot().root.children[0].children;
  assert.deepStrictEqual(
    leaves.map((n) => [n.name, n.startedAt, n.durationMs]),
    [['alpha', 3800, 1200], ['beta', 5000, 300]],
  );
});

test('a backdated start widens the stream clock so the run never reads shorter than a test', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:pass', t: 5000, data: { name: 't', nesting: 0, file: '/a.test.js', details: { duration_ms: 1200, type: 'test' } } },
  ]);
  assert.deepStrictEqual(store.getSnapshot().clock, { firstT: 3800, lastT: 5000 });
});

test('a first-sighting finish without a measured duration stays unstamped', () => {
  const store = createTreeStore();
  apply(store, [
    // No nesting either — top-level is the default.
    { type: 'test:pass', t: 5000, data: { name: 't', file: '/a.test.js', details: { type: 'test' } } },
  ]);
  assert.strictEqual(store.getSnapshot().root.children[0].children[0].startedAt, undefined);
});

test('stackStart stamps testId-free starts (v22-shaped streams)', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', t: 700, data: { name: 'leaf', nesting: 0, file: '/a.test.js' } },
  ]);
  const leaf = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(leaf.startedAt, 700);
});

test('unstamped events leave startedAt and the stream clock unset', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', data: { name: 't', file: '/a.test.js', nesting: 0, testId: 2, parentId: 0 } },
  ]);
  const snapshot = store.getSnapshot();
  assert.strictEqual(snapshot.clock, undefined);
  assert.strictEqual(snapshot.root.children[0].children[0].startedAt, undefined);
});

// test:log is execution-ordered and bypasses the per-file declaration buffer, so
// it can be the very first sight of a test. Measured on a real v26.6.0 stream, a
// suite's `s.log()` precedes that suite's own test:enqueue.
test('a filtered suite that only logs never contributes a row or a count', () => {
  const store = createTreeStore();
  const empty = store.getSnapshot().counts;
  store.apply({ type: 'test:log', data: { name: 'filtered', file: '/a.js', testId: 1, nesting: 0, message: 'hi' } });
  assert.deepStrictEqual(store.getSnapshot().counts, empty);
  apply(store, [
    { type: 'test:pass', data: { name: 'kept', file: '/b.js', testId: 1, nesting: 0 } },
    { type: 'test:summary', data: { success: true } },
  ]);
  const { root, counts } = store.getSnapshot();
  assert.deepStrictEqual(counts, { ...empty, total: 1, passed: 1 });
  assert.deepStrictEqual(root.children.map((file) => file.name), ['/b.js']);
});

test('a parent known only by its log shows its real children without adding a queued test', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:log', data: { name: 'parent', file: '/a.js', testId: 1, nesting: 0, message: 'hi' } },
    { type: 'test:complete', data: { name: 'child', file: '/a.js', testId: 2, parentId: 1, nesting: 1, details: { passed: true } } },
  ]);
  const { root, counts } = store.getSnapshot();
  const parent = root.children[0].children[0];
  assert.strictEqual(parent.children[0].name, 'child');
  assert.strictEqual(parent.status, 'passed');
  assert.strictEqual(counts.total, 1);
  assert.strictEqual(counts.queued, 0);
});

test('a log arriving before its test is enqueued still attaches to it', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:log', t: 10, data: { name: 'suite a', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'suite log' } },
    { type: 'test:enqueue', t: 11, data: { name: 'suite a', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, type: 'suite' } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.name, 'suite a');
  assert.strictEqual(node.counts.queued, 1);
  assert.deepStrictEqual(node.messages, [{ kind: 'log', message: 'suite log', level: 'info', t: 10 }]);
});

test('a log resolves under its parent test, not the file', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', data: { name: 'parent', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:log', data: { name: 'child', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1, message: 'from the child' } },
    { type: 'test:dequeue', data: { name: 'child', nesting: 1, file: '/a.test.js', testId: 2, parentId: 1 } },
  ]);
  const parent = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(parent.name, 'parent');
  assert.strictEqual(parent.children[0].name, 'child');
  assert.strictEqual(parent.children[0].messages[0].message, 'from the child');
});

test('a log never moves a test out of its current status', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'mid-flight' } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.status, 'running');
});

test('a log after a test settled leaves its result alone', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:complete', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, details: { passed: true, duration_ms: 1 } } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'late' } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.status, 'passed');
  assert.strictEqual(node.messages[0].message, 'late');
});

// The runner never interprets the payload, so a level is a reporter-side
// convention read out of it.
test('a log level comes from the payload when it names a known level', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'w', data: { level: 'warn', attempt: 2 } } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'e', data: { level: 'error' } } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'u', data: { level: 'nope' } } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'n', data: { attempt: 2 } } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'p', data: 'just a string' } },
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.deepStrictEqual(node.messages.map((m) => [m.message, m.level]), [
    ['w', 'warn'], ['e', 'error'], ['u', 'info'], ['n', 'info'], ['p', 'info'],
  ]);
});

test('the payload is kept on the message', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'm', data: { userId: 42 } } },
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.deepStrictEqual(node.messages[0].data, { userId: 42 });
});

test('logs and diagnostics share one array, in arrival order', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0, message: 'live' } },
    { type: 'test:diagnostic', data: { message: 'buffered', nesting: 0, file: '/a.test.js', level: 'warn' } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.deepStrictEqual(node.messages.map((m) => [m.kind, m.message, m.level]), [
    ['log', 'live', 'info'], ['diagnostic', 'buffered', 'warn'],
  ]);
});

test('a log without a testId attaches to its file node', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:log', data: { nesting: 0, file: '/a.test.js', message: 'orphan' } },
  ]);
  const fileNode = store.getSnapshot().root.children[0];
  assert.deepStrictEqual(fileNode.messages.map((m) => m.message), ['orphan']);
});

test('a log with no message is ignored', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:dequeue', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
    { type: 'test:log', data: { name: 't', nesting: 0, file: '/a.test.js', testId: 1, parentId: 0 } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.deepStrictEqual(node.messages, []);
});

test('a node exposes the entry file it ran under alongside its definition file', () => {
  const store = createTreeStore();
  apply(store, [
    { type: 'test:start', data: { name: 't', nesting: 0, file: '/helper.mjs', entryFile: '/a.test.mjs', testId: 1, parentId: 0 } },
    { type: 'test:pass', data: { name: 't', nesting: 0, file: '/helper.mjs', entryFile: '/a.test.mjs', testId: 1, parentId: 0, details: { duration_ms: 1 } } },
  ]);
  const node = store.getSnapshot().root.children[0].children[0];
  assert.strictEqual(node.file, '/helper.mjs', 'file stays the definition site');
  assert.strictEqual(node.entryFile, '/a.test.mjs');
});
