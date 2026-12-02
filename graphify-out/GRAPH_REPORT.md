# Graph Report - quokka  (2026-12-02)

## Corpus Check
- 86 files · ~94,275 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 49 file(s) not represented in the graph (top: .css 44, (none) 2, .lock 1)
- WARNING: 49 of 170 files seen (29%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1243 nodes · 3046 edges · 53 communities (50 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7f5f58f3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- adb.rs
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
- server.rs
- MocksView.tsx
- Tauri Config
- TypeScript Config
- profile.rs
- Window Capabilities
- Cargo Manifest
- UpdateChip.tsx
- WorkHead.tsx
- fonts.rs
- SetItem
- themes.ts
- LayoutPane.tsx
- core.rs
- CoreRef
- ClientConn
- ios.rs
- types.ts
- UpdateCard
- with
- updater.ts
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
- App.tsx
- with
- useColumns.tsx
- serve_client
- connect
- Role
- pipe
- LogsPane.tsx
- react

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
- `start_logcat()` --calls--> `command()`  [EXTRACTED]
  src-tauri/src/core.rs → src-tauri/src/adb.rs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (53 total, 3 thin omitted)

### Community 0 - "adb.rs"
Cohesion: 0.05
Nodes (70): ADB, AdbDevice, check_args(), command(), devices(), dump_lock(), exec_as_app(), exec_with() (+62 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.09
Nodes (20): Github, AboutDialog(), b64Bytes(), FOLDERS, kb(), lastPart(), LETTER, Level (+12 more)

### Community 2 - "NetworkPane.tsx"
Cohesion: 0.09
Nodes (48): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+40 more)

### Community 3 - "InspectorPane.tsx"
Cohesion: 0.09
Nodes (49): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+41 more)

### Community 4 - "store.ts"
Cohesion: 0.15
Nodes (19): api, clearHistory(), early, HISTORY_DEFAULT, HISTORY_SIZES, lists, loadHistory(), loading (+11 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.11
Nodes (12): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), KNOWN (+4 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.07
Nodes (38): push, branches, paths, app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT (+30 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (39): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-process@^2, @tauri-apps/plugin-updater@^2 (+31 more)

### Community 8 - "lib.rs"
Cohesion: 0.13
Nodes (8): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (16): Authority, CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, make_ca() (+8 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "server.rs"
Cohesion: 0.12
Nodes (7): builds_flipper_client_ids(), client_id(), js_escape(), parse_query(), pct_decode(), reads_queries_like_node(), ws_config()

### Community 12 - "MocksView.tsx"
Cohesion: 0.13
Nodes (20): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), draftFrom(), appKey(), DROP (+12 more)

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
Cohesion: 0.18
Nodes (7): @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-opener, Notes(), Notes(), noteLines(), plain(), RELEASES_URL

### Community 21 - "WorkHead.tsx"
Cohesion: 0.19
Nodes (14): zustand@^4.5.5, zustand, RecPill(), WorkHead(), ANDROID_LIMIT_S, canRecord(), clock(), LiveRec (+6 more)

### Community 22 - "fonts.rs"
Cohesion: 0.33
Nodes (5): FontList, list_fonts(), mono_names(), named_mono(), scan()

### Community 23 - "SetItem"
Cohesion: 0.22
Nodes (12): AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), NetworkPrefsPane(), PortField(), SchemeRow(), SetItem() (+4 more)

### Community 24 - "themes.ts"
Cohesion: 0.18
Nodes (18): alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, fit(), Ghostty (+10 more)

### Community 25 - "LayoutPane.tsx"
Cohesion: 0.06
Nodes (79): AutomatorPane(), inlineOf(), isBlack(), kindOf(), Reading, readScreen(), short(), time() (+71 more)

### Community 26 - "core.rs"
Cohesion: 0.12
Nodes (4): LogEntry, register_log_task(), ServerStatus, start_logcat()

### Community 27 - "CoreRef"
Cohesion: 0.23
Nodes (13): CoreRef, start_flusher(), listen(), start(), tunnel(), run(), clear_dir(), accept_insecure() (+5 more)

### Community 28 - "ClientConn"
Cohesion: 0.19
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 29 - "ios.rs"
Cohesion: 0.15
Nodes (13): start_discovery(), start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label() (+5 more)

### Community 30 - "types.ts"
Cohesion: 0.16
Nodes (13): @tauri-apps/api, State, ClientInfo, ConnRecord, Crash, HistoryEntry, Mock, RecordFolder (+5 more)

### Community 31 - "UpdateCard"
Cohesion: 0.24
Nodes (12): ago(), BuildCard(), ExtLink(), Line(), Status(), Text(), UpdateCard(), UpdatesPane() (+4 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "updater.ts"
Cohesion: 0.16
Nodes (12): DEV_BUILD, DevBuild, UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate(), message(), NOTE_PREFIX (+4 more)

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
Cohesion: 0.13
Nodes (13): [0.1.0] - 2026-12-01, [0.1.1] - 2026-12-01, [0.1.2] - 2026-12-02, Added, Added, Added, Changed, Changelog (+5 more)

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
Cohesion: 0.05
Nodes (74): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+66 more)

### Community 43 - "Core"
Cohesion: 0.19
Nodes (4): ClientMessage, ConnRecord, Core, DeviceInfo

### Community 44 - "App.tsx"
Cohesion: 0.12
Nodes (25): App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Work(), Check(), ConnectionsPane() (+17 more)

### Community 45 - "with"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+24 more)

### Community 46 - "useColumns.tsx"
Cohesion: 0.23
Nodes (9): Column, load(), merge(), save(), Saved, Sort, sortBy(), useColumns() (+1 more)

### Community 47 - "serve_client"
Cohesion: 0.25
Nodes (9): device_with_csr(), csr_app_id(), sanitize(), app_name(), ClientQuery, process_csr(), serve_client(), upgrade() (+1 more)

### Community 48 - "connect"
Cohesion: 0.52
Nodes (5): connect(), recv_plist(), request(), result_code(), send_plist()

### Community 49 - "Role"
Cohesion: 0.50
Nodes (4): CHANNELS, Role, Insecure, Secure

### Community 55 - "pipe"
Cohesion: 0.33
Nodes (4): carry(), frame(), frames_are_big_endian(), pipe()

### Community 58 - "LogsPane.tsx"
Cohesion: 0.15
Nodes (14): CrashesPane(), clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK (+6 more)

### Community 61 - "react"
Cohesion: 0.27
Nodes (8): react, JsonView(), Leaf(), Node(), PluginConsole(), load(), useSplit(), VirtualList()

## Knowledge Gaps
- **18 isolated node(s):** `quokka`, `Secure`, `Insecure`, `Android`, `Ios` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 357 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Modals.tsx`, `NetworkPane.tsx`, `InspectorPane.tsx`, `Frontend Dependencies`, `data.ts`, `App.tsx`, `MocksView.tsx`, `useColumns.tsx`, `UpdateChip.tsx`, `WorkHead.tsx`, `LayoutPane.tsx`, `LogsPane.tsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **What connects `quokka`, `Secure`, `Insecure` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `adb.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.05056179775280899 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `adb.rs`, `Certificate Authority`, `server.rs`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08901515151515152 - nodes in this community are weakly interconnected._
- **Why does `errText()` connect `InspectorPane.tsx` to `Modals.tsx`, `data.ts`, `MocksView.tsx`, `App.tsx`, `WorkHead.tsx`, `SetItem`, `LayoutPane.tsx`, `LogsPane.tsx`, `react`, `types.ts`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08832425892316999 - nodes in this community are weakly interconnected._