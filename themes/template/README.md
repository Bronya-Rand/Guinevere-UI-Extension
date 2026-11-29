# Guinevere Theme Template

A minimal starter theme showing how to build a Guinevere 2.0 theme using the [shared helper API](../../helpers/README.md).

## About `manifest.json`

Every theme declares its metadata and files in `manifest.json`:

- **`id`** (recommended): A stable identifier using lowercase letters, digits, hyphens, or underscores. It determines the installed folder and `theme.settings` namespace. See the [theme installer docs](../../guinevere-theme-installer/README.md).
- **`name` / `version` / `author`**: Display metadata shown in Guinevere's theme picker.
- **`type`**:
  - `"css"` — CSS-only theme (no HTML or JS needed).
  - `"html"` — HTML-only, HTML/CSS, or HTML/JS theme.
  - `"full"` — Full theme with CSS, HTML, and JS (or a pure JS add-in).
- **`files`**: Lists the `css`, `html`, and `js` files Guinevere should load and unload.

### Minimal CSS-only `manifest.json`

If you only want to restyle SillyTavern with CSS variables (`--guinevere-*`), you don't need `index.html` or `code.js`:

```json
{
	"id": "my-css-theme",
	"name": "My CSS Theme",
	"version": "1.0.0",
	"author": "YourName",
	"type": "css",
	"files": {
		"css": ["style.css"]
	}
}
```

## What this template demonstrates

- **Scoped CSS & palette tokens** ([style.css](style.css)): Styles are scoped to `body[data-guinevere-theme="template"]` and `#template-shell`, using `--guinevere-*` variables and a mobile `@media (max-width: 1000px)` breakpoint.
- **Persistent options & palette overrides** ([code.js](code.js)): Uses `theme.settings.get()` / `theme.settings.set()` and `theme.appearance.override()`.
- **Hosting SillyTavern panels**: Uses `theme.createPanelWorkspace()` with `theme.st.listPanels()` so native controls keep their widgets and jQuery data intact.
- **Live ST state**: Reads `theme.st.getPersona()` and `theme.st.getConversation()`, updating on `theme.onST(...)` events.
- **Automatic cleanup**: All DOM moves, inline styles, owned elements, and listeners registered via `theme.*` are restored automatically on disable or theme switch—no manual `disable()` needed. (If you add custom timers, observers, or non-helper side effects, clean them up with `theme.addCleanup()` or an optional `disable(theme)`.)

## Further reading & examples

- **[../google-messages-legacy](../google-messages-legacy)**: Minimal floating profile-popover and settings-modal theme.
- **[../google-messages](../google-messages)**: Full responsive application shell with collapsible sidebar, message run grouping (`MutationObserver`), custom native control styling, and Visual Novel / Prome support.
- **[../../helpers/README.md](../../helpers/README.md)**: Full reference for the `theme` session API.
