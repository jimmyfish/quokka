# Graph Report - quokka  (2026-12-01)

## Corpus Check
- 76 files · ~76,909 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 39 file(s) not represented in the graph (top: .css 34, (none) 2, .lock 1)
- WARNING: 39 of 144 files seen (27%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1148 nodes · 2725 edges · 55 communities (48 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d5a9580a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server.rs
- Modals.tsx
- NetworkPane.tsx
- NetworkPane.tsx
- adb.rs
- Sidebar.tsx
- App Data, Settings, Paths
- Frontend Dependencies
- data.ts
- Certificate Authority
- Docs and Project Rules
- with
- errText
- Tauri Config
- TypeScript Config
- LayoutPane.tsx
- Window Capabilities
- Cargo Manifest
- UpdateChip.tsx
- profile.rs
- record.rs
- UpdateCard
- themes.ts
- ProfilerPane.tsx
- data.ts
- paths.rs
- NetworkPane.tsx
- core.rs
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
- commands.rs
- WorkHead.tsx
- App.tsx
- touch
- types.ts
- LogsPane.tsx
- SetItem
- exec_with
- UpdateChip.tsx
- PrefsPane.tsx
- Role

## God Nodes (most connected - your core abstractions)
1. `useStore` - 41 edges
2. `errText()` - 39 edges
3. `Core` - 38 edges
4. `touch()` - 36 edges
5. `useVersion()` - 27 edges
6. `react` - 27 edges
7. `ico` - 22 edges
8. `CoreRef` - 20 edges
9. `ClientConn` - 19 edges
10. `ClientInfo` - 17 edges

## Surprising Connections (you probably didn't know these)
- `sample()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/core.rs
- `accept_insecure()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `serve_client()` --calls--> `now_ms()`  [INFERRED]
  src-tauri/src/server.rs → src-tauri/src/core.rs
- `profile_sample()` --references--> `CoreState`  [INFERRED]
  src-tauri/src/profile.rs → src-tauri/src/commands.rs
- `CLAUDE.md agent instructions (mirror of AGENTS.md)` --semantically_similar_to--> `AGENTS.md agent instructions`  [INFERRED] [semantically similar]
  CLAUDE.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Per-component CSS organization rules** — agents_one_css_file_per_component, agents_shared_css_kit, agents_css_first_import_order, agents_css_area_prefixes, agents_css_specificity_rule, agents_hallmark_preview_porting [EXTRACTED 1.00]
- **Graphify graph maintenance workflow** — agents_graphify_knowledge_graph, agents_graph_freshness_policy, agents_posttooluse_graphify_hook, agents_post_commit_graphify_hook, agents_graph_report [EXTRACTED 1.00]
- **Flipper-compatible app connection flow** — readme_port_9089_websocket, readme_certificate_exchange, readme_quokka_ca, readme_port_9088_mtls, readme_json_rpc, readme_adb_reverse [EXTRACTED 1.00]

## Communities (55 total, 7 thin omitted)

### Community 0 - "server.rs"
Cohesion: 0.11
Nodes (20): CoreRef, accept_insecure(), accept_secure(), app_name(), bind(), builds_flipper_client_ids(), client_id(), ClientQuery (+12 more)

### Community 1 - "Modals.tsx"
Cohesion: 0.07
Nodes (19): b64Bytes(), FOLDERS, kb(), lastPart(), LETTER, Level, MONO_FONTS, Note (+11 more)

### Community 2 - "NetworkPane.tsx"
Cohesion: 0.13
Nodes (14): HistoryView(), JsonView(), Leaf(), Node(), HeaderTable(), COLUMNS, Detail(), View (+6 more)

### Community 3 - "NetworkPane.tsx"
Cohesion: 0.07
Nodes (48): bodyLines(), COLUMNS, Compare(), CompareWith(), Detail(), DiffBlock(), HeaderDiff(), PickSummary() (+40 more)

### Community 4 - "adb.rs"
Cohesion: 0.14
Nodes (25): ADB, AdbDevice, check_args(), command(), device_with_csr(), devices(), exec_as_app(), LogLine (+17 more)

### Community 5 - "Sidebar.tsx"
Cohesion: 0.13
Nodes (12): AppRows(), DeviceRows(), kindLabel(), NetCount(), osIcon(), pluginIcon(), RecLabel(), KNOWN (+4 more)

### Community 6 - "App Data, Settings, Paths"
Cohesion: 0.07
Nodes (36): on, push, schedule, workflow_dispatch, branches, paths, cron, app_dir() (+28 more)

### Community 7 - "Frontend Dependencies"
Cohesion: 0.06
Nodes (43): dependencies, lucide-react@1.84.0, react@^18.3.1, react-dom@^18.3.1, @tauri-apps/api@~2.12.0, @tauri-apps/plugin-dialog@^2.0.0, @tauri-apps/plugin-opener@^2, @tauri-apps/plugin-process@^2 (+35 more)

### Community 8 - "data.ts"
Cohesion: 0.12
Nodes (33): css(), draftOf(), hex(), isFolder(), isWrapped(), parseColor(), parseDraft(), Path (+25 more)

### Community 9 - "Certificate Authority"
Cohesion: 0.08
Nodes (18): Authority, CA_CN, CA_ORG, csr_app_id(), CSR_FILE, CsrKey, DEVICE_CA_FILE, DEVICE_CLIENT_CERT_FILE (+10 more)

### Community 10 - "Docs and Project Rules"
Cohesion: 0.07
Nodes (36): AGENTS.md agent instructions, CSS class area prefixes (gql-, mq-, kf-, upd-), GRAPH_REPORT.md (communities, god nodes), Graphify knowledge graph (graphify-out/), graphify query/path/explain commands, Hallmark preview CSS porting (.hallmark/preview/*.css), git post-commit hook runs graphify update, PostToolUse hook runs graphify update (+28 more)

### Community 11 - "with"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, name, platform, target, jobs, warm (+20 more)

### Community 12 - "errText"
Cohesion: 0.18
Nodes (13): Cell(), DatabasesPane(), DataTab(), Db, ExecResult, Grid(), Page, SqlTab() (+5 more)

### Community 13 - "Tauri Config"
Cohesion: 0.08
Nodes (24): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+16 more)

### Community 14 - "TypeScript Config"
Cohesion: 0.12
Nodes (16): compilerOptions, isolatedModules, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 15 - "LayoutPane.tsx"
Cohesion: 0.24
Nodes (14): react, InspectorPane(), absBounds(), Attr(), Id, inspectableKind(), LayoutPane(), loadCols() (+6 more)

### Community 16 - "Window Capabilities"
Cohesion: 0.33
Nodes (5): description, identifier, permissions, $schema, windows

### Community 20 - "UpdateChip.tsx"
Cohesion: 0.16
Nodes (12): DEV_BUILD, DevBuild, UpdateChip(), checkForUpdate(), hasPendingUpdate(), installUpdate(), message(), NOTE_PREFIX (+4 more)

### Community 21 - "profile.rs"
Cohesion: 0.08
Nodes (32): FontList, list_fonts(), mono_names(), named_mono(), scan(), booted(), JsonObjects, labels_runtimes() (+24 more)

### Community 22 - "record.rs"
Cohesion: 0.14
Nodes (22): ANDROID_LIMIT, cancel_recording(), discard_recording(), own_file(), parent_name(), plain_io(), read_recording(), Rec (+14 more)

### Community 23 - "UpdateCard"
Cohesion: 0.21
Nodes (15): Github, AboutDialog(), ago(), BuildCard(), ExtLink(), Line(), Status(), Sun() (+7 more)

### Community 24 - "themes.ts"
Cohesion: 0.18
Nodes (19): alpha(), BUILTIN, BuiltinId, contrast(), DEFAULT_SCHEME, FAMILIES, fit(), Ghostty (+11 more)

### Community 26 - "ProfilerPane.tsx"
Cohesion: 0.10
Nodes (40): Chart(), clock(), exportPoints(), int(), mbf(), niceMax(), pct(), ProfileBody() (+32 more)

### Community 27 - "data.ts"
Cohesion: 0.10
Nodes (31): NetworkPane(), addCrash(), bytesToB64(), clearNetwork(), clientCrash(), clientData(), clients, combineBase64() (+23 more)

### Community 28 - "paths.rs"
Cohesion: 0.20
Nodes (9): find(), is_executable(), adb_path(), APP_DIR, certs_dir(), config_dir(), config_path(), ensure_private_dir() (+1 more)

### Community 30 - "NetworkPane.tsx"
Cohesion: 0.13
Nodes (20): Editor(), headersText(), METHODS, MocksView(), parseHeaders(), draftFrom(), appKey(), DROP (+12 more)

### Community 31 - "core.rs"
Cohesion: 0.05
Nodes (24): ClientConn, ClientInfo, ClientMessage, ConnRecord, Core, DeviceInfo, error_text(), LogEntry (+16 more)

### Community 32 - "with"
Cohesion: 0.15
Nodes (13): with, args, includeUpdaterJson, key, path, releaseId, restore-keys, save-if (+5 more)

### Community 33 - "listen"
Cohesion: 0.32
Nodes (10): carry(), connect(), listen(), recv_plist(), request(), result_code(), send_plist(), start() (+2 more)

### Community 34 - "iphone.rs"
Cohesion: 0.11
Nodes (21): ATTACHED, attached_udids(), CLOSE_PIPE, container_path(), copy_args(), deliver(), device_with_csr(), devicectl() (+13 more)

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
Nodes (5): [0.1.0] - 2026-12-01, Added, Changelog, Known limitations, Shipping a release

### Community 39 - "steps"
Cohesion: 0.33
Nodes (6): outputs, runs-on, steps, create-release, release_id, id

### Community 40 - "include"
Cohesion: 0.40
Nodes (5): bundles, name, platform, target, include

### Community 41 - "updater-manifest"
Cohesion: 0.40
Nodes (5): updater-manifest, uses, needs, runs-on, steps

### Community 42 - "commands.rs"
Cohesion: 0.22
Nodes (13): screenshot(), android_device(), client_call(), client_send(), connection_log(), CoreState, debug_overlays(), list_clients() (+5 more)

### Community 43 - "WorkHead.tsx"
Cohesion: 0.24
Nodes (12): RecPill(), api, errText(), ANDROID_LIMIT_S, canRecord(), clock(), LiveRec, startRec() (+4 more)

### Community 44 - "App.tsx"
Cohesion: 0.15
Nodes (20): App(), AppStrip(), stack(), useTheme(), useTypeTokens(), Work(), Check(), ConnectionsPane() (+12 more)

### Community 45 - "touch"
Cohesion: 0.26
Nodes (11): touch(), clearHistory(), early, HISTORY_DEFAULT, HISTORY_SIZES, lists, loadHistory(), loading (+3 more)

### Community 46 - "types.ts"
Cohesion: 0.14
Nodes (20): @tauri-apps/api, connKey(), DEFAULTS, Modal, onClients(), profiled, started, startPlugin() (+12 more)

### Community 47 - "LogsPane.tsx"
Cohesion: 0.16
Nodes (14): CrashesPane(), clock(), Filter, LETTER, LEVELS, LogsPane(), matcher(), RANK (+6 more)

### Community 48 - "SetItem"
Cohesion: 0.24
Nodes (11): AppearancePane(), ConnectionsPane(), DevicesPane(), FontRow(), NetworkPrefsPane(), PortField(), SchemeRow(), SetItem() (+3 more)

### Community 49 - "exec_with"
Cohesion: 0.47
Nodes (4): exec_with(), RunAsError, Other, Refused

### Community 51 - "UpdateChip.tsx"
Cohesion: 0.20
Nodes (5): Notes(), Notes(), noteLines(), plain(), RELEASES_URL

### Community 52 - "PrefsPane.tsx"
Cohesion: 0.43
Nodes (6): Cell(), parseAs(), Prefs, PrefsPane(), typeOf(), ClientData

### Community 53 - "Role"
Cohesion: 0.50
Nodes (4): CHANNELS, Role, Insecure, Secure

## Knowledge Gaps
- **18 isolated node(s):** `Android`, `Ios`, `quokka`, `Insecure`, `Secure` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 341 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `LayoutPane.tsx` to `Modals.tsx`, `NetworkPane.tsx`, `NetworkPane.tsx`, `Frontend Dependencies`, `data.ts`, `WorkHead.tsx`, `errText`, `App.tsx`, `LogsPane.tsx`, `UpdateChip.tsx`, `PrefsPane.tsx`, `ProfilerPane.tsx`, `NetworkPane.tsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **What connects `Android`, `Ios`, `quokka` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `paths` connect `App Data, Settings, Paths` to `server.rs`, `Certificate Authority`, `commands.rs`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Modals.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0748663101604278 - nodes in this community are weakly interconnected._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Should `NetworkPane.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07441016333938294 - nodes in this community are weakly interconnected._