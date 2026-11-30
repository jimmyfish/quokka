# Graph Report - quokka  (2026-11-30)

## Corpus Check
- 62 files · ~43,469 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 26 file(s) not represented in the graph (top: .css 22, (none) 1, .lock 1)
- WARNING: 26 of 107 files seen (24%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 804 nodes · 1949 edges · 36 communities (31 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9eac24cb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- LayoutPane.tsx
- Modals.tsx
- Core
- Network History and Diff
- adb.rs
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- WebSocket Server
- DatabasesPane.tsx
- Tauri Config
- TypeScript Config
- macOS Menu
- Window Capabilities
- Cargo Manifest
- store.ts
- profile.rs
- ProfilerPane.tsx
- App.tsx
- LogsPane.tsx
- NetworkPane.tsx
- useColumns.tsx
- ios.rs
- core.rs
- commands.rs
- ClientConn
- paths.rs
- fonts.rs
- exec_with

## God Nodes (most connected - your core abstractions)
1. `Core` - 38 edges
2. `useStore` - 36 edges
3. `touch()` - 27 edges
4. `useVersion()` - 24 edges
5. `react` - 24 edges
6. `errText()` - 23 edges
7. `ico` - 20 edges
8. `ClientConn` - 19 edges
9. `clientData()` - 17 edges
10. `CoreRef` - 16 edges

## Surprising Connections (you probably didn't know these)
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md
- `HistoryView()` --calls--> `useColumns()`  [EXTRACTED]
  src/components/HistoryView.tsx → src/components/useColumns.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (36 total, 5 thin omitted)

### Community 0 - "LayoutPane.tsx"
Cohesion: 0.21
Nodes (10): JsonView(), Leaf(), Node(), absBounds(), Attr(), Id, inspectableKind(), LayoutPane() (+2 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.06
Nodes (52): @tauri-apps/api, App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Check(), ConnectionsPane() (+44 more)

### Community 2 - "Core"
Cohesion: 0.19
Nodes (4): ClientMessage, ConnRecord, Core, DeviceInfo

### Community 3 - "Network History and Diff"
Cohesion: 0.08
Nodes (47): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), sameEndpoint() (+39 more)

### Community 4 - "adb.rs"
Cohesion: 0.15
Nodes (23): AdbDevice, check_args(), device_with_csr(), devices(), exec_as_app(), find(), is_executable(), LogLine (+15 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.13
Nodes (9): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), pluginMeta() (+1 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.10
Nodes (21): app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT, history_limit(), history_load(), HISTORY_MAX (+13 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (39): dependencies, lucide-react@1.75.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, zustand@^4.5.5 (+31 more)

### Community 8 - "data.ts"
Cohesion: 0.07
Nodes (47): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), addCrash(), bytesToB64() (+39 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (16): Authority, CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, make_ca() (+8 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "WebSocket Server"
Cohesion: 0.11
Nodes (19): csr_app_id(), CoreRef, accept_insecure(), accept_secure(), app_name(), bind(), builds_flipper_client_ids(), client_id() (+11 more)

### Community 12 - "DatabasesPane.tsx"
Cohesion: 0.14
Nodes (21): Work(), Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page (+13 more)

### Community 13 - "Tauri Config"
Cohesion: 0.10
Nodes (19): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+11 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "macOS Menu"
Cohesion: 0.14
Nodes (7): ABOUT, build(), CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "store.ts"
Cohesion: 0.12
Nodes (22): api, autoSelect(), connKey(), DEFAULTS, Modal, onClients(), profiled, started (+14 more)

### Community 21 - "profile.rs"
Cohesion: 0.21
Nodes (18): now_ms(), an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT (+10 more)

### Community 22 - "ProfilerPane.tsx"
Cohesion: 0.15
Nodes (22): Chart(), clock(), int(), mbf(), niceMax(), pct(), ProfilerPane(), Series (+14 more)

### Community 23 - "App.tsx"
Cohesion: 0.21
Nodes (4): CrashesPane(), ico, icoLg, deviceCrashes()

### Community 24 - "LogsPane.tsx"
Cohesion: 0.22
Nodes (11): react, clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK (+3 more)

### Community 27 - "NetworkPane.tsx"
Cohesion: 0.17
Nodes (17): HistoryView(), COLUMNS, draftFrom(), NetworkPane(), View, PluginConsole(), load(), useSplit() (+9 more)

### Community 28 - "useColumns.tsx"
Cohesion: 0.27
Nodes (7): Column, load(), merge(), save(), Saved, useColumns(), useDismiss()

### Community 29 - "ios.rs"
Cohesion: 0.16
Nodes (13): start_discovery(), start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label() (+5 more)

### Community 30 - "core.rs"
Cohesion: 0.12
Nodes (4): LogEntry, register_log_task(), ServerStatus, start_logcat()

### Community 31 - "commands.rs"
Cohesion: 0.27
Nodes (10): clear_device_logs(), client_call(), client_send(), connection_log(), CoreState, list_clients(), list_devices(), reset_certificates() (+2 more)

### Community 32 - "ClientConn"
Cohesion: 0.21
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 33 - "paths.rs"
Cohesion: 0.21
Nodes (8): start_flusher(), run(), APP_DIR, certs_dir(), config_dir(), config_path(), ensure_private_dir(), write_atomic()

### Community 34 - "fonts.rs"
Cohesion: 0.33
Nodes (5): FontList, list_fonts(), mono_names(), named_mono(), scan()

### Community 35 - "exec_with"
Cohesion: 0.47
Nodes (4): exec_with(), RunAsError, Other, Refused

## Knowledge Gaps
- **14 isolated node(s):** `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)`, `graphify query/path/explain commands`, `Hallmark preview CSS porting (.hallmark/preview/*.css)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 226 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `LogsPane.tsx` to `LayoutPane.tsx`, `Modals.tsx`, `Network History and Diff`, `Frontend Dependencies`, `data.ts`, `DatabasesPane.tsx`, `store.ts`, `ProfilerPane.tsx`, `App.tsx`, `NetworkPane.tsx`, `useColumns.tsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **What connects `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.058823529411764705 - nodes in this community are weakly interconnected._
- **Why does `Core` connect `Core` to `ClientConn`, `adb.rs`, `Certificate Authority`, `profile.rs`, `ios.rs`, `core.rs`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `Network History and Diff` be split into smaller, more focused modules?**
  _Cohesion score 0.08148148148148149 - nodes in this community are weakly interconnected._
- **Why does `useStore` connect `Modals.tsx` to `Network History and Diff`, `Sidebar.tsx`, `data.ts`, `DatabasesPane.tsx`, `store.ts`, `App.tsx`, `LogsPane.tsx`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `Sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1341991341991342 - nodes in this community are weakly interconnected._