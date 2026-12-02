# Graph Report - quokka  (2026-12-02)

## Corpus Check
- 80 files · ~89,287 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 43 file(s) not represented in the graph (top: .css 38, (none) 2, .lock 1)
- WARNING: 43 of 155 files seen (28%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1222 nodes · 2982 edges · 61 communities (54 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `26368a38`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- Modals.tsx
- HistoryView.tsx
- NetworkPane.tsx
- locators.ts
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- InspectorPane.tsx
- Certificate Authority
- Docs and Project Rules
- with
- UpdateCard
- Tauri Config
- TypeScript Config
- store.ts
- Window Capabilities
- Cargo Manifest
- updater.ts
- profile.rs
- adb.rs
- NetBits.tsx
- themes.ts
- AutomatorPane.tsx
- core.rs
- ProfilerPane.tsx
- ClientConn
- inspector.ts
- NetworkPane.tsx
- Core
- with
- record.rs
- iphone.rs
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- ios.rs
- useColumns.tsx
- ServerCard.tsx
- UpdateChip.tsx
- CoreRef
- listen
- App
- start_discovery
- lib.rs
- errText
- App.tsx
- UpdateChip
- JsonView.tsx
- pipe
- @tauri-apps/api
- Role

## God Nodes (most connected - your core abstractions)
1. `errText()` - 43 edges
2. `useStore` - 42 edges
3. `Core` - 38 edges
4. `touch()` - 37 edges
5. `react` - 29 edges
6. `useVersion()` - 27 edges
7. `LayoutPane()` - 25 edges
8. `ico` - 24 edges
9. `AutomatorPane()` - 23 edges
10. `InspectorPane()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `run()` --calls--> `CoreState`  [EXTRACTED]
  src-tauri/src/lib.rs → src-tauri/src/commands.rs
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (61 total, 7 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.11
Nodes (14): device_with_csr(), app_name(), builds_flipper_client_ids(), client_id(), ClientQuery, js_escape(), parse_query(), pct_decode() (+6 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.09
Nodes (19): AppearancePane(), ConnectionsPane(), DevicesPane(), FOLDERS, FontRow(), LETTER, Level, MONO_FONTS (+11 more)

### Community 2 - "HistoryView.tsx"
Cohesion: 0.17
Nodes (21): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), PickSummary() (+13 more)

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.21
Nodes (15): HistoryView(), HeaderTable(), statusClass(), StatusLine(), COLUMNS, Detail(), draftFrom(), NetworkPane() (+7 more)

### Community 4 - "locators.ts"
Cohesion: 0.12
Nodes (29): count(), deepFind(), DESC_KEYS, Doc, docs, find(), flat(), ID_KEYS (+21 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.08
Nodes (24): AppRows(), DeviceRows(), kindLabel(), osIcon(), pluginIcon(), RecLabel(), Sidebar(), RecPill() (+16 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.07
Nodes (38): push, branches, paths, app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT (+30 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (40): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-process@^2, @tauri-apps/plugin-updater@^2, zustand@^4.5.5 (+32 more)

### Community 8 - "InspectorPane.tsx"
Cohesion: 0.16
Nodes (19): css(), draftOf(), hex(), isFolder(), isWrapped(), parseColor(), parseDraft(), Path (+11 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (18): Authority, CA_CN, CA_ORG, csr_app_id(), CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE (+10 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+24 more)

### Community 12 - "UpdateCard"
Cohesion: 0.21
Nodes (15): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), Line(), Status(), Sun() (+7 more)

### Community 13 - "Tauri Config"
Cohesion: 0.08
Nodes (24): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+16 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "store.ts"
Cohesion: 0.11
Nodes (27): clearHistory(), early, HISTORY_DEFAULT, HISTORY_SIZES, lists, loadHistory(), loading, recordResponse() (+19 more)

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "updater.ts"
Cohesion: 0.24
Nodes (9): DEV_BUILD, DevBuild, checkForUpdate(), hasPendingUpdate(), installUpdate(), message(), NOTE_PREFIX, REPO_URL (+1 more)

### Community 21 - "profile.rs"
Cohesion: 0.21
Nodes (18): now_ms(), an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT (+10 more)

### Community 22 - "adb.rs"
Cohesion: 0.07
Nodes (45): ADB, AdbDevice, check_args(), command(), devices(), dump_lock(), exec_as_app(), exec_with() (+37 more)

### Community 23 - "NetBits.tsx"
Cohesion: 0.20
Nodes (17): JsonView(), BodyView(), JsonMode, JsonText(), MODES, b64ToBytes(), NetRequest, Body (+9 more)

### Community 24 - "themes.ts"
Cohesion: 0.17
Nodes (21): useTheme(), alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, findScheme() (+13 more)

### Community 25 - "AutomatorPane.tsx"
Cohesion: 0.14
Nodes (36): ancestors(), AutomatorPane(), inlineOf(), isBlack(), kindOf(), Reading, readScreen(), short() (+28 more)

### Community 26 - "core.rs"
Cohesion: 0.13
Nodes (3): LogEntry, register_log_task(), start_logcat()

### Community 27 - "ProfilerPane.tsx"
Cohesion: 0.05
Nodes (73): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+65 more)

### Community 28 - "ClientConn"
Cohesion: 0.20
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 29 - "inspector.ts"
Cohesion: 0.29
Nodes (18): InspectorPane(), call(), expand(), fetchNodes(), highlight(), INSPECTOR, inspState(), key() (+10 more)

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.15
Nodes (18): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), DROP, lists (+10 more)

### Community 31 - "Core"
Cohesion: 0.17
Nodes (5): ClientMessage, ConnRecord, Core, DeviceInfo, ServerStatus

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "record.rs"
Cohesion: 0.10
Nodes (27): FontList, list_fonts(), mono_names(), named_mono(), scan(), ANDROID_LIMIT, cancel_recording(), discard_recording() (+19 more)

### Community 34 - "iphone.rs"
Cohesion: 0.12
Nodes (18): ATTACHED, attached_udids(), CLOSE_PIPE, container_path(), copy_args(), deliver(), device_with_csr(), devicectl() (+10 more)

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

### Community 42 - "ios.rs"
Cohesion: 0.20
Nodes (11): start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label(), screenshot() (+3 more)

### Community 43 - "useColumns.tsx"
Cohesion: 0.23
Nodes (9): Column, load(), merge(), save(), Saved, Sort, sortBy(), useColumns() (+1 more)

### Community 44 - "ServerCard.tsx"
Cohesion: 0.22
Nodes (6): Check(), ConnectionsPane(), Level, Line(), ServerCard(), since()

### Community 45 - "UpdateChip.tsx"
Cohesion: 0.20
Nodes (7): @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-opener, Notes(), Notes(), noteLines(), plain(), RELEASES_URL

### Community 46 - "CoreRef"
Cohesion: 0.29
Nodes (9): CoreRef, start_flusher(), start(), accept_insecure(), accept_secure(), bind(), device_logs(), emit_status() (+1 more)

### Community 47 - "listen"
Cohesion: 0.42
Nodes (8): carry(), connect(), listen(), recv_plist(), request(), result_code(), send_plist(), tunnel()

### Community 48 - "App"
Cohesion: 0.19
Nodes (12): App(), AppStrip(), b64Bytes(), kb(), lastPart(), Modals(), RecordingDialog(), reducedMotion() (+4 more)

### Community 49 - "start_discovery"
Cohesion: 0.29
Nodes (5): find(), is_executable(), adb_path(), start_discovery(), xcrun_available()

### Community 50 - "lib.rs"
Cohesion: 0.13
Nodes (9): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), run(), SETTINGS (+1 more)

### Community 51 - "errText"
Cohesion: 0.18
Nodes (15): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+7 more)

### Community 52 - "App.tsx"
Cohesion: 0.09
Nodes (33): react, stack(), useTypeTokens(), Work(), CrashesPane(), ico, icoLg, clock() (+25 more)

### Community 53 - "UpdateChip"
Cohesion: 0.43
Nodes (3): UpdateChip(), UpdateState, Updates

### Community 55 - "pipe"
Cohesion: 0.40
Nodes (3): frame(), frames_are_big_endian(), pipe()

### Community 56 - "@tauri-apps/api"
Cohesion: 0.40
Nodes (4): @tauri-apps/api@~2.12.0, @tauri-apps/api, FontList, systemFonts()

### Community 60 - "Role"
Cohesion: 0.50
Nodes (4): CHANNELS, Role, Insecure, Secure

## Knowledge Gaps
- **18 isolated node(s):** `quokka`, `Android`, `Ios`, `Insecure`, `Secure` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 353 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `Modals.tsx`, `HistoryView.tsx`, `NetworkPane.tsx`, `Sidebar.tsx`, `Frontend Dependencies`, `InspectorPane.tsx`, `useColumns.tsx`, `ServerCard.tsx`, `UpdateChip.tsx`, `errText`, `JsonView.tsx`, `NetBits.tsx`, `AutomatorPane.tsx`, `ProfilerPane.tsx`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **What connects `quokka`, `Android`, `Ios` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.10837438423645321 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `adb.rs`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09247311827956989 - nodes in this community are weakly interconnected._
- **Why does `errText()` connect `errText` to `Modals.tsx`, `Sidebar.tsx`, `InspectorPane.tsx`, `store.ts`, `App`, `App.tsx`, `AutomatorPane.tsx`, `ProfilerPane.tsx`, `inspector.ts`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `locators.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11724137931034483 - nodes in this community are weakly interconnected._