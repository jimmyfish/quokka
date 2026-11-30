# Graph Report - quokka  (2026-11-30)

## Corpus Check
- 62 files · ~46,794 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 27 file(s) not represented in the graph (top: .css 22, (none) 2, .lock 1)
- WARNING: 27 of 108 files seen (25%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 851 nodes · 2075 edges · 32 communities (22 shown, 10 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `52646fb3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- Modals.tsx
- PrefsPane.tsx
- NetworkPane.tsx
- adb.rs
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- DatabasesPane.tsx
- Tauri Config
- TypeScript Config
- macOS Menu
- Window Capabilities
- Cargo Manifest
- profile.rs
- core.rs
- ProfilerPane.tsx
- PluginConsole.tsx
- store.ts
- LayoutPane.tsx

## God Nodes (most connected - your core abstractions)
1. `useStore` - 38 edges
2. `Core` - 38 edges
3. `touch()` - 30 edges
4. `errText()` - 29 edges
5. `useVersion()` - 25 edges
6. `react` - 24 edges
7. `ico` - 20 edges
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
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (32 total, 10 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.11
Nodes (21): CoreRef, start_flusher(), accept_insecure(), accept_secure(), app_name(), bind(), builds_flipper_client_ids(), client_id() (+13 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.06
Nodes (58): @tauri-apps/api@~2.12.0, @tauri-apps/api, App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Work() (+50 more)

### Community 2 - "PrefsPane.tsx"
Cohesion: 0.27
Nodes (6): Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.06
Nodes (65): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+57 more)

### Community 4 - "adb.rs"
Cohesion: 0.12
Nodes (29): AdbDevice, check_args(), device_with_csr(), devices(), exec_as_app(), exec_with(), find(), is_executable() (+21 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.11
Nodes (13): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), useVersion() (+5 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.06
Nodes (47): app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT, history_limit(), history_load(), HISTORY_MAX (+39 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (38): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, zustand@^4.5.5, devDependencies (+30 more)

### Community 8 - "data.ts"
Cohesion: 0.08
Nodes (42): clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK, addCrash() (+34 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (18): Authority, CA_CN, CA_ORG, csr_app_id(), CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE (+10 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 12 - "DatabasesPane.tsx"
Cohesion: 0.23
Nodes (14): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+6 more)

### Community 13 - "Tauri Config"
Cohesion: 0.10
Nodes (19): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+11 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "macOS Menu"
Cohesion: 0.13
Nodes (7): ABOUT, build(), CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 21 - "profile.rs"
Cohesion: 0.14
Nodes (22): FontList, list_fonts(), mono_names(), named_mono(), scan(), an_app_not_running_has_no_pid(), android_script(), first_num() (+14 more)

### Community 22 - "core.rs"
Cohesion: 0.06
Nodes (27): adb_path(), ClientConn, ClientInfo, ClientMessage, ConnRecord, Core, DeviceInfo, error_text() (+19 more)

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.10
Nodes (41): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+33 more)

### Community 27 - "PluginConsole.tsx"
Cohesion: 0.17
Nodes (10): react, ico, JsonView(), Leaf(), Node(), PluginConsole(), load(), useSplit() (+2 more)

### Community 31 - "store.ts"
Cohesion: 0.08
Nodes (35): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), DROP, lists (+27 more)

### Community 34 - "LayoutPane.tsx"
Cohesion: 0.28
Nodes (11): absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), loadCols(), OverlayBar(), OVERLAYS (+3 more)

## Knowledge Gaps
- **14 isolated node(s):** `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)`, `graphify query/path/explain commands`, `Hallmark preview CSS porting (.hallmark/preview/*.css)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 243 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `PluginConsole.tsx` to `Modals.tsx`, `LayoutPane.tsx`, `NetworkPane.tsx`, `PrefsPane.tsx`, `Frontend Dependencies`, `data.ts`, `DatabasesPane.tsx`, `ProfilerPane.tsx`, `store.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **What connects `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10668563300142248 - nodes in this community are weakly interconnected._
- **Why does `Core` connect `core.rs` to `Certificate Authority`, `profile.rs`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05647517039922103 - nodes in this community are weakly interconnected._
- **Why does `useStore` connect `Modals.tsx` to `PrefsPane.tsx`, `NetworkPane.tsx`, `Sidebar.tsx`, `data.ts`, `ProfilerPane.tsx`, `PluginConsole.tsx`, `store.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0620253164556962 - nodes in this community are weakly interconnected._