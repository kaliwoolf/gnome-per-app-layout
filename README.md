# Per-App Keyboard Layout

A GNOME Shell extension that switches the keyboard layout automatically when an application window gets focus, and optionally restores the previous layout when focus leaves that application.

For example, you can make the Vicinae launcher always open with English (`us`) while keeping Russian (`ru`) active everywhere else.

![Per-App Keyboard Layout settings](screenshot.png)

## Features

- Per-application layout rules matched by window WM class
- Configurable through the extension preferences window
- Restores the previously active layout on focus loss (optional)
- Optional debug logging to the system journal
- Uses GNOME Shell's internal `InputSourceManager`, so both XKB layouts and IBus engines are switched correctly

## Requirements

- GNOME Shell 45–51
- `glib-compile-schemas` (only needed when building from source)

## Installation

### From extensions.gnome.org

Once published, install it from its extensions.gnome.org page.

### From a ZIP bundle

```bash
gnome-extensions install --force force-layout@uno.shell-extension.zip
```

Then log out and log back in to load the extension.

### From source

```bash
mkdir -p ~/.local/share/gnome-shell/extensions/force-layout@uno
cp -r extension.js prefs.js metadata.json schemas ~/.local/share/gnome-shell/extensions/force-layout@uno/
glib-compile-schemas ~/.local/share/gnome-shell/extensions/force-layout@uno/schemas
gnome-extensions enable force-layout@uno
```

Log out and log back in afterwards.

## Building the ZIP bundle

```bash
glib-compile-schemas schemas
gnome-extensions pack --force --out-dir=build .
```

## Configuration

Open the extension settings from the Extensions application or run:

```bash
gnome-extensions prefs force-layout@uno
```

Rules use the format `window-class:layout`, for example:

- `vicinae:us` — English in Vicinae
- `code:us` — English in VS Code
- `org.gnome.Terminal:ru` — Russian in GNOME Terminal

The following GSettings keys are available under `org.gnome.shell.extensions.force-layout`:

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `app-layouts` | `as` | `['vicinae:us']` | Rules of the form `wm-class:layout` |
| `restore-on-blur` | `b` | `true` | Restore the previous layout when focus leaves the app |
| `debug` | `b` | `false` | Log layout switches to the system journal |

Example via CLI:

```bash
gsettings --schemadir ~/.local/share/gnome-shell/extensions/force-layout@uno/schemas \
  set org.gnome.shell.extensions.force-layout app-layouts "['vicinae:us', 'code:us']"
```

## How it works

The extension listens to `global.display`'s `notify::focus-window` signal. When the focused window's WM class matches a configured rule, it finds the corresponding XKB input source and activates it with `Keyboard.getInputSourceManager().activateInputSource(source, false)`. When focus moves elsewhere, it restores the source that was active before the switch.

## License

MIT — see [LICENSE](LICENSE).
