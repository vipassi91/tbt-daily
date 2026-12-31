/* Tiles by Tiles: the shared header, menu and footer of the public pages (home, events, leaderboard, all players, a player's page, quiz).
   One file for every page: a change to the menu, the search or the footer is made here once.
   A page draws the header with TBTNAV.header(active, { logo, name, players }) and starts it with TBTNAV.boot({...}). */
// the styles of the header, the menu, the search and the footer, added to the page once
(function () { try { if (document.getElementById('tbt-nav-css')) return; var st = document.createElement('style'); st.id = 'tbt-nav-css'; st.textContent = "/* shared header: the brand name, the search, the menu (and Admin) on every public page */\n.tn-hd{position:relative}\n.tn-hd .tn-row{flex-wrap:nowrap}\n.tn-hd .brandmark{flex:0 1 auto;min-width:0}\n.tn-gap{flex:1;min-width:0}\n.tn-search{display:none;position:static;min-width:0}\n.tn-field{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 8px 0 16px;border:1px solid var(--line);background:var(--field);border-radius:16px;color:var(--muted)}\n.tn-field:focus-within{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 35%,transparent)}\n.tn-field svg{flex:none;width:20px;height:20px}\n.tn-field input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;font-size:16px;outline:none;padding:11px 0;-webkit-appearance:none;appearance:none}\n.tn-field input::placeholder{color:var(--muted)}\n.tn-field input::-webkit-search-cancel-button{display:none}\n.tn-x{width:40px;height:40px;border-radius:50%;border:0;background:transparent;color:var(--muted);font-size:20px;cursor:pointer}\n.tn-x[hidden]{display:none}\n.tn-sbtn,.tn-mbtn{display:inline-flex;width:44px;height:44px;border-radius:14px;border:1px solid var(--line);background:transparent;color:var(--text);cursor:pointer;align-items:center;justify-content:center;flex:none;padding:0}\n.tn-sbtn svg,.tn-mbtn svg{width:18px;height:18px}\n.tn-sbtn:focus-visible,.tn-mbtn:focus-visible,.tn-x:focus-visible{outline:2px solid var(--focus);outline-offset:2px}\n/* the results of a search */\n.tn-res{margin-top:8px;background:var(--surface);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.2)}\n.tn-res[hidden]{display:none}\n.tn-hd .tn-res{position:absolute;left:12px;right:12px;top:62px;z-index:40;margin:0}\n.tn-item{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:8px 16px;border-top:1px solid var(--line);background:transparent;color:var(--text);text-align:left;font:inherit;text-decoration:none;cursor:pointer;box-sizing:border-box}\n.tn-item:first-child{border-top:0}.tn-item:hover,.tn-item:focus-visible{background:var(--field)}\n.tn-item:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}\n.tn-item>span:first-child{flex:1;min-width:0}.tn-item b{display:block;font-size:15px;overflow-wrap:anywhere}.tn-item small{display:block;color:var(--muted);font-size:13px;margin-top:2px}\n.tn-tag{flex:none;font-size:12px;font-weight:700;padding:4px 9px;border-radius:999px;background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent);white-space:nowrap}\n.tn-go{flex:none;width:18px;height:18px;color:var(--muted)}\n.tn-note{padding:10px 16px 12px;font-size:13px;color:var(--muted);border-top:1px solid var(--line)}\n.tn-none{padding:16px}.tn-none b{display:block;font-size:16px;margin-bottom:4px}.tn-none p{margin:0 0 10px;color:var(--muted);font-size:14px;line-height:1.45}\n.tn-sug{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:16px;border:1px solid var(--accent);background:transparent;color:var(--accent);font:500 14px var(--sans);text-decoration:none;cursor:pointer}\n.tn-also{margin:12px 0 0;background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}\n.tn-also h3{margin:0;padding:12px 16px 8px;font-size:13px;font-weight:700;color:var(--muted);letter-spacing:.02em}\n/* the menu */\n.tn-panel{position:absolute;left:0;right:0;top:100%;z-index:45;background:var(--surface);border-bottom:1px solid var(--line);box-shadow:0 18px 30px rgba(0,0,0,.28);padding:6px 12px 14px}\n.tn-panel[hidden]{display:none}\n.tn-panel a{display:flex;align-items:center;gap:14px;min-height:50px;padding:0 10px;border-radius:12px;color:var(--text);font:500 15px var(--sans);text-decoration:none}\n.tn-panel a svg{width:22px;height:22px;color:var(--muted);flex:none}.tn-panel a .tn-go{margin-left:auto;width:18px;height:18px}\n.tn-panel a:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}\n.tn-panel a[aria-current=\"page\"]{background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}.tn-panel a[aria-current=\"page\"] svg{color:var(--accent)}\n.tn-panel a b{color:var(--accent)}\n.tn-adm{margin-top:12px;padding-top:6px;border-top:1px solid var(--line)}\n.tn-adm h4{margin:12px 12px 4px;font:500 12px/16px var(--sans);letter-spacing:0;text-transform:none;color:var(--muted)}\n.tn-adm a{min-height:44px;font-weight:500;color:var(--muted);font-size:14px}.tn-adm a svg{opacity:.8}\n.tn-dim{position:fixed;inset:0;z-index:44;background:rgba(0,0,0,.42)}.tn-dim[hidden]{display:none}\n/* This is me, on a player's page: one small line under the title, never squeezed into the title column */\n.tn-this-row{margin:-2px 0 12px}\n.tn-this{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 14px;border-radius:999px;border:1.5px solid var(--accent);background:transparent;color:var(--accent);font:700 13.5px var(--sans);white-space:nowrap;cursor:pointer}\n.tn-this svg{width:16px;height:16px;flex:none}\n.tn-this[aria-pressed=\"true\"]{background:var(--accent);color:var(--onaccent)}\n.tn-this:focus-visible{outline:2px solid var(--focus);outline-offset:2px}\n.tn-saved{font-size:12px;line-height:1.4;color:var(--muted);margin:6px 0 0}\n/* phones: the name stays, a search icon opens the search over the header */\n@media (max-width:719px){\n  .tn-hd .brandname{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.15;overflow-wrap:anywhere}\n  .tn-hd.searching .brandmark,.tn-hd.searching .tn-sbtn,.tn-hd.searching .tn-mbtn,.tn-hd.searching .tn-gap{display:none}\n  .tn-hd.searching .tn-search{display:block;flex:1}\n}\n/* from 720px the search is a field in the header all the time, and the menu opens as a small card under the button */\n@media (min-width:720px){\n  .tn-gap{display:none}.tn-sbtn{display:none}\n  .tn-search{display:block;flex:1;max-width:520px;margin-left:auto}\n  .tn-hd .tn-res{left:auto;right:calc(max(0px,(100% - 1120px) / 2) + 76px);width:min(480px,calc(100% - 40px));top:62px}\n  .tn-panel{left:auto;right:max(12px,calc((100% - 1120px) / 2 + 20px));top:calc(100% + 4px);width:320px;border:1px solid var(--line);border-radius:16px;box-shadow:0 16px 40px rgba(0,0,0,.28)}\n  .tn-dim{background:rgba(0,0,0,.18)}\n}\n/* v101: the header stays at hand (hides while scrolling down, comes back on the way up), links in the header on wide screens, and the footer */\n.tn-hd,#hdr{position:sticky;top:0;z-index:46}\n#hdr .tn-hd{position:relative}\n@media (prefers-reduced-motion:no-preference){.tn-hd,#hdr{transition:transform .25s cubic-bezier(.22,1,.36,1)}.n-side,.e-sticky{transition:top .25s cubic-bezier(.22,1,.36,1)}}\nhtml.tn-hide .tn-hd,html.tn-hide #hdr{transform:translateY(-100%)}\nhtml.tn-hide #hdr .tn-hd{transform:none}\n.n-side{top:calc(var(--tn-off,0px) + 16px)}.e-sticky{top:calc(var(--tn-off,0px) + 12px)}\n.tn-dnav{display:none}\n@media (min-width:960px){\n  .tn-dnav{display:flex;gap:2px;margin-left:20px;flex:none}\n  .tn-dnav a{display:inline-flex;align-items:center;min-height:40px;padding:0 13px;border-radius:999px;color:var(--text);text-decoration:none;font:500 15px var(--sans);white-space:nowrap}\n  .tn-dnav a:hover{background:var(--field)}\n  .tn-dnav a[aria-current=\"page\"]{background:color-mix(in srgb,var(--accent) 13%,transparent);color:var(--accent)}\n  .tn-dnav a:focus-visible{outline:2px solid var(--focus);outline-offset:2px}\n  .tn-search{max-width:300px}\n}\n.tbt-ft{background:#0F2A20;color:#FAF7F2;margin-top:56px;padding:44px 0 28px;font-family:var(--sans)}\n.tbt-ft .w{max-width:1120px;margin:0 auto;padding:0 20px}\n.tbt-ft .g{display:grid;grid-template-columns:1fr;gap:28px}\n.tbt-ft .two{display:grid;grid-template-columns:1fr 1fr;gap:24px}\n@media (min-width:760px){.tbt-ft .g{grid-template-columns:1.4fr 1fr 1fr 1.1fr;gap:32px}.tbt-ft .two{display:contents}}\n.tbt-ft .bm{display:inline-flex;align-items:center;gap:10px;font:900 15px var(--display);letter-spacing:.07em;text-transform:uppercase;color:#FAF7F2;text-decoration:none}\n.tbt-ft .bm img{width:26px;height:auto}\n.tbt-ft .tg{margin:12px 0 0;color:#9DB8A9;font-size:15px;line-height:1.5;max-width:32ch}\n.tbt-ft .so{display:flex;gap:10px;margin-top:18px}\n.tbt-ft .so a{width:44px;height:44px;border-radius:50%;border:1px solid #2E5444;display:flex;align-items:center;justify-content:center;color:#FAF7F2}\n.tbt-ft .so a:hover{border-color:#8FD0AE;color:#8FD0AE}.tbt-ft .so svg{width:19px;height:19px}\n.tbt-ft h2{font:700 12px var(--sans);letter-spacing:.16em;text-transform:uppercase;color:#E0C171;margin:0 0 10px}\n.tbt-ft ul{list-style:none;margin:0;padding:0}\n.tbt-ft li a{display:inline-flex;align-items:center;min-height:40px;color:#FAF7F2;text-decoration:none;font-size:15px}\n.tbt-ft li a:hover{color:#8FD0AE}\n.tbt-ft p.lo{margin:8px 0 6px;color:#9DB8A9;font-size:14px;line-height:1.5}\n.tbt-ft a:focus-visible{outline:2px solid #8FD0AE;outline-offset:2px;border-radius:6px}\n.tbt-ft .bt{margin-top:32px;padding-top:16px;border-top:1px solid #26493B;display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;color:#9DB8A9;font-size:13px}\n.tbt-ft .bt .r{display:flex;align-items:center;gap:6px 16px;flex-wrap:wrap}\n.tbt-ft .bt a{color:#9DB8A9;text-decoration:none;min-height:36px;display:inline-flex;align-items:center}.tbt-ft .bt a:hover{color:#FAF7F2}\n.tbt-ft .tn-lang{border:0;margin:0;padding:0;gap:10px}.tbt-ft .tn-lang-l{display:none}\n.tbt-ft .tn-lang-b{border-color:#2E5444}.tbt-ft .tn-lang-b button{color:#FAF7F2;min-width:44px;min-height:34px}\n.tbt-ft .tn-lang-b button[aria-pressed=\"true\"]{background:#8FD0AE;color:#0F2A20}\n@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) .tbt-ft{background:#091A13;border-top:1px solid #26493B}}\n"; document.head.appendChild(st); } catch (e) { } })();
window.TBTNAV = (function () {
  var ME_KEY = 'tbt-me', MODES = { 'default': 'Default', casual: 'Casual', tournament: 'Tournament', custom: 'Custom', mcr4: 'MCR-4', mcr8: 'MCR-8', mcrc: 'MCR-Custom', hkc: 'HK Half Spicy', hkf: 'HK Full Spicy' }; if(window.TBT_MODES&&TBT_MODES.modes)TBT_MODES.modes.forEach(function(m){MODES[m.id]=m.short||m.name;});
  var ST = { q: '', hide: false, idx: null, status: 'idle', cbs: [], searching: false }, CFG = { inView: null, onMe: null, rerender: null }, BOUND = false, LAST = { active: 'lb', o: {} };
  var P = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    search: '<svg data-i="search" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z"/></svg>',
    home: '<svg data-i="home" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M222.14,105.85l-80-80a20,20,0,0,0-28.28,0l-80,80A19.86,19.86,0,0,0,28,120v96a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V164h24v52a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V120A19.86,19.86,0,0,0,222.14,105.85ZM204,204H164V152a12,12,0,0,0-12-12H104a12,12,0,0,0-12,12v52H52V121.65l76-76,76,76Z"/></svg>',
    ticket: '<svg data-i="ticket" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232,108a12,12,0,0,0,12-12V64a20,20,0,0,0-20-20H32A20,20,0,0,0,12,64V96a12,12,0,0,0,12,12,20,20,0,0,1,0,40,12,12,0,0,0-12,12v32a20,20,0,0,0,20,20H224a20,20,0,0,0,20-20V160a12,12,0,0,0-12-12,20,20,0,0,1,0-40ZM36,170.34a44,44,0,0,0,0-84.68V68H88V188H36Zm184,0V188H112V68H220V85.66a44,44,0,0,0,0,84.68Z"/></svg>',
    menu: '<svg data-i="menu" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128ZM40,76H216a12,12,0,0,0,0-24H40a12,12,0,0,0,0,24ZM216,180H40a12,12,0,0,0,0,24H216a12,12,0,0,0,0-24Z"/></svg>',
    close: '<svg data-i="close" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/></svg>',
    board: '<svg data-i="board" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M224,196h-4V40a12,12,0,0,0-12-12H152a12,12,0,0,0-12,12V76H96A12,12,0,0,0,84,88v36H48a12,12,0,0,0-12,12v60H32a12,12,0,0,0,0,24H224a12,12,0,0,0,0-24ZM164,52h32V196H164Zm-56,48h32v96H108ZM60,148H84v48H60Z"/></svg>',
    people: '<svg data-i="people" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M125.18,156.94a64,64,0,1,0-82.36,0,100.23,100.23,0,0,0-39.49,32,12,12,0,0,0,19.35,14.2,76,76,0,0,1,122.64,0,12,12,0,0,0,19.36-14.2A100.33,100.33,0,0,0,125.18,156.94ZM44,108a40,40,0,1,1,40,40A40,40,0,0,1,44,108Zm206.1,97.67a12,12,0,0,1-16.78-2.57A76.31,76.31,0,0,0,172,172a12,12,0,0,1,0-24,40,40,0,1,0-10.3-78.67,12,12,0,1,1-6.16-23.19,64,64,0,0,1,57.64,110.8,100.23,100.23,0,0,1,39.49,32A12,12,0,0,1,250.1,205.67Z"/></svg>',
    code: '<svg data-i="code" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M144.49,136.49l-40,40a12,12,0,0,1-17-17L107,140H24a12,12,0,0,1,0-24h83L87.51,96.49a12,12,0,0,1,17-17l40,40A12,12,0,0,1,144.49,136.49ZM200,28H136a12,12,0,0,0,0,24h52V204H136a12,12,0,0,0,0,24h64a12,12,0,0,0,12-12V40A12,12,0,0,0,200,28Z"/></svg>',
    me: '<svg data-i="me" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M234.38,210a123.36,123.36,0,0,0-60.78-53.23,76,76,0,1,0-91.2,0A123.36,123.36,0,0,0,21.62,210a12,12,0,1,0,20.77,12c18.12-31.32,50.12-50,85.61-50s67.49,18.69,85.61,50a12,12,0,0,0,20.77-12ZM76,96a52,52,0,1,1,52,52A52.06,52.06,0,0,1,76,96Z"/></svg>',
    cal: '<svg data-i="cal" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208,28H188V24a12,12,0,0,0-24,0v4H92V24a12,12,0,0,0-24,0v4H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28ZM68,52a12,12,0,0,0,24,0h72a12,12,0,0,0,24,0h16V76H52V52ZM52,204V100H204V204Z"/></svg>',
    shield: '<svg data-i="shield" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208,36H48A20,20,0,0,0,28,56v56c0,54.29,26.32,87.22,48.4,105.29,23.71,19.39,47.44,26,48.44,26.29a12.1,12.1,0,0,0,6.32,0c1-.28,24.73-6.9,48.44-26.29,22.08-18.07,48.4-51,48.4-105.29V56A20,20,0,0,0,208,36Zm-4,76c0,35.71-13.09,64.69-38.91,86.15A126.28,126.28,0,0,1,128,219.38a126.14,126.14,0,0,1-37.09-21.23C65.09,176.69,52,147.71,52,112V60H204Z"/></svg>',
    down: '<svg data-i="down" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z"/></svg>',
    go: '<svg class="tn-go" data-i="go" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z"/></svg>',
    quiz: '<svg data-i="quiz" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,36H40A20,20,0,0,0,20,56V216a12,12,0,0,0,17.37,10.73L64,213.42l26.63,13.31a12,12,0,0,0,10.74,0L128,213.42l26.63,13.31a12,12,0,0,0,10.74,0L192,213.42l26.63,13.31A12,12,0,0,0,236,216V56A20,20,0,0,0,216,36Zm-4,160.58-14.63-7.31a12,12,0,0,0-10.74,0L160,202.58l-26.63-13.31a12,12,0,0,0-10.74,0L96,202.58,69.37,189.27a12,12,0,0,0-10.74,0L44,196.58V60H212ZM62.63,170.73a12,12,0,0,0,16.1-5.36L81.42,160h37.16l2.69,5.37a12,12,0,1,0,21.46-10.74l-32-64a12,12,0,0,0-21.46,0l-32,64A12,12,0,0,0,62.63,170.73ZM106.58,136H93.42L100,122.83ZM144,128a12,12,0,0,1,12-12h4v-4a12,12,0,0,1,24,0v4h4a12,12,0,0,1,0,24h-4v4a12,12,0,0,1-24,0v-4h-4A12,12,0,0,1,144,128Z"/></svg>',
    signup: '<svg data-i="signup" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M256,136a12,12,0,0,1-12,12h-8v8a12,12,0,0,1-24,0v-8h-8a12,12,0,0,1,0-24h8v-8a12,12,0,0,1,24,0v8h8A12,12,0,0,1,256,136Zm-54.81,56.28a12,12,0,1,1-18.38,15.44C169.12,191.42,145,172,108,172c-28.89,0-55.46,12.68-74.81,35.72a12,12,0,0,1-18.38-15.44A124.08,124.08,0,0,1,63.5,156.53a72,72,0,1,1,89,0A124,124,0,0,1,201.19,192.28ZM108,148a48,48,0,1,0-48-48A48.05,48.05,0,0,0,108,148Z"/></svg>',
    check: '<svg width="18" height="18" data-i="check" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/></svg>'
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fold(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }
  function slug(n) { return String(n).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'player'; }
  function href(p) { return '/players/' + encodeURIComponent(p.id) + '/' + slug(p.name); }
  function dateText(d) { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }
  // who this device says it is (kept on the device only)
  function me() {
    try { var v = JSON.parse(localStorage.getItem(ME_KEY) || 'null'); return v && typeof v.id === 'string' && typeof v.name === 'string' && /^[A-Za-z0-9_-]{4,80}$/.test(v.id) ? { id: v.id, name: String(v.name).slice(0, 40) } : null; } catch (e) { return null; }
  }
  function canStore() { try { localStorage.setItem('tbt-t', '1'); localStorage.removeItem('tbt-t'); return true; } catch (e) { return false; } }
  function setMe(id, name) { try { localStorage.setItem(ME_KEY, JSON.stringify({ id: id, name: name })); return true; } catch (e) { return false; } }
  function clearMe() { try { localStorage.removeItem(ME_KEY); } catch (e) { } }
  // ---- the navigation: the menu on phones and tablets, the tabs from 1280px
  var ICF = {'home': '<svg data-i="home" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z"/></svg>', 'ticket': '<svg data-i="ticket" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232,104a8,8,0,0,0,8-8V64a16,16,0,0,0-16-16H32A16,16,0,0,0,16,64V96a8,8,0,0,0,8,8,24,24,0,0,1,0,48,8,8,0,0,0-8,8v32a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V160a8,8,0,0,0-8-8,24,24,0,0,1,0-48ZM32,167.2a40,40,0,0,0,0-78.4V64H88V192H32Z"/></svg>', 'board': '<svg data-i="board" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16h8V136a8,8,0,0,1,8-8H72a8,8,0,0,1,8,8v64H96V88a8,8,0,0,1,8-8h32a8,8,0,0,1,8,8V200h16V40a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h8A8,8,0,0,1,232,208Z"/></svg>', 'people': '<svg data-i="people" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M164.47,195.63a8,8,0,0,1-6.7,12.37H10.23a8,8,0,0,1-6.7-12.37,95.83,95.83,0,0,1,47.22-37.71,60,60,0,1,1,66.5,0A95.83,95.83,0,0,1,164.47,195.63Zm87.91-.15a95.87,95.87,0,0,0-47.13-37.56A60,60,0,0,0,144.7,54.59a4,4,0,0,0-1.33,6A75.83,75.83,0,0,1,147,150.53a4,4,0,0,0,1.07,5.53,112.32,112.32,0,0,1,29.85,30.83,23.92,23.92,0,0,1,3.65,16.47,4,4,0,0,0,3.95,4.64h60.3a8,8,0,0,0,7.73-5.93A8.22,8.22,0,0,0,252.38,195.48Z"/></svg>', 'code': '<svg data-i="code" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M141.66,133.66l-40,40A8,8,0,0,1,88,168V136H24a8,8,0,0,1,0-16H88V88a8,8,0,0,1,13.66-5.66l40,40A8,8,0,0,1,141.66,133.66ZM200,32H136a8,8,0,0,0,0,16h56V208H136a8,8,0,0,0,0,16h64a8,8,0,0,0,8-8V40A8,8,0,0,0,200,32Z"/></svg>', 'me': '<svg data-i="me" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M230.93,220a8,8,0,0,1-6.93,4H32a8,8,0,0,1-6.92-12c15.23-26.33,38.7-45.21,66.09-54.16a72,72,0,1,1,73.66,0c27.39,8.95,50.86,27.83,66.09,54.16A8,8,0,0,1,230.93,220Z"/></svg>', 'cal': '<svg data-i="cal" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,48H48V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24Z"/></svg>', 'quiz': '<svg data-i="quiz" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M96,113.89,107.06,136H84.94ZM232,56V216a8,8,0,0,1-11.58,7.16L192,208.94l-28.42,14.22a8,8,0,0,1-7.16,0L128,208.94,99.58,223.16a8,8,0,0,1-7.16,0L64,208.94,35.58,223.16A8,8,0,0,1,24,216V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM135.16,156.42l-32-64a8,8,0,0,0-14.32,0l-32,64a8,8,0,0,0,14.32,7.16L76.94,152h38.12l5.78,11.58a8,8,0,1,0,14.32-7.16ZM208,128a8,8,0,0,0-8-8H184V104a8,8,0,0,0-16,0v16H152a8,8,0,0,0,0,16h16v16a8,8,0,0,0,16,0V136h16A8,8,0,0,0,208,128Z"/></svg>'};   // Phosphor fill: the icon of the page you are on
  function icOn(s, on) { var m = on && /data-i="(\w+)"/.exec(s); return m && ICF[m[1]] || s; }
  function links(o) { return [['hm', 'Home', '/', IC.home], ['ev', 'Events', '/events', IC.ticket], ['lb', 'Leaderboard', '/leaderboard', IC.board], ['pl', 'Players', (o && o.players) || '/players', IC.people], ['tc', 'Table code', '/masuk.html', IC.code], ['tq', 'Tile Quiz', '/quiz', IC.quiz]].concat(ST.su ? [['su', 'Sign up', '/daftar.html', IC.signup]] : []); }
  var ADMIN = [['Events', '/admin-events', IC.ticket], ['Sessions', '/admin-daily.html', IC.cal], ['Players', '/admin-pemain.html', IC.people], ['Host desk', '/host.html', IC.code]];
  function panel(active, o) {
    var m = me(), h = links(o).map(function (i) { return '<a href="' + esc(i[2]) + '"' + (i[0] === active ? ' aria-current="page"' : '') + '>' + icOn(i[3], i[0] === active) + '<span>' + i[1] + '</span>' + IC.go + '</a>'; }).join('');
    if (m) h += '<a href="' + esc(href(m)) + '"' + (active === 'me' ? ' aria-current="page"' : '') + '>' + icOn(IC.me, active === 'me') + '<span>My page \u00b7 <b>' + esc(m.name) + '</b></span>' + IC.go + '</a>';
    // the admin and host links only for someone signed in as admin or host on this browser
    var ck = document.cookie || '', isA = /(?:^|; )tbt_admin_on=1/.test(ck), isH = /(?:^|; )tbt_host_on=1/.test(ck);
    var adm = ADMIN.filter(function (i) { return isA || (isH && (i[1] === '/host.html' || i[1] === '/admin-events')); });
    return h + (adm.length ? '<div class="tn-adm"><h4>Admin and hosts</h4>' + adm.map(function (i) { return '<a href="' + esc(i[1]) + '">' + i[2] + '<span>' + i[0] + '</span>' + IC.go + '</a>'; }).join('') + '</div>' : '');
  }
  // o: { logo, name, players }  (the page gives its own logo and brand name)
  function header(active, o) {
    o = o || {}; LAST = { active: active, o: o };
    var show = !!fold(ST.q) && !ST.hide && (ST.searching || window.innerWidth >= 720);
    var mark = '<a class="brandmark" href="/" aria-label="' + esc(o.name || '') + ' home"><img src="' + (o.logo || '') + '" alt="" width="23" height="28"><span class="brandname">' + esc(o.name || '') + '</span></a>';
    var dnav = '<nav class="tn-dnav" aria-label="Main">' + links(o).filter(function (i) { return /^(ev|lb|pl|tq)$/.test(i[0]); }).map(function (i) { return '<a href="' + esc(i[2]) + '"' + (i[0] === active ? ' aria-current="page"' : '') + '>' + i[1] + '</a>'; }).join('') + '</nav>';
    return '<header class="brandbar tn-hd' + (ST.searching ? ' searching' : '') + '" id="tnHd"><div class="brandin tn-row">' + mark + dnav + '<span class="tn-gap"></span>'
      + '<div class="tn-search"><label class="tn-field">' + IC.search + '<input id="tnQ" type="search" aria-label="Find your name" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Find your name" value="' + esc(ST.q) + '"><button type="button" class="tn-x" id="tnX" data-tn="clear" aria-label="Clear search"' + (ST.q ? '' : ' hidden') + '>\u00d7</button></label><div class="tn-res" id="tnRes" role="region" aria-label="Search results" aria-live="polite"' + (show ? '' : ' hidden') + '>' + (show ? resultsHtml() : '') + '</div></div>'
      + '<button type="button" class="tn-sbtn" id="tnSbtn" data-tn="sopen" aria-label="Search players">' + IC.search + '</button>'
      + '<button type="button" class="tn-mbtn" id="tnMbtn" data-tn="menu" aria-label="Menu" aria-expanded="false" aria-controls="tnPanel">' + IC.menu + '</button></div>'
      + '<div class="tn-panel" id="tnPanel" hidden>' + panel(active, o) + '</div></header><div class="tn-dim" id="tnDim" data-tn="menuclose" hidden></div>';
  }
  function closeMenus() {
    var p = document.getElementById('tnPanel'), b = document.getElementById('tnMbtn'), d = document.getElementById('tnDim');
    if (p) p.hidden = true; if (d) d.hidden = true;
    if (b) { b.setAttribute('aria-expanded', 'false'); b.innerHTML = IC.menu; }
  }
  function menuOpen() { var p = document.getElementById('tnPanel'); return !!p && !p.hidden; }
  function openMenu() { var p = document.getElementById('tnPanel'), b = document.getElementById('tnMbtn'); if (!p) return; p.hidden = false; b.setAttribute('aria-expanded', 'true'); b.innerHTML = IC.close; document.getElementById('tnDim').hidden = false; var a = p.querySelector('a'); if (a) a.focus(); }
  // ---- the list of everyone with a public page, fetched the first time it is needed
  function load(cb) {
    if (cb) ST.cbs.push(cb);
    if (ST.status === 'ready' || ST.status === 'failed') { flush(); return; }
    if (ST.status === 'loading') return;
    ST.status = 'loading';
    try { fetch('/api/names').then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); }).then(function (d) { ST.idx = d.players || []; ST.status = 'ready'; flush(); }).catch(function () { ST.status = 'failed'; flush(); }); } catch (e) { ST.status = 'failed'; flush(); }
  }
  // real names: after a short pause in typing, ask the server who has this real name (3 letters or more); kept per search
  var rnT = null;
  function rnLook(q) {
    var k = fold(q); clearTimeout(rnT); ST.rn = ST.rn || {};
    if (k.length < 3 || ST.rn[k]) return;
    rnT = setTimeout(function () { try { fetch('/api/names?q=' + encodeURIComponent(k)).then(function (r) { return r.ok ? r.json() : { ids: [] }; }).then(function (d) { ST.rn[k] = d.ids || []; if (fold(ST.q) === k) refresh(); }).catch(function () { }); } catch (e) { } }, 250);
  }
  function flush() { var c = ST.cbs; ST.cbs = []; c.forEach(function (f) { try { f(); } catch (e) { } }); }
  function lev(a, b) { var d = [], i, j; for (i = 0; i <= a.length; i++) d[i] = [i]; for (j = 1; j <= b.length; j++) d[0][j] = j; for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  function modesText(ms) {
    if (!ms || !ms.length || (ms.length === 1 && ms[0] === 'default')) return '';
    var t = ms.slice(0, 3).map(function (m) { return MODES[m] || m; }).join(', ') + (ms.length > 3 ? ' +' + (ms.length - 3) : ''); return ms.length === 1 ? t + ' only' : t;
  }
  function meta(p) { if (!p.games) return 'No games yet'; var s = [p.games + ' game' + (p.games === 1 ? '' : 's')], m = modesText(p.modes); if (m) s.push(m); if (p.last) s.push('last played ' + dateText(p.last)); return s.join(' \u00b7 '); }
  function find(q) {
    var k = fold(q); if (!k || !ST.idx) return { hits: [], best: null };
    var hits = ST.idx.filter(function (p) { return fold(p.name).indexOf(k) >= 0; }).sort(function (a, b) { return (fold(a.name).indexOf(k) === 0 ? 0 : 1) - (fold(b.name).indexOf(k) === 0 ? 0 : 1); });
    var rn = ST.rn && ST.rn[k]; if (rn) rn.forEach(function (id) { if (hits.some(function (p) { return p.id === id; })) return; var p = ST.idx.filter(function (x) { return x.id === id; })[0]; if (p) hits.push(Object.assign({}, p, { rn: true })); });   // found by their real name (the server only says who)
    var best = null; if (!hits.length) { var bd = 99; ST.idx.forEach(function (p) { var d = lev(k, fold(p.name)); if (d < bd) { bd = d; best = p; } }); if (!best || bd > (k.length <= 4 ? 1 : 2)) best = null; }
    return { hits: hits, best: best };
  }
  function itemHtml(p, tagText) { return '<a class="tn-item" href="' + esc(href(p)) + '"><span><b>' + esc(p.name) + '</b><small>' + esc((p.rn ? 'Found by real name \u00b7 ' : '') + meta(p)) + '</small></span>' + (tagText ? '<span class="tn-tag">' + esc(tagText) + '</span>' : '') + IC.go + '</a>'; }
  function noneHtml(q, best) {
    return '<div class="tn-none"><b>No one named \u201c' + esc(q.trim()) + '\u201d.</b><p>' + (best ? 'Did you mean <b style="display:inline">' + esc(best.name) + '</b>?' : 'Check the spelling, or try just the first letters.') + ' You can be on the list and still not see yourself in the current view, so this searches everyone.</p>' + (best ? '<a class="tn-sug" href="' + esc(href(best)) + '">Open ' + esc(best.name) + '</a>' : '') + '</div><div class="tn-note">Players appear here after their first game. Not signed up yet? Ask your host for the sign-up link.</div>';
  }
  function resultsHtml() {
    var q = ST.q;
    if (ST.status === 'loading' || ST.status === 'idle') return '<div class="tn-note" style="border-top:0">Loading players\u2026</div>';
    if (ST.status === 'failed') return '<div class="tn-none"><b>Can\u2019t load the player list.</b><p>Check your connection and try again.</p><button type="button" class="tn-sug" data-tn="retry">Try again</button></div>';
    if (!ST.idx.length) return '<div class="tn-none"><b>No registered players yet.</b><p>Players appear here once the host has registered them.</p></div>';
    var f = find(q); if (!f.hits.length) return noneHtml(q, f.best);
    var vis = CFG.inView, tagFor = function (p) { return vis && !vis(p.id) ? 'Not in this view' : ''; };
    return f.hits.slice(0, 6).map(function (p) { return itemHtml(p, tagFor(p)); }).join('') + '<div class="tn-note">Searching everyone, all time and all modes.</div>';
  }
  function refresh() {
    var box = document.getElementById('tnRes'), x = document.getElementById('tnX'); if (!box) return;
    if (x) x.hidden = !ST.q;
    if (!fold(ST.q) || ST.hide) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = resultsHtml(); box.hidden = false;
  }
  // the All players page: people who match its search but are not in its current list
  function others(q, shown) {
    var k = fold(q); if (!k) return ''; if (ST.status !== 'ready') return '';
    var f = find(q), more = f.hits.filter(function (p) { return !shown[p.id]; }), listed = Object.keys(shown).length;
    if (more.length) return '<div class="tn-also"><h3>Also found, but not in this view</h3>' + more.slice(0, 6).map(function (p) { return itemHtml(p, ''); }).join('') + '<div class="tn-note">Their page opens with the right period and mode.</div></div>';
    if (!listed) return '<div class="tn-also">' + noneHtml(q, f.best) + '</div>';
    return '';
  }
  function thisIsMe(p) {
    if (!canStore()) return '';
    var on = !!(me() && me().id === p.id);
    return '<div class="tn-this-row"><button type="button" class="tn-this" data-tn="me" data-id="' + esc(p.id) + '" data-name="' + esc(p.name) + '" aria-pressed="' + on + '" title="Kept on this device only, never sent anywhere">' + (on ? IC.check : IC.me) + 'This is me</button>' + (on ? '<p class="tn-saved" id="tnSaved">Saved on this device only. Find it in the menu as My page.</p>' : '') + '</div>';
  }
  function openSearch() { ST.searching = true; ST.hide = false; var h = document.getElementById('tnHd'); if (h) h.classList.add('searching'); var q = document.getElementById('tnQ'); if (q) q.focus(); load(refresh); refresh(); }
  function closeSearch(focusIcon) { ST.searching = false; ST.q = ''; ST.hide = false; var q = document.getElementById('tnQ'); if (q) q.value = ''; var h = document.getElementById('tnHd'); if (h) h.classList.remove('searching'); refresh(); if (focusIcon) { var b = document.getElementById('tnSbtn'); if (b && b.offsetParent !== null) b.focus(); } }
  function boot(cfg) {
    if (!BOUND) { try { addFooter(); stick(); } catch (e) { } }
    CFG.inView = cfg && cfg.inView || null; CFG.onMe = cfg && cfg.onMe || null;
    if (BOUND) return; BOUND = true;
    // Sign up is in the menu only while the admin has opened sign-up to everyone (one small answer, kept 60 seconds)
    if (!ST.suAsked) { ST.suAsked = true; try { fetch('/api/signup?status=1').then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { if (j && j.open) { ST.su = true; var pn = document.getElementById('tnPanel'); if (pn && LAST) pn.innerHTML = panel(LAST.active, LAST.o); } }).catch(function () { }); } catch (e) { } }
    document.addEventListener('focusin', function (e) { if (e.target && e.target.id === 'tnQ') { ST.hide = false; load(refresh); refresh(); } });
    document.addEventListener('input', function (e) { var t = e.target; if (t && t.id === 'tnQ') { ST.q = t.value; ST.hide = false; load(refresh); refresh(); rnLook(t.value); } });
    document.addEventListener('click', function (e) {
      var t = e.target, b = t.closest ? t.closest('[data-tn]') : null;
      if (!b) {
        var inSearch = t.closest && (t.closest('.tn-search') || t.closest('.tn-panel'));
        if (!inSearch) { var box = document.getElementById('tnRes'); if (box && !box.hidden) { ST.hide = true; refresh(); } }
        return;
      }
      var a = b.dataset.tn;
      if (a === 'menu') { if (menuOpen()) closeMenus(); else openMenu(); }
      else if (a === 'menuclose') closeMenus();
      else if (a === 'sopen') openSearch();
      else if (a === 'clear') { ST.q = ''; ST.hide = false; var q = document.getElementById('tnQ'); if (q) { q.value = ''; q.focus(); } refresh(); }
      else if (a === 'retry') { ST.status = 'idle'; load(refresh); refresh(); }
      else if (a === 'me') { var cur = me(), mine = cur && cur.id === b.dataset.id; if (mine) clearMe(); else setMe(b.dataset.id, b.dataset.name); if (CFG.onMe) CFG.onMe(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (menuOpen()) { closeMenus(); var mb = document.getElementById('tnMbtn'); if (mb) mb.focus(); return; }
        var q0 = document.getElementById('tnQ'), box0 = document.getElementById('tnRes');
        if (q0 && box0 && (document.activeElement === q0 || box0.contains(document.activeElement))) { if (ST.q) { ST.q = ''; q0.value = ''; refresh(); q0.focus(); return; } if (ST.searching) { closeSearch(true); return; } }
        return;
      }
      var q = document.getElementById('tnQ'), box = document.getElementById('tnRes'); if (!q || !box) return;
      var inField = document.activeElement === q, inRes = box.contains(document.activeElement), its = [].slice.call(box.querySelectorAll('.tn-item')); if (!its.length || box.hidden) return;
      if (e.key === 'ArrowDown' && (inField || inRes)) { e.preventDefault(); var i = its.indexOf(document.activeElement); its[Math.min(its.length - 1, i + 1)].focus(); }
      else if (e.key === 'ArrowUp' && inRes) { e.preventDefault(); var j = its.indexOf(document.activeElement); if (j <= 0) q.focus(); else its[j - 1].focus(); }
    });
    // on a phone the search covers the header: a tap anywhere outside it closes it, and that tap does nothing else
    document.addEventListener('click', function (e) {
      if (!ST.searching) return;
      var t = e.target; if (t && t.closest && t.closest('.tn-search')) return;
      e.preventDefault(); e.stopPropagation(); closeSearch(false);
    }, true);
    window.addEventListener('resize', function () { if (window.innerWidth >= 720 && ST.searching) { ST.searching = false; var h = document.getElementById('tnHd'); if (h) h.classList.remove('searching'); } });
  }
  // ---- the footer, the same on every public page
  var WA = 'https://wa.me/6285697121399?text=';
  function footer() {
    var I = {
      ig: '<svg data-i="ig" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,72a24,24,0,1,1,24-24A24,24,0,0,1,128,152ZM176,20H80A60.07,60.07,0,0,0,20,80v96a60.07,60.07,0,0,0,60,60h96a60.07,60.07,0,0,0,60-60V80A60.07,60.07,0,0,0,176,20Zm36,156a36,36,0,0,1-36,36H80a36,36,0,0,1-36-36V80A36,36,0,0,1,80,44h96a36,36,0,0,1,36,36ZM196,76a16,16,0,1,1-16-16A16,16,0,0,1,196,76Z"/></svg>',
      wa: '<svg data-i="wa" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M187.3,159.06A36.09,36.09,0,0,1,152,188a84.09,84.09,0,0,1-84-84A36.09,36.09,0,0,1,96.94,68.7,12,12,0,0,1,110,75.1l11.48,23a12,12,0,0,1-.75,12l-8.52,12.78a44.56,44.56,0,0,0,20.91,20.91l12.78-8.52a12,12,0,0,1,12-.75l23,11.48A12,12,0,0,1,187.3,159.06ZM236,128A108,108,0,0,1,78.77,224.15L46.34,235A20,20,0,0,1,21,209.66l10.81-32.43A108,108,0,1,1,236,128Zm-24,0A84,84,0,1,0,55.27,170.06a12,12,0,0,1,1,9.81l-9.93,29.79,29.79-9.93a12.1,12.1,0,0,1,3.8-.62,12,12,0,0,1,6,1.62A84,84,0,0,0,212,128Z"/></svg>'
    };
    function wa(t) { return WA + encodeURIComponent(t); }
    var ask = wa('Halo TBT, saya mau tanya soal main mahjong.'), work = wa('Halo TBT, saya tertarik kerja sama dengan Tiles by Tiles.'), bug = wa('Halo TBT, saya mau melaporkan masalah di website (' + location.href + '): ');
    var ext = ' target="_blank" rel="noopener"';
    return '<footer class="tbt-ft" id="tbtFt"><div class="w"><div class="g">'
      + '<div><a class="bm" href="/"><img src="/assets/i/cfad30e8e7.png" alt="" width="26" height="31">Tiles by Tiles</a>'
      + '<p class="tg">The mahjong community in Surabaya. Beginner classes, weekly open play and tournaments.</p>'
      + '<div class="so"><a href="https://www.instagram.com/tiles.by.tiles/"' + ext + ' aria-label="Instagram @tiles.by.tiles">' + I.ig + '</a><a href="' + esc(ask) + '"' + ext + ' aria-label="WhatsApp">' + I.wa + '</a></div></div>'
      + '<div class="two"><div><h2>Play</h2><ul><li><a href="/events">Events</a></li><li><a href="/leaderboard">Leaderboard</a></li><li><a href="/players">Players</a></li><li><a href="/quiz">Tile Quiz</a></li><li><a href="/masuk.html">Table code</a></li></ul></div>'
      + '<div><h2>Contact</h2><ul><li><a href="' + esc(ask) + '"' + ext + '>WhatsApp</a></li><li><a href="https://www.instagram.com/tiles.by.tiles/"' + ext + '>Instagram</a></li><li><a href="' + esc(work) + '"' + ext + '>Partnerships</a></li><li><a href="' + esc(bug) + '"' + ext + '>Report a problem</a></li></ul></div></div>'
      + '<div><h2>Where we play</h2><p class="lo">Around Surabaya. The venue is on each event.</p><ul><li><a href="/events">See upcoming events ›</a></li></ul></div>'
      + '</div><div class="bt"><span>© ' + new Date().getFullYear() + ' Tiles by Tiles · Surabaya</span><span class="r"><span data-langswitch></span><a href="/admin">Admin</a><a href="/host.html">Host</a></span></div></div></footer>';
  }
  function addFooter() { if (document.getElementById('tbtFt')) return; document.body.insertAdjacentHTML('beforeend', footer()); }
  // the header hides while scrolling down and comes back on the way up
  function stick() {
    var last = window.scrollY || 0, root = document.documentElement, tick = false;
    function off() { var h = document.getElementById('tnHd'); root.style.setProperty('--tn-off', root.classList.contains('tn-hide') || !h ? '0px' : h.offsetHeight + 'px'); }
    function on() {
      tick = false; var y = window.scrollY || 0, open = menuOpen() || ST.searching || (document.activeElement && document.activeElement.id === 'tnQ');
      if (open || y < 120) root.classList.remove('tn-hide');
      else if (y > last + 6) root.classList.add('tn-hide');
      else if (y < last - 6) root.classList.remove('tn-hide');
      if (Math.abs(y - last) > 6 || y < 120) last = y; off();
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(on); } }, { passive: true });
    off();
  }
  return { boot: boot, header: header, thisIsMe: thisIsMe, setMe: setMe, others: others, load: load, me: me, fold: fold, find: find, href: href, refresh: refresh, closeMenus: closeMenus, state: ST };
})();
