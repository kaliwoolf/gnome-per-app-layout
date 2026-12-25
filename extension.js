import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import * as Keyboard from "resource:///org/gnome/shell/ui/status/keyboard.js";

export default class ForceLayoutExtension extends Extension {
  enable() {
    this._settings = this.getSettings();
    this._map = new Map();
    this._savedSource = null;
    this._lastMatched = false;
    this._signals = [];
    this._reloadMap();

    this._connect(this._settings, "changed::app-layouts", () => this._reloadMap());
    this._connect(this._settings, "changed::debug", () => {
      this._log("debug logging enabled");
    });
    this._connect(global.display, "notify::focus-window", () => this._onFocusChanged());
    this._onFocusChanged();
  }

  disable() {
    this._restore();
    for (const [obj, id] of this._signals ?? []) {
      try {
        obj.disconnect(id);
      } catch (_error) {
        // already disconnected
      }
    }
    this._signals = null;
    this._map?.clear();
    this._map = null;
    this._settings = null;
    this._savedSource = null;
    this._lastMatched = false;
  }

  _connect(obj, signal, callback) {
    this._signals.push([obj, obj.connect(signal, callback)]);
  }

  _log(...args) {
    if (this._settings?.get_boolean("debug"))
      console.log("[force-layout]", ...args);
  }

  _reloadMap() {
    this._map.clear();
    const entries = this._settings.get_strv("app-layouts");
    for (const entry of entries) {
      const idx = entry.lastIndexOf(":");
      if (idx <= 0 || idx === entry.length - 1)
        continue;
      const app = entry.slice(0, idx).trim().toLowerCase();
      const layout = entry.slice(idx + 1).trim().toLowerCase();
      if (app && layout)
        this._map.set(app, layout);
    }
  }

  _isMatchedLayout(wmClass) {
    if (!wmClass)
      return null;
    const cls = wmClass.toLowerCase();
    for (const [app, layout] of this._map) {
      if (cls === app || cls.includes(app))
        return layout;
    }
    return null;
  }

  _findSource(layout) {
    const manager = Keyboard.getInputSourceManager();
    const sources = manager.inputSources ?? {};
    for (const key of Object.keys(sources)) {
      const source = sources[key];
      if (!source || source.type !== "xkb")
        continue;
      if (source.id === layout || source.id.startsWith(`${layout}+`))
        return source;
    }
    return null;
  }

  _activate(layout) {
    try {
      const manager = Keyboard.getInputSourceManager();
      const target = this._findSource(layout);
      if (!target) {
        this._log(`no '${layout}' xkb layout configured`);
        return;
      }
      const current = manager.currentSource;
      if (current && current.id === target.id)
        return;
      this._savedSource = current ?? null;
      manager.activateInputSource(target, false);
      this._log(`switched ${current?.id ?? "none"} -> ${target.id}`);
    } catch (error) {
      console.error("[force-layout] activate failed", error);
    }
  }

  _restore() {
    if (!this._savedSource)
      return;
    const source = this._savedSource;
    this._savedSource = null;
    try {
      const manager = Keyboard.getInputSourceManager();
      if (manager.currentSource === source)
        return;
      manager.activateInputSource(source, false);
      this._log(`restored ${source.id}`);
    } catch (error) {
      console.error("[force-layout] restore failed", error);
    }
  }

  _onFocusChanged() {
    const win = global.display.focus_window;
    const layout = this._isMatchedLayout(win?.get_wm_class?.());
    if (layout) {
      this._lastMatched = true;
      this._activate(layout);
      return;
    }
    if (this._lastMatched) {
      this._lastMatched = false;
      if (this._settings.get_boolean("restore-on-blur"))
        this._restore();
    }
  }
}
