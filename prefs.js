import Adw from "gi://Adw";
import Gio from "gi://Gio";
import Gtk from "gi://Gtk";
import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

export default class ForceLayoutPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    const settings = this.getSettings();

    const page = new Adw.PreferencesPage({
      title: "Layout Rules",
      icon_name: "input-keyboard-symbolic"
    });
    window.add(page);

    const rulesGroup = new Adw.PreferencesGroup({
      title: "Per-Application Layouts",
      description:
        "Each rule maps an application WM class to an xkb layout (for example vicinae → us, code → us, org.gnome.Terminal → ru)."
    });
    page.add(rulesGroup);

    const behaviorGroup = new Adw.PreferencesGroup({ title: "Behavior" });
    page.add(behaviorGroup);

    const rows = [];

    const collectRules = () => {
      const result = [];
      for (const item of rows) {
        const app = item.appEntry.get_text().trim().toLowerCase();
        const layout = item.layoutEntry.get_text().trim().toLowerCase();
        if (app && layout && !app.includes(":") && !layout.includes(":"))
          result.push(`${app}:${layout}`);
      }
      return result;
    };

    const save = () => {
      settings.set_strv("app-layouts", collectRules());
    };

    const addRuleRow = (entry = "") => {
      const idx = entry.lastIndexOf(":");
      const initialApp = idx > 0 ? entry.slice(0, idx) : entry;
      const initialLayout = idx > 0 ? entry.slice(idx + 1) : "us";

      const row = new Adw.ActionRow({ title: "Application rule" });
      const appEntry = new Gtk.Entry({
        text: initialApp,
        placeholder_text: "window class, e.g. vicinae",
        valign: Gtk.Align.CENTER,
        width_chars: 18
      });
      const colon = new Gtk.Label({
        label: "→",
        valign: Gtk.Align.CENTER
      });
      const layoutEntry = new Gtk.Entry({
        text: initialLayout,
        placeholder_text: "us",
        valign: Gtk.Align.CENTER,
        width_chars: 5,
        max_width_chars: 8
      });
      const removeButton = new Gtk.Button({
        icon_name: "user-trash-symbolic",
        valign: Gtk.Align.CENTER,
        tooltip_text: "Remove rule"
      });
      removeButton.add_css_class("flat");

      row.add_suffix(appEntry);
      row.add_suffix(colon);
      row.add_suffix(layoutEntry);
      row.add_suffix(removeButton);
      row.set_activatable(false);

      const item = { row, appEntry, layoutEntry };
      rows.push(item);

      appEntry.connect("changed", save);
      layoutEntry.connect("changed", save);
      removeButton.connect("clicked", () => {
        const pos = rows.indexOf(item);
        if (pos >= 0)
          rows.splice(pos, 1);
        rulesGroup.remove(row);
        save();
      });

      rulesGroup.add(row);
    };

    const addButton = new Gtk.Button({
      icon_name: "list-add-symbolic",
      valign: Gtk.Align.CENTER,
      tooltip_text: "Add rule"
    });
    addButton.add_css_class("flat");
    addButton.connect("clicked", () => {
      addRuleRow("");
      const last = rows[rows.length - 1];
      last?.appEntry.grab_focus();
    });
    rulesGroup.set_header_suffix(addButton);

    for (const entry of settings.get_strv("app-layouts"))
      addRuleRow(entry);

    const restoreRow = new Adw.SwitchRow({
      title: "Restore previous layout on focus loss",
      subtitle:
        "Return to the layout that was active before the application gained focus."
    });
    settings.bind("restore-on-blur", restoreRow, "active", Gio.SettingsBindFlags.DEFAULT);
    behaviorGroup.add(restoreRow);

    const debugRow = new Adw.SwitchRow({
      title: "Verbose logging",
      subtitle: "Write layout switching decisions to the system journal."
    });
    settings.bind("debug", debugRow, "active", Gio.SettingsBindFlags.DEFAULT);
    behaviorGroup.add(debugRow);

    window.connect("close-request", () => {
      settings.set_strv("app-layouts", collectRules());
      return false;
    });
  }
}
