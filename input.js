"use strict";
/* ═══════════ 交互：指针、拖动、命中测试、右键菜单、快捷键 ═══════════
   从 main.js 拆出来的。依赖 ui.js 的命中测试与 state.js 的全局状态；
   这些只在事件回调里用到，所以加载顺序只需排在 main.js 之前。 */

/* ═══════════════ 交互 ═══════════════ */
var pointer = { down: false, id: -1, button: 0, x: 0, y: 0, lx: 0, ly: 0, mode: null };
var dragWall = null;
var dragWire = null;
var polyDraft = null;    // 多边形逐点累积中
// 拖拽长度 → 初速：把这个长度当成「50 毫秒内走完」的距离。
// 长度用比例尺同一套换算（MM），所以拖 210 mm 得到 4.2 m/s，
// 正好是一个电荷的圆轨道速度。
var LAUNCH_TAU = 0.05;    // 秒
var LAUNCH_MAX = 15;      // m/s，只防穿模

document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

function finishPoly() {
  if (!polyDraft || polyDraft.length < 2) { polyDraft = null; return; }
  var cx0 = 0, cy0 = 0, np = polyDraft.length;
  for (var qi = 0; qi < np; qi++) { cx0 += polyDraft[qi][0]; cy0 += polyDraft[qi][1]; }
  cx0 /= np; cy0 /= np;
  var rel = [];
  for (var qj = 0; qj < np; qj++) rel.push([polyDraft[qj][0] - cx0, polyDraft[qj][1] - cy0]);
  wires.push({ kind: 'poly', x: cx0, y: cy0, pts: rel, I: 1 });
  polyDraft = null;
  commit();
}

cv.addEventListener('pointerdown', function (e) {
  // 菜单刚被这次点击关掉：这一下只用来关菜单，不当成「放置」
  if (menuWasOpen && e.button === 0) { menuWasOpen = false; return; }
  menuWasOpen = false;

  if (pointer.down) return;
  pointer.down = true;
  pointer.id = e.pointerId;
  pointer.button = e.button;
  pointer.x = e.clientX; pointer.y = e.clientY;
  pointer.lx = e.clientX; pointer.ly = e.clientY;
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}

  var wp = screenToWorld(e.clientX, e.clientY);
  pointer.mwx = wp.x; pointer.mwy = wp.y;

  if (e.button === 2) {              // 右键：打开该元素的菜单
    /* 正在画多边形时，右键 = 结束但不闭合。
       原来只能「点回起点」闭合，于是多边形导线全是闭合回路 ——
       可开折线和闭合回路在物理上是两回事（磁通、感应、自感都不同）。 */
    if (polyDraft && polyDraft.length >= 2) { finishPoly(); return; }
    var h = hitTest(wp.x, wp.y);
    if (h) {
      // 右键落在已选中的元素上、且选中了多个 → 走批量菜单
      if (selHas(h.o) && selection.length > 1) openCtxMulti(e.clientX, e.clientY);
      else { selSetOne(h); openCtx(h, e.clientX, e.clientY); }
    } else openCtxBg(e.clientX, e.clientY);   // 点在背景上：背景场菜单
    pointer.mode = 'none';
    return;
  }
  if (e.button === 1) {              // 中键平移
    pointer.mode = 'pan';
    return;
  }

  // 左键：先看是不是抓住了已有元素 —— 抓住就选中并拖动，不是就新建
  var tool = CFG.tool;

  /* 「鼠标」工具：不创建任何东西。点元素=选中，点空白=框选。 */
  if (tool === 'select') {
    var hs = hitTest(wp.x, wp.y);
    if (hs) {
      // 按下即选中并拖动（Shift 加选，不打断已有的多选）
      if (e.shiftKey) { if (!selHas(hs.o)) selection.push(hs); }
      else selSetOne(hs);
      dragObj = { h: hs, ox: wp.x - hs.o.x, oy: wp.y - hs.o.y };
      pointer.mode = 'move';
    } else {
      boxSel = { x0: wp.x, y0: wp.y, x1: wp.x, y1: wp.y };
      pointer.mode = 'box';
    }
    closeCtx();
    return;
  }

  var grabbed = hitTest(wp.x, wp.y);
  if (grabbed) {
    selSetOne(grabbed);                       // 选中只是为了高亮，不阻挡拖动
    dragObj = { h: grabbed, ox: wp.x - grabbed.o.x, oy: wp.y - grabbed.o.y };
    pointer.mode = 'move';
    closeCtx();
    return;
  }
  if (tool !== 'erase') selClear();           // 在空白处新建东西 → 取消选中
  if (tool === 'probe') {
    probes.push({ x: wp.x, y: wp.y, on: true, f: { phi: 1, E: 1 } });
    commit();
  } else if (tool === 'pos' || tool === 'neg') {
    charges.push({ x: wp.x, y: wp.y, q: (tool === 'pos' ? 1 : -1) * CFG.qMag });
    hardReset();
    commit();
  } else if (tool === 'particle') {
    pointer.mode = 'launch';
    dragObj = { h: null, ox: wp.x, oy: wp.y };     // 借用 dragObj 存起点
    return;
  } else if (tool === 'beam') {
    var pv = particles.length ? particles[particles.length - 1] : null;
    emitters.push({ x: wp.x, y: wp.y, dx: 1, dy: 0, q: -1, rate: 12, acc: 0,
                    speed: CFG.beamSpeed, mass: 1, life: 9 });
    markDirty(2);
    commit();
  } else if (tool === 'wall' || tool === 'dielectric') {
    dragWall = {
      x: wp.x, y: wp.y, w: 0, h: 0,
      cond: tool === 'wall', eps: CFG.wallEps
    };
    pointer.mode = 'wall';
  } else if (tool === 'wire-seg' || tool === 'wire-line' || tool === 'wire-circle') {
    dragWire = { shape: tool.slice(5), x1: wp.x, y1: wp.y, x2: wp.x, y2: wp.y };
    pointer.mode = 'wire';

  } else if (tool === 'wire-poly') {
    if (!polyDraft) polyDraft = [];
    if (polyDraft.length >= 3) {                    // 点回起点附近就闭合
      var dclose = Math.hypot(wp.x - polyDraft[0][0], wp.y - polyDraft[0][1]);
      if (dclose < 18 / cam.zoom) {
        var cx0 = 0, cy0 = 0, np = polyDraft.length;
        for (var qi = 0; qi < np; qi++) { cx0 += polyDraft[qi][0]; cy0 += polyDraft[qi][1]; }
        cx0 /= np; cy0 /= np;
        var rel = [];
        for (var qj = 0; qj < np; qj++) rel.push([polyDraft[qj][0] - cx0, polyDraft[qj][1] - cy0]);
        wires.push({ kind: 'poly', x: cx0, y: cy0, pts: rel, I: 1 });
        polyDraft = null;
        commit();
        return;
      }
    }
    polyDraft.push([wp.x, wp.y]);
    return;
  } else if (tool === 'erase') {
    eraseAt(wp.x, wp.y);
    pointer.mode = 'erase';
  }
});

cv.addEventListener('pointermove', function (e) {
  var wp = screenToWorld(e.clientX, e.clientY);
  pointer.mwx = wp.x; pointer.mwy = wp.y;   // 多边形导线的橡皮筋要用它

  if (pointer.down && e.pointerId === pointer.id) {
    if (pointer.mode === 'pan') {
      var dx = (e.clientX - pointer.x) / cam.zoom;
      var dy = (e.clientY - pointer.y) / cam.zoom;
      cam.x -= dx; cam.y -= dy;
      pointer.x = e.clientX; pointer.y = e.clientY;
      layoutGrid();
      markDirty(30);
    } else if (pointer.mode === 'box' && boxSel) {
      boxSel.x1 = wp.x; boxSel.y1 = wp.y;
      pointer.x = e.clientX; pointer.y = e.clientY;
    } else if (pointer.mode === 'wall' && dragWall) {
      dragWall.w = wp.x - dragWall.x;
      dragWall.h = wp.y - dragWall.y;
      pointer.x = e.clientX; pointer.y = e.clientY;
    } else if (pointer.mode === 'move' && dragObj) {
      var o = dragObj.h.o;
      o.x = wp.x - dragObj.ox;
      o.y = wp.y - dragObj.oy;
      if (dragObj.h.type === 'wire') {
        o.segs = null;            // 形状跟着中心走，缓存必须失效
      } else if (dragObj.h.type === 'wall') {
        snapWall(o, false);
        rebuildWalls();
        // 墙动了：解本身没变，只是边界变了，给几次 sweep 让导体重新等势。
        // 24 次太多 —— solveStep 每帧最多跑 6 次（约 11ms），拖动时直接掉 10fps。
        // 降到 8：第一帧跑 6 次、第二帧 2 次就收敛了，肉眼看不出差别。
        markDirty(8);
      } else {
        // 电荷/电子枪动了：直接用解析解重填 φ，场是当场到位的，
        // 再给几次 sweep 修正导体边界。光靠迭代追会一直落后十几帧。
        fillAnalytic();
        depositCharges();
        /* 解析解已经把 φ 填好了。没有导体时它**就是**最终解，再迭代纯属白算 ——
           实测拖动时每帧 6 次 sweep 要 11.4ms。有导体才需要 sweep 修边界。 */
        if (walls.length) markDirty(8); else pendingSweeps = 0;
      }
    } else if (pointer.mode === 'wire' && dragWire) {
      dragWire.x2 = wp.x; dragWire.y2 = wp.y;
    } else if (pointer.mode === 'launch' && dragObj) {
      dragObj.cx = wp.x; dragObj.cy = wp.y;
    } else if (pointer.mode === 'erase') {
      eraseAt(wp.x, wp.y);
    }
  }
  updateReadout(wp);
});


cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);

cv.addEventListener('wheel', function (e) {
  e.preventDefault();
  var before = screenToWorld(e.clientX, e.clientY);
  var f = Math.exp(-e.deltaY * 0.0014);
  cam.zoom *= f;
  if (cam.zoom < 0.05) cam.zoom = 0.05;
  if (cam.zoom > 30) cam.zoom = 30;
  var after = screenToWorld(e.clientX, e.clientY);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  layoutGrid();
  markDirty(40);
}, { passive: false });

/* ═══════════════ 对象级交互：命中 / 拖动 / 右键菜单 ═══════════════ */
var dragObj = null;

// 墙真正占据的格子范围 → 世界矩形。绘制、命中、物理三处共用同一套换算，
// 不会再出现「看得见 / 点得到 / 算得到」三张不一致的脸。

// 把墙的位置吸到格线上；snapSize 为真时把尺寸也吸成整数格，
// 否则拖动过程中尺寸会随取整在 N 格和 N+1 格之间跳，看起来被压扁/拉长。


var ctxEl = document.getElementById('ctx');



var presetBtnEl = document.getElementById('presetBtn');
var presetListEl = document.getElementById('presetList');

// 捕获阶段先关掉浮层，并记下「刚才是不是开着」——画布那边要用它决定这一下该不该放置
var menuWasOpen = false;
addEventListener('pointerdown', function (e) {
  var inCtx = ctxEl.contains(e.target);
  // 按钮本身也算浮层的一部分，否则点它会先被这里关掉、再被 toggle 打开，永远收不回去
  var inPreset = presetListEl.contains(e.target) || presetBtnEl.contains(e.target);
  menuWasOpen = (!inCtx && ctxEl.classList.contains('on')) ||
                (!inPreset && presetListEl.classList.contains('on'));
  if (!inCtx) closeCtx();
  if (!inPreset) presetListEl.classList.remove('on');
}, true);

presetBtnEl.addEventListener('click', function () {
  presetListEl.classList.toggle('on');
});

/* 记住各折叠组的开关状态。file:// 下 localStorage 可能被禁，全部包在 try 里 */
(function () {
  var KEY = 'emlab.panels';
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  Array.prototype.forEach.call(document.querySelectorAll('#panel details.grp'), function (d) {
    var k = d.getAttribute('data-k');
    if (!k) return;
    if (typeof saved[k] === 'boolean') d.open = saved[k];
    d.addEventListener('toggle', function () {
      saved[k] = d.open;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    });
  });
})();




