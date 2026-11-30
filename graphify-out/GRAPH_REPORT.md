# Graph Report - quokka  (2026-12-01)

## Corpus Check
- 73 files · ~62,840 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 35 file(s) not represented in the graph (top: .css 30, (none) 2, .lock 1)
- WARNING: 35 of 131 files seen (27%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1038 nodes · 2476 edges · 44 communities (41 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `088fb1ba`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- App.tsx
- PluginConsole.tsx
- HistoryView.tsx
- adb.rs
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- with
- NetworkPane.tsx
- Tauri Config
- TypeScript Config
- macOS Menu
- Window Capabilities
- Cargo Manifest
- UpdateChip.tsx
- profile.rs
- Core
- Modals.tsx
- themes.ts
- ClientConn
- ProfilerPane.tsx
- data.ts
- ios.rs
- core.rs
- NetworkPane.tsx
- updater.ts
- with
- useColumns.tsx
- SetItem
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- UpdateChip
- store.ts

## God Nodes (most connected - your core abstractions)
1. `useStore` - 39 edges
2. `Core` - 38 edges
3. `touch()` - 36 edges
4. `errText()` - 34 edges
5. `useVersion()` - 27 edges
6. `react` - 27 edges
7. `ico` - 22 edges
8. `ClientConn` - 19 edges
9. `ClientInfo` - 17 edges
10. `clientData()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md
- `Work()` --calls--> `InspectorPane()`  [EXTRACTED]
  src/App.tsx → src/components/InspectorPane.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (44 total, 3 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.10
Nodes (25): device_with_csr(), csr_app_id(), sanitize(), CoreRef, start_flusher(), run(), accept_insecure(), accept_secure() (+17 more)

### Community 1 - "App.tsx"
Cohesion: 0.11
Nodes (26): App(), AppStrip(), stack(), useTypeTokens(), Work(), Check(), ConnectionsPane(), CrashesPane() (+18 more)

### Community 2 - "PluginConsole.tsx"
Cohesion: 0.16
Nodes (17): react, ico, JsonView(), Leaf(), Node(), BodyView(), JsonMode, JsonText() (+9 more)

### Community 3 - "HistoryView.tsx"
Cohesion: 0.17
Nodes (25): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+17 more)

### Community 4 - "adb.rs"
Cohesion: 0.08
Nodes (42): AdbDevice, check_args(), devices(), exec_as_app(), exec_with(), find(), is_executable(), LogLine (+34 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.12
Nodes (8): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), PROFILER

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.05
Nodes (46): on, push, schedule, workflow_dispatch, branches, paths, cron, app_dir() (+38 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (41): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-process@^2, @tauri-apps/plugin-updater@^2 (+33 more)

### Community 8 - "data.ts"
Cohesion: 0.07
Nodes (60): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+52 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (16): Authority, CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, make_ca() (+8 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+20 more)

### Community 12 - "NetworkPane.tsx"
Cohesion: 0.16
Nodes (15): COLUMNS, draftFrom(), View, b64ToBytes(), NetRequest, mockHeaders(), newMockId(), Body (+7 more)

### Community 13 - "Tauri Config"
Cohesion: 0.08
Nodes (24): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+16 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "macOS Menu"
Cohesion: 0.13
Nodes (8): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "UpdateChip.tsx"
Cohesion: 0.18
Nodes (7): @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-opener, Notes(), Notes(), noteLines(), plain(), RELEASES_URL

### Community 21 - "profile.rs"
Cohesion: 0.21
Nodes (18): now_ms(), an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT (+10 more)

### Community 22 - "Core"
Cohesion: 0.19
Nodes (4): ClientMessage, ConnRecord, Core, DeviceInfo

### Community 23 - "Modals.tsx"
Cohesion: 0.11
Nodes (23): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), LETTER, Level, Line() (+15 more)

### Community 24 - "themes.ts"
Cohesion: 0.17
Nodes (21): useTheme(), alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, findScheme() (+13 more)

### Community 25 - "ClientConn"
Cohesion: 0.21
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.10
Nodes (41): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+33 more)

### Community 27 - "data.ts"
Cohesion: 0.08
Nodes (42): clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK, addCrash() (+34 more)

### Community 28 - "ios.rs"
Cohesion: 0.15
Nodes (13): start_discovery(), start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label() (+5 more)

### Community 29 - "core.rs"
Cohesion: 0.12
Nodes (4): LogEntry, register_log_task(), ServerStatus, start_logcat()

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.16
Nodes (17): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), DROP, lists (+9 more)

### Community 31 - "updater.ts"
Cohesion: 0.24
Nodes (9): DEV_BUILD, DevBuild, checkForUpdate(), hasPendingUpdate(), installUpdate(), message(), NOTE_PREFIX, REPO_URL (+1 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "useColumns.tsx"
Cohesion: 0.23
Nodes (9): Column, load(), merge(), save(), Saved, Sort, sortBy(), useColumns() (+1 more)

### Community 34 - "SetItem"
Cohesion: 0.24
Nodes (11): AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), NetworkPrefsPane(), PortField(), SchemeRow(), SetItem() (+3 more)

### Community 35 - "release.yml"
Cohesion: 0.25
Nodes (7): jobs, name, on, push, permissions, contents, tags

### Community 36 - "steps"
Cohesion: 0.25
Nodes (8): steps, GITHUB_TOKEN, TAURI_SIGNING_PRIVATE_KEY, TAURI_SIGNING_PRIVATE_KEY_PASSWORD, env, if, name, run

### Community 37 - "build"
Cohesion: 0.29
Nodes (7): name, needs, runs-on, strategy, build, fail-fast, matrix

### Community 38 - "CHANGELOG.md"
Cohesion: 0.29
Nodes (5): [0.1.0] - 2026-11-30, Added, Changelog, Known limitations, Shipping a release

### Community 39 - "steps"
Cohesion: 0.33
Nodes (6): outputs, runs-on, steps, create-release, release_id, id

### Community 40 - "include"
Cohesion: 0.40
Nodes (5): bundles, name, platform, target, include

### Community 41 - "updater-manifest"
Cohesion: 0.40
Nodes (5): updater-manifest, uses, needs, runs-on, steps

### Community 42 - "UpdateChip"
Cohesion: 0.43
Nodes (3): UpdateChip(), UpdateState, Updates

### Community 46 - "store.ts"
Cohesion: 0.10
Nodes (31): @tauri-apps/api, api, early, HISTORY_DEFAULT, lists, loadHistory(), loading, recordResponse() (+23 more)

## Knowledge Gaps
- **14 isolated node(s):** `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)`, `graphify query/path/explain commands`, `Hallmark preview CSS porting (.hallmark/preview/*.css)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 311 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `PluginConsole.tsx` to `App.tsx`, `useColumns.tsx`, `HistoryView.tsx`, `Frontend Dependencies`, `data.ts`, `NetworkPane.tsx`, `store.ts`, `UpdateChip.tsx`, `Modals.tsx`, `ProfilerPane.tsx`, `data.ts`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **What connects `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `adb.rs`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10931174089068826 - nodes in this community are weakly interconnected._
- **Should `adb.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.08245981830887492 - nodes in this community are weakly interconnected._
- **Should `Sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11688311688311688 - nodes in this community are weakly interconnected._