"use strict";
/* ═══════════ 交互：滑块、右键菜单、工具、指针事件、命中测试 ═══════════ */

function resize() {
  DPR = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  W = window.innerWidth;
  H = window.innerHeight;
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  /* 可视区 ≠ 画布：右侧工具面板是浮在画布上的，固定占掉一块。
     相机原来按 W/2 居中，于是场的视觉中心落在面板底下约 120px 处。
     这里量出面板实际占的宽度，后面所有居中换算都改用 VW / VH。 */
  var occR = 0;
  var pe = document.getElementById('panel');
  if (pe) {
    var pr = pe.getBoundingClientRect();
    if (pr.width > 0) occR = Math.max(0, W - pr.left + 14);
  }
  VW = Math.max(120, W - occR);
  VH = H;
  layoutGrid();
}

/* ═══════════ 选中 ═══════════ */
function selClear() { selection.length = 0; }
function selSetOne(h) { selection.length = 0; if (h) selection.push(h); }
function selHas(o) {
  for (var i = 0; i < selection.length; i++) if (selection[i].o === o) return true;
  return false;
}
function removeHit(h) {
  var arr = h.type === 'probe' ? probes
          : h.type === 'charge' ? charges
          : h.type === 'emitter' ? emitters
          : h.type === 'wall' ? walls
          : h.type === 'wire' ? wires : null;
  if (!arr) return;
  var i = arr.indexOf(h.o);
  if (i >= 0) arr.splice(i, 1);
}
function deleteSelection() {
  if (!selection.length) return false;
  for (var i = 0; i < selection.length; i++) removeHit(selection[i]);
  selClear();
  rebuildWalls(); hardReset(); commit();
  return true;
}
/* 框选：把中心落在矩形里的元素都收进来。矩形很小（点一下）就当清空。 */
function boxSelect(rect) {
  var w = Math.abs(rect.x1 - rect.x0), h = Math.abs(rect.y1 - rect.y0);
  if (w < 6 / cam.zoom && h < 6 / cam.zoom) { selClear(); return; }
  var x0 = Math.min(rect.x0, rect.x1), x1 = Math.max(rect.x0, rect.x1);
  var y0 = Math.min(rect.y0, rect.y1), y1 = Math.max(rect.y0, rect.y1);
  selClear();
  function inside(o) { return o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1; }
  charges.forEach(function (o) { if (inside(o)) selection.push({ type: 'charge', o: o }); });
  emitters.forEach(function (o) { if (inside(o)) selection.push({ type: 'emitter', o: o }); });
  wires.forEach(function (o) { if (inside(o)) selection.push({ type: 'wire', o: o }); });
  walls.forEach(function (o) {
    var cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    if (inside({ x: cx, y: cy })) selection.push({ type: 'wall', o: o });
  });
}

function endPointer(e) {
  if (e.pointerId !== pointer.id) return;
  var wasMode = pointer.mode;          // 收尾后 pointer.mode 会被清空，先记下来
  /* 指针状态必须最先把清掉。框选分支原来在这两行之前就 return 了，
     于是 pointer.down 一直是 true，下一次 pointerdown 被
     `if (pointer.down) return;` 整个吞掉 ——
     表现为框选后要右键两次、取消要两次、下一步操作还要再点一次。 */
  pointer.down = false;
  pointer.id = -1;

  if (wasMode === 'box' && boxSel) {
    boxSelect(boxSel);
    boxSel = null;
    pointer.mode = null;
    return;
  }

  if (pointer.mode === 'launch' && dragObj) {
    var wp3 = screenToWorld(e.clientX, e.clientY);
    // 世界单位 → 米（和比例尺同一个 MM），再除以时间常数
    var dvx = (wp3.x - dragObj.ox) * MM / LAUNCH_TAU;
    var dvy = (wp3.y - dragObj.oy) * MM / LAUNCH_TAU;
    var sp3 = Math.sqrt(dvx * dvx + dvy * dvy);
    if (sp3 > LAUNCH_MAX) {                              // 只做安全上限，不提前饱和
      dvx *= LAUNCH_MAX / sp3; dvy *= LAUNCH_MAX / sp3;
    }
    spawnParticle(dragObj.ox, dragObj.oy, dvx, dvy, CFG.pQ === undefined ? 1 : CFG.pQ);   // 只点击就是 0 初速
    dragObj = null;
  }
  if (pointer.mode === 'move' && dragObj) {
    if (dragObj.h.type === 'wall') { rebuildWalls(); }
    hardReset();
    dragObj = null;
    commit();                          // 拖动结束：位置变化要能撤销
  }
  if (pointer.mode === 'wire' && dragWire) {
    var wdx = dragWire.x2 - dragWire.x1, wdy = dragWire.y2 - dragWire.y1;
    var wlen = Math.sqrt(wdx * wdx + wdy * wdy);
    var shape = dragWire.shape;
    if (shape === 'circle') {
      wires.push({ kind: 'circle', x: dragWire.x1, y: dragWire.y1,
                   r: Math.max(20, wlen), I: 1 });
    } else if (shape === 'line') {
      if (wlen < 20) { wdx = 0; wdy = -1; }
      wires.push({ kind: 'line', x: dragWire.x1, y: dragWire.y1,
                   ang: Math.atan2(wdy, wdx) * 180 / Math.PI, I: 1 });
    } else {
      if (wlen < 20) { wlen = 220; wdx = 0; wdy = -1; }
      wires.push({
        kind: 'seg',
        x: (dragWire.x1 + dragWire.x2) / 2,
        y: (dragWire.y1 + dragWire.y2) / 2,
        len: wlen,
        ang: Math.atan2(wdy, wdx) * 180 / Math.PI,
        I: 1
      });
    }
    dragWire = null;
    commit();                          // 新建导线
  }
  if (pointer.mode === 'wall' && dragWall) {
    var w = dragWall;
    if (w.w < 0) { w.x += w.w; w.w = -w.w; }
    if (w.h < 0) { w.y += w.h; w.h = -w.h; }
    if (w.w > 2 && w.h > 2) {
      var nw = { x: w.x, y: w.y, w: w.w, h: w.h, cond: w.cond, eps: w.eps };
      snapWall(nw, true);
      walls.push(nw);
      rebuildWalls(); hardReset();
      commit();                        // 新建墙 / 介质
    }
    dragWall = null;
  }
  if (wasMode === 'erase') commit();   // 擦除：一次拖动只记一步
  pointer.mode = null;
}

function hitTest(wx, wy) {
  var r = 20 / cam.zoom;
  /* 探针排在最前：它比电荷小得多，两个叠在一起时应该先抓到探针。 */
  for (var pi = probes.length - 1; pi >= 0; pi--) {
    var pb = probes[pi];
    if (Math.abs(pb.x - wx) < r && Math.abs(pb.y - wy) < r) return { type: 'probe', i: pi, o: pb };
  }
  for (var i = charges.length - 1; i >= 0; i--) {
    var c = charges[i];
    if (Math.abs(c.x - wx) < r && Math.abs(c.y - wy) < r) return { type: 'charge', i: i, o: c };
  }
  for (var j = emitters.length - 1; j >= 0; j--) {
    var e = emitters[j];
    if (Math.abs(e.x - wx) < r && Math.abs(e.y - wy) < r) return { type: 'emitter', i: j, o: e };
  }
  var rw2 = 12 / cam.zoom;
  for (var wi = wires.length - 1; wi >= 0; wi--) {
    var ww = wires[wi], segs = wireSegs(ww);
    for (var si = 0; si < segs.length; si++) {
      var ee = segs[si];
      var dx = ee.x2 - ee.x1, dy = ee.y2 - ee.y1;
      var ll = dx * dx + dy * dy;
      var tt = ll > 0 ? ((wx - ee.x1) * dx + (wy - ee.y1) * dy) / ll : 0;
      tt = Math.max(0, Math.min(1, tt));
      var qx = ee.x1 + tt * dx - wx, qy = ee.y1 + tt * dy - wy;
      if (Math.sqrt(qx * qx + qy * qy) < rw2) return { type: 'wire', i: wi, o: ww };
    }
  }
  var rw = 5 / cam.zoom;                  // 墙是实心块，不需要 20 那么宽松的抓取余量
  for (var k = walls.length - 1; k >= 0; k--) {
    var w = walls[k];
    var rc = wallCells(w);
    if (wx > rc.x - rw && wx < rc.x + rc.w + rw && wy > rc.y - rw && wy < rc.y + rc.h + rw)
      return { type: 'wall', i: k, o: w };
  }
  return null;
}

function closeCtx() {
  if (ctxEl.classList.contains('on')) { ctxEl.classList.remove('on'); commit(); }
}

/* 多选时的简化菜单：只有「已选 N 个」和删除。 */
/* 把菜单夹在视口里。之前只有调用没有定义 —— 元素菜单一直在抛
   ReferenceError，只是它抛在最后一行、菜单内容已经画完了，所以看着像正常。
   背景菜单是我新加的调用点，才发现这个洞。 */
function clampCtx() {
  var r = ctxEl.getBoundingClientRect();
  var x = parseFloat(ctxEl.style.left) || 0;
  var y = parseFloat(ctxEl.style.top) || 0;
  var maxX = window.innerWidth - r.width - 8;
  var maxY = window.innerHeight - r.height - 8;
  if (x > maxX) x = maxX;
  if (y > maxY) y = maxY;
  if (x < 8) x = 8;
  if (y < 8) y = 8;
  ctxEl.style.left = x + 'px';
  ctxEl.style.top = y + 'px';
}

function openCtxMulti(sx, sy) {
  ctxEl.innerHTML = '';
  ctxEl.classList.add('on');
  var d = document.createElement('div');
  d.className = 'ch';
  d.textContent = WebfunI18n.t('ctx.selected', selection.length);
  ctxEl.appendChild(d);
  var b = document.createElement('button');
  b.textContent = WebfunI18n.t('ctx.delete');
  b.onclick = function () { deleteSelection(); closeCtx(); };
  ctxEl.appendChild(b);
  ctxEl.style.left = sx + 'px';
  ctxEl.style.top = sy + 'px';
  clampCtx();
}

/* 右键点在背景上（没命中任何物件）时弹这个。
   原来右键背景什么都不出，用户只能去左边面板里翻滑块。 */
function openCtxBg(sx, sy) {
  ctxEl.innerHTML = '';
  ctxEl.classList.add('on');
  function head(t) {
    var d = document.createElement('div'); d.className = 'ch'; d.textContent = t;
    ctxEl.appendChild(d);
  }
  /* 滑块 + 数字输入框，和左侧面板的 bindSlider 一个套路：
     滑块粗调、数字框精调，两边互相同步。原来只有只读文字，改不了精确值。 */
  function slider(label, min, max, step, val, fmt, onIn) {
    var row = document.createElement('div'); row.className = 'sl';
    var lb = document.createElement('label'); lb.textContent = label;
    var inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    var num = document.createElement('input');
    num.type = 'number'; num.className = 'v'; num.step = step; num.value = val;
    inp.addEventListener('input', function () {
      num.value = inp.value;
      onIn(parseFloat(inp.value));
      if (typeof stateDirty === 'function') stateDirty();
    });
    num.addEventListener('change', function () {
      var v = parseFloat(num.value);
      if (isNaN(v)) { num.value = inp.value; return; }
      inp.value = v;
      onIn(v);
      if (typeof stateDirty === 'function') stateDirty();
    });
    row.appendChild(lb); row.appendChild(inp); row.appendChild(num);
    ctxEl.appendChild(row);
  }
  head(WebfunI18n.t('ctx.bg'));
  slider(WebfunI18n.t('ctx.bgE'), 0, 20000, 10, CFG.E0,
         function (v) { return v.toFixed(0); },
         function (v) {
           CFG.E0 = v;
           clearScales();
           fillAnalytic(); depositCharges(); markDirty(4);
         });
  slider(WebfunI18n.t('ctx.bgEdir'), 0, 359, 1, CFG.Edir,
         function (v) { return v.toFixed(0); },
         function (v) {
           CFG.Edir = v; clearScales(); fillAnalytic(); depositCharges(); markDirty(4);
         });
  slider(WebfunI18n.t('ctx.bgB'), -2, 2, 0.01, CFG.B0,
         function (v) { return v.toFixed(2); },
         function (v) { CFG.B0 = v; psiKick(); markDirty(2); });
  /* 下面两个各占一整行（#ctx button 是 block 级、flex:1 在这里不起并排作用） */
  var pb = document.createElement('button');
  pb.textContent = WebfunI18n.t('ctx.bgProg');
  pb.style.marginTop = '8px';
  pb.onclick = function () { closeCtx(); openProgBg(); };
  ctxEl.appendChild(pb);
  var cb = document.createElement('button');
  cb.textContent = WebfunI18n.t('ctx.bgClear');
  cb.className = 'del';
  cb.style.marginTop = '6px';
  cb.onclick = function () {
    charges.length = 0; walls.length = 0; wires.length = 0;
    emitters.length = 0; particles.length = 0; probes.length = 0;
    CFG.E0 = 0; CFG.Edir = 0; CFG.B0 = 0;
    CFG.pOn = false; CFG.p = ''; CFG._past = null;
    if (typeof lastPreset !== 'undefined') lastPreset = null;
    if (typeof resetUI === 'function') resetUI();
    rebuildWalls(); hardReset(); psiKick();
    if (typeof refreshCap === 'function') refreshCap();
    commit(); closeCtx();
  };
  ctxEl.appendChild(cb);
  ctxEl.style.left = sx + 'px';
  ctxEl.style.top = sy + 'px';
  clampCtx();
}

function openCtx(hit, sx, sy) {
  ctxEl.innerHTML = '';
  ctxEl.classList.add('on');

  function head(t) {
    var d = document.createElement('div');
    d.className = 'ch';
    d.textContent = t;
    ctxEl.appendChild(d);
  }
  function slider(label, min, max, step, val, fmt, onIn) {
    var row = document.createElement('div'); row.className = 'sl';
    var lb = document.createElement('label'); lb.textContent = label;
    var inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    var num2 = document.createElement('input');
    num2.type = 'number'; num2.className = 'num';
    num2.min = min; num2.max = max; num2.step = step; num2.value = val;
    num2.style.width = '52px';
    inp.addEventListener('input', function () {
      num2.value = inp.value;
      onIn(parseFloat(inp.value));
      if (typeof stateDirty === 'function') stateDirty();   // 参数变了 → 地址栏要跟着变
    });
    num2.addEventListener('change', function () {
      var nv = parseFloat(num2.value);
      if (isNaN(nv)) { num2.value = inp.value; return; }
      // 数字框允许超出滑块量程
      inp.value = Math.max(min, Math.min(max, nv));
      onIn(nv);
    });
    row.appendChild(lb); row.appendChild(inp); row.appendChild(num2);
    ctxEl.appendChild(row);
  }
  function buttons(list) {
    var row = document.createElement('div'); row.className = 'btns';
    list.forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.t;
      if (b.cls) el.className = b.cls;
      el.addEventListener('click', function () { b.fn(); });
      row.appendChild(el);
    });
    ctxEl.appendChild(row);
  }

  /* 复选框组：探针要「多选探测项」，一套就够了。 */
  function checks(list) {
    var box = document.createElement('div');
    box.className = 'cks';
    list.forEach(function (c) {
      var row = document.createElement('label');
      row.className = 'ck';
      var inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = !!c.on;
      inp.addEventListener('change', function () { c.fn(inp.checked); });
      var sp = document.createElement('span');
      sp.textContent = c.t;
      row.appendChild(inp);
      row.appendChild(sp);
      box.appendChild(row);
    });
    ctxEl.appendChild(box);
  }

  if (hit.type === 'probe') {
    var pb = hit.o;
    head(WebfunI18n.t('ctx.probe'));
    if (!pb.f) pb.f = {};
    buttons([
      { t: WebfunI18n.t(pb.on ? 'ctx.probeOff' : 'ctx.probeOn'),
        fn: function () { pb.on = !pb.on; closeCtx(); commit(); } }
    ]);
    var subh = document.createElement('div');
    subh.className = 'ch';
    subh.textContent = WebfunI18n.t('ctx.probeFields');
    ctxEl.appendChild(subh);
    checks(PROBE_ROWS.map(function (r) {
      return {
        t: WebfunI18n.t('field.' + r.k),
        on: !!pb.f[r.k],
        fn: function (v) { pb.f[r.k] = v ? 1 : 0; }
      };
    }));
    buttons([
      { t: WebfunI18n.t('ctx.delete'), cls: 'del',
        fn: function () { probes.splice(hit.i, 1); closeCtx(); commit(); } }
    ]);
  } else if (hit.type === 'charge') {
    var c = hit.o;
    head(c.q > 0 ? WebfunI18n.t('ctx.chargePos') : WebfunI18n.t('ctx.chargeNeg'));
    slider(WebfunI18n.t('ctx.chargeQ'), 0.2, 6, 0.1, Math.abs(c.q), function (v) { return v.toFixed(1); },
      function (v) { c.q = (c.q > 0 ? 1 : -1) * v; hardReset(); });
    buttons([
      { t: WebfunI18n.t('ctx.flip'), fn: function () { c.q = -c.q; hardReset(); closeCtx(); } },
      { t: WebfunI18n.t('ctx.delete'), cls: 'del', fn: function () { charges.splice(hit.i, 1); hardReset(); closeCtx(); } },
    ]);
  } else if (hit.type === 'emitter') {
    var e = hit.o;
    head(WebfunI18n.t('ctx.emitter'));
    slider(WebfunI18n.t('ctx.speed'), 0.2, 2.5, 0.1, e.speed, function (v) { return v.toFixed(1); },
      function (v) { e.speed = v; });
    slider(WebfunI18n.t('ctx.rate'), 2, 40, 1, e.rate, function (v) { return String(v | 0); },
      function (v) { e.rate = v; });
    slider(WebfunI18n.t('ctx.particleMass'), 1, 40, 1, e.mass === undefined ? 1 : e.mass,
      function (v) { return v.toFixed(0); },
      function (v) { e.mass = v; });
    slider(WebfunI18n.t('ctx.particleLife'), 1, 60, 1, e.life === undefined ? 9 : e.life,
      function (v) { return v.toFixed(0) + 's'; },
      function (v) { e.life = v; });
    slider(WebfunI18n.t('ctx.direction'), 0, 359, 1, Math.round((Math.atan2(e.dy, e.dx) * 180 / Math.PI + 360) % 360),
      function (v) { return v.toFixed(0) + '°'; },
      function (v) { var a = v * Math.PI / 180; e.dx = Math.cos(a); e.dy = Math.sin(a); });
    slider(WebfunI18n.t('ctx.charge'), -1, 1, 2, e.q > 0 ? 1 : -1,
      function (v) { return v > 0 ? WebfunI18n.t('ctx.positive') : WebfunI18n.t('ctx.negative'); },
      function (v) { e.q = v; });
    buttons([
      { t: WebfunI18n.t('ctx.delete'), cls: 'del', fn: function () { emitters.splice(hit.i, 1); closeCtx(); } },
    ]);
  } else if (hit.type === 'wire') {
    var ww2 = hit.o;
    head(WebfunI18n.t('ctx.wireHead', ww2.power === false ? WebfunI18n.t('ctx.powerOff') : fmtCurrent(wireCurrent(ww2)))
       + (ww2.turns > 1 ? WebfunI18n.t('ctx.turnsSuffix', ww2.turns) : ''));
    slider(WebfunI18n.t('ctx.current'), -5, 5, 0.5, ww2.I, function (v) { return v.toFixed(1); },
      function (v) { ww2.I = v; });
    var kd = ww2.kind || 'seg';
    if (kd === 'circle') {
      slider(WebfunI18n.t('ctx.radius'), 20, 400, 10, ww2.r, function (v) { return (v | 0) + ' mm'; },
        function (v) { ww2.r = v; ww2.segs = null; });
    } else if (kd === 'poly') {
      // 多边形形状由顶点决定，不提供滑块
    } else {
      slider(WebfunI18n.t('ctx.length'), 40, 600, 20, ww2.len || 200, function (v) { return (v | 0) + ' mm'; },
        function (v) { ww2.len = v; ww2.segs = null; });
      slider(WebfunI18n.t('ctx.angle'), 0, 359, 1, ww2.ang || 0, function (v) { return (v | 0) + '°'; },
        function (v) { ww2.ang = v; ww2.segs = null; });
      slider(WebfunI18n.t('ctx.infinite'), 0, 1, 1, kd === 'line' ? 1 : 0, function (v) { return v ? WebfunI18n.t('ctx.yes') : WebfunI18n.t('ctx.no'); },
        function (v) {
          ww2.kind = v >= 0.5 ? 'line' : 'seg';
          ww2.segs = null;
        });
    }
    /* 匝数只有「密绕线圈」才有意义（自感 ∝ N²、电动势 ∝ N）。
       直导线和无限长导线是单根的，给匝数没有物理含义。 */
    if (kd === 'circle' || kd === 'poly') {
      slider(WebfunI18n.t('ctx.turnsN'), 1, 500, 1, ww2.turns === undefined ? 1 : ww2.turns,
        function (v) { return WebfunI18n.t('ctx.turnsVal', (v | 0)); },
        function (v) { ww2.turns = v; ww2._Lsegs = null; });
    }
    /* 电阻对所有导线都成立：闭合回路靠它做 RL 方程，直导线也有自感，
       一样要靠 R 决定电流怎么建立。原来只给圆环/多边形，是个漏。 */
    // SI：真实线圈电阻在 0.01~10 Ω（1mm 半径铜线 1m 约 5.4 mΩ）
    slider(WebfunI18n.t('ctx.resistance'), 0.001, 20, 0.001, ww2.R === undefined ? 0.2 : ww2.R,
      function (v) { return v < 1 ? (v * 1000).toFixed(1) + ' mΩ' : v.toFixed(2) + ' Ω'; },
      function (v) { ww2.R = v; });
    buttons([
      { t: ww2.closed ? WebfunI18n.t('ctx.openLoop') : WebfunI18n.t('ctx.closeLoop'), fn: function () {
          ww2.closed = !ww2.closed;
          ww2._phiPrev = undefined; ww2._Lsegs = null; ww2._La = undefined;
          closeCtx();
        } },
      { t: WebfunI18n.t('ctx.reverse'), fn: function () { ww2.I = -ww2.I; closeCtx(); } },
      { t: ww2.power === false ? WebfunI18n.t('ctx.powerOn') : WebfunI18n.t('ctx.powerCut'), fn: function () {
          ww2.power = ww2.power === false;
          ww2.segs = null;
          closeCtx();
        } },
      { t: WebfunI18n.t('ctx.delete'), cls: 'del', fn: function () { wires.splice(hit.i, 1); closeCtx(); } },
    ]);
  } else if (hit.type === 'wall') {
    var w = hit.o;
    head(w.cond ? WebfunI18n.t('ctx.wallCond') : WebfunI18n.t('ctx.wallDielectric'));
    if (!w.cond) {
      slider(WebfunI18n.t('ctx.epsr'), 1, 12, 0.5, w.eps, function (v) { return v.toFixed(1); },
        function (v) { w.eps = v; rebuildWalls(); hardReset(); });
    }
    if (w.cond) {
      slider(WebfunI18n.t('ctx.grounded'), 0, 1, 1, w.grounded ? 1 : 0, function (v) { return v ? WebfunI18n.t('ctx.yes') : WebfunI18n.t('ctx.no'); },
        function (v) { w.grounded = v >= 0.5; hardReset(); });
    }
    buttons([
      { t: w.cond ? WebfunI18n.t('ctx.toDielectric') : WebfunI18n.t('ctx.toMetal'), fn: function () {
          w.cond = !w.cond; rebuildWalls(); hardReset(); closeCtx();
        } },
      { t: WebfunI18n.t('ctx.delete'), cls: 'del', fn: function () {
          walls.splice(hit.i, 1); rebuildWalls(); hardReset(); closeCtx();
        } },
    ]);
  }

  /* 这一行放「编程」和「图表」。
     编程只对元素有意义（探针是纯读数物件，没有可执行状态）；
     图表对谁都适用，探针也能画它的读数历史。
     所以 prow 无条件建，里面有什么按类型决定，空的就整行不挂。 */
  var prow = document.createElement('div');
  prow.className = 'btns';
  if (hit.type !== 'probe') {
  var pbtn = document.createElement('button');
  if (hit.o.p) {
    /* 有没有程序、在不在跑，只在菜单里说。
       之前画面上给这类元素点过一个小方块，飘在元素外面看着像渲染残留，去掉了。 */
    pbtn.textContent = WebfunI18n.t('ctx.progEdit', hit.o.pOn === false ? WebfunI18n.t('ctx.progPaused') : WebfunI18n.t('ctx.progRunning'));
    pbtn.className = 'prog-on';
  } else {
    pbtn.textContent = WebfunI18n.t('ctx.progNew');
  }
  pbtn.addEventListener('click', function () { closeCtx(); openProg(hit.type, hit.o); });
  prow.appendChild(pbtn);
  }
  /* 图表和编程同一行，各占一半（.btns 是 flex，button 本身 flex:1）。
     探针没有编程按钮，那一行只有图表一个，自然占满。 */
  if (typeof openChart === 'function' && CHART_VARS && CHART_VARS[hit.type]) {
    var cbtn = document.createElement('button');
    cbtn.textContent = WebfunI18n.t('ctx.chart');
    cbtn.onclick = function () { closeCtx(); openChart(hit.type, hit.o); };
    prow.appendChild(cbtn);
  }
  if (prow.children.length) ctxEl.appendChild(prow);

  // 贴近光标摆位，别超出窗口
  var r = ctxEl.getBoundingClientRect();
  var x = Math.min(sx, window.innerWidth - r.width - 10);
  var y = Math.min(sy, window.innerHeight - r.height - 10);
  ctxEl.style.left = x + 'px';
  ctxEl.style.top = y + 'px';
}

/* ═══════════ 元素编程框 ═══════════ */
var progTarget = null, progTargetType = null, progWasPaused = false, progSavedTimer = null;

/* 元素名只存键后缀，渲染时拼成 prog.el.<后缀>（词典在 i18n.zh.js）。 */
var PROG_TITLE = { wire: 'wire', charge: 'charge', emitter: 'emitter', wall: 'wall' };

/* 变量说明：符号 / 含义键后缀 / 单位。
   含义走词典 prog.doc.<元素>.<后缀>；单位以 unit. 开头的是需要翻译的写法（匝、度、个/s、无量纲），
   其余（A、Ω、mm、s、m/s）本身就是国际写法，直接显示。
   物理量一律 SI；位置和尺寸用世界坐标 mm —— 就是比例尺上那个 mm，
   整台 lab 的几何都用它，程序里也一样，换成 m 会和画面对不上。 */
/* wire 的变量表按导线类型给 —— 直导线不列匝数半径，圆圈不列长度角度。 */
function progDocWire(o) {
  var kd = (o && o.kind) || 'seg';
  var r = [['I', 'I', 'A'], ['R', 'R', 'Ω'], ['x / y', 'xy', 'mm']];
  if (kd === 'circle') r.push(['r', 'r', 'mm'], ['turns', 'turns', 'unit.turns']);
  else if (kd === 'poly') r.push(['turns', 'turns', 'unit.turns']);
  else r.push(['len', 'len', 'mm'], ['ang', 'ang', 'unit.deg']);
  return r;
}

var PROG_DOC = {
  bg: [
    ['E0', 'bgE0', 'V/m'],
    ['Edir', 'bgEdir', 'unit.deg'],
    ['B0', 'bgB0', 'T'],
    ['Bsign', 'bgBsign', '±1']
  ],
  wire: [
    ['I', 'I', 'A'],
    ['turns', 'turns', 'unit.turns'],
    ['R', 'R', 'Ω'],
    ['len', 'len', 'mm'],
    ['ang', 'ang', 'unit.deg'],
    ['x / y', 'xy', 'mm'],
    ['r', 'r', 'mm']
  ],
  emitter: [
    ['Angle', 'Angle', 'unit.deg'],
    ['speed', 'speed', 'm/s'],
    ['rate', 'rate', 'unit.perSec'],
    ['mass', 'mass', '× 1e-12 kg'],
    ['life', 'life', 's'],
    ['q', 'q', '× 1 pC'],
    ['x / y', 'xy', 'mm']
  ],
  charge: [
    ['q', 'q', '× 1 nC/m'],
    ['x / y', 'xy', 'mm']
  ],
  wall: [
    ['eps', 'eps', 'unit.dimensionless'],
    ['x / y', 'xy', 'mm'],
    ['w / h', 'wh', 'mm']
  ]
};

/* 示例：文案键后缀 + 代码。代码本身不动，键拼成 prog.ex.<后缀>。 */
var PROG_EXAMPLES = {
  bg: [
    ['bg.ac', 'E0 = 200 * sin(2 * pi * t)'],
    ['bg.rot', 'Edir = 90 * t'],
    ['bg.drift', 'E0 = 100' + String.fromCharCode(10) + 'Edir = 30 * t'],
  ],
  wire: [
    ['wire.ac', 'I = 3 * sin(2 * pi * t)'],
    ['wire.swap', 'I = 3 * sin(pi * t)'],
    ['wire.ramp', 'I = 0.5 * t']
  ],
  emitter: [
    ['emitter.spin', 'Angle += 1'],
    ['emitter.swing', 'Angle = 90 * sin(t)'],
    ['emitter.accel', 'Angle += 2 + t']
  ],
  charge: [
    ['charge.osc', 'x = 120 * sin(t)'],
    ['charge.circle', 'x = 80 * cos(2 * t)' + String.fromCharCode(10) + 'y = 80 * sin(2 * t)'],
    ['charge.pulse', 'q = 3 * sin(2 * t)']
  ],
  wall: [
    ['wall.eps', 'eps = 3 + 2 * sin(t)'],
    ['wall.move', 'x = -100 + 60 * sin(t)']
  ]
};

/* 单位格：以 unit. 开头的是要翻译的写法，其余原样显示。 */
function progUnitText(u) {
  return u.indexOf('unit.') === 0 ? WebfunI18n.t('unit.' + u.slice(5)) : u;
}

function progDocHTML(type) {
  var rows = (type === 'wire') ? progDocWire(progTarget) : (PROG_DOC[type] || []);
  var h = '<table><tr><th>' + WebfunI18n.t('prog.doc.var') + '</th><th>'
        + WebfunI18n.t('prog.doc.meaning') + '</th><th>' + WebfunI18n.t('prog.doc.unit') + '</th></tr>';
  for (var i = 0; i < rows.length; i++) {
    h += '<tr><td>' + rows[i][0] + '</td><td>'
       + WebfunI18n.t('prog.doc.' + type + '.' + rows[i][1]) + '</td><td>'
       + progUnitText(rows[i][2]) + '</td></tr>';
  }
  h += '<tr><td>t</td><td>' + WebfunI18n.t('prog.doc.time') + '</td><td>s</td></tr>';
  h += '</table>';
  return h;
}

function showProgErr(msg) {
  var el = document.getElementById('progErr');
  if (!el) return;
  el.textContent = msg || '';
  el.style.display = msg ? 'block' : 'none';
}

function progSrcTrim() {
  return document.getElementById('progSrc').value.replace(/^\s+|\s+$/g, '');
}

/* 编程框里所有静态文案：标题、变量提示、变量表、示例按钮。
   打开时填一次，切语言时再填一次 —— 文本框里用户写的东西一个字不动。 */
function fillProgTexts(type) {
  /* 背景场不是「元素」，用专门的标题，别套「元素 · 编程」的模板。 */
  document.getElementById('progTitle').textContent = (type === 'bg')
    ? WebfunI18n.t('prog.title.bg')
    : WebfunI18n.t('prog.titleFor', WebfunI18n.t('prog.el.' + (PROG_TITLE[type] || 'generic')));
  document.getElementById('progVars').textContent = WebfunI18n.t('prog.varsNote');
  document.getElementById('progDoc').innerHTML = progDocHTML(type);
  var ex = document.getElementById('progEx');
  ex.innerHTML = '';
  var list = PROG_EXAMPLES[type] || [];
  for (var i = 0; i < list.length; i++) {
    (function (p) {
      var b = document.createElement('button');
      b.textContent = WebfunI18n.t('prog.ex.' + p[0]);
      b.onclick = function () {
        document.getElementById('progSrc').value = p[1];
        document.getElementById('progSrc').focus();
      };
      ex.appendChild(b);
    })(list[i]);
  }
}

/* 切语言时重画开着的编程框（背景 / 右键菜单都是临时的，不用管）。 */
function refreshProgTexts() {
  if (!progTarget || !progTargetType) return;
  var box = document.getElementById('prog');
  if (!box || box.style.display !== 'flex') return;
  fillProgTexts(progTargetType);
}

/* 打开面板就把 lab 暂停 —— 边看边改，画面不会一边跑一边变。
   关闭时恢复打开前的状态。 */
/* 背景场的编程框。CFG 本来不是元素，但编程机制只认「一个带 p / pOn
   的对象」，所以直接把 CFG 当目标用 —— 参数名和 PROG_SCOPE.bg 对得上。 */
function openProgBg() {
  if (!CFG.p) CFG.p = '';
  openProg('bg', CFG);
}

function openProg(type, o) {
  var box = document.getElementById('prog');
  if (!box || !PROG_SCOPE[type]) return;
  progTarget = o;
  progTargetType = type;
  progWasPaused = CFG.paused;
  CFG.paused = true;
  fillProgTexts(type);
  document.getElementById('progSrc').value = o.p || '';
  document.getElementById('progSaved').className = '';
  showProgErr(o._perr || '');
  document.getElementById('progConfirm').classList.remove('on');
  box.style.display = 'flex';
  document.getElementById('progSrc').focus();
}

/* 编程框是模态的：开着的时候画布快捷键一律不响应，
   否则焦点一离开文本框，空格就会去切暂停、退格会去删选中的元素。 */
function progPanelOpen() {
  var b = document.getElementById('prog');
  return !!b && b.style.display === 'flex';
}

function closeProg() {
  var box = document.getElementById('prog');
  if (box) box.style.display = 'none';
  document.getElementById('progConfirm').classList.remove('on');
  CFG.paused = progWasPaused;
}

/* 保存。closeAfter=false 是「保存」，true 是「完成」（保存并关闭）。
   空内容等于把这个元素的程序去掉。 */
function progApply(closeAfter) {
  if (!progTarget) return;
  var v = progSrcTrim();
  try {
    if (!v) {
      progTarget.p = '';
      progTarget.pOn = false;
      progTarget._past = null;
      progTarget._pDrive = false;      // 交还给 RL 方程
    } else {
      progTarget.p = v;
      progTarget._past = progParse(v);
      progTarget.pOn = true;
    }
    progTarget._perr = '';
    showProgErr('');
    commit();
    if (closeAfter) { closeProg(); return; }
    var s = document.getElementById('progSaved');
    s.className = 'on';
    if (progSavedTimer) clearTimeout(progSavedTimer);
    progSavedTimer = setTimeout(function () { s.className = ''; }, 1200);
  } catch (err) {
    showProgErr(String((err && err.message) || err));
  }
}

/* 右上角的 × / Esc / 点空白：不保存。改过了就先问一句。 */
function progExit() {
  if (!progTarget) { closeProg(); return; }
  if (progSrcTrim() !== String(progTarget.p || '').replace(/^\s+|\s+$/g, '')) {
    document.getElementById('progConfirm').classList.add('on');
    return;
  }
  closeProg();
}

(function bindProg() {
  var box = document.getElementById('prog');
  if (!box) return;
  document.getElementById('progClose').onclick = progExit;
  document.getElementById('progSave').onclick = function () { progApply(false); };
  document.getElementById('progDone').onclick = function () { progApply(true); };
  document.getElementById('progConfirmYes').onclick = function () { closeProg(); };
  document.getElementById('progConfirmNo').onclick = function () {
    document.getElementById('progConfirm').classList.remove('on');
  };
  box.addEventListener('click', function (e) { if (e.target === box) progExit(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    /* 帮助面板可能叠在编程框上面（点 ? 打开的那个）。它在最上层，
       先让帮助关掉自己，这一下不要连带把编程框也关了。 */
    var hp = document.getElementById('help');
    if (hp && hp.style.display === 'flex') return;
    var c = document.getElementById('progConfirm');
    if (c && c.classList.contains('on')) { c.classList.remove('on'); return; }
    if (box.style.display === 'flex') progExit();
  });
})();

function eraseAt(wx, wy) {
  var r = 18 / cam.zoom;
  var hit = false;
  for (var i = charges.length - 1; i >= 0; i--) {
    if (Math.abs(charges[i].x - wx) < r && Math.abs(charges[i].y - wy) < r) {
      charges.splice(i, 1); hit = true;
    }
  }
  for (var j = walls.length - 1; j >= 0; j--) {
    var w = walls[j];
    if (wx > w.x - r && wx < w.x + w.w + r && wy > w.y - r && wy < w.y + w.h + r) {
      walls.splice(j, 1); hit = true;
    }
  }
  for (var k = emitters.length - 1; k >= 0; k--) {
    if (Math.abs(emitters[k].x - wx) < r && Math.abs(emitters[k].y - wy) < r) {
      emitters.splice(k, 1); hit = true;
    }
  }
  if (hit) { rebuildWalls(); hardReset(); }
}

/* 只在值真的变了才写 DOM。原来是每帧无条件赋 textContent ——
   哪怕数字一模一样，赋值也会让浏览器把这些节点标记成脏、触发重排，
   鼠标移动时整条顶栏跟着抖。 */
function setTextIfChanged(el, v) {
  if (el && el.textContent !== v) el.textContent = v;
}

function updateReadout(wp) {
  /* 鼠标所在的世界坐标（mm，0.1 mm 分辨率）。
     放在函数最前面：它只依赖 wp，不依赖下面那些场量。 */
  var ex0 = document.getElementById('rX'), ey0 = document.getElementById('rY');
  setTextIfChanged(ex0, wp.x.toFixed(1));
  setTextIfChanged(ey0, wp.y.toFixed(1));
  var f = fieldAtWorld(wp.x, wp.y);
  var v = phiAtGrid(f.gx, f.gy) * V_PER_PHI;
  var em = Math.sqrt(f.ex * f.ex + f.ey * f.ey) * VM_PER_E;
  var gx = Math.round(f.gx), gy = Math.round(f.gy);
  var ep = 1;
  if (gx >= 0 && gy >= 0 && gx < GX && gy < GY) {
    var k = gy * GX + gx;
    ep = kind[k] === KIND_COND ? 1e9 : eps[k];
  }
  setTextIfChanged(document.getElementById('rPhi'), fmtNum(v) + '');
  setTextIfChanged(document.getElementById('rE'), fmtNum(em) + '');
  setTextIfChanged(document.getElementById('rEps'), ep > 1e8 ? '∞' : ep.toFixed(1));
  setTextIfChanged(document.getElementById('rB'), fmtB(bzTotalAtWorld(wp.x, wp.y)));
}

/* B 的量级跨度太大（导线 1e-5 T，运动电荷 1e-15 T），
   固定小数位只能显示 0.0000，所以小值一律走科学计数法。 */
function fmtB(v) {
  if (v === 0) return '0';
  var a = Math.abs(v);
  if (a >= 1e-3) return v.toFixed(4);
  return v.toExponential(1);
}

function fmtNum(v) {
  var a = Math.abs(v);
  if (a < 0.001) return v.toFixed(4);
  if (a < 1) return v.toFixed(3);
  if (a < 100) return v.toFixed(2);
  if (a < 10000) return v.toFixed(1);
  return v.toExponential(1);
}

function fitNum(el) {
  var s = String(el.value);
  el.style.width = Math.max(26, s.length * 7 + 12) + 'px';
}

function bindSlider(id, numId, fn) {
  var el = document.getElementById(id);
  var num = numId ? document.getElementById(numId) : null;
  /* 面板删掉之后对应的 input 就不存在了。这里不判空的话，
     main.js 里那一串 bindSlider 会在启动时抛 TypeError，
     后面的 requestAnimationFrame(loop) 根本不会执行 —— 整页白屏。 */
  if (!el) return;

  /* 滑块只负责粗调，数字框才是精确输入。
     所以数字框**不设上限** —— 之前按 num.max 裁剪，「质量」滑块到 400
     就再也输不进 500，等于把数字框变成了滑块的附属品。
     只守 HTML 里声明的下限（质量/寿命 ≥ 1、拖尾 ≥ 0 这些真实约束）。 */
  function apply(v, fromNum) {
    if (!isFinite(v)) return;              // 打到一半的 "-"、"1e" 直接忽略
    if (fromNum) {
      var lo = (num && num.min !== '') ? parseFloat(num.min) : -Infinity;
      if (isFinite(lo)) v = Math.max(lo, v);
      if (el) el.value = v;                // 超量程时浏览器把滑块停在自己那一端
    } else {
      v = Math.max(parseFloat(el.min), Math.min(parseFloat(el.max), v));
      el.value = v;
      // 只有拖滑块时才回写数字框，免得打字打到一半被改写
      if (num) { num.value = Math.round(v * 100) / 100; fitNum(num); }
    }
    if (num) fitNum(num);        // 不管值从哪来，框宽都要跟得上（5 位数会被裁成 3 位）
    fn(v);
  }

  el.addEventListener('input', function () { apply(parseFloat(el.value), false); });
  el.addEventListener('change', function () { commit(); });
  if (num) {
    num.addEventListener('change', function () { apply(parseFloat(num.value) || 0, true); });
    num.addEventListener('input', function () { fitNum(num); });
  }
  // 初始化
  if (num) { num.value = el.value; fitNum(num); }
  fn(parseFloat(el.value));

  UI_RESET.push(function () { apply(parseFloat(el.defaultValue), false); });
}

function toggleBtn(id, key) {
  var b = document.getElementById(id);
  if (!b) return;
  b.addEventListener('click', function () {
    CFG.show[key] = !CFG.show[key];
    b.classList.toggle('on', CFG.show[key]);
    if (typeof stateDirty === 'function') stateDirty();   // 显示开关也进 URL
  });
}

/* keepTool=true 时保留当前工具。
   「清空场景」要回鼠标（东西都删光了，还拿着放电荷的笔没意义）；
   但面板上那个「重置」只重置控件值，用户手里的工具保持不变。 */
function resetUI(keepTool) {
  CFG.pLife = 9;
  CFG.pQ = 1;
  CFG.pMass = 1;
  CFG.trailLen = 80;
  CFG.paused = false;
  CFG.Bsign = 1;
  if (!keepTool) {
    CFG.tool = 'select';
    var _tb = document.querySelectorAll('[data-tool]');
    for (var k = 0; k < _tb.length; k++) {
      _tb[k].classList.toggle('on', _tb[k].getAttribute('data-tool') === 'select');
    }
    polyDraft = null;
  }
  /* 和 state.js 的默认值保持一致：只留网格。 */
  CFG.show.grid = true; CFG.show.equi = false; CFG.show.arrow = false;
  CFG.show.lines = false; CFG.show.sigma = false; CFG.show.bmag = false;
  CFG.show.eind = false; CFG.show.cdot = false; CFG.show.glow = false;
  for (var i = 0; i < UI_RESET.length; i++) UI_RESET[i]();
  var pairs = [['btnGrid', 'grid'], ['btnEqui', 'equi'], ['btnArrow', 'arrow'],
               ['btnLines', 'lines'], ['btnSigma', 'sigma'], ['btnGlow', 'glow'],
               ['btnBmag', 'bmag'], ['btnEind', 'eind'], ['btnCdot', 'cdot']];
  for (var p2 = 0; p2 < pairs.length; p2++) {
    document.getElementById(pairs[p2][0]).classList.toggle('on', CFG.show[pairs[p2][1]]);
  }
  var _bi = document.getElementById('btnBin'), _bo = document.getElementById('btnBout');
  if (_bi) _bi.classList.add('on');
  if (_bo) _bo.classList.remove('on');
  btnPause.textContent = WebfunI18n.t('panel.pause');
  btnPause.classList.remove('on');
}

function clearScene() {
  clearScales();
  if (typeof psiKick === 'function') psiKick();
  charges.length = 0; walls.length = 0; emitters.length = 0; particles.length = 0;
  wires.length = 0; polyDraft = null;
}

function syncInputs() {
  /* 「背景电场 E」「背景磁场 B」「墙参数」三个面板删掉了（改到右键菜单里），
     这些 input 不再存在。每一处都必须判空 —— 原来是直接 .value =，
     任何一个为 null 都会抛 TypeError，而 syncInputs 在启动流程里被调用，
     抛出去就是整个页面白屏。 */
  var se = document.getElementById('se'), ne = document.getElementById('ne');
  var sa = document.getElementById('sa'), na = document.getElementById('na');
  var sb = document.getElementById('sb'), nb = document.getElementById('nb');
  if (se) { se.value = Math.min(20000, CFG.E0); ne.value = Math.round(CFG.E0); fitNum(ne); }
  if (sa) { sa.value = CFG.Edir; na.value = CFG.Edir; fitNum(na); }
  if (sb) { sb.value = CFG.B0; nb.value = CFG.B0; fitNum(nb); }
  var sl = document.getElementById('sl'), nl = document.getElementById('nl');
  var st = document.getElementById('st'), nt = document.getElementById('nt');
  if (sl) { sl.value = CFG.pLife; nl.value = CFG.pLife; fitNum(nl); }
  var sq = document.getElementById('sq'), nq = document.getElementById('nq');
  if (sq) { sq.value = CFG.pQ; nq.value = CFG.pQ; fitNum(nq); }
  if (st) { st.value = CFG.trailLen; nt.value = CFG.trailLen; fitNum(nt); }
}

function buildDemo() {
  charges.length = 0;
  walls.length = 0;
  emitters.length = 0;
  particles.length = 0;

  // 开场留空：让用户自己从「清空后的空白画布」开始摆东西

  rebuildWalls();
  hardReset();
  updateUnitScale();
}


/* ── 使用说明面板 ──
   文案在三份词典的 help.body 键里（中文基准见 i18n.zh.js）。这里做绑定与兜底：
   正文由 help.js 的 helpBodyHTML() 取出；help.js 没加载成功时，
   面板仍能打开并说明原因，而不是按钮点了没反应。 */
/* which: undefined = 主说明（help.body）；'bg' = 背景场编程的说明。
   同一个面板复用，样式自然和主说明完全一致。 */
function openHelp(which) {
  var box = document.getElementById('help');
  var body = document.getElementById('helpBody');
  if (!box) return;
  if (body) {
    if (which === 'bg') {
      body.innerHTML = WebfunI18n.t('help.bg');
    } else {
      body.innerHTML = (typeof helpBodyHTML === 'function')
        ? helpBodyHTML()
        : WebfunI18n.t('help.missing');
    }
    body.setAttribute('data-ready', '1');
    body.setAttribute('data-src', which || 'main');
  }
  box.style.display = 'flex';
}
function closeHelp() {
  var box = document.getElementById('help');
  if (box) box.style.display = 'none';
}
(function bindHelp() {
  var btn = document.getElementById('helpBtn');
  var box = document.getElementById('help');
  var cl = document.getElementById('helpClose');
  if (btn) btn.addEventListener('click', function () { openHelp(); });
  var pb = document.getElementById('progHelp');
  if (pb) pb.addEventListener('click', function () { openHelp('bg'); });
  if (cl) cl.addEventListener('click', closeHelp);
  if (box) box.addEventListener('click', function (e) { if (e.target === box) closeHelp(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!box || box.style.display !== 'flex') return;   // 没开就什么都别做
    closeHelp();
    e.stopImmediatePropagation();   // 别再传到编程框的监听上
  });
})();

/* ── 切语言时要重画的部分 ──
   静态 HTML 里的键由 i18n.js 的 apply() 自动处理，这里只管三种动态内容：
   · 帮助正文（已经展开过的话要重新填，否则下次打开还是旧语言）
   · 编程框（开着的时候重画标题、变量表、示例按钮）
   · 右键菜单（直接收起来 —— 它是一次性弹层，重新打开就是新语言） */
(function bindLangChange() {
  if (typeof WebfunI18n === 'undefined' || !WebfunI18n.onChange) return;
  WebfunI18n.onChange(function () {
    var body = document.getElementById('helpBody');
    if (body && body.getAttribute('data-ready') && typeof helpBodyHTML === 'function') {
      body.innerHTML = helpBodyHTML();
    }
    refreshProgTexts();
    var ce = document.getElementById('ctx');
    if (ce && ce.classList.contains('on')) ce.classList.remove('on');
  });
})();
