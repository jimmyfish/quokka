# Graph Report - quokka  (2026-12-01)

## Corpus Check
- 76 files · ~77,144 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 39 file(s) not represented in the graph (top: .css 34, (none) 2, .lock 1)
- WARNING: 39 of 144 files seen (27%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1151 nodes · 2751 edges · 44 communities (40 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a832097c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- Modals.tsx
- NetworkPane.tsx
- NetworkPane.tsx
- process_csr
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- with
- useColumns.tsx
- Tauri Config
- TypeScript Config
- net.ts
- Window Capabilities
- Cargo Manifest
- UpdateChip.tsx
- profile.rs
- adb.rs
- main.tsx
- themes.ts
- ProfilerPane.tsx
- NetworkPane.tsx
- core.rs
- with
- CoreRef
- iphone.rs
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- App.tsx
- types.ts
- LogsPane.tsx
- SetItem
- lib.rs
- PrefsPane.tsx

## God Nodes (most connected - your core abstractions)
1. `useStore` - 41 edges
2. `errText()` - 39 edges
3. `Core` - 38 edges
4. `touch()` - 36 edges
5. `react` - 27 edges
6. `useVersion()` - 27 edges
7. `ico` - 22 edges
8. `CoreRef` - 20 edges
9. `ClientConn` - 19 edges
10. `CoreState` - 18 edges

## Surprising Connections (you probably didn't know these)
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md
- `start_logcat()` --calls--> `command()`  [EXTRACTED]
  src-tauri/src/core.rs → src-tauri/src/adb.rs
- `adb_path()` --calls--> `find()`  [EXTRACTED]
  src-tauri/src/core.rs → src-tauri/src/adb.rs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (44 total, 4 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.11
Nodes (12): csr_app_id(), app_name(), builds_flipper_client_ids(), client_id(), ClientQuery, js_escape(), parse_query(), pct_decode() (+4 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.07
Nodes (34): DEV_BUILD, DevBuild, Github, AboutDialog(), ago(), b64Bytes(), BuildCard(), ExtLink() (+26 more)

### Community 2 - "NetworkPane.tsx"
Cohesion: 0.16
Nodes (16): react, HistoryView(), ico, JsonView(), COLUMNS, Detail(), draftFrom(), NetworkPane() (+8 more)

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.13
Nodes (31): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), PickSummary() (+23 more)

### Community 4 - "process_csr"
Cohesion: 0.24
Nodes (12): device_with_csr(), sanitize(), attached_udids(), container_path(), copy_args(), deliver(), device_with_csr(), devicectl() (+4 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.06
Nodes (37): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+29 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.06
Nodes (41): on, push, schedule, workflow_dispatch, branches, paths, cron, app_dir() (+33 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (39): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-process@^2, @tauri-apps/plugin-updater@^2 (+31 more)

### Community 8 - "data.ts"
Cohesion: 0.08
Nodes (49): css(), draftOf(), hex(), InspectorPane(), isFolder(), isWrapped(), parseColor(), parseDraft() (+41 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (16): Authority, CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, make_ca() (+8 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+20 more)

### Community 12 - "useColumns.tsx"
Cohesion: 0.23
Nodes (9): Column, load(), merge(), save(), Saved, Sort, sortBy(), useColumns() (+1 more)

### Community 13 - "Tauri Config"
Cohesion: 0.08
Nodes (24): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+16 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "net.ts"
Cohesion: 0.36
Nodes (9): b64ToBytes(), NetRequest, decodeBody(), header(), inflate(), looksTextual(), sq(), toCurl() (+1 more)

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "UpdateChip.tsx"
Cohesion: 0.11
Nodes (20): @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-opener, UpdatesPane(), Notes(), UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate() (+12 more)

### Community 21 - "profile.rs"
Cohesion: 0.08
Nodes (40): android_device(), clear_device_logs(), client_call(), client_send(), connection_log(), CoreState, debug_overlays(), list_clients() (+32 more)

### Community 22 - "adb.rs"
Cohesion: 0.05
Nodes (59): ADB, AdbDevice, check_args(), command(), devices(), exec_as_app(), exec_with(), find() (+51 more)

### Community 24 - "themes.ts"
Cohesion: 0.17
Nodes (21): useTheme(), alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, findScheme() (+13 more)

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.06
Nodes (73): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+65 more)

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.16
Nodes (19): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), pluginCall(), DROP (+11 more)

### Community 31 - "core.rs"
Cohesion: 0.07
Nodes (16): ClientConn, ClientInfo, ClientMessage, ConnRecord, Core, DeviceInfo, error_text(), LogEntry (+8 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "CoreRef"
Cohesion: 0.29
Nodes (11): CoreRef, start_flusher(), start(), run(), clear_dir(), accept_insecure(), accept_secure(), bind() (+3 more)

### Community 34 - "iphone.rs"
Cohesion: 0.10
Nodes (25): ATTACHED, carry(), CHANNELS, CLOSE_PIPE, connect(), frame(), frames_are_big_endian(), listen() (+17 more)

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
Cohesion: 0.18
Nodes (9): [0.1.0] - 2026-12-01, [0.1.1] - 2026-12-01, Added, Added, Changelog, Fixed, Known limitations, Known limitations (+1 more)

### Community 39 - "steps"
Cohesion: 0.33
Nodes (6): outputs, runs-on, steps, create-release, release_id, id

### Community 40 - "include"
Cohesion: 0.40
Nodes (5): bundles, name, platform, target, include

### Community 41 - "updater-manifest"
Cohesion: 0.40
Nodes (5): updater-manifest, uses, needs, runs-on, steps

### Community 44 - "App.tsx"
Cohesion: 0.14
Nodes (17): App(), AppStrip(), stack(), useTypeTokens(), Work(), Check(), ConnectionsPane(), CrashesPane() (+9 more)

### Community 46 - "types.ts"
Cohesion: 0.11
Nodes (27): api, clearHistory(), early, HISTORY_DEFAULT, lists, loadHistory(), loading, recordResponse() (+19 more)

### Community 47 - "LogsPane.tsx"
Cohesion: 0.21
Nodes (11): clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK, clearLogs() (+3 more)

### Community 48 - "SetItem"
Cohesion: 0.22
Nodes (12): @tauri-apps/api, AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), NetworkPrefsPane(), PortField(), SchemeRow() (+4 more)

### Community 50 - "lib.rs"
Cohesion: 0.13
Nodes (8): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 52 - "PrefsPane.tsx"
Cohesion: 0.31
Nodes (6): Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData

## Knowledge Gaps
- **18 isolated node(s):** `quokka`, `Secure`, `Insecure`, `Android`, `Ios` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 340 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `NetworkPane.tsx` to `Modals.tsx`, `NetworkPane.tsx`, `Sidebar.tsx`, `Frontend Dependencies`, `data.ts`, `App.tsx`, `useColumns.tsx`, `LogsPane.tsx`, `PrefsPane.tsx`, `UpdateChip.tsx`, `main.tsx`, `ProfilerPane.tsx`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **What connects `quokka`, `Secure`, `Insecure` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10582010582010581 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `profile.rs`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06763285024154589 - nodes in this community are weakly interconnected._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12605042016806722 - nodes in this community are weakly interconnected._
- **Should `Sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06120218579234973 - nodes in this community are weakly interconnected._