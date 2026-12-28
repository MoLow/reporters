import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createTreeStore } from '@reporters/tree-core';

const here = dirname(fileURLToPath(import.meta.url));
const reporter = join(here, '..', 'dist', 'index.js');
const example = join(here, '..', '..', '..', 'tests', 'example.js');

test('web writes a raw NDJSON event log (no HTML)', () => {
  const out = join(here, 'tmp-run.ndjson');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  spawnSync(
    process.execPath,
    ['--test', '--test-reporter', reporter, '--test-reporter-destination', out, example],
    { encoding: 'utf8', env },
  );
  const ndjson = readFileSync(out, 'utf8');
  rmSync(out, { force: true });
  assert.doesNotMatch(ndjson, /<!doctype/i);
  const lines = ndjson.trim().split('\n').filter(Boolean);
  assert.ok(lines.length > 0);
  for (const line of lines) assert.doesNotThrow(() => JSON.parse(line));
});

for (const mode of ['cli', 'run']) {
  test(`native ${mode} tag filters reach the saved report and store`, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'reporters-config-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const fixture = join(dir, 'tagged.mjs');
    writeFileSync(fixture, `
      import { test } from 'node:test';
      test('selected', { tags: ['smoke'] }, () => {});
      test('excluded', { tags: ['slow'] }, () => {});
    `);
    const observingReporter = join(dir, 'reporter.mjs');
    writeFileSync(observingReporter, `
      import web from ${JSON.stringify(pathToFileURL(reporter).href)};
      export default async function* report(source) {
        async function* observed() {
          for await (const event of source) {
            if (event.type === 'test:config') process.stderr.write('native-config-received\\n');
            yield event;
          }
        }
        yield* web(observed(), { open: false });
      }
    `);
    const filters = ['smoke', '!slow'];
    const args = mode === 'cli'
      ? ['--test', ...filters.map((filter) => `--experimental-test-tag-filter=${filter}`), '--test-reporter', observingReporter, fixture]
      : ['--input-type=module', '-e', `
        import { run } from 'node:test';
        import web from ${JSON.stringify(pathToFileURL(observingReporter).href)};
        const source = run({ files: [${JSON.stringify(fixture)}], testTagFilters: ${JSON.stringify(filters)} });
        for await (const line of web(source, { open: false })) process.stdout.write(line);
      `];
    // Older supported Node versions have neither tags nor test:config.
    if (mode === 'cli') {
      // Ask the executable about CLI support rather than relying on its version.
      const help = spawnSync(process.execPath, ['--help'], { encoding: 'utf8' });
      if (!help.stdout.includes('--experimental-test-tag-filter')) {
        t.skip('This Node version does not support tag-filter flags');
        return;
      }
    }
    const env = { ...process.env, REPORTERS_OPEN: '0' };
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, args, { encoding: 'utf8', env, timeout: 30_000 });
    assert.strictEqual(result.status, 0, result.stderr);
    const events = result.stdout.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
    const configs = events.filter((event) => event.type === 'test:config');
    assert.ok(events.every((event) => event.type !== 'reporters:run'));
    if (!result.stderr.includes('native-config-received')) {
      assert.strictEqual(configs.length, 0);
      t.skip('This Node version does not emit test:config');
      return;
    }
    assert.strictEqual(configs.length, 1);
    assert.strictEqual(events[0].type, 'test:config');
    assert.deepStrictEqual(configs[0].data.testTagFilters, filters);
    const store = createTreeStore();
    for (const event of events) store.apply(event);
    assert.deepStrictEqual(store.getSnapshot().tagFilters, filters);
    assert.ok(events.some((event) => event.type === 'test:pass' && event.data.name === 'selected'));
    assert.ok(!events.some((event) => event.type === 'test:pass' && event.data.name === 'excluded' && !event.data.skip));
  });
}
