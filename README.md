# Guinevere UI Extension

The Guinevere UI Extension is a massive extension for SillyTavern that basically allows you to make SillyTavern _your_ way outside of Custom CSS. Guinevere has the support of multiple theme packs that can either be simple HTML, CSS, or JavaScript code to massive overhauls of the ST UI that no one has ever fathom before. A frontend designer's dream canvas for AI.

## Why Guinevere?

> Guinaifen: That's my actual name! I just thought this little project of ours needed a little spazz~. Hey, that sounded pretty good!

## Features

1. A complete overhaul of SillyTavern's original UI with one click of a button.
    > To put it briefly, SillyTavern's UI is decent but people want something more than that with such custom theming, CSS and extensions that override a lot of ST's functions. Well rest easy now that you have full control of the UI with whatever placement, icons, images you wish to add whether it be mimicking a existing UI or making one from scratch!

    <p align="center">
        <img src=".github/preview1.png" alt="Image Preview 1">
    </p>
2. Existing Compatibility with ST Custom Themes
    > Just because this is an overhaul, doesn't mean those old CSS lines from the ST Discord are all dead. Heck, you can still use these themes as-if nothing happened\* with Guinevere.

    <p align="center">
        <img src=".github/preview2.png" alt="Image Preview 2">
        <br>
        <em>Group Chat using the Celestial Macaron theme</em>
    </p>

    > \* - Some Guinevere themes may use different class elements or use fixed colors that some themes will not be able to apply over. 

3. Support for several themes and theme uploading.
4. Support for ST's Custom CSS.
    > Even though Guinevere is basically a DIY platform and doesn't really need ST's "Custom CSS" code, it is still usable :) Enjoy.
5. Open-Freedom to make anything you want.
    > Whether you want to mimic OpenAI, a UI scheme from a miHoYo game or whatnot, as long as you have a HTML, CSS and JS companion with you (Sakana: That's me!), you can build practically anything you want.

Guinevere Settings can be found under _Extensions_ > `Guinevere (UI Theme Extension)`. Be mindful that the `Extensions` icon can change depending on the theme you use and might not exactly portray the ST defaults.

<p align="center">
    <img src=".github/settings.png" alt="Settings">
    <br>
</p>

## Prerequisites

A modern version of SillyTavern with the **(optional)** Guinevere Theme Installer server plugin installed (see [Server Plugin](#server-plugin-guinevere-theme-installer)).

## Installation

### Server Plugin (Guinevere-Theme-Installer)

The optional `guinevere-theme-installer` server plugin is bundled inside `Guinevere-UI-Extension/guinevere-theme-installer/`.

1. Copy the `guinevere-theme-installer` folder into `SillyTavern/plugins/guinevere-theme-installer/`.
2. Set `enableServerPlugins: true` in SillyTavern's `config.yaml` and restart SillyTavern.

See [guinevere-theme-installer/README.md](guinevere-theme-installer/README.md) for full setup and pack format details.

### UI Plugin (Guinevere-UI-Extension)

#### Via Download Extensions & Assets (Easiest)

1. Click _Extensions_ then **Download Extensions & Assets**
2. Click the red power plug button and then OK.
3. Scroll down to find `Guinevere UI Extension` and click the Download button.
4. Refresh the SillyTavern page.
5. Click on _Extensions_ again and click down on the `Guinevere (UI Theme Extension)` dropdown and toggle _Enable Guinevere_.
6. Choose **Google Messages** (or **Google Messages (Legacy)**) from the **Theme** dropdown.
7. Click **Apply Theme**.
8. To install additional theme packs, see [Theme ZIP import](#theme-zip-import).

#### Via Install Extension

1. Click _Extensions_ then **Install Extension**
2. Paste in the following **link** into the text field and click Save: `https://github.com/Bronya-Rand/Guinevere-UI-Extension`.
3. Refresh the SillyTavern page.
4. Click on _Extensions_ again and click down on the `Guinevere (UI Theme Extension)` dropdown and toggle _Enable Guinevere_.
5. Choose **Google Messages** (or **Google Messages (Legacy)**) from the **Theme** dropdown.
6. Click **Apply Theme**.
7. To install additional theme packs, see [Theme ZIP import](#theme-zip-import).

## Theme ZIP import

**Import Theme ZIP** installs theme packs on the ST server through the optional [Guinevere Theme Installer](guinevere-theme-installer/README.md). Install the plugin following the steps [here](#server-plugin-guinevere-theme-installer), set `enableServerPlugins` to _true_ in your `config.yaml` file, restart ST, and click **Refresh Themes**. Guinevere must be installed for each current user to import packs; global-only installations can use the dropdown but need a regular per-user installation of Guinevere for uploads.

After setup, choose a ZIP file with **Import Theme ZIP**. Guinevere validates and installs it, refreshes the dropdown, and selects the new theme. Enable Guinevere and click **Apply Theme** to activate it. Existing themes are not overwritten, and importing does not execute theme code.

Without the server plugin, Guinevere uses `themes/registry.json` plus any existing saved theme selection. With the plugin, Guinevere discovers theme folders in the current user's and global Guinevere installations. For bundled themes, add their folder IDs to the registry when shipping them. See the [pack format and setup instructions](guinevere-theme-installer/README.md) for ZIP structure, stable theme IDs, and supported limits.

> [!NOTE]
> If you wish not to use Guinevere Theme Installer, simply extract the theme's ZIP file into `data/<USER>/extensions/Guinevere-UI-Extension/themes`. Then edit `registry.json` to add the name of the theme's folder into the themes list.

## Google Messages

The **Google Messages** theme (`themes/google-messages`) provides a full responsive application shell with a collapsible navigation sidebar, native settings workspace, live persona switching, conversation/status header, and persistent **Google Dark** / **Follow SillyTavern** palette and background preferences. Chats use left-aligned character bubbles and right-aligned user bubbles with consecutive message run grouping, centered narrator/system bubbles, hover/touch message actions, inline editing, a styled native Home screen, and Visual Novel / Prome compatibility. Based on Google Messages for Web.

## Google Messages (Legacy)

The original Google-style profile popover and settings modal is preserved as **Google Messages (Legacy)** in `themes/google-messages-legacy`. Selections saved before the rename migrate automatically to Legacy once, with a notification. New selections of **Google Messages** use the new theme; Legacy remains independently selectable.

Guinevere waits for SillyTavern to finish initializing before applying an enabled theme. Apply/reset operations run in sequence. If a theme fails to load, Guinevere removes its partial changes after calling its cleanup function. A theme whose cleanup fails is retained so its ST controls are not deleted; refresh before trying another theme.

## Creating your own theme for Guinevere

Themes can use [shared session helpers](helpers/README.md) for panel movement, event and timer cleanup, reversible changes, persistent options per theme, and colors inherited from ST (`--guinevere-*` CSS variables). The loader passes the session to `execute(theme)` and disposes it automatically before removing theme assets. The original zero-argument theme interface remains supported.

See the [themes/template](themes/template) folder as a starter kit to make your own theme! Just make sure to adhere to these points:

1. If you plan to share your theme, make sure your theme works for mobile users! Or at least state this is mostly a Desktop designed theme. People may install your theme and wonder why it looks jank on their end. Use different monitors, devices, etc.
2. Scope your CSS to `body[data-guinevere-theme="<your-id>"]` and prefer `--guinevere-*` / existing ST CSS variables so styles don't leak and users can still layer custom palettes over your theme.
3. Do not change any of Guinevere's code lines unless you _know_ what you're doing. To put it frank, the internals are only needed to work the execution of stuff on the frontend side. All your code should go into your themes folder. JS code should be executed using a `code.js` file.
4. Make sure you test your theme rigorously, especially when switching themes or resetting. Using `theme.*` session helpers (`theme.on`, `theme.setStyle`, `theme.createPanelWorkspace`, etc.) handles cleanup automatically.
5. Don't be a dolt. Just do this for fun and not of malice.

For working references, check out:

- [themes/template](themes/template) — Minimal starter kit demonstrating the 2.0 helper API and `--guinevere-*` tokens.
- [themes/google-messages-legacy](themes/google-messages-legacy) — Simple floating-button, profile popover, and settings modal theme.
- [themes/google-messages](themes/google-messages) — Full responsive shell, `MutationObserver` message grouping, custom native control styling, and VN/Prome integration.

The Guinevere UI Extension, the Guinevere UI Extension Code, Copyright 2025-2026 Bronya-Rand. All rights reserved.
