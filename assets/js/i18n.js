/* Tiles by Tiles: English or Bahasa Indonesia on the public pages.
   The pages are written in English. In Bahasa Indonesia this script swaps the words on the page as they appear:
   every text, placeholder, aria-label and title that matches a line of the page's dictionary (whole text, or a pattern with numbers and names).
   Names of players and events, and the words of the game (pattern names, Hu, Zi Mo, Pong, Kong ...) are left as they are: they are simply not in the dictionary.
   The choice is kept on the device (tbt-lang). Without a choice the language of the phone or browser decides.
   A page adds its words with TBTI18N.add({ exact: {English: Indonesian}, re: [[/^...$/, 'Indonesian with $1']] }) before or after this script runs. */
(function () {
  'use strict';
  var KEY = 'tbt-lang', EXACT = {}, RE = [], ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  var lang = stored();
  if (lang !== 'en' && lang !== 'id') lang = 'id';   // Bahasa Indonesia unless the visitor picked English: the community is in Surabaya, and search engines read it in Indonesian too
  if (!document.documentElement.hasAttribute('data-lang-fixed')) document.documentElement.lang = lang;   // the quiz is written in Bahasa Indonesia only: it keeps its own lang
  var busy = false, DONE = new WeakMap();   // DONE: what this script itself wrote into a text or an attribute, so it is never translated twice
  function tr(s) {
    if (!s) return null;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core || !/[A-Za-z]/.test(core)) return null;
    var out = EXACT.hasOwnProperty(core) ? EXACT[core] : null;
    if (out === null) for (var i = 0; i < RE.length; i++) if (RE[i][0].test(core)) { out = core.replace(RE[i][0], RE[i][1]); break; }
    return out === null || out === core ? null : m[1] + out + m[3];
  }
  function setText(x) { if (DONE.get(x) === x.nodeValue) return; var t = tr(x.nodeValue); if (t !== null) { x.nodeValue = t; DONE.set(x, t); } }
  function setAttr(el, a) {
    var v = el.getAttribute && el.getAttribute(a); if (!v) return;
    var d = DONE.get(el) || {}; if (d[a] === v) return;
    var t = tr(v); if (t !== null) { el.setAttribute(a, t); d[a] = t; DONE.set(el, d); }
  }
  function skip(el) { return el && el.closest && el.closest('script,style,textarea,[data-noi18n],[contenteditable="true"]'); }
  function walk(root) {
    if (lang !== 'id' || !root) return;
    busy = true;
    try {
      if (root.nodeType === 3) { if (!skip(root.parentNode)) setText(root); return; }
      if (root.nodeType !== 1 || skip(root)) return;
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
      while ((n = w.nextNode())) list.push(n);
      list.forEach(function (x) { if (!skip(x.parentNode)) setText(x); });
      var els = [root].concat([].slice.call(root.querySelectorAll('[placeholder],[aria-label],[title],img[alt]')));
      els.forEach(function (el) { if (!skip(el)) ATTRS.forEach(function (a) { setAttr(el, a); }); });
    } finally { busy = false; }
  }
  var lastTitle = null;
  function title() { if (lang === 'id' && document.title !== lastTitle) { var t = tr(document.title); if (t !== null) document.title = t; lastTitle = document.title; } }
  // the switch, in the menu of the shared header (and anywhere a page puts an element with data-langswitch)
  function switchHtml() {
    return '<span class="tn-lang-l">' + (lang === 'id' ? 'Bahasa' : 'Language') + '</span><span class="tn-lang-b" role="group" aria-label="Language">'
      + [['en', 'EN'], ['id', 'ID']].map(function (o) { return '<button type="button" data-lang="' + o[0] + '" aria-pressed="' + (lang === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</span>';
  }
  function addSwitch(root) {
    var p = (root && root.querySelector) ? root.querySelectorAll('#tnPanel,[data-langswitch]') : [];
    [].forEach.call(p, function (el) { if (el.querySelector('.tn-lang')) return; var d = document.createElement('div'); d.className = 'tn-lang'; d.setAttribute('data-noi18n', ''); d.innerHTML = switchHtml(); el.insertBefore(d, el.id === 'tnPanel' ? el.querySelector('.tn-adm') : null); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-lang]') : null; if (!b) return;
    var v = b.getAttribute('data-lang'); if (v === lang) return;
    try { localStorage.setItem(KEY, v); } catch (err) { }
    location.reload();
  });
  var css = document.createElement('style');
  css.textContent = '.tn-lang{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;margin:6px 0;border-top:1px solid var(--line,#e5ddd0)}'
    + '.tn-lang-l{font-size:14px;color:var(--muted,#6b6b6b)}.tn-lang-b{display:inline-flex;border:1px solid var(--line,#e5ddd0);border-radius:999px;overflow:hidden}'
    + '.tn-lang-b button{font:inherit;font-size:13px;font-weight:700;min-width:48px;min-height:36px;border:0;background:transparent;color:var(--text,#1b4332);cursor:pointer}'
    + '.tn-lang-b button[aria-pressed="true"]{background:var(--accent,#2d6a4f);color:var(--onaccent,#faf7f2)}';
  (document.head || document.documentElement).appendChild(css);
  var obs = new MutationObserver(function (ms) {
    if (busy) return;
    ms.forEach(function (m) {
      if (m.type === 'characterData') walk(m.target);
      else if (m.type === 'attributes') { if (lang === 'id' && !skip(m.target)) { busy = true; setAttr(m.target, m.attributeName); busy = false; } }
      else m.addedNodes.forEach(function (n) { walk(n); if (n.nodeType === 1) addSwitch(n.parentNode || n); });
    });
    title();
  });
  function start() {
    walk(document.body); addSwitch(document); title();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  window.TBTI18N = {
    lang: lang,
    add: function (d) { if (!d) return; Object.keys(d.exact || {}).forEach(function (k) { EXACT[k] = d.exact[k]; }); (d.re || []).forEach(function (r) { RE.push(r); }); if (document.body) walk(document.body); title(); },
    t: function (s) { var r = lang === 'id' ? tr(s) : null; return r === null ? s : r; }
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
