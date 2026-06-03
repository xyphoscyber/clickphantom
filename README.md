# &#x1F9E9; ClickPhantom

A powerful, modern, and privacy-focused browser extension that restores full right-click functionality on websites that disable or restrict it. Built for Chromium-based browsers (Chrome, Edge, Brave, Opera) using Manifest V3.

---

## &#x1F680; Features

- **&#x1F513; Right-Click Restore** — Bypass JavaScript context menu blocking on any site.
- **&#x1F4DD; Text Selection Unlock** — Re-enable text selection where it has been artificially disabled.
- **&#x1F4CB; Copy / Paste / Cut** — Remove restrictions on clipboard operations.
- **&#x1F5B1; Drag & Drop** — Re-enable drag-and-drop functionality where blocked.
- **&#x2328; Keyboard Shortcuts** — Optionally unblock keyboard shortcuts including developer tools (F12, Ctrl+Shift+I/J/C).
- **&#x1F9E0; Smart Detection** — Automatically detects and neutralizes event blocking techniques (`preventDefault`, `stopPropagation`, `stopImmediatePropagation`, `returnValue`).
- **&#x1F30D; SPA & Shadow DOM Support** — Handles dynamic single-page applications, shadow DOM, and iframes gracefully.
- **&#x1F6E1; Privacy First** — Zero tracking, zero analytics, zero network calls. Works entirely offline.
- **&#x2699; Granular Control** — Per-tab toggle, auto-unblock, domain whitelist/blacklist, and full/partial unlock modes.

---

## &#x1F4BE; Installation

### From Source (Developer Mode)

1. Download and extract `clickphantom.zip`.
2. Open your browser and navigate to the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Opera: `opera://extensions`
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked**.
5. Select the extracted `clickphantom` folder.
6. The &#x1F9E9; icon will appear in your toolbar.

> **Tip:** To use ClickPhantom on local `file://` pages, enable "Allow access to file URLs" in the extension details page.

---

## &#x1F4A1; Usage

### Popup Toggle
Click the &#x1F9E9; icon in your toolbar to open the popup:
- **&#x1F513; Enable Unblock** — Restores right-click, selection, copy, and drag on the current tab.
- **&#x1F512; Disable Unblock** — Returns the site to its default restricted state.

The popup shows the current domain and whether unblocking is active.

### Settings
Click **&#x2699; Settings** in the popup or right-click the icon and choose **Options**.

| Setting | Description |
|---------|-------------|
| **Auto-unblock on all sites** | Automatically enable unblocking everywhere. Use the blacklist to exclude domains. |
| **Full interaction unlock** | Extends protection to keyboard shortcuts, drag-and-drop, and other blocked interactions. |
| **Whitelist** | When auto-unblock is OFF, only these domains will be unblocked. |
| **Blacklist** | When auto-unblock is ON, these domains will never be unblocked. |

### Context Menu
Right-click anywhere on a page and select **Toggle ClickPhantom** to quickly enable/disable without opening the popup.

---

## &#x1F527; Technical Architecture

| Component | Responsibility |
|-----------|--------------|
| `manifest.json` | Manifest V3 declaration, permissions, host matches, and resource mapping. |
| `background.js` | Service worker managing per-tab state, settings persistence, icon updates, and context menu. |
| `content.js` | Isolated-world content script that injects `inject.js` into the main world and bridges settings. |
| `inject.js` | Main-world script that intercepts and neutralizes blocking event listeners, clears `on*` handlers, and injects enabling CSS. |
| `popup.html/css/js` | Minimal emoji-based UI for per-tab toggle and status display. |
| `settings.html/css/js` | Full settings panel for global preferences and domain rules. |

### How It Works

1. **Early Injection** — `content.js` runs at `document_start` and injects `inject.js` into the page's main JavaScript world before site scripts execute.
2. **Event Interception** — `inject.js` overrides `Event.prototype.preventDefault`, `stopPropagation`, and `stopImmediatePropagation` for protected events (contextmenu, selectstart, dragstart, copy, etc.), making blocking attempts ineffective.
3. **Listener Wrapping** — `addEventListener` and `removeEventListener` are wrapped to ensure compatibility while preserving our protections.
4. **Property Cleanup** — Periodic cleanup of `oncontextmenu`, `onselectstart`, and similar inline handlers.
5. **CSS Injection** — Injected styles force `user-select: auto`, `pointer-events: auto`, and `-webkit-touch-callout: default` across the page and inside shadow DOM.
6. **State Management** — The service worker maintains tab states and settings, broadcasting updates to all content scripts.

---

## &#x1F6E1; Privacy & Security

- **No external network requests** — The extension contains no analytics, tracking, or remote configuration.
- **No data collection** — All settings and tab states are stored using the browser's native Storage API (`chrome.storage.sync` / `chrome.storage.local`).
- **Minimal permissions** — Only requests `storage`, `tabs`, and `contextMenus` plus host access to inject content scripts.
- **Open source** — Fully auditable codebase with no obfuscated or minified logic.

---

## &#x1F4D8; File Structure

```
clickphantom/
&#x251C;&#x2500;&#x2500; manifest.json
&#x251C;&#x2500;&#x2500; background.js
&#x251C;&#x2500;&#x2500; content.js
&#x251C;&#x2500;&#x2500; inject.js
&#x251C;&#x2500;&#x2500; popup.html
&#x251C;&#x2500;&#x2500; popup.css
&#x251C;&#x2500;&#x2500; popup.js
&#x251C;&#x2500;&#x2500; settings.html
&#x251C;&#x2500;&#x2500; settings.css
&#x251C;&#x2500;&#x2500; settings.js
&#x251C;&#x2500;&#x2500; icons/
&#x2502;   &#x251C;&#x2500;&#x2500; icon16.png
&#x2502;   &#x251C;&#x2500;&#x2500; icon32.png
&#x2502;   &#x251C;&#x2500;&#x2500; icon48.png
&#x2502;   &#x251C;&#x2500;&#x2500; icon128.png
&#x2502;   &#x251C;&#x2500;&#x2500; icon16-gray.png
&#x2502;   &#x2514;&#x2500;&#x2500; icon32-gray.png
&#x251C;&#x2500;&#x2500; README.md
&#x251C;&#x2500;&#x2500; LICENSE
&#x2514;&#x2500;&#x2500; .gitignore
```

---

## &#x1F4CC; License

MIT License — see [LICENSE](LICENSE) for details.

---

## &#x1F91D; Contributing

Contributions are welcome. Please ensure your changes maintain the extension's privacy-first, zero-network philosophy. Test against popular sites with aggressive blocking before submitting.

---

*ClickPhantom — Take back control of your browser.*
