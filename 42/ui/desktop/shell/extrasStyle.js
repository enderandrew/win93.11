// Styles of the shell extras (Quick Launch, pager, calendar, balloons, Task
// Manager, full-screen shutdown screens, trails, tray icons). Added to the
// shell's stylesheet, which sits before the themes' so a theme can restyle
// any of it.

export const EXTRAS_CSS = `
.ui-quicklaunch { display: flex; align-items: center; gap: 1px; }
.ui-quicklaunch:empty { display: none; }
.ui-quicklaunch__button, .ui-tray-icon {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 22px; height: 22px; min-width: 0; min-height: 0; padding: 0;
  font-weight: bold; line-height: 1;
}
.ui-quicklaunch__button img, .ui-quicklaunch__button svg, .ui-tray-icon svg, .ui-tray-icon img {
  display: block; flex: none;
  /* !important: the base stylesheet sizes every svg inside a button */
  width: 16px !important; height: 16px !important; min-width: 0; max-width: none;
  image-rendering: pixelated; pointer-events: none;
}
.ui-tray-icon { width: 18px; height: 18px; }
#tray > .ui-tray-icon[hidden] { display: none !important; }

.ui-pager { display: flex; align-items: center; gap: 1px; margin-inline: 2px; }
.ui-pager__button {
  position: relative;
  width: 18px; height: 22px; min-width: 0; padding: 0;
  font-size: 11px; line-height: 1;
}
.ui-pager__button--used::after {
  content: ""; position: absolute; left: 50%; bottom: 2px;
  width: 4px; height: 2px; translate: -50% 0; background: currentColor;
}
body[data-vdesk="1"] :is(ui-dialog, .ui-dock__button)[data-vdesk]:not([data-vdesk="1"]),
body[data-vdesk="2"] :is(ui-dialog, .ui-dock__button)[data-vdesk]:not([data-vdesk="2"]),
body[data-vdesk="3"] :is(ui-dialog, .ui-dock__button)[data-vdesk]:not([data-vdesk="3"]),
body[data-vdesk="4"] :is(ui-dialog, .ui-dock__button)[data-vdesk]:not([data-vdesk="4"]) { display: none !important; }

#clock { cursor: default; }
.ui-calendar {
  position: fixed; z-index: 2147483000;
  display: flex; flex-direction: column; gap: 4px;
  padding: 6px; width: max-content; min-width: 196px; max-width: calc(100vw - 8px);
}
.ui-calendar__header { display: flex; align-items: center; gap: 2px; }
.ui-calendar__header button { min-width: 22px; padding: 0 4px; }
.ui-calendar__title { flex: 1; font-weight: bold; text-align: center; }
.ui-calendar__grid { display: grid; grid-template-columns: repeat(7, minmax(2.4em, 1fr)); text-align: center; background: Field; color: FieldText; padding: 2px; }
.ui-calendar__weekday { font-weight: bold; border-bottom: 1px solid currentColor; }
.ui-calendar__day { padding: 1px 0; min-height: 1.4em; }
.ui-calendar__day--today { background: Highlight; color: HighlightText; }
.ui-calendar__footer { font-style: italic; opacity: 0.8; max-width: 0; min-width: 100%; }

.ui-balloon {
  position: fixed; right: 8px; bottom: 40px; z-index: 2147483000;
  display: flex; flex-direction: column; gap: 4px;
  max-width: 280px; padding: 8px 10px;
  color: #000; background: #ffffe1;
  border: 1px solid #000; border-radius: 6px;
  box-shadow: 2px 2px 0 rgb(0 0 0 / 0.35);
}
.ui-balloon::after {
  content: ""; position: absolute; right: 18px; bottom: -8px;
  width: 14px; height: 14px; rotate: 45deg;
  background: #ffffe1; border: solid #000; border-width: 0 1px 1px 0;
}
.ui-balloon__header { display: flex; align-items: center; gap: 6px; }
.ui-balloon__header strong { flex: 1; }
.ui-balloon__glyph {
  display: grid; place-items: center; flex: none;
  width: 16px; height: 16px; border-radius: 50%;
  color: #fff; background: #00f; font: bold 11px/1 serif;
}
.ui-balloon__close { min-width: 0; padding: 0 4px; color: inherit; line-height: 1; }
.ui-balloon__text { margin: 0; white-space: pre-line; }
.ui-balloon__text--link { cursor: pointer; }
.ui-balloon__buttons { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; }
.ui-balloon__buttons button { position: relative; z-index: 1; transition: translate 120ms; }

.ui-taskman__pane { overflow: auto; height: 120px; background: Field; color: FieldText; }
.ui-taskman__pane--processes { height: 104px; }
.ui-taskman__pane table, .ui-cleanup__list table { display: table; width: 100%; min-width: 100%; border-collapse: collapse; }
.ui-taskman__pane :is(th, td):last-child { text-align: right; }

.ui-taskman__pane th, .ui-cleanup__list th { position: sticky; top: 0; text-align: left; padding: 1px 4px; background: ButtonFace; color: ButtonText; }
.ui-taskman__pane td, .ui-cleanup__list td { padding: 1px 4px; white-space: nowrap; }
.ui-taskman__pane tr[aria-selected="true"] { background: Highlight; color: HighlightText; }
.ui-taskman__empty { font-style: italic; opacity: 0.7; }
.ui-taskman__status { font-size: 0.9em; white-space: pre-wrap; }
.ui-cleanup__list { overflow: auto; max-height: 180px; background: Field; color: FieldText; }

.ui-fullscreen {
  position: fixed; inset: 0; z-index: 2147483600;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
  margin: 0; text-align: center; outline: none; cursor: default;
}
.ui-fullscreen p { margin: 0; }
.ui-fullscreen--safe { background: #000; color: #ff8a00; font: bold clamp(18px, 3.4vw, 34px)/1.3 sans-serif; }
.ui-fullscreen__hint { font-size: 0.5em; font-weight: normal; opacity: 0.6; }
.ui-fullscreen--update { background: #008080; color: #fff; font: clamp(15px, 2.2vw, 22px)/1.4 sans-serif; }
.ui-update-spinner {
  width: 36px; height: 36px; margin-bottom: 8px;
  border: 4px dotted currentColor; border-radius: 50%;
  animation: ui-update-spin 1.6s steps(12) infinite;
}
@keyframes ui-update-spin { to { rotate: 360deg; } }
@media (prefers-reduced-motion: reduce) { .ui-update-spinner { animation: none; } }

.ui-activation-watermark {
  position: fixed; right: 16px; bottom: 48px; z-index: 2147482000;
  pointer-events: none; user-select: none;
  color: rgb(255 255 255 / 0.55); text-shadow: 0 0 2px rgb(0 0 0 / 0.5);
  font: 13px/1.3 sans-serif; text-align: left;
}
.ui-activation-watermark div:first-child { font-size: 17px; }

.ui-trail { position: absolute; top: 0; left: 0; pointer-events: none; overflow: hidden; }
.ui-trail--image { background-repeat: no-repeat; background-size: 100% 100%; }
.ui-trail--outline { display: flex; flex-direction: column; }
.ui-trail__title { margin: 2px; padding: 2px 4px; background: Highlight; color: HighlightText; font-weight: bold; }

html.ui-no-mouse, html.ui-no-mouse * { cursor: none !important; }

.ui-tray-blink { animation: ui-tray-blink 1.1s steps(2) infinite; }
.ui-tray-blink--late { animation-delay: 0.4s; }
@keyframes ui-tray-blink { 50% { opacity: 0.2; } }
@media (prefers-reduced-motion: reduce) { .ui-tray-blink { animation: none; } }

/* Core Desktop Phase 2. Theme colors and native control styling are inherited. */
ui-dialog[window-shade] { box-sizing:border-box; inline-size:var(--w93-shade-width)!important; block-size:fit-content!important; min-block-size:0!important; max-block-size:none!important; }
ui-dialog[window-shade] > .ui-dialog__clip > :not(.ui-dialog__header), ui-dialog[window-shade] .resizable-handle { display:none!important; }
ui-dialog[window-shade] > .ui-dialog__clip { flex:1 1 auto; }
ui-dialog[always-on-top] > .ui-dialog__clip > .ui-dialog__header .ui-dialog__title__text::before { content:'▴ '; }
ui-workspace[data-w93-peek] > ui-dialog:not([aria-modal="true"]) { opacity:.10!important; }
.w93-taskview-button { flex:none; white-space:nowrap; }
#taskbar:is([data-w93-edge=left],[data-w93-edge=right]) .w93-taskview-button { white-space:normal; max-width:100%; }
.w93-taskview[open] { position:fixed; inset:0; margin:auto; translate:none; width:min(1000px,94vw); height:min(780px,90vh); max-width:94vw; max-height:90vh; box-sizing:border-box; display:flex; flex-direction:column; gap:8px; padding:12px; background:var(--panel-bg); color:var(--panel-fg); overflow:auto; }
.w93-taskview::backdrop { background:rgb(0 0 0 / .36); }
.w93-taskview-bar,.w93-taskview-heading,.w93-taskview-move { display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap; }
.w93-taskview-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr)); gap:10px; align-items:start; }
.w93-taskview-desktop { border:1px solid var(--main-bdc,currentColor); padding:8px; background:var(--document-bg,var(--panel-bg)); color:var(--document-fg,var(--panel-fg)); min-width:0; }
.w93-taskview-current { outline:2px solid var(--main-accent-bg,Highlight); outline-offset:-2px; }
.w93-taskview-cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(145px,100%),1fr)); gap:6px; margin-top:8px; }
.w93-taskview-card { display:flex; flex-direction:column; gap:4px; min-width:0; border:1px solid var(--main-bdc,currentColor); padding:4px; background:var(--panel-bg); color:var(--panel-fg); }
.w93-taskview-open { display:flex; flex-direction:column; gap:4px; align-items:center; width:100%; min-width:0; height:auto; max-height:none; padding:4px; white-space:normal; }
.w93-taskview-open img { width:100%; height:90px; object-fit:contain; }
.w93-taskview-fallback { display:grid; place-items:center; min-height:66px; font-size:.85em; text-align:center; }
.w93-taskview-title { max-width:100%; overflow-wrap:anywhere; }
.w93-taskview-move select { min-width:0; max-width:100%; }
.w93-taskview-empty { margin:8px; }
.w93-snap-picker { position:fixed; z-index:2147483000; width:min(280px,90vw); max-height:80vh; overflow:auto; display:flex; flex-direction:column; gap:6px; padding:8px; background:var(--panel-bg); color:var(--panel-fg); }
.w93-snap-picker-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; }
.w93-snap-picker-grid button { white-space:normal; min-width:0; height:auto; max-height:none; padding:4px; }
`
