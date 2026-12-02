# Graph Report - quokka  (2026-12-02)

## Corpus Check
- 81 files · ~92,814 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 44 file(s) not represented in the graph (top: .css 39, (none) 2, .lock 1)
- WARNING: 44 of 158 files seen (28%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1251 nodes · 3060 edges · 54 communities (48 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b00392f1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- Modals.tsx
- HistoryView.tsx
- NetworkPane.tsx
- locators.ts
- store.ts
- App Data, Settings, Paths
- Frontend Dependencies
- InspectorPane.tsx
- Certificate Authority
- Docs and Project Rules
- with
- UpdateCard
- Tauri Config
- TypeScript Config
- LayoutPane.tsx
- Window Capabilities
- Cargo Manifest
- updater.ts
- profile.rs
- adb.rs
- NetBits.tsx
- themes.ts
- AutomatorPane.tsx
- wda.rs
- ProfilerPane.tsx
- ClientConn
- inspector.ts
- NetworkPane.tsx
- core.rs
- with
- useVersion
- iphone.rs
- release.yml
- steps
- build
- CHANGELOG.md
- steps
- include
- updater-manifest
- useColumns.tsx
- App.tsx
- UpdateChip.tsx
- lib.rs
- errText
- LogsPane.tsx
- UpdateChip
- JsonView.tsx
- SetItem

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
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `sample()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/core.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `start_discovery()` --calls--> `xcrun_available()`  [EXTRACTED]
  src-tauri/src/core.rs → src-tauri/src/ios.rs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (54 total, 6 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.13
Nodes (21): device_with_csr(), CoreRef, accept_insecure(), accept_secure(), app_name(), bind(), builds_flipper_client_ids(), client_id() (+13 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.08
Nodes (19): b64Bytes(), FOLDERS, kb(), lastPart(), LETTER, Level, MONO_FONTS, Note (+11 more)

### Community 2 - "HistoryView.tsx"
Cohesion: 0.17
Nodes (22): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), PickSummary() (+14 more)

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.19
Nodes (7): HistoryView(), COLUMNS, View, load(), useSplit(), clearNetwork(), history()

### Community 4 - "locators.ts"
Cohesion: 0.10
Nodes (35): count(), deepFind(), DESC_KEYS, Doc, docs, find(), flat(), fullId() (+27 more)

### Community 5 - "store.ts"
Cohesion: 0.05
Nodes (53): @tauri-apps/api, zustand, AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon() (+45 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.07
Nodes (38): push, branches, paths, app_dir(), append_blocking(), history_append(), history_clear(), HISTORY_DEFAULT (+30 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (42): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-process@^2 (+34 more)

### Community 8 - "InspectorPane.tsx"
Cohesion: 0.20
Nodes (17): css(), draftOf(), hex(), isFolder(), isWrapped(), parseColor(), parseDraft(), Path (+9 more)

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

### Community 15 - "LayoutPane.tsx"
Cohesion: 0.22
Nodes (15): absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), loadCols(), plain(), show() (+7 more)

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "updater.ts"
Cohesion: 0.24
Nodes (9): DEV_BUILD, DevBuild, checkForUpdate(), hasPendingUpdate(), installUpdate(), message(), NOTE_PREFIX, REPO_URL (+1 more)

### Community 21 - "profile.rs"
Cohesion: 0.08
Nodes (33): FontList, list_fonts(), mono_names(), named_mono(), scan(), booted(), JsonObjects, labels_runtimes() (+25 more)

### Community 22 - "adb.rs"
Cohesion: 0.06
Nodes (55): ADB, AdbDevice, check_args(), command(), devices(), dump_lock(), exec_as_app(), exec_with() (+47 more)

### Community 23 - "NetBits.tsx"
Cohesion: 0.18
Nodes (20): JsonView(), BodyView(), HeaderTable(), JsonMode, JsonText(), MODES, Detail(), PluginConsole() (+12 more)

### Community 24 - "themes.ts"
Cohesion: 0.18
Nodes (18): alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, fit(), Ghostty (+10 more)

### Community 25 - "AutomatorPane.tsx"
Cohesion: 0.18
Nodes (22): ancestors(), AutomatorPane(), inlineOf(), isBlack(), kindOf(), Reading, readScreen(), short() (+14 more)

### Community 26 - "wda.rs"
Cohesion: 0.09
Nodes (34): android_device(), clear_device_logs(), client_call(), client_send(), connection_log(), CoreState, debug_overlays(), list_clients() (+26 more)

### Community 27 - "ProfilerPane.tsx"
Cohesion: 0.05
Nodes (75): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+67 more)

### Community 28 - "ClientConn"
Cohesion: 0.19
Nodes (4): ClientConn, ClientInfo, error_text(), strings()

### Community 29 - "inspector.ts"
Cohesion: 0.29
Nodes (18): InspectorPane(), call(), expand(), fetchNodes(), highlight(), INSPECTOR, inspState(), key() (+10 more)

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.14
Nodes (23): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), statusClass(), draftFrom(), NetworkPane() (+15 more)

### Community 31 - "core.rs"
Cohesion: 0.09
Nodes (13): adb_path(), ClientMessage, ConnRecord, Core, DeviceInfo, LogEntry, now_ms(), register_log_task() (+5 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "useVersion"
Cohesion: 0.23
Nodes (9): CrashesPane(), Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData, deviceCrashes() (+1 more)

### Community 34 - "iphone.rs"
Cohesion: 0.08
Nodes (37): ATTACHED, attached_udids(), carry(), CHANNELS, CLOSE_PIPE, connect(), container_path(), copy_args() (+29 more)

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

### Community 43 - "useColumns.tsx"
Cohesion: 0.23
Nodes (9): Column, load(), merge(), save(), Saved, Sort, sortBy(), useColumns() (+1 more)

### Community 44 - "App.tsx"
Cohesion: 0.20
Nodes (17): App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Work(), ConnectionsPane(), icoLg (+9 more)

### Community 45 - "UpdateChip.tsx"
Cohesion: 0.14
Nodes (6): Check(), Notes(), Notes(), noteLines(), plain(), RELEASES_URL

### Community 50 - "lib.rs"
Cohesion: 0.13
Nodes (8): ABOUT, build(), CHECK_UPDATES, CLOSE_WINDOW, FLIP_DETAIL, on_event(), SETTINGS, TOGGLE_SIDEBAR

### Community 51 - "errText"
Cohesion: 0.18
Nodes (14): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+6 more)

### Community 52 - "LogsPane.tsx"
Cohesion: 0.19
Nodes (12): react, clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK (+4 more)

### Community 53 - "UpdateChip"
Cohesion: 0.43
Nodes (3): UpdateChip(), UpdateState, Updates

### Community 54 - "JsonView.tsx"
Cohesion: 0.32
Nodes (3): ico, Leaf(), Node()

### Community 56 - "SetItem"
Cohesion: 0.22
Nodes (12): AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), NetworkPrefsPane(), PortField(), SchemeRow(), SetItem() (+4 more)

## Knowledge Gaps
- **18 isolated node(s):** `Secure`, `Insecure`, `quokka`, `Android`, `Ios` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 352 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `LogsPane.tsx` to `useVersion`, `HistoryView.tsx`, `Modals.tsx`, `NetworkPane.tsx`, `store.ts`, `Frontend Dependencies`, `InspectorPane.tsx`, `useColumns.tsx`, `App.tsx`, `UpdateChip.tsx`, `LayoutPane.tsx`, `errText`, `JsonView.tsx`, `NetBits.tsx`, `AutomatorPane.tsx`, `ProfilerPane.tsx`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **What connects `Secure`, `Insecure`, `quokka` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.13446969696969696 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `wda.rs`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08064516129032258 - nodes in this community are weakly interconnected._
- **Why does `errText()` connect `errText` to `Modals.tsx`, `useVersion`, `store.ts`, `InspectorPane.tsx`, `LayoutPane.tsx`, `LogsPane.tsx`, `NetBits.tsx`, `SetItem`, `AutomatorPane.tsx`, `ProfilerPane.tsx`, `inspector.ts`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `locators.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10158730158730159 - nodes in this community are weakly interconnected._