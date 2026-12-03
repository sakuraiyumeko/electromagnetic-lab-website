"use strict";
/* ═══════════ 元素编程框：迷你解释器 ═══════════

   为什么自己写一个：这个项目的铁律是零依赖、双击离线能玩，
   不能用 eval 把任意 JS 跑起来（既不安全，也没法给出「哪里写错了」）。
   所以这里实现一个**很小的 Python 子集**，语法和你写的例子一致：

     I = sin(t)
     if t > 2:
         I = 0
     Angle += 1

   支持：赋值 / += -= *= /=、if-elif-else、while、for..in range()、
   四则运算、比较、and or not、括号、函数调用。
   不支持：字符串、列表、字典、自定义函数、类 —— 这个框是调参数的，
   不是写程序的，缺的东西会明确报错而不是悄悄算错。

   执行模型：**每帧跑一次**。所以
     while True: Angle += 1
   不是你想要的（那会死循环），直接写 Angle += 1 就行。
   真写了死循环也不会卡死页面 —— 有步数上限，超了就停下来报错。 */

var PROG_LIMIT = 20000;            // 每帧最多执行多少步

/* ── 词法 ── */
var PROG_OPS = ['**=', '**', '+=', '-=', '*=', '/=', '==', '!=', '<=', '>=',
                '(', ')', ',', ':', '+', '-', '*', '/', '%', '<', '>', '='];

function progLexBody(src, out, lineNo) {
  var i = 0, n = src.length;
  while (i < n) {
    var c = src.charAt(i);
    if (c === ' ' || c === '\t') { i++; continue; }
    if (c === '#') break;
    if (c >= '0' && c <= '9' || (c === '.' && src.charAt(i + 1) >= '0' && src.charAt(i + 1) <= '9')) {
      var m = /^[0-9]*\.?[0-9]+([eE][+-]?[0-9]+)?/.exec(src.slice(i));
      if (!m) throw new Error(WebfunI18n.t('prog.e.badNum', lineNo));
      out.push({ t: 'num', v: parseFloat(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_\u4e00-\u9fff]/.test(c)) {
      var m2 = /^[A-Za-z_\u4e00-\u9fff][A-Za-z0-9_\u4e00-\u9fff]*/.exec(src.slice(i));
      out.push({ t: 'name', v: m2[0] });
      i += m2[0].length;
      continue;
    }
    var hit = null;
    for (var k = 0; k < PROG_OPS.length; k++) {
      if (src.substr(i, PROG_OPS[k].length) === PROG_OPS[k]) { hit = PROG_OPS[k]; break; }
    }
    if (!hit) throw new Error(WebfunI18n.t('prog.e.badSymbol', lineNo, c));
    out.push({ t: 'op', v: hit });
    i += hit.length;
  }
}

function progTokenize(src) {
  var toks = [];
  var lines = String(src).replace(/\r\n?/g, '\n').split('\n');
  var indents = [0];
  for (var li = 0; li < lines.length; li++) {
    var line = lines[li];
    var lead = /^[ \t]*/.exec(line)[0];
    var body = line.slice(lead.length);
    if (!body || body.charAt(0) === '#') continue;      // 空行/整行注释
    var ind = 0;
    for (var ci = 0; ci < lead.length; ci++) ind += (lead.charAt(ci) === '\t' ? 4 : 1);
    var top = indents[indents.length - 1];
    if (ind > top) { indents.push(ind); toks.push({ t: 'indent' }); }
    else {
      while (ind < indents[indents.length - 1]) { indents.pop(); toks.push({ t: 'dedent' }); }
      if (ind !== indents[indents.length - 1]) {
        throw new Error(WebfunI18n.t('prog.e.indent', li + 1));
      }
    }
    progLexBody(body, toks, li + 1);
    toks.push({ t: 'nl' });
  }
  while (indents.length > 1) { indents.pop(); toks.push({ t: 'dedent' }); }
  toks.push({ t: 'eof' });
  return toks;
}

/* ── 语法 ── */
var PROG_PREC = {
  'or': 1, 'and': 2,
  '==': 3, '!=': 3, '<': 3, '>': 3, '<=': 3, '>=': 3,
  '+': 4, '-': 4, '*': 5, '/': 5, '%': 5, '**': 6
};

function progParse(src) {
  var toks = progTokenize(src);
  var pos = 0;

  function peek() { return toks[pos]; }
  function at(kind, val) {
    var t = toks[pos];
    return !!t && t.t === kind && (val === undefined || t.v === val);
  }
  function expectOp(v) {
    if (!at('op', v)) throw new Error(WebfunI18n.t('prog.e.missingOp', v));
    pos++;
  }
  function skipNl() { while (toks[pos] && toks[pos].t === 'nl') pos++; }
  function endLine() {
    var t = toks[pos];
    if (t && t.t === 'nl') { pos++; return; }
    if (!t || t.t === 'eof' || t.t === 'dedent') return;
    throw new Error(WebfunI18n.t('prog.e.trailing'));
  }

  function parseBlock() {
    skipNl();
    if (at('indent')) {
      pos++;
      var body = [];
      while (peek() && peek().t !== 'dedent' && peek().t !== 'eof') {
        var s = parseStatement();
        if (s) body.push(s);
      }
      if (at('dedent')) pos++;
      skipNl();
      if (!body.length) throw new Error(WebfunI18n.t('prog.e.emptyBlock'));
      return body;
    }
    // 单行体：if x: y = 1
    var one = parseStatement();
    if (!one) throw new Error(WebfunI18n.t('prog.e.emptyBlock'));
    return [one];
  }

  function parseIf() {
    pos++;                                     // if
    var branches = [{ c: parseExpr(0), b: null }];
    expectOp(':');
    branches[0].b = parseBlock();
    var els = null;
    for (;;) {
      if (at('name', 'elif')) {
        pos++;
        var c2 = parseExpr(0);
        expectOp(':');
        branches.push({ c: c2, b: parseBlock() });
        continue;
      }
      if (at('name', 'else')) {
        pos++;
        expectOp(':');
        els = parseBlock();
      }
      break;
    }
    return { k: 'if', br: branches, els: els };
  }

  function parseWhile() {
    pos++;
    var c = parseExpr(0);
    expectOp(':');
    return { k: 'while', c: c, b: parseBlock() };
  }

  function parseFor() {
    pos++;
    if (!at('name')) throw new Error(WebfunI18n.t('prog.e.forVar'));
    var v = toks[pos++].v;
    if (!at('name', 'in')) throw new Error(WebfunI18n.t('prog.e.forIn'));
    pos++;
    var e = parseExpr(0);
    expectOp(':');
    return { k: 'for', v: v, e: e, b: parseBlock() };
  }

  function parseStatement() {
    skipNl();
    var t = peek();
    if (!t || t.t === 'eof' || t.t === 'dedent') return null;
    if (at('name', 'if')) return parseIf();
    if (at('name', 'while')) return parseWhile();
    if (at('name', 'for')) return parseFor();
    if (at('name', 'pass')) { pos++; endLine(); return { k: 'pass' }; }
    if (at('name') && toks[pos + 1] && toks[pos + 1].t === 'op'
        && ['=', '+=', '-=', '*=', '/='].indexOf(toks[pos + 1].v) >= 0) {
      var nm = toks[pos].v, op = toks[pos + 1].v;
      pos += 2;
      var ex = parseExpr(0);
      endLine();
      return { k: 'as', n: nm, op: op, e: ex };
    }
    var e2 = parseExpr(0);
    endLine();
    return { k: 'ex', e: e2 };
  }

  function parseExpr(minp) {
    var left = parseUnary();
    for (;;) {
      var t = peek();
      if (!t) break;
      var op = null;
      if (t.t === 'op' && PROG_PREC[t.v] !== undefined) op = t.v;
      else if (t.t === 'name' && (t.v === 'and' || t.v === 'or')) op = t.v;
      if (!op) break;
      var p = PROG_PREC[op];
      if (p < minp) break;
      pos++;
      left = { k: 'bin', op: op, a: left, b: parseExpr(op === '**' ? p : p + 1) };
    }
    return left;
  }

  function parseUnary() {
    var t = peek();
    if (t && t.t === 'op' && (t.v === '-' || t.v === '+')) {
      pos++;
      return { k: 'un', op: t.v, a: parseUnary() };
    }
    if (t && t.t === 'name' && t.v === 'not') {
      pos++;
      return { k: 'un', op: 'not', a: parseUnary() };
    }
    return parsePrimary();
  }

  function parsePrimary() {
    var t = toks[pos++];
    if (!t) throw new Error(WebfunI18n.t('prog.e.exprEnd'));
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'name') {
      if (t.v === 'True') return { k: 'num', v: 1 };
      if (t.v === 'False') return { k: 'num', v: 0 };
      if (t.v === 'None') return { k: 'num', v: 0 };
      if (at('op', '(')) {
        pos++;
        var args = [];
        if (!at('op', ')')) {
          for (;;) {
            args.push(parseExpr(0));
            if (at('op', ',')) { pos++; continue; }
            break;
          }
        }
        expectOp(')');
        return { k: 'call', f: t.v, a: args };
      }
      return { k: 'name', v: t.v };
    }
    if (t.t === 'op' && t.v === '(') {
      var e = parseExpr(0);
      expectOp(')');
      return e;
    }
    throw new Error(WebfunI18n.t('prog.e.badExpr'));
  }

  var prog = [];
  for (;;) {
    skipNl();
    if (at('eof')) break;
    var st = parseStatement();
    if (!st) break;
    prog.push(st);
  }
  if (!prog.length) throw new Error(WebfunI18n.t('prog.e.empty'));
  return prog;
}

/* ── 求值 ── */
function progNum(v) {
  if (typeof v !== 'number' || !isFinite(v)) {
    throw new Error(WebfunI18n.t('prog.e.nan'));
  }
  return v;
}

function progEval(e, env, st) {
  if (++st.n > st.limit) { var err = new Error('TOOMANY'); err.toomany = true; throw err; }
  switch (e.k) {
    case 'num': return e.v;
    case 'name':
      if (!(e.v in env)) throw new Error(WebfunI18n.t('prog.e.noVar', e.v));
      return env[e.v];
    case 'un': {
      var a = progEval(e.a, env, st);
      if (e.op === '-') return -a;
      if (e.op === '+') return a;
      return a ? 0 : 1;
    }
    case 'bin': {
      if (e.op === 'and') return progEval(e.a, env, st) ? progEval(e.b, env, st) : 0;
      if (e.op === 'or') { var l = progEval(e.a, env, st); return l ? l : progEval(e.b, env, st); }
      var x = progEval(e.a, env, st), y = progEval(e.b, env, st);
      switch (e.op) {
        case '+': return x + y;
        case '-': return x - y;
        case '*': return x * y;
        case '/': return y === 0 ? progNum(NaN) : x / y;
        case '%': return y === 0 ? progNum(NaN) : x % y;
        case '**': return Math.pow(x, y);
        case '<': return x < y ? 1 : 0;
        case '>': return x > y ? 1 : 0;
        case '<=': return x <= y ? 1 : 0;
        case '>=': return x >= y ? 1 : 0;
        case '==': return x === y ? 1 : 0;
        case '!=': return x !== y ? 1 : 0;
      }
      return 0;
    }
    case 'call': {
      var f = progFunc(e.f);
      var args = [];
      for (var i = 0; i < e.a.length; i++) args.push(progEval(e.a[i], env, st));
      var r = f.apply(null, args);
      if (r && r.__range) return r;             // range() 给 for 用
      return progNum(r);
    }
  }
  throw new Error(WebfunI18n.t('prog.e.unknownNode', e.k));
}

function progExec(stmts, env, st) {
  for (var i = 0; i < stmts.length; i++) progExec1(stmts[i], env, st);
}

function progExec1(s, env, st) {
  if (s.k === 'pass') return;
  if (s.k === 'as') {
    var v = progEval(s.e, env, st);
    if (s.op === '=') { env[s.n] = v; return; }
    if (!(s.n in env)) throw new Error(WebfunI18n.t('prog.e.noVar', s.n));
    var cur = env[s.n];
    if (s.op === '+=') env[s.n] = cur + v;
    else if (s.op === '-=') env[s.n] = cur - v;
    else if (s.op === '*=') env[s.n] = cur * v;
    else env[s.n] = v === 0 ? progNum(NaN) : cur / v;
    return;
  }
  if (s.k === 'ex') { progEval(s.e, env, st); return; }
  if (s.k === 'if') {
    for (var i = 0; i < s.br.length; i++) {
      if (progEval(s.br[i].c, env, st)) { progExec(s.br[i].b, env, st); return; }
    }
    if (s.els) progExec(s.els, env, st);
    return;
  }
  if (s.k === 'while') {
    while (progEval(s.c, env, st)) {
      if (++st.n > st.limit) { var e2 = new Error('TOOMANY'); e2.toomany = true; throw e2; }
      progExec(s.b, env, st);
    }
    return;
  }
  if (s.k === 'for') {
    var rng = progEval(s.e, env, st);
    if (!rng || !rng.__range) throw new Error(WebfunI18n.t('prog.e.rangeOnly'));
    var from = env[s.v];
    for (var k = 0; k < rng.__range.length; k++) {
      env[s.v] = rng.__range[k];
      if (++st.n > st.limit) { var e3 = new Error('TOOMANY'); e3.toomany = true; throw e3; }
      progExec(s.b, env, st);
    }
    env[s.v] = from;
    return;
  }
  throw new Error(WebfunI18n.t('prog.e.unknownStmt', s.k));
}

var PROG_FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, log: Math.log, log10: function (x) { return Math.log(x) / Math.LN10; },
  floor: Math.floor, ceil: Math.ceil, round: Math.round,
  hypot: function (a, b) { return Math.sqrt(a * a + b * b); },
  pow: Math.pow, sign: function (x) { return x > 0 ? 1 : (x < 0 ? -1 : 0); },
  min: function () { return Math.min.apply(null, arguments); },
  max: function () { return Math.max.apply(null, arguments); },
  clamp: function (x, a, b) { return x < a ? a : (x > b ? b : x); },
  deg: function (x) { return x * 180 / Math.PI; },
  rad: function (x) { return x * Math.PI / 180; },
  mod: function (a, b) { return a - b * Math.floor(a / b); }   // 取模，负数也对
};

function progFunc(name) {
  if (name === 'range') {
    return function (a, b, c) {
      if (b === undefined) { b = a; a = 0; }
      if (c === undefined) c = 1;
      if (!c) throw new Error(WebfunI18n.t('prog.e.stepZero'));
      var out = [];
      if (c > 0) for (var i = a; i < b && out.length < 100000; i += c) out.push(i);
      else for (var j = a; j > b && out.length < 100000; j += c) out.push(j);
      return { __range: out };
    };
  }
  if (name === 'print') {
    return function () {
      PROG_PRINT.push(Array.prototype.join.call(arguments, ' '));
      return 0;
    };
  }
  var f = PROG_FUNCS[name];
  if (!f) throw new Error(WebfunI18n.t('prog.e.noFunc', name));
  return f;
}

var PROG_PRINT = [];

/* ═══════════ 每个元素暴露哪些变量 ═══════════ */

var PROG_SCOPE = {
  wire: {
    /* 变量随导线类型变：直导线没有匝数和半径，圆圈没有长度和角度。
       给一个不存在的量让用户去调，比不给更糟 —— 他会以为改了有用。 */
    vars: function (o) {
      var kd = (o && o.kind) || 'seg';
      var v = ['I', 'R', 'x', 'y'];
      if (kd === 'circle') v.push('r', 'turns');
      else if (kd === 'poly') v.push('turns');
      else v.push('len', 'ang');
      return v;
    },
    read: function (o, e) {
      e.I = o.I === undefined ? 0 : o.I;
      e.turns = o.turns === undefined ? 1 : o.turns;
      e.R = o.R === undefined ? 0.2 : o.R;
      e.len = o.len === undefined ? 200 : o.len;
      e.ang = o.ang === undefined ? 0 : o.ang;
      e.x = o.x; e.y = o.y;
      e.r = o.r === undefined ? 100 : o.r;
    },
    write: function (o, e, ch) {
      if (ch.I) { o.I = e.I; o._pDrive = true; }   // 程序接管这个回路的电流
      if (ch.turns) o.turns = Math.max(1, Math.round(e.turns));
      if (ch.R) o.R = Math.max(1e-4, e.R);
      if (ch.len) o.len = e.len;
      if (ch.ang) o.ang = e.ang;
      if (ch.x) o.x = e.x;
      if (ch.y) o.y = e.y;
      if (ch.r) o.r = Math.max(1, e.r);
      if (ch.x || ch.y || ch.len || ch.ang || ch.r) o.segs = null;
      o._Lsegs = null; o._La = undefined;
      return '';                       // 导线改形状不需要重解静电场
    }
  },
  charge: {
    vars: ['x', 'y', 'q'],
    read: function (o, e) { e.x = o.x; e.y = o.y; e.q = o.q; },
    write: function (o, e, ch) {
      if (ch.x) o.x = e.x;
      if (ch.y) o.y = e.y;
      if (ch.q) o.q = e.q;
      return 'resolve';
    }
  },
  emitter: {
    vars: ['x', 'y', 'Angle', 'speed', 'rate', 'mass', 'life', 'q'],
    read: function (o, e) {
      e.x = o.x; e.y = o.y;
      e.Angle = Math.atan2(o.dy, o.dx) * 180 / Math.PI;
      e.speed = o.speed;
      e.rate = o.rate === undefined ? 10 : o.rate;
      e.mass = o.mass === undefined ? 1 : o.mass;
      e.life = o.life === undefined ? 9 : o.life;
      e.q = o.q;
    },
    write: function (o, e, ch) {
      if (ch.x) o.x = e.x;
      if (ch.y) o.y = e.y;
      if (ch.speed) o.speed = e.speed;
      if (ch.rate) o.rate = Math.max(0, e.rate);
      if (ch.mass) o.mass = Math.max(0.01, e.mass);
      if (ch.life) o.life = Math.max(0.1, e.life);
      if (ch.q) o.q = e.q;
      if (ch.Angle) {
        var a = e.Angle * Math.PI / 180;
        o.dx = Math.cos(a); o.dy = Math.sin(a);
      }
      return '';
    }
  },
  wall: {
    vars: ['x', 'y', 'w', 'h', 'eps'],
    read: function (o, e) {
      e.x = o.x; e.y = o.y; e.w = o.w; e.h = o.h;
      e.eps = o.eps === undefined ? 1 : o.eps;
    },
    write: function (o, e, ch) {
      if (ch.x) o.x = e.x;
      if (ch.y) o.y = e.y;
      if (ch.w) o.w = Math.max(2, e.w);
      if (ch.h) o.h = Math.max(2, e.h);
      if (ch.eps) o.eps = Math.max(1, e.eps);
      return 'walls';
    },
  },
    /* 背景场：右键点在空白处 → 编程… 就是改这个。
       参数挂在 CFG 上（E0 / Edir / B0），所以程序也存 CFG.p。 */
    bg: {
      vars: ['E0', 'Edir', 'B0', 'Bsign'],
      read: function (o, e) {
        e.E0 = o.E0; e.Edir = o.Edir; e.B0 = o.B0; e.Bsign = o.Bsign;
      },
      write: function (o, e, ch) {
        if (ch.E0) o.E0 = Math.max(0, e.E0);
        if (ch.Edir) o.Edir = e.Edir;
        if (ch.B0) o.B0 = e.B0;
        if (ch.Bsign) o.Bsign = e.Bsign >= 0 ? 1 : -1;
        return 'bg';
      }
    }
  };

/* ═══════════ 执行 ═══════════ */

function progRunOne(o, type, dt) {
  var spec = PROG_SCOPE[type];
  if (!spec) return '';
  if (!o._past) o._past = progParse(o.p);
  var env = {};
  var before = {};
  spec.read(o, env);
  var vlist = (typeof spec.vars === 'function') ? spec.vars(o) : spec.vars;
  for (var i = 0; i < vlist.length; i++) before[vlist[i]] = env[vlist[i]];

  /* 只暴露 t（仿真时间）。dt 是引擎自己的帧间隔，给出去会让人以为
     能靠它控制时间步长 —— 实际上赋了值也没用，下一帧重新算。
     与其摆一个「看着能改其实不能改」的变量，不如不给。 */
  env.t = simT;
  env.frame = frameCount;
  env.pi = Math.PI;
  env.PI = Math.PI;
  env.e = Math.E;

  PROG_PRINT.length = 0;
  progExec(o._past, env, { n: 0, limit: PROG_LIMIT });
  o._print = PROG_PRINT.join(' ');

  var ch = {}, any = false;
  for (var j = 0; j < vlist.length; j++) {
    var k = vlist[j];
    if (env[k] !== before[k]) { ch[k] = true; any = true; }
  }
  if (!any) return '';
  return spec.write(o, env, ch);
}

/* 每帧调用。返回是否需要重解 —— 由调用方决定，避免这里直接触发重活。 */
function runPrograms(dt) {
  var needResolve = false, needWalls = false;
  /* 背景场也走同一条路：CFG 上挂着 p / pOn / _past，和元素一样。 */
  if (CFG.pOn && CFG.p) {
    var rb = progRunOne(CFG, 'bg', dt);
    if (rb === 'bg') needResolve = true;
  }
  var lists = [[wires, 'wire'], [charges, 'charge'], [emitters, 'emitter'], [walls, 'wall']];
  for (var a = 0; a < lists.length; a++) {
    var arr = lists[a][0], type = lists[a][1];
    for (var i = 0; i < arr.length; i++) {
      var o = arr[i];
      if (!o.p || o.pOn === false) continue;
      try {
        var r = progRunOne(o, type, dt);
        if (r === 'resolve') needResolve = true;
        else if (r === 'walls') { needWalls = true; needResolve = true; }
      } catch (err) {
        o.pOn = false;
        var msg = String(err && err.message || err);
        if (err && err.toomany) {
          /* 死循环的提示：告诉用户“每帧已自动执行一次”，把 while True 拿掉 */
          msg = WebfunI18n.t('prog.e.toomany', PROG_LIMIT);
        }
        o._perr = msg;
      }
    }
  }
  if (needWalls) rebuildWalls();
  if (needResolve) { hardReset(); if (typeof syncInputs === 'function') syncInputs(); }
}
