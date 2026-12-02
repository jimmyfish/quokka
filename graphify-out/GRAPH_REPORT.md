# Graph Report - quokka  (2026-12-02)

## Corpus Check
- 86 files · ~93,860 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 49 file(s) not represented in the graph (top: .css 44, (none) 2, .lock 1)
- WARNING: 49 of 170 files seen (29%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1244 nodes · 3022 edges · 60 communities (50 shown, 10 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0b33ed31`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- Modals.tsx
- NetworkPane.tsx
- InspectorPane.tsx
- store.ts
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- lib.rs
- Certificate Authority
- Docs and Project Rules
- commands.rs
- App.tsx
- Tauri Config
- TypeScript Config
- profile.rs
- Window Capabilities
- Cargo Manifest
- UpdateChip.tsx
- WorkHead.tsx
- adb.rs
- SetItem
- themes.ts
- LayoutPane.tsx
- core.rs
- ProfilerPane.tsx
- ClientConn
- ios.rs
- types.ts
- UpdateCard
- with
- listen
- iphone.rs
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- data.ts
- Core
- ServerCard.tsx
- with
- pipe
- Role
- profile.ts
- PluginConsole.tsx
- LogsPane.tsx
- PrefsPane.tsx
- start_discovery

## God Nodes (most connected - your core abstractions)
1. `useStore` - 45 edges
2. `errText()` - 43 edges
3. `Core` - 38 edges
4. `touch()` - 36 edges
5. `react` - 31 edges
6. `LayoutPane()` - 28 edges
7. `useVersion()` - 27 edges
8. `AutomatorPane()` - 25 edges
9. `ico` - 25 edges
10. `CoreRef` - 20 edges

## Surprising Connections (you probably didn't know these)
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md
- `Work()` --calls--> `AutomatorPane()`  [EXTRACTED]
  src/App.tsx → src/components/AutomatorPane.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (60 total, 10 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.12
Nodes (20): CoreRef, accept_insecure(), accept_secure(), app_name(), bind(), builds_flipper_client_ids(), client_id(), ClientQuery (+12 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.08
Nodes (23): @tauri-apps/api, DEV_BUILD, DevBuild, b64Bytes(), FOLDERS, kb(), lastPart(), LETTER (+15 more)

### Community 2 - "NetworkPane.tsx"
Cohesion: 0.05
Nodes (78): react, bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff() (+70 more)

### Community 3 - "InspectorPane.tsx"
Cohesion: 0.08
Nodes (49): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+41 more)

### Community 4 - "store.ts"
Cohesion: 0.15
Nodes (21): zustand@^4.5.5, zustand, touch(), clearHistory(), early, HISTORY_DEFAULT, HISTORY_SIZES, lists (+13 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.12
Nodes (12): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), KNOWN (+4 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.06
Nodes (40): app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT, history_limit(), history_load(), HISTORY_MAX (+32 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.07
Nodes (37): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-process@^2, @tauri-apps/plugin-updater@^2 (+29 more)

### Community 8 - "lib.rs"
Cohesion: 0.13
Nodes (8): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (18): Authority, CA_CN, CA_ORG, csr_app_id(), CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE (+10 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "commands.rs"
Cohesion: 0.15
Nodes (21): on, push, schedule, workflow_dispatch, branches, paths, cron, android_device() (+13 more)

### Community 12 - "App.tsx"
Cohesion: 0.18
Nodes (10): App(), AppStrip(), stack(), useTypeTokens(), Work(), CrashesPane(), Sidebar(), ghost() (+2 more)

### Community 13 - "Tauri Config"
Cohesion: 0.08
Nodes (24): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+16 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "profile.rs"
Cohesion: 0.21
Nodes (18): now_ms(), an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT (+10 more)

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "UpdateChip.tsx"
Cohesion: 0.11
Nodes (17): @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-opener, Notes(), Notes(), UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate() (+9 more)

### Community 21 - "WorkHead.tsx"
Cohesion: 0.24
Nodes (13): RecPill(), WorkHead(), api, ANDROID_LIMIT_S, canRecord(), clock(), LiveRec, startRec() (+5 more)

### Community 22 - "adb.rs"
Cohesion: 0.06
Nodes (54): ADB, AdbDevice, check_args(), command(), device_with_csr(), devices(), dump_lock(), exec_as_app() (+46 more)

### Community 23 - "SetItem"
Cohesion: 0.31
Nodes (10): AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), NetworkPrefsPane(), PortField(), SchemeRow(), SetItem() (+2 more)

### Community 24 - "themes.ts"
Cohesion: 0.17
Nodes (21): useTheme(), alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, findScheme() (+13 more)

### Community 25 - "LayoutPane.tsx"
Cohesion: 0.06
Nodes (80): AutomatorPane(), inlineOf(), isBlack(), kindOf(), Reading, readScreen(), short(), time() (+72 more)

### Community 26 - "core.rs"
Cohesion: 0.13
Nodes (4): LogEntry, register_log_task(), start_flusher(), start_logcat()

### Community 27 - "ProfilerPane.tsx"
Cohesion: 0.15
Nodes (24): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+16 more)

### Community 28 - "ClientConn"
Cohesion: 0.20
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 29 - "ios.rs"
Cohesion: 0.20
Nodes (11): start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label(), screenshot() (+3 more)

### Community 30 - "types.ts"
Cohesion: 0.13
Nodes (19): appKey(), DROP, lists, loading, loadMocks(), routes(), saveMocks(), sentBefore (+11 more)

### Community 31 - "UpdateCard"
Cohesion: 0.21
Nodes (15): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), Line(), Status(), Sun() (+7 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "listen"
Cohesion: 0.32
Nodes (10): carry(), connect(), listen(), recv_plist(), request(), result_code(), send_plist(), start() (+2 more)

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

### Community 42 - "data.ts"
Cohesion: 0.10
Nodes (32): addCrash(), bytesToB64(), clientCrash(), clientData(), clients, combineBase64(), crashes, deviceCrashes() (+24 more)

### Community 43 - "Core"
Cohesion: 0.16
Nodes (5): ClientMessage, ConnRecord, Core, DeviceInfo, ServerStatus

### Community 44 - "ServerCard.tsx"
Cohesion: 0.18
Nodes (7): Check(), ConnectionsPane(), icoLg, Level, Line(), ServerCard(), since()

### Community 45 - "with"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+20 more)

### Community 46 - "pipe"
Cohesion: 0.40
Nodes (3): frame(), frames_are_big_endian(), pipe()

### Community 47 - "Role"
Cohesion: 0.50
Nodes (4): CHANNELS, Role, Insecure, Secure

### Community 49 - "profile.ts"
Cohesion: 0.15
Nodes (17): clearRecording(), COLUMNS, HEADERS, listing, MAX_POINTS, mb(), persist(), Point (+9 more)

### Community 50 - "PluginConsole.tsx"
Cohesion: 0.50
Nodes (3): PluginConsole(), clearRaw(), RawMsg

### Community 58 - "LogsPane.tsx"
Cohesion: 0.17
Nodes (10): clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK, clearLogs() (+2 more)

### Community 61 - "PrefsPane.tsx"
Cohesion: 0.43
Nodes (6): Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData

### Community 62 - "start_discovery"
Cohesion: 0.29
Nodes (5): find(), is_executable(), adb_path(), start_discovery(), xcrun_available()

## Knowledge Gaps
- **18 isolated node(s):** `quokka`, `Android`, `Ios`, `Insecure`, `Secure` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 360 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `NetworkPane.tsx` to `Modals.tsx`, `InspectorPane.tsx`, `Frontend Dependencies`, `App.tsx`, `ServerCard.tsx`, `PluginConsole.tsx`, `UpdateChip.tsx`, `WorkHead.tsx`, `LayoutPane.tsx`, `LogsPane.tsx`, `ProfilerPane.tsx`, `PrefsPane.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **What connects `quokka`, `Android`, `Ios` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.11587301587301588 - nodes in this community are weakly interconnected._
- **Why does `errText()` connect `InspectorPane.tsx` to `Modals.tsx`, `NetworkPane.tsx`, `profile.ts`, `PluginConsole.tsx`, `WorkHead.tsx`, `SetItem`, `LayoutPane.tsx`, `LogsPane.tsx`, `ProfilerPane.tsx`, `PrefsPane.tsx`, `types.ts`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0761904761904762 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `commands.rs` to `server.rs`, `Certificate Authority`, `App Data, Settings, Paths`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.053465346534653464 - nodes in this community are weakly interconnected._