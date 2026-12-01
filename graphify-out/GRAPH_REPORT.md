# Graph Report - quokka  (2026-12-01)

## Corpus Check
- 75 files · ~71,715 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 38 file(s) not represented in the graph (top: .css 33, (none) 2, .lock 1)
- WARNING: 38 of 139 files seen (27%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1093 nodes · 2618 edges · 50 communities (45 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c6f80b89`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- useStore
- PluginConsole.tsx
- NetworkPane.tsx
- adb.rs
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- with
- LogsPane.tsx
- Tauri Config
- TypeScript Config
- macOS Menu
- Window Capabilities
- Cargo Manifest
- UpdateChip.tsx
- profile.rs
- record.rs
- Modals.tsx
- themes.ts
- ClientConn
- ProfilerPane.tsx
- data.ts
- ios.rs
- core.rs
- NetworkPane.tsx
- core.rs
- with
- profile.ts
- commands.rs
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- LayoutPane.tsx
- WorkHead.tsx
- App.tsx
- exec_with
- types.ts
- JsonView.tsx
- PrefsPane.tsx

## God Nodes (most connected - your core abstractions)
1. `useStore` - 41 edges
2. `errText()` - 38 edges
3. `Core` - 38 edges
4. `touch()` - 36 edges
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

## Communities (50 total, 5 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.11
Nodes (23): device_with_csr(), csr_app_id(), sanitize(), CoreRef, accept_insecure(), accept_secure(), app_name(), bind() (+15 more)

### Community 1 - "useStore"
Cohesion: 0.16
Nodes (21): App(), AppStrip(), AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), lastPart(), Modals() (+13 more)

### Community 2 - "PluginConsole.tsx"
Cohesion: 0.33
Nodes (7): react, PluginConsole(), load(), useSplit(), VirtualList(), clearRaw(), RawMsg

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.06
Nodes (64): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+56 more)

### Community 4 - "adb.rs"
Cohesion: 0.15
Nodes (24): AdbDevice, check_args(), devices(), exec_as_app(), find(), is_executable(), LogLine, overlays() (+16 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.11
Nodes (14): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), useVersion() (+6 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.07
Nodes (37): push, branches, paths, app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT (+29 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (43): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-process@^2 (+35 more)

### Community 8 - "data.ts"
Cohesion: 0.09
Nodes (49): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+41 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (16): Authority, CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, make_ca() (+8 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+24 more)

### Community 12 - "LogsPane.tsx"
Cohesion: 0.19
Nodes (10): clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK, clearLogs() (+2 more)

### Community 13 - "Tauri Config"
Cohesion: 0.08
Nodes (24): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+16 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "macOS Menu"
Cohesion: 0.12
Nodes (10): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), run(), SETTINGS (+2 more)

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "UpdateChip.tsx"
Cohesion: 0.13
Nodes (18): UpdatesPane(), Notes(), UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate(), mb(), message() (+10 more)

### Community 21 - "profile.rs"
Cohesion: 0.22
Nodes (17): an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT, parse_android() (+9 more)

### Community 22 - "record.rs"
Cohesion: 0.09
Nodes (25): FontList, list_fonts(), mono_names(), named_mono(), scan(), ANDROID_LIMIT, cancel_recording(), discard_recording() (+17 more)

### Community 23 - "Modals.tsx"
Cohesion: 0.10
Nodes (21): DEV_BUILD, DevBuild, Github, AboutDialog(), ago(), BuildCard(), ExtLink(), FOLDERS (+13 more)

### Community 24 - "themes.ts"
Cohesion: 0.17
Nodes (21): useTheme(), alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, findScheme() (+13 more)

### Community 25 - "ClientConn"
Cohesion: 0.22
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.16
Nodes (22): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+14 more)

### Community 27 - "data.ts"
Cohesion: 0.10
Nodes (31): NetworkPane(), addCrash(), bytesToB64(), clearNetwork(), clientCrash(), clientData(), clients, combineBase64() (+23 more)

### Community 28 - "ios.rs"
Cohesion: 0.18
Nodes (11): booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label(), screenshot(), simctl() (+3 more)

### Community 29 - "core.rs"
Cohesion: 0.17
Nodes (5): ClientMessage, ConnRecord, Core, DeviceInfo, ServerStatus

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.14
Nodes (20): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), draftFrom(), appKey(), DROP (+12 more)

### Community 31 - "core.rs"
Cohesion: 0.12
Nodes (7): LogEntry, now_ms(), register_log_task(), start_discovery(), start_flusher(), start_logcat(), start_simlog()

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "profile.ts"
Cohesion: 0.15
Nodes (20): touch(), clearRecording(), COLUMNS, HEADERS, listing, MAX_POINTS, mb(), persist() (+12 more)

### Community 34 - "commands.rs"
Cohesion: 0.22
Nodes (14): android_device(), clear_device_logs(), client_call(), client_send(), connection_log(), CoreState, debug_overlays(), list_clients() (+6 more)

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

### Community 42 - "LayoutPane.tsx"
Cohesion: 0.30
Nodes (10): absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), loadCols(), show(), useThreeCols() (+2 more)

### Community 43 - "WorkHead.tsx"
Cohesion: 0.25
Nodes (12): RecPill(), WorkHead(), api, ANDROID_LIMIT_S, canRecord(), clock(), LiveRec, startRec() (+4 more)

### Community 44 - "App.tsx"
Cohesion: 0.12
Nodes (13): stack(), useTypeTokens(), Work(), Check(), ConnectionsPane(), CrashesPane(), ico, icoLg (+5 more)

### Community 45 - "exec_with"
Cohesion: 0.47
Nodes (4): exec_with(), RunAsError, Other, Refused

### Community 46 - "types.ts"
Cohesion: 0.12
Nodes (23): @tauri-apps/api, autoSelect(), connKey(), DEFAULTS, Modal, onClients(), profiled, SettingsSection (+15 more)

### Community 48 - "PrefsPane.tsx"
Cohesion: 0.43
Nodes (6): Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData

## Knowledge Gaps
- **16 isolated node(s):** `quokka`, `Android`, `Ios`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)` (+11 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 318 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `PluginConsole.tsx` to `NetworkPane.tsx`, `Frontend Dependencies`, `data.ts`, `LayoutPane.tsx`, `WorkHead.tsx`, `App.tsx`, `LogsPane.tsx`, `JsonView.tsx`, `PrefsPane.tsx`, `UpdateChip.tsx`, `Modals.tsx`, `ProfilerPane.tsx`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **What connects `quokka`, `Android`, `Ios` to the rest of the system?**
  _16 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10953058321479374 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `commands.rs`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06329113924050633 - nodes in this community are weakly interconnected._
- **Why does `push` connect `App Data, Settings, Paths` to `with`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `Sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10837438423645321 - nodes in this community are weakly interconnected._