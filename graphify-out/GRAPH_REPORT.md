# Graph Report - quokka  (2026-11-30)

## Corpus Check
- 70 files · ~56,208 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .css 26, (none) 2, .lock 1)
- WARNING: 31 of 122 files seen (25%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 997 nodes · 2336 edges · 49 communities (46 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3de83da8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- App.tsx
- useVersion
- HistoryView.tsx
- adb.rs
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- with
- MocksView.tsx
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
- PluginConsole.tsx
- ios.rs
- core.rs
- commands.rs
- store.ts
- with
- useColumns.tsx
- fonts.rs
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- NetBits.tsx
- profile.ts
- NetworkPane.tsx
- UpdateCard
- touch
- exec_with
- onClients

## God Nodes (most connected - your core abstractions)
1. `useStore` - 39 edges
2. `Core` - 38 edges
3. `touch()` - 30 edges
4. `errText()` - 29 edges
5. `useVersion()` - 25 edges
6. `react` - 25 edges
7. `ico` - 21 edges
8. `ClientConn` - 19 edges
9. `appKey()` - 17 edges
10. `clientData()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `sample()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/core.rs
- `start_discovery()` --calls--> `xcrun_available()`  [EXTRACTED]
  src-tauri/src/core.rs → src-tauri/src/ios.rs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (49 total, 3 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.11
Nodes (22): device_with_csr(), sanitize(), CoreRef, accept_insecure(), accept_secure(), app_name(), bind(), builds_flipper_client_ids() (+14 more)

### Community 1 - "App.tsx"
Cohesion: 0.13
Nodes (21): App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Work(), Check(), ConnectionsPane() (+13 more)

### Community 2 - "useVersion"
Cohesion: 0.21
Nodes (9): CrashesPane(), Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData, deviceCrashes() (+1 more)

### Community 3 - "HistoryView.tsx"
Cohesion: 0.16
Nodes (26): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+18 more)

### Community 4 - "adb.rs"
Cohesion: 0.15
Nodes (24): AdbDevice, check_args(), devices(), exec_as_app(), find(), is_executable(), LogLine, overlays() (+16 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.07
Nodes (24): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+16 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.06
Nodes (41): on, push, schedule, workflow_dispatch, branches, paths, cron, app_dir() (+33 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.05
Nodes (44): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-process@^2 (+36 more)

### Community 8 - "data.ts"
Cohesion: 0.06
Nodes (50): absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), loadCols(), OverlayBar(), OVERLAYS (+42 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (17): Authority, CA_CN, CA_ORG, csr_app_id(), CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE (+9 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+20 more)

### Community 12 - "MocksView.tsx"
Cohesion: 0.16
Nodes (20): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), errText(), DROP (+12 more)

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
Cohesion: 0.12
Nodes (16): Notes(), Notes(), UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate(), mb(), message() (+8 more)

### Community 21 - "profile.rs"
Cohesion: 0.22
Nodes (17): an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT, parse_android() (+9 more)

### Community 22 - "Core"
Cohesion: 0.16
Nodes (5): ClientMessage, ConnRecord, Core, DeviceInfo, ServerStatus

### Community 23 - "Modals.tsx"
Cohesion: 0.12
Nodes (19): DEV_BUILD, DevBuild, AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), LETTER, Level (+11 more)

### Community 24 - "themes.ts"
Cohesion: 0.18
Nodes (18): alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, fit(), Ghostty (+10 more)

### Community 25 - "ClientConn"
Cohesion: 0.22
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.15
Nodes (24): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+16 more)

### Community 27 - "PluginConsole.tsx"
Cohesion: 0.26
Nodes (9): react, JsonView(), Leaf(), Node(), PluginConsole(), load(), useSplit(), VirtualList() (+1 more)

### Community 28 - "ios.rs"
Cohesion: 0.19
Nodes (11): booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label(), screenshot(), simctl() (+3 more)

### Community 29 - "core.rs"
Cohesion: 0.11
Nodes (8): LogEntry, now_ms(), register_log_task(), start_discovery(), start_flusher(), start_logcat(), start_simlog(), run()

### Community 30 - "commands.rs"
Cohesion: 0.22
Nodes (14): android_device(), clear_device_logs(), client_call(), client_send(), connection_log(), CoreState, debug_overlays(), list_clients() (+6 more)

### Community 31 - "store.ts"
Cohesion: 0.15
Nodes (15): api, DEFAULTS, Modal, profiled, SettingsSection, started, State, ClientInfo (+7 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "useColumns.tsx"
Cohesion: 0.23
Nodes (9): Column, load(), merge(), save(), Saved, Sort, sortBy(), useColumns() (+1 more)

### Community 34 - "fonts.rs"
Cohesion: 0.33
Nodes (5): FontList, list_fonts(), mono_names(), named_mono(), scan()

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
Cohesion: 0.33
Nodes (4): [0.1.0], Added, Changelog, Shipping a release

### Community 39 - "steps"
Cohesion: 0.33
Nodes (6): outputs, runs-on, steps, create-release, release_id, id

### Community 40 - "include"
Cohesion: 0.40
Nodes (5): bundles, name, platform, target, include

### Community 41 - "updater-manifest"
Cohesion: 0.40
Nodes (5): updater-manifest, uses, needs, runs-on, steps

### Community 42 - "NetBits.tsx"
Cohesion: 0.22
Nodes (15): BodyView(), JsonMode, JsonText(), MODES, b64ToBytes(), NetRequest, Body, decodeBody() (+7 more)

### Community 43 - "profile.ts"
Cohesion: 0.17
Nodes (15): clearRecording(), COLUMNS, HEADERS, listing, MAX_POINTS, mb(), persist(), ProfileMeta (+7 more)

### Community 44 - "NetworkPane.tsx"
Cohesion: 0.20
Nodes (8): COLUMNS, draftFrom(), NetworkPane(), View, NetCount(), clearNetwork(), clientData(), mockHeaders()

### Community 45 - "UpdateCard"
Cohesion: 0.22
Nodes (14): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), Line(), Status(), Sun() (+6 more)

### Community 46 - "touch"
Cohesion: 0.27
Nodes (10): touch(), early, HISTORY_DEFAULT, HISTORY_SIZES, lists, loadHistory(), loading, recordResponse() (+2 more)

### Community 47 - "exec_with"
Cohesion: 0.47
Nodes (4): exec_with(), RunAsError, Other, Refused

### Community 48 - "onClients"
Cohesion: 0.67
Nodes (4): connKey(), onClients(), startPlugin(), stopPlugin()

## Knowledge Gaps
- **14 isolated node(s):** `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)`, `graphify query/path/explain commands`, `Hallmark preview CSS porting (.hallmark/preview/*.css)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 303 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `commands.rs`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **What connects `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.11411411411411411 - nodes in this community are weakly interconnected._
- **Why does `react` connect `PluginConsole.tsx` to `App.tsx`, `useVersion`, `HistoryView.tsx`, `useColumns.tsx`, `Sidebar.tsx`, `Frontend Dependencies`, `data.ts`, `NetBits.tsx`, `MocksView.tsx`, `NetworkPane.tsx`, `UpdateChip.tsx`, `Modals.tsx`, `ProfilerPane.tsx`, `store.ts`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13012477718360071 - nodes in this community are weakly interconnected._
- **Should `Sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07308970099667775 - nodes in this community are weakly interconnected._
- **Should `App Data, Settings, Paths` be split into smaller, more focused modules?**
  _Cohesion score 0.06009615384615385 - nodes in this community are weakly interconnected._