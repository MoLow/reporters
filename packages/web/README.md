![tests](https://github.com/MoLow/reporters/actions/workflows/test.yaml/badge.svg?branch=main) [![codecov](https://codecov.io/gh/MoLow/reporters/branch/main/graph/badge.svg?token=0LFVC8SCQV)](https://codecov.io/gh/MoLow/reporters)

# Web Reporter

Read your `node:test` run in the browser — a dense, interactive tree with live
updates, search, and failures you can scan without opening anything.

`@reporters/web` streams the run as an **NDJSON** event log, and ships a React
**viewer** that renders it: pass/fail counts and progress at a glance, the full
suite tree with per-test durations and rolled-up failure counts, and every
failure previewed on one line under the row that produced it.

[![the @reporters/web viewer showing a run with a failure previewed inline](https://raw.githubusercontent.com/MoLow/reporters/4772c1bd6e09677e2608ec42e08a22461532912b/packages/web/assets/viewer.png)](https://molow.github.io/reporters/?src=https://raw.githubusercontent.com/MoLow/reporters/4772c1bd6e09677e2608ec42e08a22461532912b/packages/web/assets/demo-run.ndjson)

**[▶ Open the live demo](https://molow.github.io/reporters/?src=https://raw.githubusercontent.com/MoLow/reporters/4772c1bd6e09677e2608ec42e08a22461532912b/packages/web/assets/demo-run.ndjson)** — the screenshot above, in the hosted viewer.

A row's log button (with its line count) opens that node's **Error**, **Output**
and **Messages** in one dialog over the tree — closed with `Esc`, the scrim, or
`✕`. Clicking a failure's preview line opens it straight to the error:

![the logs dialog showing a failing test's assertion error and stack](https://raw.githubusercontent.com/MoLow/reporters/4772c1bd6e09677e2608ec42e08a22461532912b/packages/web/assets/logs-popup.png)

## Usage

```bash
node --test-reporter=@reporters/web --test-reporter-destination=run.ndjson --test
```

On a dev machine that command does everything: it writes the NDJSON log **and**
opens a live-updating browser view of the run.

When Node emits a native [`test:config`](https://nodejs.org/api/test.html#event-testconfig)
event with non-empty `testTagFilters`, the header shows the **Tag conditions**
button, which opens a modal with the run's effective tag-filter
expressions: tag chips, AND/OR/NOT operators, and parentheses. Long expressions
wrap and scroll inside the modal, with the original expressions available.
These are preserved in the NDJSON log's `test:config` event, so reopening the
report retains them. Separate filter values are numbered and combined with AND,
whether configured through CLI flags, a configuration file, or programmatic `run()`.
There is no CLI-argument fallback or synthetic metadata event. Without this
event, or when it contains no tag filters, the condition button and rule
highlighting are hidden; the existing per-test tag icons and tooltips are unchanged.
When filters are available, test tag icons are highlighted when their tags appear in the rules;
hover over the icon to evaluate the full conditions. The tooltip
groups tags that **support the match** separately from other tags and explains
each filter value using present/absent conditions. Failed OR branches do not
contribute tags; all successful alternatives do. A negated condition can match
through an absent tag, so a matching test can have zero supporting tags.
Filter values must all match. If any fails, the tooltip reports no overall
match rather than highlighting partial success.

Expressions are compiled once without `eval`; explanations are computed lazily
and cached by normalized tag set for the current run and filters. The icon itself
still indicates a reference, including negations, rather than a match verdict.

## Viewing a run

The NDJSON is rendered by the tree viewer, reached three ways:

- **Standalone** — on a dev machine, when given a file destination, the reporter
  also starts a local server for the viewer and opens your browser to a
  live-updating view (it polls the growing NDJSON over HTTP Range — no
  `file://`/CORS limits). It never opens in CI. Force it on/off with the `open`
  option (2nd reporter arg) or `REPORTERS_OPEN=1|0`.

- **Through [`@reporters/mux`](https://github.com/MoLow/reporters/tree/main/packages/mux)**
  with the `httpServer()` sink — the reporter stays a pure emitter and the sink
  serves the viewer + growing NDJSON over HTTP Range, opening your browser:

  ```js
  // mux.config.js
  import { httpServer } from '@reporters/web/sink';
  export default {
    // pass `open: false` on the route if it shouldn't open a browser
    local: [{ reporter: '@reporters/web', sink: httpServer() }],
  };
  ```

- **Hosted viewer** — host the NDJSON anywhere (a gist, an S3 bucket, a CI
  artifact, a raw GitHub URL) and open:

  ```
  https://molow.github.io/reporters/?src=<url-to-your-run.ndjson>
  ```

  The viewer polls the file as it grows using HTTP Range, so this works for
  runs that are still in progress — share the link and teammates watch the same
  run live.

Built on the shared [`@reporters/tree-core`](https://github.com/MoLow/reporters/tree/main/packages/tree-core)
model (also used by [`@reporters/live`](https://github.com/MoLow/reporters/tree/main/packages/live)) —
the same run state, rendered in the browser instead of the terminal.

## Consuming the NDJSON from your own tooling

Every line is one JSON-encoded event, so the log is easy to feed into dashboards,
notifiers or CI annotations — not just the viewer. The wire format preserves the
fields consumed by the viewer, including effective tag filters from Node's native
`test:config` event:

```json
{"type":"test:config","t":1794990224396,"data":{"testTagFilters":["smoke && !slow","api || unit"]}}
```

Each `testTagFilters` entry is one effective filter expression, in runner-provided
order. Availability depends on the Node version emitting `test:config`, not a
version check in the viewer. Failure events carry the error on `data.details.error`:

```jsonc
{
  "message": "1 subtest failed",
  "name": "Error",
  "stack": "…", // util.inspect-style: extra enumerable props appear here
  "code": "ERR_TEST_FAILURE",
  "failureType": "subtestsFailed", // e.g. testCodeFailure, hookFailed, cancelledByParent
  "cause": { /* the original error, same shape, recursive */ }
}
```

`code` and `failureType` are copied from the runner's error when they are
strings, so a consumer can branch on
`error.failureType === 'subtestsFailed'` instead of matching message text.
Logs written by older versions of this reporter lack these two fields.

## Embedding the viewer (`@reporters/web/viewer`)

The export is a browser ESM module that bundles everything except React —
`react` and `react-dom` are (optional) peer dependencies, so your app's TSX and
the viewer share one React 19 instance.

### `<TestReportViewer>` — the viewer as a component

Render the whole viewer anywhere in a React app — a tab, a modal, a split
pane. It polls `src` with HTTP Range, live-updates until the run's final
summary, and stops polling on unmount. Styles are injected into
`document.head` on first mount.

```tsx
import { TestReportViewer, memoryFilterState, type TestNode } from '@reporters/web/viewer';

const filters = memoryFilterState();

<TestReportViewer
  src={reportUrl}
  fetch={authenticatedFetch}  // optional; receives the Range header, bar the first read
  pollMs={250}                // optional; default 1000
  filters={filters}           // optional; defaults to the shareable page URL
  dense="cozy"                // optional; 'compact' (default) or 'cozy'
  documentTitle                // optional; off by default — see below
  favicon                      // optional; off by default — see below
  renderNodeActions={(node: TestNode) => (node.type === 'test'
    ? <button onClick={() => rerun(node)}>↻ rerun</button>
    : null)}
  renderHeaderActions={() => <button onClick={rerunAll}>↻ rerun all</button>}
  renderHeaderTitle={() => <a href={pullUrl}>PR #841 · fix: handle empty tags</a>}
/>
```

Filter state (search, status chips, Only re-run) lives in a pluggable
`FilterStore`. The default is `urlFilterState()` — shareable
`?q`/`?status`/`?rerun` params, exactly like the standalone page. Pass
`memoryFilterState()` when the host app owns the address bar, or implement the
three-method interface to bind filters to your router or state container:

```ts
interface FilterStore {
  read(): FilterState;                                        // initial state on mount
  write(state: FilterState): void;                            // called on every change
  subscribe?(onChange: (s: FilterState) => void): () => void; // external changes
}
```

The store instance must be stable for the life of the component — create it
outside the render (or in `useState`/`useMemo`).

`dense` picks the row metrics: `compact` (26px rows, the default — a real run is
hundreds of rows) or `cozy` (34px, a roomier hit area). Below 640px both give
way to 40px touch rows.

### `documentTitle` and `favicon` — the run in the browser tab

A long run is usually watched from another tab, so the viewer can put its state
where a background tab still shows it.

`documentTitle` prefixes the page's own title with the run: `62% · CI #841`
while it streams, `62% 3✕ · CI #841` once something fails, and `✓ · CI #841` or
`3✕ · CI #841` when it ends. State leads because a tab strip truncates from the
right, and the percentage floors — a run with one test left never reads 100%.
Pass a function to build the whole title yourself:

```tsx
<TestReportViewer
  src={reportUrl}
  documentTitle={({ counts, inProgress }, baseTitle) => (
    inProgress ? `${counts.failed} ✕ so far · ${baseTitle}` : baseTitle
  )}
/>
```

It receives the same progress the header renders — `counts`, `progress` (the
finished share of the tests discovered *so far*), `inProgress`, `idle` — plus
the title the page was serving when the viewer mounted.

`favicon` draws the run as a dot inside a ring. The **dot** is the verdict —
red if anything has failed, amber while the run is going, green once it lands
clean — and it is what survives being scaled to 16px. The **ring** is the
breakdown: failed, passed, skipped, todo and running arcs over the not-yet-run
remainder, failed first so red lands at 12 o'clock.

Splitting the two matters more than it sounds. A run that fails 2 of 364 tests
paints half a percent of the ring red — two pixels in a tab strip — and a ring
alone would read as passing. The dot does not care about proportion: one
failure turns it red.

While the run is still going the dot **breathes** — a slow pulse that stops the
moment the run lands, so the tab has a sign of life once the arcs stop moving.
`prefers-reduced-motion: reduce` turns it off, and a hidden tab clamps the
timer behind it — five frames a second — to roughly one, where it coarsens into
a blink rather than stopping.

The icon goes on a `<link rel="icon">` of the viewer's own, and the page's own
icons come down for as long as it is up — leaving them in place keeps them in
the set the browser re-chooses from on every swap, with a `/favicon.ico` in it
that it can still go and fetch. They are handed back, in the order the page
declared them, when the viewer stops or unmounts. `apple-touch-icon` was never
a candidate and is left alone. The icon is drawn on a canvas and handed over as a
PNG `data:` URI, falling back to SVG where no 2D context is available: a
browser decodes a new icon asynchronously and keeps painting the next-best
candidate it already holds until that lands, which for an icon repainting many
times a second is a constant visible flicker back to the page's own favicon.
The ring's arcs are rounded to whole pixels for the same reason — a boundary no
display can resolve is not worth an icon swap. Safari has historically ignored
favicons swapped at runtime; the title works everywhere.

Both are **off by default** in the component: an embedded viewer shares the tab
with its host, and the host owns what the tab says. Both restore the page's
title and icon when the viewer unmounts. `startViewer()` turns both on — that
page is the viewer's own — and takes the same options to turn them off.

### `startViewer()` — a full viewer page

For a dedicated static page on the same UI (the hosted viewer is exactly
this), `startViewer` reads `?src=`/`?poll=` from the page URL, mounts into
`#root`, and keeps filters in the URL so views are shareable. Reports that
need authentication (private buckets, SSO) plug in a source resolver:

```tsx
import { startViewer } from '@reporters/web/viewer';

startViewer({
  resolveSource: async (params) => {
    if (params.get('src') || !params.get('key')) return null; // default handling
    const credentials = await acquireCredentialsSomehow();
    return { url: params.get('key')!, fetch: authenticatedFetch(credentials) };
  },
  renderNodeActions: ...,   // every hook works here too
  renderHeaderActions: ...,
  renderHeaderTitle: ...,
});
```

`resolveSource` runs before anything renders. Return `null`/`undefined` to fall
through to the default `?src=` handling; return `{ url, fetch?, pollMs? }` to
take over. The custom `fetch` must return a standard `Response`; a thrown error
shows the viewer's load-error screen, and a promise that never resolves is fine
while an auth redirect is in flight. It is handed the reader's `Range` header on
incremental reads and none on the first - the first read is deliberately
unranged, so a host can compress it - so pass the headers you are given through
as they come.

### `renderNodeActions`

Renders custom content on every tree row — containers and tests alike; return
`null` to render nothing for a node. The result sits after the row's log button
and before its status pills and duration, wrapped in a `.node-actions` element
that swallows clicks and keystrokes so your buttons never toggle the row's
disclosure or open its logs. It is called on every render (which is frequent
during a live run), so keep it cheap.

Visibility is yours to style — e.g. reveal on row hover:

```css
.node-actions { visibility: hidden; }
.row:hover .node-actions, .row:focus-within .node-actions { visibility: visible; }
```

### `renderHeaderActions`

Renders custom content in the header toolbar, to the right of the built-in
buttons (search, theme, collapse all), wrapped in a `.header-actions` element.
Same contract as `renderNodeActions`: called on every render, so keep it cheap.

### `renderHeaderTitle`

Renders custom content directly above the status chips, beside the verdict,
wrapped in a `.header-title` element. Same contract as the other two: called on
every render, so keep it cheap.

This is where a host says *what run this is* — a PR number and title, a branch,
a link back to the job that produced the log. The viewer's own header answers
"how did it go"; nothing in it answers "of what", and a host that puts its own
bar above `<TestReportViewer>` gets a second scroll container and a seam
between two headers that are really one.

It costs almost nothing vertically. The verdict block is already two lines
tall, so a title line stacked over the chips fits in height the header was
spending anyway — about 5px, against the ~30px a row of its own would take.
That also leaves no empty band beside the title for the toolbar to float in:
verdict, title-and-chips, and toolbar stay on one centre line.

```tsx
<TestReportViewer
  src={reportUrl}
  renderHeaderTitle={() => (
    <a className="run-src" href={pullUrl} target="_blank" rel="noreferrer">
      <GitHubLogo /> PR #841 · fix: handle empty tags
    </a>
  )}
/>
```

The wrapper adds no border, background or padding of its own — the header row
already supplies the gutter — so the line reads as part of the header rather
than a strip stacked on it. Styling what you put inside it is yours. Give long
text `min-width: 0` and `text-overflow: ellipsis`: the column truncates rather
than pushing the toolbar off the edge.

It is not rendered on the load-error screen, which replaces the whole header
with a centred message; the run's identity comes back with the header when a
report loads.
