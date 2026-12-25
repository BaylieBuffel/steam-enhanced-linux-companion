# Steam Enhanced Linux Companion

A [Millennium](https://steambrew.app) plugin that makes **Window backdrop → Desktop** in the
[Steam Enhanced](https://github.com/NVHT/Steam-Enhanced) theme work on Linux.

Unofficial, and not affiliated with the theme. Its own companion plugin is Windows-only.

## Requirements

- Steam with Millennium and the Steam Enhanced theme
- A compositor that blurs behind transparent windows. Tested on Hyprland with Steam under XWayland.

## Install

1. Clone into Millennium's plugin folder, `~/.local/share/millennium/plugins/steam-enhanced-linux-companion`.
2. Enable **Steam Enhanced Linux Companion** in Millennium's plugin settings.
3. In the theme's settings, set **Appearance → Window backdrop** to **Desktop** and pick your **Blurred windows**.
4. Exit Steam fully and start it again. Transparency can only be set when a window is created.

There is no build step.

## How it works

- `backend/main.lua` patches the line where Steam creates its main window, so it asks for an alpha channel
  when the theme is set to Desktop.
- `.millennium/Dist/index.js` asks for the same on other windows, then switches on the theme's own see-through
  styles for each window that got an alpha channel. Any other window stays solid.

The blur comes from the compositor. The theme's files are not changed.

## Limits

- Toasts and in-game overlay windows are not included.
- **Game art + Desktop** keeps the main window on game art, as the theme intends.
- A Steam update can change the patched line. The main window then goes back to solid.

## License

[MIT](LICENSE)
