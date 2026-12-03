"use strict";
/* ═══════════ 装配：主循环 + 控件绑定 + 启动 ═══════════
   全局状态在 state.js，交互在 input.js。 */

function loop(t) {
  requestAnimationFrame(loop);
  if (!lastT) lastT = t;
  var dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;

  frameCount++;
  if (!CFG.paused) {
    simT += dt * CFG.timeScale;
    runPrograms(dt);          // 元素编程框：每帧跑一次
  }
  solveStep();
  updateChargeVel(dt);      // 拖动电荷的帧间位移 → 速度
  updateDispB(dt);          // 背景 E 的帧间变化 → 位移电流
  updateInduced(dt);

  if (!CFG.paused) {
    // 发射器
    emitAcc += dt * CFG.timeScale;
    for (var e = 0; e < emitters.length; e++) {
      var em = emitters[e];
      em.acc += em.rate * dt;
      while (em.acc >= 1) {
        em.acc -= 1;
        var len = Math.sqrt(em.dx * em.dx + em.dy * em.dy) || 1;
        spawnParticle(em.x + em.dx / len * 14, em.y + em.dy / len * 14,
          em.dx / len * em.speed, em.dy / len * em.speed, em.q,
          em.mass, em.life);
      }
    }
    // 粒子：固定步长累加器，掉帧也不会改变积分精度
    var PSTEP = 1 / 1200;
    pAcc += dt * CFG.timeScale;
    if (pAcc > 0.12) pAcc = 0.12;          // 追不上就丢掉积压，别雪崩
    var guard = 0;
    while (pAcc >= PSTEP && guard < 400) { stepParticles(PSTEP); pAcc -= PSTEP; guard++; }
  }

  // 先清屏：场是加法混合画上去的，不清会一路累积成白板
  ctx.fillStyle = '#05070a';
  ctx.fillRect(0, 0, W, H);

  drawGridDots();
  renderField();
  drawWalls();
  drawInduced();
  drawWires();
  drawBField();
  drawEind();
  drawCurrentDots(dt);
  if (dragWall) {
    var w = dragWall;
    ctx.strokeStyle = 'rgba(150,175,255,.6)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1;
    ctx.strokeRect(
      (w.x - cam.x) * cam.zoom + VW / 2,
      (w.y - cam.y) * cam.zoom + VH / 2,
      w.w * cam.zoom, w.h * cam.zoom);
    ctx.setLineDash([]);
  }
  if (polyDraft && polyDraft.length) {
    /* 多边形导线的手感全在这一块：
       已落下的折线走实线，最后一个点到鼠标拉一条虚线（橡皮筋），
       每个顶点一个小圆点，起点在「够近可以闭合」时放大变绿并吸附。 */
    var pz = cam.zoom;
    var pox = VW / 2 - cam.x * pz, poy = VH / 2 - cam.y * pz;
    var pS = 1 / pz;

    ctx.strokeStyle = 'rgba(255,214,140,.78)';
    ctx.lineWidth = 1.8 * pS;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(polyDraft[0][0] * pz + pox, polyDraft[0][1] * pz + poy);
    for (var pi = 1; pi < polyDraft.length; pi++) {
      ctx.lineTo(polyDraft[pi][0] * pz + pox, polyDraft[pi][1] * pz + poy);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,224,170,.95)';
    for (var pv = 0; pv < polyDraft.length; pv++) {
      ctx.beginPath();
      ctx.arc(polyDraft[pv][0] * pz + pox, polyDraft[pv][1] * pz + poy, 2.2, 0, 7);
      ctx.fill();
    }

    var pLast = polyDraft[polyDraft.length - 1];
    var mwx = pointer.mwx, mwy = pointer.mwy;
    var canClose = polyDraft.length >= 3 && mwx !== undefined
      && Math.sqrt((mwx - polyDraft[0][0]) * (mwx - polyDraft[0][0])
                 + (mwy - polyDraft[0][1]) * (mwy - polyDraft[0][1])) < 18 / pz;

    if (mwx !== undefined) {
      var tx = canClose ? polyDraft[0][0] : mwx;
      var ty = canClose ? polyDraft[0][1] : mwy;
      ctx.strokeStyle = canClose ? 'rgba(140,235,170,.95)' : 'rgba(255,214,140,.5)';
      ctx.setLineDash([5 * pS, 4 * pS]);
      ctx.lineWidth = 1.5 * pS;
      ctx.beginPath();
      ctx.moveTo(pLast[0] * pz + pox, pLast[1] * pz + poy);
      ctx.lineTo(tx * pz + pox, ty * pz + poy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = canClose ? 'rgba(140,235,170,.95)' : 'rgba(255,214,140,.55)';
    ctx.lineWidth = 1.6 * pS;
    ctx.beginPath();
    ctx.arc(polyDraft[0][0] * pz + pox, polyDraft[0][1] * pz + poy, canClose ? 9 : 5, 0, 7);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  if (pointer.mode === 'wire' && dragWire) {
    ctx.strokeStyle = 'rgba(255,214,140,.7)';
    ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
    ctx.beginPath();
    var cx0 = (dragWire.x1 - cam.x) * cam.zoom + VW / 2;
    var cy0 = (dragWire.y1 - cam.y) * cam.zoom + VH / 2;
    if (dragWire.shape === 'circle') {
      var rr = Math.hypot(dragWire.x2 - dragWire.x1, dragWire.y2 - dragWire.y1) * cam.zoom;
      ctx.arc(cx0, cy0, Math.max(1, rr), 0, 6.2832);
    } else {
      ctx.moveTo(cx0, cy0);
      ctx.lineTo((dragWire.x2 - cam.x) * cam.zoom + VW / 2, (dragWire.y2 - cam.y) * cam.zoom + VH / 2);
    }
    ctx.stroke();
    ctx.setLineDash([]); ctx.lineWidth = 1;
  }
  if (pointer.mode === 'launch' && dragObj && dragObj.cx !== undefined) {
    var ax0 = (dragObj.ox - cam.x) * cam.zoom + VW / 2;
    var ay0 = (dragObj.oy - cam.y) * cam.zoom + VH / 2;
    var ax1 = (dragObj.cx - cam.x) * cam.zoom + VW / 2;
    var ay1 = (dragObj.cy - cam.y) * cam.zoom + VH / 2;
    ctx.strokeStyle = 'rgba(150,180,255,.55)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ax0, ay0); ctx.lineTo(ax1, ay1); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax0, ay0, 3.5, 0, 6.2832);
    ctx.strokeStyle = 'rgba(150,180,255,.85)'; ctx.stroke();
    var vx2 = ax1 - ax0, vy2 = ay1 - ay0;
    var vl = Math.sqrt(vx2 * vx2 + vy2 * vy2);
    if (vl > 8) {
      var ux2 = vx2 / vl, uy2 = vy2 / vl;
      ctx.beginPath();
      ctx.moveTo(ax1, ay1);
      ctx.lineTo(ax1 - ux2 * 8 - uy2 * 4, ay1 - uy2 * 8 + ux2 * 4);
      ctx.lineTo(ax1 - ux2 * 8 + uy2 * 4, ay1 - uy2 * 8 - ux2 * 4);
      ctx.closePath();
      ctx.fillStyle = 'rgba(150,180,255,.8)';
      ctx.fill();
    }
    // 把换算结果显示出来，可以拿比例尺对着验算
    var vms = Math.min(LAUNCH_MAX,
      Math.hypot(dragObj.cx - dragObj.ox, dragObj.cy - dragObj.oy) * MM / LAUNCH_TAU);
    if (vms > 0.05) {
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(150,180,255,.75)';
      ctx.fillText(vms.toFixed(1) + ' m/s', ax1 + 10, ay1 - 10);
    }
  }
  drawFieldLines();
  drawArrows();
  drawScaleBar();
  drawSelection();          // 选中高亮 + 框选矩形，画在物件之上
  drawEmitters();
  drawParticles();
  drawCharges();
  drawProbes();          // 探针画在最上层

  /* 顶栏读数每帧都刷新，不只在鼠标移动时。
     原来只有 pointermove 里调 updateReadout —— 鼠标一停，场在变、读数却冻住，
     看起来像坏了。用最后已知的鼠标世界坐标，鼠标没进过画布就跳过。 */
  if (pointer.mwx !== undefined) updateReadout({ x: pointer.mwx, y: pointer.mwy });
  if (typeof chartTick === 'function') chartTick(dt);
  fpsN++;
  if (t - fpsT > 500) {
    var fps = Math.round(fpsN * 1000 / (t - fpsT));
    fpsT = t; fpsN = 0;
    document.getElementById('sF').textContent = fps;
    document.getElementById('sQ').textContent = charges.length;
    document.getElementById('sP').textContent = particles.length;
  }
}


/* ═══════════════ 主循环 ═══════════════ */
var lastT = 0, fpsT = 0, fpsN = 0, emitAcc = 0, pAcc = 0;


/* ═══════════════ 控件 ═══════════════ */
var toolBtns = document.querySelectorAll('[data-tool]');
for (var ti = 0; ti < toolBtns.length; ti++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      CFG.tool = btn.getAttribute('data-tool');
      polyDraft = null;              // 换工具丢掉没画完的多边形
      selClear();                     // 换工具就清选中，避免框还留着却点出新建
      for (var k = 0; k < toolBtns.length; k++) toolBtns[k].classList.remove('on');
      btn.classList.add('on');
      if (typeof stateDirty === 'function') stateDirty();   // 当前工具也进 URL
    });
  })(toolBtns[ti]);
}


var UI_RESET = [];          // 每个滑块的「回到初始值」回调


bindSlider('se', 'ne', function (v) {
  CFG.E0 = v;
  hardReset();
});

bindSlider('sa', 'na', function (v) {
  CFG.Edir = v;
  hardReset();
});

bindSlider('sb', 'nb', function (v) { CFG.B0 = v; });

bindSlider('sd', 'nd', function (v) { CFG.wallEps = v; });

bindSlider('sq', 'nq', function (v) { CFG.pQ = v; });
bindSlider('sm', 'nm', function (v) {
  CFG.pMass = v;
  // 已有粒子也跟上，否则在空场景里拖这个滑块看起来毫无反应
  for (var i = 0; i < particles.length; i++) particles[i].m = v;
});

bindSlider('sl', 'nl', function (v) { CFG.pLife = v; });

bindSlider('st', 'nt', function (v) { CFG.trailLen = v; });


/* btnBin / btnBout 跟着「背景磁场 B」面板一起删了，方向改在右键背景菜单里。 */


/* 面板各分组的展开状态。记在 localStorage 里，下次打开还是上次的样子 ——
   每次进来都要重新展开「导线」「显示」很烦。 */
/* 面板展开状态现在走 URL（见下面的 panelBits），不再用 localStorage ——
   file:// 和隐私模式都可能把它禁掉，用户实测两个环境都不生效。
   这里只做一件事：展开/收起时把场景标脏，让 i18n.js 那条 500ms 的轮询
   发现变化并把新位串写进地址栏。 */
(function bindPanelOpen() {
  Array.prototype.forEach.call(document.querySelectorAll('#panel details[data-k]'), function (d) {
    d.addEventListener('toggle', function () {
      if (typeof stateDirty === 'function') stateDirty();
    });
  });
})();

(function bindPanelReset() {
  var b = document.getElementById('btnPanelReset');
  if (!b) return;
  b.addEventListener('click', function () {
    /* 「重置」= 把面板里的控件恢复到初始值（九个显示开关、试验电荷的四个滑块）。
       两件事**不做**：
         · 不动当前工具 —— 用户手里的笔保持原样
         · 不动分组的折叠状态 —— 那是展开/收起，不是重置 */
    resetUI(true);
    if (typeof stateDirty === 'function') stateDirty();
  });
})();

toggleBtn('btnGrid', 'grid');
toggleBtn('btnEqui', 'equi');
toggleBtn('btnArrow', 'arrow');
toggleBtn('btnLines', 'lines');
toggleBtn('btnSigma', 'sigma');   // 感应电荷
toggleBtn('btnBmag', 'bmag');     // 磁场方向
toggleBtn('btnEind', 'eind');     // 感应电场
toggleBtn('btnCdot', 'cdot');
toggleBtn('btnGlow', 'glow');   // 场强辉光层


/* 清空整个场景。原来这个按钮在 presetbar 里，现在挪到右键背景菜单 ——
   背景菜单里的「清空背景」只清背景场，两件事不一样。 */
var _btnClear = document.getElementById('btnClear');
if (_btnClear) _btnClear.addEventListener('click', function () {
  charges.length = 0;
  walls.length = 0;
  emitters.length = 0;
  particles.length = 0;
  wires.length = 0;
  probes.length = 0;
  /* 清空之后就不对应任何预设了。不置空的话：
     · 地址栏里 ?scene=dipole 会一直挂着（用户反馈的就是这个）
     · 左上角那句场景说明还是旧的，跟空画布对不上 */
  lastPreset = null;
  resetUI();
  rebuildWalls();
  hardReset();
  refreshCap();
  commit();
});



/* ═══════════════ 预设实验 ═══════════════ */



/* 当前选中的预设（null = 空场景）。切语言时靠它重画下面那句说明。 */
var lastPreset = null;

function refreshCap() {
  var cap = document.getElementById('cap');
  if (!cap) return;
  /* 这行文字归本函数管。HTML 上那个 data-i18n="preset.capIdle" 只用于首屏，
     留着它会让 init() 的 apply() 在加载分享链接后把场景说明盖回「自己摆」。 */
  cap.removeAttribute('data-i18n');
  cap.textContent = WebfunI18n.t(lastPreset ? 'preset.cap.' + lastPreset : 'preset.capIdle');
}

Array.prototype.forEach.call(document.querySelectorAll('[data-preset]'), function (b) {
  b.addEventListener('click', function () {
    if (!applyPreset(b.getAttribute('data-preset'))) return;
    lastPreset = b.getAttribute('data-preset');
    refreshCap();
    document.getElementById('btnEqui').classList.toggle('on', CFG.show.equi);
    document.getElementById('btnGlow').classList.toggle('on', CFG.show.glow);
    document.getElementById('btnSigma').classList.toggle('on', CFG.show.sigma);
    presetListEl.classList.remove('on');
    syncInputs();
    commit();
    commit();
  });
});

var btnPause = document.getElementById('btnPause');

/* 暂停按钮的文字随状态变（暂停 / 继续），所以不能靠 data-i18n，
   统一走这一个函数，切语言时再调一次。 */
function syncPauseLabel() {
  btnPause.textContent = WebfunI18n.t(CFG.paused ? 'panel.resume' : 'panel.pause');
}
syncPauseLabel();

btnPause.addEventListener('click', function () {
  CFG.paused = !CFG.paused;
  syncPauseLabel();
  btnPause.classList.toggle('on', CFG.paused);
});

/* 在文本框里打字时，全局快捷键必须全部让路。
   原来只挡了 INPUT，没挡 TEXTAREA —— 编程框是 textarea，于是：
     · 按退格 → 命中「删除选中」→ 刚右键选中的那个元素被删掉
     · 按空格 → 触发暂停
     · Ctrl+Z → 全局撤销，把场景退回到放这个元素之前
   用户看到的就是「打开编程框动几下，元素莫名其妙没了」。
   这是「概率性」的：取决于你有没有在框里按退格。 */
function typingInField(e) {
  var t = e.target;
  if (!t || !t.tagName) return false;
  var tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable === true;
}

window.addEventListener('keydown', function (e) {
  if (typingInField(e)) return;
  if (typeof progPanelOpen === 'function' && progPanelOpen()) return;
  if (e.code === 'Space') { e.preventDefault(); btnPause.click(); }
  else if (e.key === 'Delete' || e.key === 'Backspace') {
    if (!deleteSelection()) particles.length = 0;   // 有选中就删选中，否则清粒子
  }
  else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
    e.preventDefault();
    if (e.shiftKey) redo(); else undo();
  } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
    e.preventDefault(); redo();
  } else if (e.key === 'Escape' && polyDraft) {
    polyDraft = null;                 // 画到一半反悔
  }
});

/* ═══════════════ 示例场景 ═══════════════ */

/* ═══════════════ 启动 ═══════════════ */
resize();
buildDemo();
commit();          // 初始状态入栈
window.addEventListener('resize', function () { resize(); });

/* 切语言：顶栏、面板里的静态文字由 i18n.js 的 apply() 负责，
   这里补上两处自己写的动态文字 —— 暂停按钮、场景说明。 */
if (typeof WebfunI18n !== 'undefined' && WebfunI18n.onChange) {
  WebfunI18n.onChange(function () {
    syncPauseLabel();
    refreshCap();
  });
}

/* ── 蓝图编解码：把整张桌子塞进一行 base64 ────────────────────────
   光分享 `?scene=cage` 没用 —— 用户真正做出来的是**自己摆的那一桌**：
   几个电荷、一块金属板、一段导线、上面还挂着程序。
   所以整个场景序列化成 `?b=<base64url(JSON)>`。

   格式：{v:1, c:[电荷], w:[墙], l:[导线], e:[电子枪], f:{背景场}, s:预设名}
   物件用「原样拷贝全部自有字段」而不是逐字段挑 —— 右键菜单能改的字段
   （R / turns / closed / ac / p …）以后再加也不用同步改这里。
   跳过派生缓存 segs 和下划线开头的内部字段（和 snapNow 同一套规矩）。

   数字一律 round 到 2 位：位置单位是 mm，0.01 mm 足够，
   也是「同一场景 → 同一字符串」的前提（不然拖过的手抖小数会让
   地址栏每 500 ms 都在变）。 */
var SCENE_V = 1;

/* 不写进蓝图的字段。分三类：
   ① 派生缓存（segs）、内部标记（_ 开头）—— 和 snapNow 同一套规矩
   ② **运动状态**：电荷的 px/py/vx/vy、电子枪的 acc。它们每帧都在变，
      进链接会让地址栏永远在改写，而且对读链接的人毫无意义
   ③ 闭合回路的 I：那是 RL 方程的状态量，不是设计参数
      （程序明确写了 I 的情况由 _pDrive 管，也不进链接） */
var SCENE_SKIP = { charge: { px: 1, py: 1, vx: 1, vy: 1 }, emitter: { acc: 1 } };

function scenePickAll(o, kind) {
  var r = {}, k, skip = SCENE_SKIP[kind] || null;
  for (k in o) {
    if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
    if (k === 'segs' || k.charAt(0) === '_') continue;
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (skip && skip[k]) continue;
    /* I 什么时候不是「设计参数」：
       · 闭合回路 —— RL 方程的状态量
       · 挂程序的导线 —— 程序每帧写它
       · 交流电流 ac:{amp,freq} —— 每帧按 sin 重算
       这三种情况下 I 进链接，地址栏一秒能变二十次。 */
    if (kind === 'wire' && k === 'I' && (o.closed || o.p || o.ac)) continue;
    r[k] = o[k];
  }
  return r;
}
function sceneEncode() {
  function arr(a, kind) { var r = [], i; for (i = 0; i < a.length; i++) r.push(scenePickAll(a[i], kind)); return r; }
  var o = {
    v: SCENE_V,
    c: arr(charges, 'charge'), w: arr(walls, 'wall'),
    l: arr(wires, 'wire'), e: arr(emitters, 'emitter'), p: arr(probes, 'probe'),
    f: { E: CFG.E0, Ed: CFG.Edir, B: CFG.B0, Bs: CFG.Bsign, er: CFG.wallEps }
  };
  if (lastPreset) o.s = lastPreset;
  var txt = JSON.stringify(o, function (k, v) {
    return typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : v;
  });
  return b64url(txt);
}
function sceneDecode(str) {
  var o;
  try { o = JSON.parse(unb64url(str)); } catch (e) { return false; }
  if (!o || o.v !== SCENE_V) return false;

  function load(dst, src) {
    dst.length = 0;
    if (!src || !src.length) return;
    for (var i = 0; i < src.length; i++) dst.push(scenePickAll(src[i]));   // 进来时已无脏字段
  }
  load(charges, o.c); load(walls, o.w); load(wires, o.l); load(emitters, o.e); load(probes, o.p);
  particles.length = 0;                       // 粒子是瞬态，不跟着链接走

  if (o.f) {
    if (isFinite(+o.f.E)) CFG.E0 = +o.f.E;
    if (isFinite(+o.f.Ed)) CFG.Edir = +o.f.Ed;
    if (isFinite(+o.f.B)) CFG.B0 = +o.f.B;
    if (+o.f.Bs === 1 || +o.f.Bs === -1) CFG.Bsign = +o.f.Bs;
    if (isFinite(+o.f.er)) CFG.wallEps = +o.f.er;
    var _b = document.getElementById('btnBin'); if (_b) _b.classList.toggle('on', CFG.Bsign === 1);
    var _b = document.getElementById('btnBout'); if (_b) _b.classList.toggle('on', CFG.Bsign === -1);
  }
  lastPreset = o.s && PRESETS[o.s] ? o.s : null;   // 只当标签，不重新套预设
  refreshCap();
  rebuildWalls();
  hardReset();
  psiKick();
  syncInputs();
  commit();
  return true;
}
function b64url(txt) {
  var b = btoa(unescape(encodeURIComponent(txt)));
  return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return decodeURIComponent(escape(atob(s)));
}

/* ── 地址栏状态 ──────────────────────────────────────────────────
   `b` 是整张桌子（蓝图），其余是单个参数。两者都写：
   这样既能发「这个实验」，也能发「这个场景 + 我把它调到 12345 V/m」。*/
/* 面板展开状态编成一个位串放进 URL（和场景、参数走同一条路）。
   为什么不用 localStorage：file:// 下部分浏览器直接禁掉，隐私模式也会清空，
   用户实测「两个环境都不行」。URL 反而是最可靠的 —— 它跟着页面走，
   刷新、分享、换机器都还在。 */
function panelBits() {
  var ks = ['tools', 'probe', 'show'];
  var s = '';
  for (var i = 0; i < ks.length; i++) {
    var d = document.querySelector('#panel details[data-k="' + ks[i] + '"]');
    s += (d && d.open) ? '1' : '0';
  }
  return s === '100' ? '' : s;   // 全默认就不写进 URL
}
function setPanelBits(s) {
  var ks = ['tools', 'probe', 'show'];
  for (var i = 0; i < ks.length && i < s.length; i++) {
    var d = document.querySelector('#panel details[data-k="' + ks[i] + '"]');
    if (d) d.open = s[i] === '1';
  }
}

/* ── 面板里的「值」也要进 URL ──
   用户要的是**开关和滑块的当前值**，不是折叠状态：
     tools  当前选中的工具          CFG.tool
     probe  电荷 / 质量 / 寿命 / 拖尾  CFG.pQ / pMass / pLife / trailLen
     show   九个显示开关             CFG.show.*
   显示开关编成一个逗号列表，「开着的项」，全关就是空串。
   默认值一律回传空串，urlWith() 会把空值键删掉，地址栏保持干净。 */
var SHOW_KEYS = ['grid', 'equi', 'arrow', 'lines', 'sigma', 'bmag', 'eind', 'cdot', 'glow'];
function showBits() {
  var on = [];
  for (var i = 0; i < SHOW_KEYS.length; i++) {
    if (CFG.show[SHOW_KEYS[i]]) on.push(SHOW_KEYS[i]);
  }
  return on.join(',') === 'grid' ? '' : on.join(',');   // 默认只有网格
}
function setShowBits(s) {
  for (var i = 0; i < SHOW_KEYS.length; i++) CFG.show[SHOW_KEYS[i]] = false;
  if (!s) { CFG.show.grid = true; return; }
  var on = String(s).split(",");
  for (var j = 0; j < on.length; j++) {
    if (on[j]) CFG.show[on[j]] = true;
  }
  /* 按钮的 on 状态跟着改 */
  var pairs = [['btnGrid','grid'],['btnEqui','equi'],['btnArrow','arrow'],['btnLines','lines'],
               ['btnSigma','sigma'],['btnBmag','bmag'],['btnEind','eind'],['btnCdot','cdot'],['btnGlow','glow']];
  for (var k = 0; k < pairs.length; k++) {
    var b = document.getElementById(pairs[k][0]);
    if (b) b.classList.toggle("on", !!CFG.show[pairs[k][1]]);
  }
}

/* 折叠状态（ui）也留着：它和「值」是两件事，用户两个都可能在意的。 */
function panelBits() {
  var ks = ['tools', 'probe', 'show'];
  var s = '';
  for (var i = 0; i < ks.length; i++) {
    var d = document.querySelector('#panel details[data-k="' + ks[i] + '"]');
    s += (d && d.open) ? '1' : '0';
  }
  return s === '100' ? '' : s;
}
function setPanelBits(s) {
  var ks = ['tools', 'probe', 'show'];
  for (var i = 0; i < ks.length && i < s.length; i++) {
    var d = document.querySelector('#panel details[data-k="' + ks[i] + '"]');
    if (d) d.open = s[i] === '1';
  }
}

WebfunI18n.expose({
  get: function () {
    /* 默认值和「空场景」一律回传空字符串 —— urlWith() 会把值为 "" 的键
       从 query 里删掉。不这么做的话，E=0&Ed=0&B=0&Bs=1 会永远挂在地址栏上，
       清空场景之后 URL 还是脏的（用户反馈的就是这个）。 */
    var st = {
      E: CFG.E0 || '',
      Ed: CFG.Edir || '',
      B: CFG.B0 || '',
      Bs: CFG.Bsign === 1 ? '' : CFG.Bsign,
      scene: lastPreset || '',
      ui: panelBits(),
      tool: CFG.tool === 'select' ? '' : CFG.tool,
      pQ: CFG.pQ === 1 ? '' : CFG.pQ,
      pM: CFG.pMass === 1 ? '' : CFG.pMass,
      pL: CFG.pLife === 9 ? '' : CFG.pLife,
      tr: CFG.trailLen === 80 ? '' : CFG.trailLen,
      sh: showBits(),
      b: (charges.length || walls.length || wires.length || emitters.length || probes.length) ? sceneEncode() : ''
    };
    return st;
  },
  set: function (p) {
    var v;
    function num(x) { var n = parseFloat(x); return isFinite(n) ? n : null; }
    /* 走数字框而不是滑块：滑块有 step（E 是 250、B 是 5），
       把 12345 吸附成 12250、把 0.8 吸附成 0。数字框是精确通道。 */
    function numBox(id, val) {
      var el = document.getElementById(id);
      if (!el) return;
      el.value = val;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    /* 有蓝图就以蓝图为准：套预设会把用户摆的东西全清掉 */
    var hadB = p.b ? sceneDecode(p.b) : false;
    if (!hadB && p.scene && PRESETS[p.scene]) {
      applyPreset(p.scene);          // 唯一正确入口：重摆物件 + 重置求解器
      lastPreset = p.scene;
      refreshCap();
    }
    if ((v = num(p.E)) !== null) numBox('ne', Math.max(0, v));
    if ((v = num(p.Ed)) !== null) numBox('na', v);
    if ((v = num(p.B)) !== null) numBox('nb', v);
    if (p.Bs === '1' || p.Bs === '-1') {
      CFG.Bsign = +p.Bs;
      var _b = document.getElementById('btnBin'); if (_b) _b.classList.toggle('on', CFG.Bsign === 1);
      var _b = document.getElementById('btnBout'); if (_b) _b.classList.toggle('on', CFG.Bsign === -1);
    }
    if (p.ui) setPanelBits(p.ui);
    if (p.sh !== undefined) setShowBits(p.sh);
    if (typeof p.tool === 'string' && p.tool) {
      /* 走工具按钮的点击，让高亮和 CFG.tool 一起更新 */
      var tb = document.querySelector('[data-tool="' + p.tool + '"]');
      if (tb) tb.click();
    }
    if ((v = num(p.pQ)) !== null) numBox('nq', v);
    if ((v = num(p.pM)) !== null) numBox('nm', v);
    if ((v = num(p.pL)) !== null) numBox('nl', v);
    if ((v = num(p.tr)) !== null) numBox('nt', v);
    syncInputs();
    commit();
  }
});

requestAnimationFrame(loop);
