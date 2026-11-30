# Graph Report - quokka  (2026-11-30)

## Corpus Check
- Corpus is ~35,358 words - fits in a single context window. You may not need a graph.

## Summary
- 720 nodes · 1753 edges · 20 communities (17 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.82)
- Token cost: 67,441 input · 0 output

## Community Hubs (Navigation)
- Store, Mocks and Types
- App Shell and Plugin Panes
- Core: Clients, Devices, Discovery
- Network History and Diff
- Commands, adb and simctl
- Profiler and Sidebar
- App Data, Settings, Paths
- Frontend Dependencies
- Plugin Data and UI Debugger
- Certificate Authority
- Docs and Project Rules
- WebSocket Server
- Profiler Sampling (Rust)
- Tauri Config
- TypeScript Config
- macOS Menu
- Window Capabilities
- Cargo Manifest

## God Nodes (most connected - your core abstractions)
1. `Core` - 38 edges
2. `touch()` - 26 edges
3. `useStore` - 25 edges
4. `errText()` - 23 edges
5. `useVersion()` - 23 edges
6. `react` - 22 edges
7. `ClientConn` - 19 edges
8. `ico` - 18 edges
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
- `start_discovery()` --calls--> `devices()`  [EXTRACTED]
  src-tauri/src/core.rs → src-tauri/src/adb.rs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]

## Communities (20 total, 3 thin omitted)

### Community 0 - "Store, Mocks and Types"
Cohesion: 0.06
Nodes (48): @tauri-apps/api, Editor(), headersText(), METHODS, MocksView(), parseHeaders(), draftFrom(), api (+40 more)

### Community 1 - "App Shell and Plugin Panes"
Cohesion: 0.06
Nodes (49): App(), AppStrip(), useTheme(), Work(), Check(), ConnectionsPane(), CrashesPane(), Cell() (+41 more)

### Community 2 - "Core: Clients, Devices, Discovery"
Cohesion: 0.06
Nodes (16): ClientConn, ClientInfo, ClientMessage, ConnRecord, Core, DeviceInfo, error_text(), LogEntry (+8 more)

### Community 3 - "Network History and Diff"
Cohesion: 0.10
Nodes (45): react, bodyLines(), Compare(), Detail(), DiffBlock(), HeaderDiff(), HistoryView(), when() (+37 more)

### Community 4 - "Commands, adb and simctl"
Cohesion: 0.07
Nodes (42): AdbDevice, check_args(), devices(), exec_as_app(), exec_with(), find(), is_executable(), LogLine (+34 more)

### Community 5 - "Profiler and Sidebar"
Cohesion: 0.07
Nodes (32): Chart(), clock(), int(), mbf(), niceMax(), pct(), ProfilerPane(), Series (+24 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.08
Nodes (26): app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_LIMIT, history_load(), keeps_the_newest_lines(), LINES (+18 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (39): dependencies, lucide-react@1.75.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@^2.0.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, zustand@^4.5.5 (+31 more)

### Community 8 - "Plugin Data and UI Debugger"
Cohesion: 0.09
Nodes (40): absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), show(), visibleChildren(), addCrash() (+32 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (16): Authority, CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, make_ca() (+8 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "WebSocket Server"
Cohesion: 0.10
Nodes (23): device_with_csr(), csr_app_id(), sanitize(), CoreRef, accept_insecure(), accept_secure(), app_name(), bind() (+15 more)

### Community 12 - "Profiler Sampling (Rust)"
Cohesion: 0.21
Nodes (18): now_ms(), an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT (+10 more)

### Community 13 - "Tauri Config"
Cohesion: 0.10
Nodes (19): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+11 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "macOS Menu"
Cohesion: 0.17
Nodes (5): ABOUT, build(), CLOSE_WINDOW, on_event(), SETTINGS

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

## Knowledge Gaps
- **14 isolated node(s):** `quokka`, `GRAPH_REPORT.md (communities, god nodes)`, `graphify query/path/explain commands`, `CSS class area prefixes (gql-, mq-, kf-, upd-)`, `Hallmark preview CSS porting (.hallmark/preview/*.css)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 201 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Network History and Diff` to `Store, Mocks and Types`, `App Shell and Plugin Panes`, `Profiler and Sidebar`, `Frontend Dependencies`, `Plugin Data and UI Debugger`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **What connects `quokka`, `GRAPH_REPORT.md (communities, god nodes)`, `graphify query/path/explain commands` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Store, Mocks and Types` be split into smaller, more focused modules?**
  _Cohesion score 0.06277665995975855 - nodes in this community are weakly interconnected._
- **Why does `Core` connect `Core: Clients, Devices, Discovery` to `Certificate Authority`, `Commands, adb and simctl`, `Profiler Sampling (Rust)`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `App Shell and Plugin Panes` be split into smaller, more focused modules?**
  _Cohesion score 0.05995975855130785 - nodes in this community are weakly interconnected._
- **Why does `Authority` connect `Certificate Authority` to `Core: Clients, Devices, Discovery`, `WebSocket Server`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `Core: Clients, Devices, Discovery` be split into smaller, more focused modules?**
  _Cohesion score 0.06490384615384616 - nodes in this community are weakly interconnected._