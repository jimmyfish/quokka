// The plugins quokka knows by name: their titles, and which are too busy to keep running unseen.
// Any other plugin an app reports still opens, in the plugin console (raw messages and calls).

export interface PluginMeta {
  title: string;
  /** a pane of its own; otherwise the plugin console */
  pane?: "network" | "prefs" | "databases" | "layout" | "inspector" | "profiler";
  /** started only while it is open (streams frames or images), as Flipper does for non-background plugins */
  heavy?: boolean;
  /** left out of the sidebar: never opened, so never started. UI Automator (a device page) covers it */
  hidden?: boolean;
}

/** quokka's own panes on an app, beside its plugins: they need no plugin in the app. */
export const PROFILER = "quokka:profiler";

const KNOWN: Record<string, PluginMeta> = {
  [PROFILER]: { title: "Profiler", pane: "profiler" },
  Network: { title: "Network", pane: "network" },
  Preferences: { title: "Preferences", pane: "prefs" },
  Databases: { title: "Databases", pane: "databases" },
  "ui-debugger": { title: "UI Debugger", pane: "layout", heavy: true },
  // hidden 2026-12-02: its tree did not help testers; UI Automator reads the same screen with Appium's locators.
  // InspectorPane stays in the code: drop `hidden` to bring it back.
  Inspector: { title: "Layout Inspector", pane: "inspector", heavy: true, hidden: true },
  Fresco: { title: "Images", heavy: true },
  React: { title: "React DevTools", heavy: true },
  Hermesdebuggerrn: { title: "Hermes Debugger", heavy: true },
  Sections: { title: "Sections", heavy: true },
  CrashReporter: { title: "Crash Reporter" },
  Navigation: { title: "Navigation" },
  LeakCanary: { title: "LeakCanary" },
  LeakCanary2: { title: "LeakCanary" },
  cookies: { title: "Cookies" },
  "flipper-plugin-performance": { title: "Performance" },
  "flipper-messages": { title: "Flipper Messages" },
};

export function pluginMeta(id: string): PluginMeta {
  return KNOWN[id] ?? { title: id };
}

/** Sidebar order: the ones with their own pane first, then by title. Hidden ones are left out. */
export function sortPlugins(ids: string[]): string[] {
  return ids.filter((id) => !pluginMeta(id).hidden).sort((a, b) => {
    const pa = pluginMeta(a).pane ? 0 : 1;
    const pb = pluginMeta(b).pane ? 0 : 1;
    return pa - pb || pluginMeta(a).title.localeCompare(pluginMeta(b).title);
  });
}
