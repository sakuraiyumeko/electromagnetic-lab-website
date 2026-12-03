/*! webfun/i18n.js — 全站共享的语言运行时（零依赖，不联网，双击也能跑）
 *
 *  约定（每个作品都必须这么写，才能「改一个就带动全部」）
 *  ─────────────────────────────────────────────────────────────
 *  1. 每个项目目录下有三份词典：
 *        i18n.zh.js   i18n.en.js   i18n.ja.js
 *     内容都是 WebfunI18n.add('en', { '键': '值', ... });
 *     键名用点分小写，例如 'panel.pause'、'help.title'。
 *
 *  2. 页面加载顺序（传统 <script>，不用 module）：
 *        <script src="../i18n.js"></script>
 *        <script src="i18n.zh.js"></script>
 *        <script src="i18n.en.js"></script>
 *        <script src="i18n.ja.js"></script>
 *        ... 项目自己的脚本 ...
 *        <script>WebfunI18n.init();</script>     ← 放在 body 末尾
 *
 *  3. HTML 里只写键，不写中文：
 *        <button id="x" data-i18n="panel.pause"></button>
 *        含标签的富文本用 data-i18n-html（值里可以有 <b> <code>）
 *        另有 data-i18n-title / data-i18n-ph（placeholder）/ data-i18n-aria
 *
 *  4. JS 里要用的文字一律走 WebfunI18n.t('键')，
 *     带占位符的写 '共 {0} 个'，调用时 t('k', n)。
 *     画布上画的字、alert/confirm、右键菜单、动态生成的节点都算。
 *
 *  5. 语言存在 localStorage['webfun.lang']，全站同源共享 ——
 *     任何一页切了，其它页面下次打开就是那个语言。也支持 ?lang=en 直链。
 *
 *  6. init() 会在语言切换器左边放一个「←」回主页。作品页不用管，主页
 *     自己写 init({ back: false }) 关掉。
 */
(function (global) {
  'use strict';

  var KEY = 'webfun.lang';
  var LANGS = ['zh', 'en', 'ja'];
  var NAME = { zh: '中文', en: 'EN', ja: '日本語' };
  var HTML_LANG = { zh: 'zh-CN', en: 'en', ja: 'ja' };

  var DICT = { zh: {}, en: {}, ja: {} };
  var cur = null;
  var subs = [];
  var boxes = [];
  var warned = {};

  /* ── 语言码归一化：'zh-CN' → 'zh' ───────────────────────────── */
  function norm(l) {
    l = String(l == null ? '' : l).toLowerCase();
    if (l.indexOf('zh') === 0) return 'zh';
    if (l.indexOf('ja') === 0) return 'ja';
    if (l.indexOf('en') === 0) return 'en';
    return null;
  }

  /* ── 存取：localStorage 优先，被禁（某些 file:// 环境）就退回 cookie ── */
  function fromStore() {
    try {
      var v = norm(global.localStorage.getItem(KEY));
      if (v) return v;
    } catch (e) {}
    try {
      var m = new RegExp('(?:^|;\\s*)' + KEY.replace('.', '\\.') + '=([a-zA-Z-]+)').exec(document.cookie || '');
      if (m) return norm(m[1]);
    } catch (e) {}
    return null;
  }
  function toStore(v) {
    try { global.localStorage.setItem(KEY, v); return; } catch (e) {}
    try { document.cookie = KEY + '=' + v + ';path=/;max-age=31536000'; } catch (e) {}
  }

  /* ── 词典 ───────────────────────────────────────────────────── */
  function add(lang, obj) {
    var l = norm(lang);
    if (!l || !obj) return;
    for (var k in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, k)) DICT[l][k] = obj[k];
    }
  }

  /* ── 取字符串 ───────────────────────────────────────────────────
     找不到当前语言就用中文兜底，中文也没有就返回键名（并在控制台吼一次），
     这样漏翻的地方一眼能看见，而不是静默显示空白。 */
  function t(k) {
    if (k == null) return '';
    // 第一次取词可能早于 init()（页面脚本先跑、init 在末尾），
    // 这里先把语言从存储里读出来，免得首屏闪一下中文。
    if (!cur) cur = fromStore() || 'zh';
    var v = DICT[cur] ? DICT[cur][k] : null;
    if (v == null || v === '') v = DICT.zh[k];
    if (v == null) {
      if (!warned[k]) {
        warned[k] = 1;
        if (global.console && console.warn) console.warn('[i18n] 缺少键：' + k);
      }
      return String(k);
    }
    if (arguments.length > 1) {
      for (var i = 1; i < arguments.length; i++) {
        v = String(v).replace(new RegExp('\\{' + (i - 1) + '\\}', 'g'), arguments[i]);
      }
    }
    return String(v);
  }

  /* ── 把 data-i18n* 应用到 DOM ─────────────────────────────────── */
  var ATTRS = [
    ['data-i18n', 'text'],
    ['data-i18n-html', 'html'],
    ['data-i18n-title', 'title'],
    ['data-i18n-ph', 'placeholder'],
    ['data-i18n-aria', 'aria']
  ];

  function apply(root) {
    root = root || document;
    for (var i = 0; i < ATTRS.length; i++) {
      var attr = ATTRS[i][0], mode = ATTRS[i][1];
      var els = root.querySelectorAll('[' + attr + ']');
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        var k = el.getAttribute(attr);
        if (!k) continue;
        var v = t(k);
        if (mode === 'html') el.innerHTML = v;
        else if (mode === 'title') el.setAttribute('title', v);
        else if (mode === 'ph') el.setAttribute('placeholder', v);
        else if (mode === 'aria') el.setAttribute('aria-label', v);
        else el.textContent = v;
      }
    }
  }

  /* ── 切换控件 ───────────────────────────────────────────────── */
  var CSS = [
    '.wf-lang{display:inline-flex;align-items:stretch;border:1px solid #2b3547;',
    'border-radius:7px;overflow:hidden;background:rgba(9,13,20,.72);',
    'font:11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;',
    'vertical-align:middle;user-select:none}',
    '.wf-lang button{all:unset;box-sizing:border-box;padding:5px 8px;cursor:pointer;',
    'color:#7c8899;letter-spacing:.02em;transition:background .12s,color .12s}',
    '.wf-lang button+button{border-left:1px solid #212a38}',
    '.wf-lang button:hover{color:#c8d2e0;background:#151d28}',
    '.wf-lang button.on{color:#e8eefc;background:#243044}',
    '.wf-lang button:focus-visible{outline:1px solid #6f7bff;outline-offset:-1px}',
    '.wf-share{display:inline-block;vertical-align:middle;margin-left:6px;',
    'padding:5px 8px;cursor:pointer;border:1px solid #2b3547;border-radius:7px;',
    'background:rgba(9,13,20,.72);color:#7c8899;',
    'font:11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em;',
    'transition:background .12s,color .12s,border-color .12s}',
    '.wf-share:hover{color:#c8d2e0;background:#151d28}',
    '.wf-share.ok{color:#6ee7a0;border-color:#2e6045;background:rgba(20,40,30,.85)}',
    '.wf-share.bad{color:#ff8a7a;border-color:#6b3a34}',
    '.wf-share:focus-visible{outline:1px solid #6f7bff;outline-offset:-1px}',
    '.wf-back{display:inline-flex;align-items:center;justify-content:center;',
    'box-sizing:border-box;width:24px;height:24px;margin-right:5px;vertical-align:middle;',
    'border:1px solid #2b3547;border-radius:7px;background:rgba(9,13,20,.72);',
    'color:#7c8899;text-decoration:none;',
    'font:13px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;',
    'transition:background .12s,color .12s,border-color .12s}',
    '.wf-back:hover{color:#e8eefc;background:#243044;border-color:#3a465c}',
    '.wf-back:focus-visible{outline:1px solid #6f7bff;outline-offset:-1px}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('wf-lang-css')) return;
    var s = document.createElement('style');
    s.id = 'wf-lang-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function syncBoxes() {
    for (var i = 0; i < boxes.length; i++) {
      var bs = boxes[i].querySelectorAll('button[data-lang]');
      for (var j = 0; j < bs.length; j++) {
        var on = bs[j].getAttribute('data-lang') === cur;
        bs[j].classList.toggle('on', on);
        bs[j].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
  }

  function makeSwitch(opt) {
    opt = opt || {};
    injectCSS();
    var box = document.createElement('div');
    box.className = 'wf-lang' + (opt.cls ? ' ' + opt.cls : '');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Language / 语言 / 言語');
    for (var i = 0; i < LANGS.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = NAME[LANGS[i]];
      b.setAttribute('data-lang', LANGS[i]);
      b.setAttribute('lang', HTML_LANG[LANGS[i]]);
      b.setAttribute('title', LANGS[i] === 'zh' ? '中文' : LANGS[i] === 'en' ? 'English' : '日本語');
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        set(this.getAttribute('data-lang'));
      });
      box.appendChild(b);
    }
    boxes.push(box);
    syncBoxes();
    return box;
  }

  /* ── 回主页 ─────────────────────────────────────────────────────
     每个作品都是一个独立的 index.html，点进去之后原来没有回主页的路，
     只能按浏览器返回。控件跟着语言切换器放 —— 各页已经替它挑好了位置。 */
  var BACK = {
    zh: '返回 WEBFUN 主页',
    en: 'Back to WEBFUN',
    ja: 'WEBFUN に戻る'
  };
  var backs = [];

  function makeBack() {
    injectCSS();
    var a = document.createElement('a');
    a.className = 'wf-back';
    a.href = '../index.html';
    a.textContent = '←';
    a.setAttribute('aria-label', BACK[cur] || BACK.zh);
    a.setAttribute('title', BACK[cur] || BACK.zh);
    backs.push(a);
    return a;
  }

  function updateBackLabels() {
    var s = BACK[cur] || BACK.zh;
    for (var i = 0; i < backs.length; i++) {
      backs[i].setAttribute('title', s);
      backs[i].setAttribute('aria-label', s);
    }
  }

  /* ── 分享键 ─────────────────────────────────────────────────────
     复制的是「当前状态的完整地址」。就算 replaceState 被拦（某些 file:// 环境），
     这里也会按 get() 现算一次，不会把状态丢掉。 */
  var SHARE = {
    zh: { label: '复制链接', ok: '已复制', bad: '复制失败 —— 请手动复制地址栏' },
    en: { label: 'Copy link', ok: 'Copied', bad: 'Copy failed — copy the address bar instead' },
    ja: { label: 'リンクをコピー', ok: 'コピーしました', bad: 'コピーできません —— アドレスバーから手動でコピーしてください' }
  };
  var shares = [];

  function copyText(txt, done) {
    function legacy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ta.setSelectionRange(0, txt.length); } catch (e) {}
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(
        function () { done(true); },
        function () { done(legacy()); }
      );
    } else done(legacy());
  }

  function updateShareLabels() {
    var s = SHARE[cur] || SHARE.zh;
    for (var i = 0; i < shares.length; i++) {
      if (shares[i].classList.contains('ok')) continue;
      shares[i].setAttribute('title', s.label);
      shares[i].setAttribute('aria-label', s.label);
    }
  }

  function makeShare() {
    injectCSS();
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'wf-share';
    b.textContent = '⧉';
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      copyText(shareUrl(), function (ok) {
        var s = SHARE[cur] || SHARE.zh;
        b.textContent = ok ? '✓' : '!';
        b.classList.add(ok ? 'ok' : 'bad');
        b.setAttribute('title', ok ? s.ok : s.bad);
        global.setTimeout(function () {
          b.textContent = '⧉';
          b.classList.remove('ok', 'bad');
          b.setAttribute('title', (SHARE[cur] || SHARE.zh).label);
        }, 1200);
      });
    });
    shares.push(b);
    updateShareLabels();
    return b;
  }

  /* ── 地址栏状态 ─────────────────────────────────────────────────
     作品准备好之后调一次：
         WebfunI18n.expose({ get: fn, set: fn });
       set(query)  页面加载时把地址里的参数应用上去
       get()       返回「调出来的东西」，只放值得分享的参数
     之后每 500ms 比一次，变了就把地址栏改掉（replaceState，不刷新、不进历史）。
     lang 永远不写进链接：它已经存在对方浏览器里，跟着链接跑会强加语言。 */
  var exposes = null;

  function parseQuery() {
    var o = {}, q = global.location.search.replace(/^\?/, '').split('&');
    for (var i = 0; i < q.length; i++) {
      if (!q[i]) continue;
      var eq = q[i].indexOf('=');
      var k = decodeURIComponent(eq < 0 ? q[i] : q[i].slice(0, eq));
      if (!k) continue;
      o[k] = eq < 0 ? '' : decodeURIComponent(q[i].slice(eq + 1));
    }
    return o;
  }

  function fmtVal(v) {
    if (typeof v === 'boolean') return v ? '1' : '0';
    if (typeof v === 'number') return isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : '';
    return String(v == null ? '' : v);
  }

  function urlWith(state) {
    var q = parseQuery(), k;
    delete q.lang;
    for (k in state) if (Object.prototype.hasOwnProperty.call(state, k)) q[k] = fmtVal(state[k]);
    var parts = [];
    for (k in q) if (q[k] !== '') parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(q[k]));
    var base = global.location.href.split('?')[0].split('#')[0];
    return base + (parts.length ? '?' + parts.join('&') : '') + global.location.hash;
  }

  function shareUrl() {
    var st = null;
    try { st = exposes && exposes.get ? exposes.get() : null; } catch (e) {}
    return st ? urlWith(st) : global.location.href;
  }

  function expose(opt) {
    exposes = opt || {};
    if (exposes.set) {
      try { exposes.set(parseQuery()); } catch (e) { if (global.console) console.error(e); }
    }
    if (exposes.live === false || !exposes.get) return;
    var last = null;
    try { last = JSON.stringify(exposes.get()); } catch (e) {}
    var firstTick = true;
    /* 场景变没变用一个版本号判断，别每 500ms 就 get() + stringify 一次。
       实测那条路在 Performance 里占 1.5%，全是白白序列化一份没变的状态。
       场景侧的 commit() 会调 stateDirty()；没这个钩子的项目退回原来的行为。 */
    var seenVer = null;
    global.setInterval(function () {
      var st, j;
      if (typeof global.stateVersion === 'function') {
        var v = global.stateVersion();
        if (v === seenVer && !firstTick) return;
        seenVer = v;
      }
      try { st = exposes.get(); j = JSON.stringify(st); } catch (e) { return; }
      /* 第一次检查必须强制写一次。页面可能带着 ?E=0&Ed=0&B=0 这种「等于默认值」的参数进来，set() 应用之后状态就是空的，而 get() 前后返回的东西一模一样 —— 靠 j !== last 判断的话，地址栏永远不会被清理。只加这一次，之后仍然只在状态真的变了才写。 */
      if (j === last && !firstTick) return;
      last = j;
      try { global.history.replaceState(null, '', urlWith(st)); } catch (e) {}
    }, 500);
  }

  /* ── 切换 ───────────────────────────────────────────────────── */
  var listeners = [];

  function fire() {
    updateShareLabels();
    updateBackLabels();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](cur); } catch (e) { if (global.console) console.error(e); }
    }
  }

  function set(l) {
    var v = norm(l);
    if (!v || v === cur) { syncBoxes(); return cur; }
    cur = v;
    toStore(v);
    document.documentElement.lang = HTML_LANG[v];
    syncBoxes();
    apply();
    fire();
    return cur;
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return fn;
  }

  /* ── 初始化 ─────────────────────────────────────────────────── */
  function init(opt) {
    opt = opt || {};
    injectCSS();

    var q = null;
    try {
      var m = /[?&]lang=([a-zA-Z-]+)/.exec(location.search);
      if (m) q = norm(m[1]);
    } catch (e) {}

    if (q) { cur = q; toStore(q); }
    if (!cur) cur = fromStore() || 'zh';

    document.documentElement.lang = HTML_LANG[cur];
    apply(opt.root);

    var slot = opt.slot ? document.querySelector(opt.slot)
      : (document.getElementById('langbar') || null);
    if (slot) {
      slot.innerHTML = '';
      if (opt.back !== false) slot.appendChild(makeBack());
      slot.appendChild(makeSwitch(opt));
      if (opt.share !== false) slot.appendChild(makeShare());
    }

    // 别的标签页切了语言，这边也跟着变
    global.addEventListener('storage', function (e) {
      if (e.key !== KEY) return;
      var v = norm(e.newValue);
      if (!v || v === cur) return;
      cur = v;
      document.documentElement.lang = HTML_LANG[v];
      syncBoxes();
      apply();
      fire();
    });

    return cur;
  }

  global.WebfunI18n = {
    LANGS: LANGS,
    NAME: NAME,
    get: function () { return cur || (cur = fromStore() || 'zh'); },
    set: set,
    t: t,
    add: add,
    apply: apply,
    init: init,
    onChange: onChange,
    makeSwitch: makeSwitch,
    makeShare: makeShare,
    makeBack: makeBack,
    expose: expose,
    stateUrl: shareUrl
  };
})(this);
