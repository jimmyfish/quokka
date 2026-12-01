# Graph Report - quokka  (2026-12-01)

## Corpus Check
- 75 files · ~68,315 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 36 file(s) not represented in the graph (top: .css 31, (none) 2, .lock 1)
- WARNING: 36 of 135 files seen (27%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1090 nodes · 2608 edges · 51 communities (46 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4694dc79`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- App.tsx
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
- store.ts
- with
- profile.ts
- Authority
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- errText
- WorkHead.tsx
- Icon.tsx
- UpdateCard
- types.ts
- serve_client
- PrefsPane.tsx
- main.tsx

## God Nodes (most connected - your core abstractions)
1. `useStore` - 41 edges
2. `errText()` - 38 edges
3. `Core` - 38 edges
4. `touch()` - 36 edges
5. `useVersion()` - 27 edges
6. `react` - 27 edges
7. `ico` - 22 edges
8. `ClientConn` - 19 edges
9. `appKey()` - 17 edges
10. `ClientInfo` - 17 edges

## Surprising Connections (you probably didn't know these)
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md
- `start_recording()` --references--> `CoreState`  [EXTRACTED]
  src-tauri/src/record.rs → src-tauri/src/commands.rs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (51 total, 5 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.12
Nodes (14): CoreRef, start_flusher(), accept_insecure(), accept_secure(), bind(), builds_flipper_client_ids(), client_id(), device_logs() (+6 more)

### Community 1 - "App.tsx"
Cohesion: 0.24
Nodes (15): App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Work(), Check(), ConnectionsPane() (+7 more)

### Community 2 - "PluginConsole.tsx"
Cohesion: 0.22
Nodes (7): react, Leaf(), Node(), PluginConsole(), load(), useSplit(), clearRaw()

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.07
Nodes (60): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+52 more)

### Community 4 - "adb.rs"
Cohesion: 0.08
Nodes (42): AdbDevice, check_args(), devices(), exec_as_app(), exec_with(), find(), is_executable(), LogLine (+34 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.12
Nodes (12): AppRows(), DeviceRows(), kindLabel(), osIcon(), pluginIcon(), RecLabel(), Sidebar(), KNOWN (+4 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.06
Nodes (42): push, branches, paths, app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT (+34 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (42): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-process@^2 (+34 more)

### Community 8 - "data.ts"
Cohesion: 0.14
Nodes (33): css(), draftOf(), hex(), InspectorPane(), isFolder(), isWrapped(), parseColor(), parseDraft() (+25 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.10
Nodes (10): CA_CN, CA_ORG, csr_app_id(), CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, parse_csr() (+2 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+24 more)

### Community 12 - "LogsPane.tsx"
Cohesion: 0.14
Nodes (12): CrashesPane(), clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK (+4 more)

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
Cohesion: 0.12
Nodes (16): Notes(), Notes(), UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate(), mb(), message() (+8 more)

### Community 21 - "profile.rs"
Cohesion: 0.21
Nodes (18): now_ms(), an_app_not_running_has_no_pid(), android_script(), first_num(), Frames, ios_sample(), Memory, OUT (+10 more)

### Community 22 - "record.rs"
Cohesion: 0.12
Nodes (20): ANDROID_LIMIT, cancel_recording(), discard_recording(), own_file(), parent_name(), plain_io(), read_recording(), Rec (+12 more)

### Community 23 - "Modals.tsx"
Cohesion: 0.08
Nodes (24): DEV_BUILD, DevBuild, AppearancePane(), ConnectionsPane(), DevicesPane(), FOLDERS, FontRow(), lastPart() (+16 more)

### Community 24 - "themes.ts"
Cohesion: 0.16
Nodes (17): alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, fit(), Ghostty (+9 more)

### Community 25 - "ClientConn"
Cohesion: 0.18
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.16
Nodes (23): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+15 more)

### Community 27 - "data.ts"
Cohesion: 0.07
Nodes (43): absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), loadCols(), show(), useThreeCols() (+35 more)

### Community 28 - "ios.rs"
Cohesion: 0.15
Nodes (13): start_discovery(), start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label() (+5 more)

### Community 29 - "core.rs"
Cohesion: 0.11
Nodes (8): ClientMessage, ConnRecord, Core, DeviceInfo, LogEntry, register_log_task(), ServerStatus, start_logcat()

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.17
Nodes (18): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), appKey(), DROP, lists (+10 more)

### Community 31 - "store.ts"
Cohesion: 0.15
Nodes (17): api, early, HISTORY_DEFAULT, HISTORY_SIZES, lists, loading, recordResponse(), setHistoryLimit() (+9 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "profile.ts"
Cohesion: 0.18
Nodes (17): touch(), clearRecording(), COLUMNS, HEADERS, listing, mb(), persist(), Point (+9 more)

### Community 34 - "Authority"
Cohesion: 0.20
Nodes (7): Authority, make_ca(), not_after(), now(), pem_to_der(), random_serial(), signs_a_csr_and_verifies_the_chain()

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

### Community 42 - "errText"
Cohesion: 0.21
Nodes (14): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+6 more)

### Community 43 - "WorkHead.tsx"
Cohesion: 0.25
Nodes (12): RecPill(), WorkHead(), ANDROID_LIMIT_S, canRecord(), clock(), LiveRec, startRec(), stopRec() (+4 more)

### Community 44 - "Icon.tsx"
Cohesion: 0.23
Nodes (6): ico, icoLg, Level, Line(), ServerCard(), since()

### Community 45 - "UpdateCard"
Cohesion: 0.22
Nodes (14): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), Line(), Status(), Sun() (+6 more)

### Community 46 - "types.ts"
Cohesion: 0.15
Nodes (14): Recording, State, ClientInfo, ClientMessage, ConnRecord, Crash, HistoryEntry, Mock (+6 more)

### Community 47 - "serve_client"
Cohesion: 0.23
Nodes (9): device_with_csr(), sanitize(), app_name(), ClientQuery, process_csr(), serve_client(), upgrade(), write_local() (+1 more)

### Community 48 - "PrefsPane.tsx"
Cohesion: 0.36
Nodes (6): Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData

## Knowledge Gaps
- **16 isolated node(s):** `Android`, `Ios`, `quokka`, `#root mount element`, `CSS class area prefixes (gql-, mq-, kf-, upd-)` (+11 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 318 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `PluginConsole.tsx` to `App.tsx`, `NetworkPane.tsx`, `Frontend Dependencies`, `data.ts`, `errText`, `WorkHead.tsx`, `Icon.tsx`, `LogsPane.tsx`, `PrefsPane.tsx`, `main.tsx`, `UpdateChip.tsx`, `Modals.tsx`, `ProfilerPane.tsx`, `data.ts`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **What connects `Android`, `Ios`, `quokka` to the rest of the system?**
  _16 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.12433862433862433 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `adb.rs`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06954954954954955 - nodes in this community are weakly interconnected._
- **Why does `push` connect `App Data, Settings, Paths` to `with`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `adb.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.08245981830887492 - nodes in this community are weakly interconnected._