# AGENTS.md

## Project knowledge: read the graphify graph first

This repo has a graphify knowledge graph in `graphify-out/`. Read it before you explore the code.

1. At the start of every task, read `graphify-out/GRAPH_REPORT.md`. It lists the communities, the most connected nodes ("god nodes"), the links between modules, and the group relationships.
   - `graphify query "<question>"`: broad context (BFS)
   - `graphify query "<question>" --dfs`: follow one specific path
   - `graphify path "A" "B"`: shortest path between two nodes
   - `graphify explain "X"`: a node and its neighbors
3. Use the graph to find the right files, then read those files to confirm. Edges marked INFERRED or AMBIGUOUS are guesses that need checking. Treat only EXTRACTED edges as facts.
4. Keep the graph current whenever a file in the project changes:
   - Claude Code does this automatically. A `PostToolUse` hook in `.claude/settings.json` runs `graphify update .` after every Edit or Write.
   - A git `post-commit` hook runs the same update after every commit, which covers changes made outside Claude Code.
   - Any other agent, or any change made with shell commands, must run `graphify update .` itself after changing files.
   - `graphify update` only re-reads code and document structure. After a large change to README.md or other docs, run `/graphify . --update` so the LLM-extracted concepts are refreshed too.
   - After changing `package.json` or `tsconfig.json`, graphify rebuilds the whole code graph and can drop LLM-extracted concepts. Run `/graphify . --update` afterwards to restore them.
5. If `graphify-out/graph.json` is missing, run `/graphify .` to build it before relying on the graph.


## UI changes: ALWAYS a Hallmark preview first

**This rule has no exceptions.** Before you change anything the user sees, make a Hallmark preview of it and get it approved. "Anything the user sees" means a new screen, dialog, popover, chip, pane, settings section or menu-driven view, a new state of an existing one, and any change to layout, copy, colour, spacing or type.

1. Build the preview first, with the `hallmark` skill, in `.hallmark/preview/<area>.html` and `<area>.css`. Link the real stylesheets from `src/` so the preview shows the actual tokens and shared kit. Show every state the UI has: empty, loading, error, success, disabled, and each step of a flow. Show it in light and dark.
2. Run sloplint on it and fix every FAIL.
3. Show the preview to the user and wait for an explicit approval. Do not write or edit any `.tsx` or `.css` under `src/` for that UI before the approval.
4. Port the approved preview into the components. Its rules go into the matching component's CSS file (see Styles below). The preview stays in `.hallmark/preview/` as the record of what was approved.
5. If the shipped UI has to differ from the approved preview, update the preview and get it approved again. Never let the two drift apart.

Copying a UI from a sibling app (voidHTTP, ypacapy) is not an exception. Its preview was approved for that app, not for quokka. Make a quokka preview first.

The only changes that skip a preview are those with no visible effect: logic, state, data, types, Rust code and refactors that leave the rendered UI pixel-identical. If you are unsure whether a change is visible, treat it as visible.

## Styles: one CSS file per component

- A component's own rules live next to it: `src/components/Foo.css` for `Foo.tsx`, `src/App.css` for `App.tsx`. `src/styles.css` holds only tokens, base and the shared kit (`.btn`, `.field`, `.menu`, `.dialog`, `.ico`, tabs, code editor: classes used by more than one component).
- A component imports its CSS as its **first** import: `import "./Foo.css";`. `main.tsx` imports `styles.css` before `App`. This makes the bundle load the shared kit first, then each parent before its children. Keep that order.
- All CSS is still global. A per-component file is a place to put rules, not a scope. Prefix new classes with the component's area (`gql-`, `mq-`, `kf-`, `upd-`) so they don't collide.
- When two rules have equal specificity, the later one in the bundle wins. Never depend on one file's rule overriding another file's rule at equal specificity. Raise the specificity (`.foo .btn`, not `.btn`) or keep both rules in the same file.
- A few component rules stay in `styles.css` on purpose: they have to load before a later shared rule they interact with. Don't move one out without checking which shared rule it overrides or yields to.
- New rules ported from a Hallmark preview (`.hallmark/preview/*.css`) go into the matching component's CSS file, not at the end of `styles.css`.
