# Graph Report - quokka  (2026-12-02)

## Corpus Check
- 88 files · ~96,046 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 51 file(s) not represented in the graph (top: .css 46, (none) 2, .lock 1)
- WARNING: 51 of 176 files seen (29%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1248 nodes · 3052 edges · 57 communities (51 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `620c381b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- record.rs
- Modals.tsx
- HistoryView.tsx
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
- adb.rs
- commands.rs
- fonts.rs
- types.ts
- themes.ts
- LayoutPane.tsx
- core.rs
- NetBits.tsx
- ClientConn
- ios.rs
- Authority
- ProfilerPane.tsx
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
- App.tsx
- App.tsx
- with
- useColumns.tsx
- serve_client
- profile.ts
- exec_with
- errText
- DatabasesPane.tsx
- UpdateCard
- Authority
- PluginConsole.tsx

## God Nodes (most connected - your core abstractions)
1. `useStore` - 47 edges
2. `errText()` - 43 edges
3. `Core` - 38 edges
4. `touch()` - 36 edges
5. `react` - 31 edges
6. `LayoutPane()` - 28 edges
7. `useVersion()` - 27 edges
8. `ico` - 26 edges
9. `AutomatorPane()` - 25 edges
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
- `useTheme()` --calls--> `useStore`  [EXTRACTED]
  src/App.tsx → src/store.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (57 total, 6 thin omitted)

### Community 0 - "record.rs"
Cohesion: 0.13
Nodes (24): command(), run_raw(), ANDROID_LIMIT, cancel_recording(), discard_recording(), own_file(), parent_name(), plain_io() (+16 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.08
Nodes (30): AppearancePane(), b64Bytes(), ConnectionsPane(), DevicesPane(), FOLDERS, FontRow(), kb(), lastPart() (+22 more)

### Community 2 - "HistoryView.tsx"
Cohesion: 0.16
Nodes (25): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), HistoryView() (+17 more)

### Community 3 - "InspectorPane.tsx"
Cohesion: 0.13
Nodes (34): css(), draftOf(), hex(), InspectorPane(), isFolder(), isWrapped(), parseColor(), parseDraft() (+26 more)

### Community 4 - "store.ts"
Cohesion: 0.15
Nodes (19): zustand@^4.5.5, zustand, early, HISTORY_DEFAULT, HISTORY_SIZES, lists, loadHistory(), loading (+11 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.11
Nodes (15): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), Sidebar() (+7 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.07
Nodes (38): push, branches, paths, app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT (+30 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (39): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-process@^2 (+31 more)

### Community 8 - "lib.rs"
Cohesion: 0.12
Nodes (10): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), run(), set_dev_dock_icon() (+2 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.09
Nodes (8): CA_CN, CA_ORG, CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE, rejects_shell_names(), valid_app_name()

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "server.rs"
Cohesion: 0.12
Nodes (14): CoreRef, start_flusher(), accept_insecure(), accept_secure(), bind(), builds_flipper_client_ids(), client_id(), device_logs() (+6 more)

### Community 12 - "MocksView.tsx"
Cohesion: 0.11
Nodes (28): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), statusClass(), COLUMNS, draftFrom() (+20 more)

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

### Community 20 - "adb.rs"
Cohesion: 0.12
Nodes (27): ADB, AdbDevice, check_args(), devices(), dump_lock(), exec_as_app(), find(), is_executable() (+19 more)

### Community 21 - "commands.rs"
Cohesion: 0.22
Nodes (15): android_device(), clear_device_logs(), client_call(), client_send(), connection_log(), CoreState, debug_overlays(), list_clients() (+7 more)

### Community 22 - "fonts.rs"
Cohesion: 0.33
Nodes (5): FontList, list_fonts(), mono_names(), named_mono(), scan()

### Community 23 - "types.ts"
Cohesion: 0.19
Nodes (11): @tauri-apps/api, State, ClientInfo, ConnRecord, DeviceInfo, HistoryEntry, ProfileSample, Recording (+3 more)

### Community 24 - "themes.ts"
Cohesion: 0.18
Nodes (20): useTheme(), alpha(), BUILTIN, BuiltinId, contrast(), FAMILIES, findScheme(), fit() (+12 more)

### Community 25 - "LayoutPane.tsx"
Cohesion: 0.05
Nodes (81): AutomatorPane(), inlineOf(), isBlack(), kindOf(), Reading, readScreen(), short(), time() (+73 more)

### Community 26 - "core.rs"
Cohesion: 0.11
Nodes (8): ClientMessage, ConnRecord, Core, DeviceInfo, LogEntry, register_log_task(), ServerStatus, start_logcat()

### Community 27 - "NetBits.tsx"
Cohesion: 0.15
Nodes (22): JsonView(), Leaf(), Node(), BodyView(), HeaderTable(), JsonMode, JsonText(), MODES (+14 more)

### Community 28 - "ClientConn"
Cohesion: 0.18
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 29 - "ios.rs"
Cohesion: 0.15
Nodes (13): start_discovery(), start_simlog(), booted(), JsonObjects, labels_runtimes(), log_command(), parse_entry(), runtime_label() (+5 more)

### Community 30 - "Authority"
Cohesion: 0.36
Nodes (7): make_ca(), not_after(), now(), parse_csr(), pem_to_der(), random_serial(), signs_a_csr_and_verifies_the_chain()

### Community 31 - "ProfilerPane.tsx"
Cohesion: 0.17
Nodes (21): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+13 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "updater.ts"
Cohesion: 0.13
Nodes (15): Notes(), Notes(), UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate(), message(), NOTE_PREFIX (+7 more)

### Community 34 - "iphone.rs"
Cohesion: 0.08
Nodes (34): ATTACHED, attached_udids(), carry(), CHANNELS, CLOSE_PIPE, connect(), container_path(), copy_args() (+26 more)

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
Cohesion: 0.12
Nodes (27): addCrash(), bytesToB64(), clientCrash(), clientData(), clients, combineBase64(), crashes, dirty (+19 more)

### Community 43 - "App.tsx"
Cohesion: 0.13
Nodes (12): App(), AppStrip(), stack(), useTypeTokens(), DEV_BUILD, DevBuild, DevChip(), Modals() (+4 more)

### Community 44 - "App.tsx"
Cohesion: 0.11
Nodes (18): Work(), Check(), ConnectionsPane(), ico, icoLg, Cell(), parseAs(), Prefs (+10 more)

### Community 45 - "with"
Cohesion: 0.06
Nodes (32): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+24 more)

### Community 46 - "useColumns.tsx"
Cohesion: 0.22
Nodes (10): react, Column, load(), merge(), save(), Saved, Sort, sortBy() (+2 more)

### Community 47 - "serve_client"
Cohesion: 0.21
Nodes (10): device_with_csr(), csr_app_id(), sanitize(), app_name(), ClientQuery, process_csr(), serve_client(), upgrade() (+2 more)

### Community 48 - "profile.ts"
Cohesion: 0.16
Nodes (18): touch(), clearRecording(), COLUMNS, HEADERS, listing, MAX_POINTS, mb(), persist() (+10 more)

### Community 49 - "exec_with"
Cohesion: 0.47
Nodes (4): exec_with(), RunAsError, Other, Refused

### Community 52 - "errText"
Cohesion: 0.28
Nodes (13): RecPill(), WorkHead(), api, errText(), ANDROID_LIMIT_S, canRecord(), clock(), LiveRec (+5 more)

### Community 53 - "DatabasesPane.tsx"
Cohesion: 0.18
Nodes (12): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+4 more)

### Community 54 - "UpdateCard"
Cohesion: 0.21
Nodes (15): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), Line(), Status(), Sun() (+7 more)

### Community 58 - "PluginConsole.tsx"
Cohesion: 0.11
Nodes (20): CrashesPane(), clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK (+12 more)

## Knowledge Gaps
- **18 isolated node(s):** `Android`, `Ios`, `quokka`, `Insecure`, `Secure` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 359 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `useColumns.tsx` to `Modals.tsx`, `HistoryView.tsx`, `InspectorPane.tsx`, `updater.ts`, `Frontend Dependencies`, `App.tsx`, `App.tsx`, `MocksView.tsx`, `errText`, `DatabasesPane.tsx`, `LayoutPane.tsx`, `PluginConsole.tsx`, `NetBits.tsx`, `ProfilerPane.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **What connects `Android`, `Ios`, `quokka` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `record.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `Certificate Authority`, `server.rs`, `commands.rs`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07926829268292683 - nodes in this community are weakly interconnected._
- **Why does `useStore` connect `App.tsx` to `Modals.tsx`, `HistoryView.tsx`, `store.ts`, `Sidebar.tsx`, `App.tsx`, `MocksView.tsx`, `errText`, `UpdateCard`, `themes.ts`, `LayoutPane.tsx`, `PluginConsole.tsx`, `NetBits.tsx`, `ProfilerPane.tsx`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `InspectorPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12944523470839261 - nodes in this community are weakly interconnected._