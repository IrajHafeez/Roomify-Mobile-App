# Roomify Mobile App (React 18)

Companion mobile app for the **Roomify** interior design website, built with **React 18** (`react`, `react-dom`) and **Three.js** inside a mobile-first Progressive Web App shell.

## How to Run
- **Instant open (no build step required):** double-click **`index.html`** in Chrome, Edge, Firefox, or Safari. React 18, ReactDOM 18, and Three.js are bundled locally in `vendor/` so the app works completely offline.
- **On desktop:** displayed inside an authentic mobile device frame (with a **Fullscreen** toggle in the top bar).
- **On mobile / narrow viewports:** expands automatically edge-to-edge with safe-area insets.
- **Optional local server:** `npx serve .` or VS Code **Live Server**.

## 12 Connected Mobile Screens
1. **Home** — editorial hero banner, quick room-type snap carousel, material stories, recommended pieces rail
2. **Catalog** — sticky search, horizontal category chips, filter bottom sheet, 2-column cards with finish swatches & wishlist hearts
3. **Product Detail** — finish picker, ft/cm toggle, quantity stepper, specs, care notes, sticky Add-to-Room bar
4. **Inspiration / Lookbook** — filterable room templates with top-down SVG floorplans, palettes & budgets
5. **2D Room Planner** — touch drag-and-drop canvas, snap-to-grid, zoom, undo/redo, overlap warnings, floating `+` Add Sheet, selected item bottom action sheet, PNG export
6. **3D Room View** — touch-orbit Three.js viewer, camera presets, day/night/lights/fans/glass walls, tabbed bottom controls & 3D snapshot export
7. **My House** — multi-room 3D viewer, quick presets (Studio Loft, 1-Bed, Family Home), room metrics & add/manage sheets
8. **Color Schemes** — mood chips, 5-tone palette cards with SVG room elevation previews, tap-to-copy hex swatches & Custom Paint Lab (WCAG wall/floor contrast)
9. **Materials & Finishes** — 16 textured architectural swatches with origin, durability, care notes & one-tap room apply
10. **Budget & Quote** — segmented control (`Room / House / Wishlist`), budget cap progress bar, delivery/tax switches, CSV export & Quote Confirmation sheet
11. **My Designs** — saved layouts, templates, duplicate, delete, JSON backup export/import
12. **Profile & Account** — local SHA-256 salted auth, stats strip, Dark Mode toggle, Haptic Feedback toggle, cookie preferences & saved quotes

## Mobile Features Implemented
- Fixed 5-tab **Bottom Navigation Bar** + **More Action Drawer**
- **Bottom Sheets** (Catalog Filters, Add Furniture, Item Controls, Add House Room, Save Quote)
- **Touch gestures**: drag-and-drop furniture, 3D touch orbit & pinch-to-zoom, horizontal snap carousels
- **Haptic feedback** (`navigator.vibrate`) on key taps (toggleable in Profile)
- **Light / Dark Mode**, **Offline PWA** (`manifest.json` + `sw.js`), **LocalStorage persistence**
