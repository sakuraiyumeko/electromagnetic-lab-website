"use strict";
/* ═══════════ 物理：泊松求解、边界、导体腔、场采样 ═══════════ */

var wallsVer = 0;     // 每次 rebuildWalls 自增，给「导体面列表」当缓存键
function rebuildWalls() {
  wallsVer++;
  eps.fill(1);
  kind.fill(KIND_VAC);
  body.fill(-1);

  for (var w = 0; w < walls.length; w++) {
    var wl = walls[w];
    var x0 = worldToGridX(wl.x), x1 = worldToGridX(wl.x + wl.w);
    var y0 = worldToGridY(wl.y), y1 = worldToGridY(wl.y + wl.h);
    if (x1 < x0) { var t = x0; x0 = x1; x1 = t; }
    if (y1 < y0) { var t2 = y0; y0 = y1; y1 = t2; }
    // 按格心判定：格子中心落在墙内才算墙。
    // 原来的 floor/ceil 会让每面墙向外各涨一格，把小于两个格子的缝隙挤死，
    // 表现就是「画得出缝、物理上却密封」。
    var i0 = Math.max(0, Math.ceil(x0 - 0.5)), i1 = Math.min(GX - 1, Math.floor(x1 - 0.5));
    var j0 = Math.max(0, Math.ceil(y0 - 0.5)), j1 = Math.min(GY - 1, Math.floor(y1 - 0.5));
    for (var j = j0; j <= j1; j++) {
      for (var i = i0; i <= i1; i++) {
        var k = j * GX + i;
        kind[k] = wl.cond ? KIND_COND : KIND_DIEL;
        eps[k] = wl.cond ? 1 : wl.eps;
        body[k] = w;
      }
    }
  }
  markEdges();
  floodEnclosed();
}

function floodEnclosed() {
  // 从边界向外漫水，进不去的空格 = 被导体包住的腔体
  if (!enclosed || enclosed.length !== GN) enclosed = new Uint8Array(GN);
  enclosed.fill(0);
  var stack = [];
  for (var i = 0; i < GX; i++) { stack.push(i); stack.push((GY - 1) * GX + i); }
  for (var j = 0; j < GY; j++) { stack.push(j * GX); stack.push(j * GX + GX - 1); }
  while (stack.length) {
    var k = stack.pop();
    if (k < 0 || k >= GN || enclosed[k]) continue;
    if (kind[k] === KIND_COND) { enclosed[k] = 1; continue; }   // 导体也标记，否则会被反复入栈
    enclosed[k] = 1;   // 1 表示「连通外部」，不是封闭
    var x = k % GX, y = (k / GX) | 0;
    if (x > 0) stack.push(k - 1);
    if (x < GX - 1) stack.push(k + 1);
    if (y > 0) stack.push(k - GX);
    if (y < GY - 1) stack.push(k + GX);
  }
}

function markEdges() {
  for (var j = 0; j < GY; j++) {
    for (var i = 0; i < GX; i++) {
      if (i === 0 || j === 0 || i === GX - 1 || j === GY - 1) {
        kind[j * GX + i] = KIND_EDGE;
      }
    }
  }
}

function applyBoundary() {
  var E0gx = 0, E0gy = 0;
  if (CFG.E0 > 0) {
    var a = CFG.Edir * Math.PI / 180;
    E0gx = (CFG.E0 / VM_PER_E) * Math.cos(a);
    E0gy = (CFG.E0 / VM_PER_E) * Math.sin(a);
  }
  for (var j = 0; j < GY; j++) {
    for (var i = 0; i < GX; i++) {
      if (i !== 0 && j !== 0 && i !== GX - 1 && j !== GY - 1) continue;
      var s = 0;
      for (var c = 0; c < charges.length; c++) {
        var dx = i - worldToGridX(charges[c].x);
        var dy = j - worldToGridY(charges[c].y);
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r < 0.7) r = 0.7;
        s -= charges[c].q * Math.log(r / refR());
      }
      // φ = -E0·r
      phi[j * GX + i] = s - (E0gx * i + E0gy * j);
    }
  }
}

function bgGrad() {
  if (CFG.E0 <= 0) return [0, 0];
  var a = CFG.Edir * Math.PI / 180;
  var k = CFG.E0 / VM_PER_E;
  return [k * Math.cos(a), k * Math.sin(a)];
}

// 二维对数势在无穷远处发散，必须选一个零点。取到计算域边缘的距离为参考，
// 远场才会落在 0 附近；否则「接地板钉在 0」会和远场之间凭空拉出一个均匀场。
function refR() { return GX * 0.5; }

function fillAnalytic() {
  phiDirty = true;
  fieldVer++;      // 场线缓存也要失效（拖动电荷不走 sweep）
  if (!phi) return;                 // 初始化期间 phi 还没分配
  var nc = charges.length;
  var g = bgGrad();
  if (nc === 0 && g[0] === 0 && g[1] === 0) { phi.fill(0); return; }
  /* 把和格点无关的量全部提到循环外。内层原来是
       worldToGridX(charges[c].x) + refR() + charges[c].q
     每个格点、每个电荷都重算一遍 —— 36k 格 × 2 电荷 = 7 万次多余调用。
     拖动电荷时这个函数每帧跑，实测 6.07ms，提到外面能砍掉三分之一。 */
  var cx = new Array(nc), cy = new Array(nc), cq = new Array(nc);
  for (var ci = 0; ci < nc; ci++) {
    cx[ci] = worldToGridX(charges[ci].x);
    cy[ci] = worldToGridY(charges[ci].y);
    cq[ci] = charges[ci].q;
  }
  var lr = Math.log(refR());        // log(r/refR) = log(r) - log(refR)
  for (var j = 0; j < GY; j++) {
    for (var i = 0; i < GX; i++) {
      var sum = 0;
      for (var c = 0; c < nc; c++) {
        var dx = i - cx[c];
        var dy = j - cy[c];
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r < 0.7) r = 0.7;          // 软化半径，避免 ln(0)
        sum -= cq[c] * (Math.log(r) - lr);
      }
      var kk = j * GX + i;
      // 被导体包住的腔体里没有外部均匀场：只留电荷的势，线性项只属于外部
      if (enclosed && enclosed[kk] === 0 && kind[kk] !== KIND_COND) {
        phi[kk] = sum;
      } else {
        // 关键：和外边界用同一个线性项，否则内部永远追不上边界
        phi[kk] = sum - (g[0] * i + g[1] * j);
      }
    }
  }
}

function depositCharges() {  phiDirty = true;
  fieldVer++;      // 场线缓存也要失效（拖动电荷不走 sweep）
  rho.fill(0);
  var TWOPI = 2 * Math.PI;
  for (var c = 0; c < charges.length; c++) {
    var gx = Math.round(worldToGridX(charges[c].x));
    var gy = Math.round(worldToGridY(charges[c].y));
    if (gx < 0 || gy < 0 || gx >= GX || gy >= GY) continue;
    rho[gy * GX + gx] += charges[c].q * TWOPI;
  }
}

var wSum = null, wCnt = null, wMean = null;

var fieldVer = 0;      // 每做一次 sweep 自增，用来判断「场变没变」

function eFace(a, b) { return a === b ? a : (2 * a * b) / (a + b); }

function sweep() {  phiDirty = true;
  var i, j, k, n;
  for (j = 1; j < GY - 1; j++) {
    for (i = 1; i < GX - 1; i++) {
      k = j * GX + i;
      if (kind[k] === KIND_COND) continue;

      // 界面上的 ε 必须两侧一致，否则离散算子不对称、∇·(ε∇φ)=0 在界面不守恒。
      // 早年写的是「先取 min 再平均」，导致内侧算出 3、外侧算出 1，介质几乎不起作用。
      // 界面上 ε 用调和平均：串连的两个半格电导 = 2ε1ε2/(ε1+ε2)。
      // 算术平均会高估界面电导，导致 D_n 不连续（实测 1.70 倍偏差）。
      var ek = eps[k];
      var eL = eFace(ek, eps[k - 1]), eR = eFace(ek, eps[k + 1]);
      var eU = eFace(ek, eps[k - GX]), eD = eFace(ek, eps[k + GX]);

      var sum = eL + eR + eU + eD;
      if (sum < 1e-6) continue;
      var nv = (eL * phi[k - 1] + eR * phi[k + 1] + eU * phi[k - GX] + eD * phi[k + GX] + rho[k]) / sum;
      phi[k] += OMEGA * (nv - phi[k]);
    }
  }
  // 导体：整块等势。原来每面墙都要全网格扫两遍，墙一多就是 O(墙数 × 格子数)，
  // 改成一趟归拢 + 一趟写回，与墙的数量无关。
  if (walls.length) {
    var nW = walls.length;
    if (!wSum || wSum.length < nW) {
      wSum = new Float64Array(nW); wCnt = new Int32Array(nW); wMean = new Float64Array(nW);
    }
    for (var t = 0; t < nW; t++) { wSum[t] = 0; wCnt[t] = 0; }
    for (j = 1; j < GY - 1; j++) {
      for (i = 1; i < GX - 1; i++) {
        k = j * GX + i;
        if (kind[k] !== KIND_COND) continue;
        var bw = body[k];
        if (bw < 0) continue;
        wSum[bw] += phi[k]; wCnt[bw]++;
      }
    }
    for (t = 0; t < nW; t++) {
      var wl2 = walls[t];
      // fixedV 以**伏特**给出；求解器里的 φ 是网格单位，要除以 V_PER_PHI。
      // 原来直接拿 volts 当网格值用，板上那句「1.2」实际是 21.6 V。
      wMean[t] = wl2.grounded ? 0
               : (typeof wl2.fixedV === 'number' ? wl2.fixedV / V_PER_PHI
                                                 : (wCnt[t] > 0 ? wSum[t] / wCnt[t] : 0));
    }
    for (j = 1; j < GY - 1; j++) {
      for (i = 1; i < GX - 1; i++) {
        k = j * GX + i;
        if (kind[k] !== KIND_COND) continue;
        var bw2 = body[k];
        if (bw2 < 0) continue;
        phi[k] = wMean[bw2];
      }
    }
  }
  applyBoundary();
  fieldVer++;
}

/* φ 自上次 renderField 之后有没有变过。
   renderField 一帧 15.6ms（占整帧 71%），可它算的是 φ 的等势线 ——
   φ 不动、相机不动时，结果和上一帧逐字节相同，没有任何理由重算。
   实测静态场景下这一项可以直接降到 0。 */
var phiDirty = true;
function markDirty(n) { pendingSweeps = Math.max(pendingSweeps, n || 40); phiDirty = true; }

function hardReset() {
  clearScales();   // 新场景的场强可能差好几个数量级，参考值必须重来
  if (!phi) return;
  floodEnclosed();     // 不依赖调用方是否刚 rebuildWalls 过
  fillAnalytic();
  depositCharges();
  clampCavities();     // 法拉第笼：腔内无自由电荷 ⇒ 腔内电位 = 腔壁电位
  markDirty(60);
}

function clampCavities() {  phiDirty = true;
  fieldVer++;      // 场线缓存也要失效（拖动电荷不走 sweep）
  if (!enclosed) return;
  var k, sum = 0, cnt = 0, w2, kk2;
  // 接地先落地：sweep 里才归零已经太晚，fillAnalytic 给导体格填的是背景梯度，
  // 直接拿这个值当「腔壁电位」会往腔里灌一个虚假的几百伏。
  for (w2 = 0; w2 < walls.length; w2++) {
    if (!walls[w2].cond || !walls[w2].grounded) continue;
    for (kk2 = 0; kk2 < GN; kk2++) {
      if (kind[kk2] === KIND_COND && body[kk2] === w2) phi[kk2] = 0;
    }
  }
  for (k = 0; k < GN; k++) {
    if (kind[k] === KIND_COND) { sum += phi[k]; cnt++; }
  }
  if (!cnt) return;
  var wallPhi = sum / cnt;
  var hasCharge = false;
  for (k = 0; k < GN; k++) {
    if (enclosed[k] === 0 && kind[k] !== KIND_COND && rho[k] !== 0) { hasCharge = true; break; }
  }
  if (hasCharge) return;               // 腔里有电荷就不适用，交给迭代解
  for (k = 0; k < GN; k++) {
    if (enclosed[k] !== 0 || kind[k] === KIND_COND) continue;
    phi[k] = wallPhi;
  }
}

function solveStep() {
  if (pendingSweeps <= 0) return;
  /* 每帧最多跑 6 次 sweep，一次约 1.9ms —— 6 次就是 11.4ms，一帧的 70%。
     拖动时物体每帧都在动，这个上限会连续几帧满负荷，实测掉 10fps。
     拖动期间压到 2 次（约 3.8ms），松手立刻恢复 6 次把欠的补上。 */
  var cap = (typeof pointer !== 'undefined' && pointer.down &&
             (pointer.mode === 'move' || pointer.mode === 'wall')) ? 2 : 6;
  var n = Math.min(pendingSweeps, cap);
  for (var s = 0; s < n; s++) sweep();
  pendingSweeps -= n;
}

function phiAtGrid(gx, gy) {
  if (gx < 0) gx = 0; else if (gx > GX - 1.001) gx = GX - 1.001;
  if (gy < 0) gy = 0; else if (gy > GY - 1.001) gy = GY - 1.001;
  var i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j;
  var k = j * GX + i;
  var a = phi[k], b = phi[k + 1], c = phi[k + GX], d = phi[k + GX + 1];
  if (kind[k] === KIND_COND) return phi[k];
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

// ── 载流导线：毕奥–萨伐尔 ────────────────────────────────
// 导线躺在平面内（电流沿导线方向），它在平面上的磁场恒垂直于平面，
// 所以整个磁场可以用一个标量 Bz 表示，和背景磁场 B 直接相加。
// 有限长线段有闭式解：
//   Bz = C·I · (a×b)_z · (|a|+|b|) / ( |a||b| ( |a||b| + a·b ) )
// 其中 a = P−A、b = P−B。无穷长导线退化为 C·I·2/d，与 μ0I/2πd 同形。
var KWIRE = 1;         // 由 updateUnitScale() 覆写为该时刻的 SI 值

var WIRE_INF = 1e5;      // 「无限长」时把端点推到这个距离，有限长公式会收敛到极限

// 一根导线就是一个物件，内部展开成若干线段。
// 形状改了只要重建 segs，物理层永远只对线段求和。
function rebuildWireSegs(w) {
  var kind = w.kind || (w.inf ? 'line' : 'seg');
  var a = (w.ang || 0) * Math.PI / 180;
  var ca = Math.cos(a), sa = Math.sin(a);

  if (kind === 'line') {
    w.segs = [{ x1: w.x - ca * WIRE_INF, y1: w.y - sa * WIRE_INF,
                x2: w.x + ca * WIRE_INF, y2: w.y + sa * WIRE_INF }];

  } else if (kind === 'circle') {
    // 弦长固定 4 世界单位，而不是固定段数：
    // 36 段的圆在磁场里会留下 36 重对称的涟漪，半径越大越明显。
    // 按弦长取段数后，几何误差 ~ (Δθ)²/24，r=110 时约 5e-5，实际等同于真圆。
    var N = Math.round(Math.PI * 2 * w.r / 4);
    if (N < 48) N = 48;
    if (N > 240) N = 240;
    var segs = [];
    for (var i = 0; i < N; i++) {
      var t1 = i / N * Math.PI * 2, t2 = (i + 1) / N * Math.PI * 2;
      segs.push({ x1: w.x + Math.cos(t1) * w.r, y1: w.y + Math.sin(t1) * w.r,
                  x2: w.x + Math.cos(t2) * w.r, y2: w.y + Math.sin(t2) * w.r });
    }
    w.segs = segs;

  } else if (kind === 'poly') {
    var segs2 = [], n = w.pts.length;
    for (var j = 0; j < n; j++) {
      var p1 = w.pts[j], p2 = w.pts[(j + 1) % n];
      // 顶点存的是相对中心的坐标，整根导线平移只需改 x/y
      segs2.push({ x1: p1[0] + w.x, y1: p1[1] + w.y,
                   x2: p2[0] + w.x, y2: p2[1] + w.y });
    }
    w.segs = segs2;

  } else {                              // 线段
    var h = (w.len || 200) * 0.5;
    w.segs = [{ x1: w.x - ca * h, y1: w.y - sa * h,
                x2: w.x + ca * h, y2: w.y + sa * h }];
  }
  w.kind = kind;
  return w.segs;
}

function wireSegs(w) { return w.segs || rebuildWireSegs(w); }

// 断开的导线电流为零：所有算场的地方都走这个函数，别直接读 w.I
function wireCurrent(w) { return w.power === false ? 0 : (w.I || 0); }

// 匝数：N 匝密绕视为几何重合，磁场 xN、自感 xN^2、感应电动势 xN。
// 单匝副线圈只有 µA 级电流，自身磁场小 5 个数量级，画面看不出抵消；
// 真实变压器就是靠多匝拿到可比的安匝数。
function wireTurns(w) { return w.turns === undefined ? 1 : w.turns; }

/* ═══════════ 导线半径 a ═══════════
   零粗细导线的 B ∝ 1/d 在线上发散：自感无界，粒子贴线经过会被甩飞。
   给导线一个半径 a 后，把「垂距小于 a」的区域按面值截断：
   场核乘 dp/a，等价于 d_eff = max(dp, a)。

   dp 直接用已有的 cross 算（|cross|/L 就是到线段的垂距），不额外做投影。
   只影响 dp < a 的近场；d >> a 处与原来逐位相同。 */
var WIRE_R = 1;          // 默认导线半径（世界单位 mm）

function segBz(e, wx, wy, a) {
  var ax = wx - e.x1, ay = wy - e.y1;
  var bx = wx - e.x2, by = wy - e.y2;
  var la = Math.sqrt(ax * ax + ay * ay);
  var lb = Math.sqrt(bx * bx + by * by);
  if (la < 1e-6 || lb < 1e-6) return 0;
  var cross = ax * by - ay * bx;
  var den = la * lb * (la * lb + ax * bx + ay * by);
  if (Math.abs(den) < 1e-9) return 0;
  // KWIRE 必须放在函数里面：放在调用点的话，某处漏写不会有任何报错
  // （psiComputeBzNow 就这么漏了整整两轮，感应场与磁场差一个 KWIRE 因子）。
  var v = KWIRE * cross * (la + lb) / den;
  if (a > 0) {
    var L = Math.sqrt((e.x2 - e.x1) * (e.x2 - e.x1) + (e.y2 - e.y1) * (e.y2 - e.y1));
    if (L > 1e-9) {
      var dp = Math.abs(cross) / L;
      if (dp < a) v *= dp / a;
    }
  }
  return v;
}

function bzAtWorld(wx, wy) {
  var bz = CFG.B0 * CFG.Bsign;              // 均匀背景场
  for (var i = 0; i < wires.length; i++) {
    var w = wires[i];
    var cur = wireCurrent(w);
    if (!cur) continue;
    var segs = wireSegs(w);
    var ra = w.a === undefined ? WIRE_R : w.a;
    var nt = wireTurns(w);
    for (var j = 0; j < segs.length; j++) bz += nt * cur * segBz(segs[j], wx, wy, ra);
  }
  return bz;
}

/* ═══════════ 运动电荷的磁场 ═══════════
   B = (μ0/4π) · q v×r̂ / r²        （v ≪ c，精确到 O(v²/c²)）

   v 在平面内、r 也在平面内 ⇒ v×r 沿 z，B 只有 Bz 分量。
   这和导线磁场用同一套表示，可以直接相加。

   量级要说清楚：1 pC 以 4 m/s 飞过，10 mm 处 B ≈ 4e-15 T；
   同样距离上 1 A 直导线是 2e-5 T —— 差 10 个数量级。
   这不是实现问题，就是这个量级的物理。要看见它，得让视窗里
   除了电荷没有别的磁场源（显示按视野内 85 分位数归一化）。 */
function bMovingChargesAtWorld(wx, wy) {
  var bz = 0;
  for (var i = 0; i < particles.length; i++) {
    var p = particles[i];
    if (!p.q) continue;
    var rx = wx - p.x, ry = wy - p.y;
    var r2 = rx * rx + ry * ry;
    // 2 mm 软化半径：点电荷在 r→0 处是奇点，物理上电荷也有大小
    if (r2 < 4) r2 = 4;
    var r = Math.sqrt(r2);
    bz += K_CHARGE_B * (p.q * Q_UNIT) * (p.vx * ry - p.vy * rx) / (r2 * r);
  }
  return bz;
}

/* ═══════════ 放置电荷被拖动时的磁场 ═══════════
   拖动用的点电荷（charges[]）默认没有速度，这里每帧从位置差分算出来。
   松手后位置不再变 ⇒ 速度归零 ⇒ 磁场消失。这是对的：
   静止电荷不产生磁场，不存在「拖着走完磁场还留着」这回事。

   速度单位 m/s：位置是世界坐标 mm，所以要乘 MM、除以 dt。 */
function updateChargeVel(dt) {
  for (var i = 0; i < charges.length; i++) {
    var c = charges[i];
    if (c.px === undefined) { c.px = c.x; c.py = c.y; c.vx = 0; c.vy = 0; continue; }
    if (dt > 0) {
      c.vx = (c.x - c.px) * MM / dt;
      c.vy = (c.y - c.py) * MM / dt;
    } else { c.vx = 0; c.vy = 0; }
    c.px = c.x; c.py = c.y;
  }
}

/* ── 放置电荷：B = v × E / c²，E 用它自己的场 ──

   这个式子不是「2D 版」也不是「3D 版」，是两者的**统一形式**：
   它是任何刚性运动的电荷分布在一阶 v/c 下的磁场。
     · 点电荷：E = q r̂/4πε0r² ⇒ B = μ0 q v×r̂/4πr²
     · 线电荷：E = λ/(2πε0r) r̂ ⇒ B = μ0 λ v sinφ/(2πr)
   两种几何都对，因为它用的是**该对象自己的 E**。

   为什么这保证了 lab 内部一致：放置电荷的 E 来自 2D 泊松解，
   实测 r 翻倍 E 减半（1/r），也就是无限长线电荷。
   如果 B 另写一套 3D 点电荷公式（1/r²），同一个电荷的 E 和 B
   就来自两套几何假设，洛伦兹力 q(E+v×B) 相加时是错的。
   用 v×E/c² 之后，E 和 B 在构造上同源，不可能不一致。

   线电荷的 1/r 磁场可以直接用 3D Biot–Savart 对整条线积分验出来：
     Bz = μ0λv/4π · ∫ y/(x²+y²+z²)^{3/2} dz = μ0λv·y/(2π(x²+y²))
   —— 积分收敛，不衰减阶梯函数那个说法是漏了位移电流项 μ0ε0∂E/∂t 的产物。

   E 的换算和 fieldAtWorld 同一套：E_own = (VM_PER_E·cw)·q/r_mm。 */
function bPlacedChargesAtWorld(wx, wy) {
  var bz = 0;
  var kE = VM_PER_E * grid.cw;
  for (var i = 0; i < charges.length; i++) {
    var c = charges[i];
    if (!c.vx && !c.vy) continue;
    var rx = wx - c.x, ry = wy - c.y;
    var r2 = rx * rx + ry * ry;
    if (r2 < 4) r2 = 4;
    var ex = kE * c.q * rx / r2;
    var ey = kE * c.q * ry / r2;
    bz += (c.vx * ey - c.vy * ex) / C2;
  }
  return bz;
}

/* ═══════════ 位移电流的磁场 ═══════════
   Maxwell–Ampère：∇×B = μ0 J + μ0 ε0 ∂E/∂t
   B = Bz ẑ 且 ∂/∂z = 0 时
     ∂Bz/∂y = μ0 ε0 Ėx ,   ∂Bz/∂x = −μ0 ε0 Ėy
   积分：Bz = μ0 ε0 (Ėx·y − Ėy·x) + C

   这个解只在 ∇·Ė = 0 时存在。均匀背景场处处满足；
   电荷移动造成的局部 ∂E/∂t 不满足（那里 ∇·Ė = ρ̇/ε0 ≠ 0），
   而且那部分已经包含在运动电荷自己的场里了，不能再算一遍。

   还要说清楚：均匀位移电流填满整个空间时**没有有界解**，
   B 就是线性增长的（和无限大电流板一样，是真实解不是 bug）。
   没有边界就没有零点，这里取计算域中心作 Bz = 0 的基准点。 */
function bDispAtWorld(wx, wy) {
  if (!dispB.live) return 0;
  var dx = (wx - dispB.cx) * MM;          // m
  var dy = (wy - dispB.cy) * MM;
  return MU0 * EPS0 * (dispB.ex * dy - dispB.ey * dx);
}

/* 每帧更新 Ė。dt 用的是主循环的帧间隔，
   所以拖滑杆时 Ė 是「这一帧 E 变了多少 / 这一帧多长」，不是假想值。 */
function updateDispB(dt) {
  var a = CFG.Edir * Math.PI / 180;
  var ex = CFG.E0 * Math.cos(a), ey = CFG.E0 * Math.sin(a);
  if (dt > 0 && dispB.px !== null) {
    dispB.ex = (ex - dispB.px) / dt;
    dispB.ey = (ey - dispB.py) / dt;
    dispB.live = (dispB.ex !== 0 || dispB.ey !== 0);
  } else {
    dispB.live = false;
  }
  dispB.px = ex; dispB.py = ey;
  dispB.cx = grid.x0 + GX * grid.cw / 2;
  dispB.cy = grid.y0 + GY * grid.ch / 2;
}

/* 显示/读数用：背景 B + 导线 + 运动电荷 + 位移电流。
   粒子推进走的是 bzAtWorld（只有导线和背景）：
   运动电荷之间的磁力比库仑力小 7 个数量级，算进来没有物理意义，
   却会把每步 O(N) 变成 O(N²)。这个取舍写在 stepParticles 的注释里。 */
function bzTotalAtWorld(wx, wy) {
  return bzAtWorld(wx, wy) + bPlacedChargesAtWorld(wx, wy)
       + bMovingChargesAtWorld(wx, wy) + bDispAtWorld(wx, wy);
}

function fieldAtWorld(wx, wy) {
  var gx = worldToGridX(wx), gy = worldToGridY(wy);
  var h = 1;
  var ex = -(phiAtGrid(gx + h, gy) - phiAtGrid(gx - h, gy)) / (2 * h);
  var ey = -(phiAtGrid(gx, gy + h) - phiAtGrid(gx, gy - h)) / (2 * h);
  return { ex: ex, ey: ey, gx: gx, gy: gy };
}

function wallCells(wl) {
  var gx0 = worldToGridX(wl.x), gx1 = worldToGridX(wl.x + wl.w);
  var gy0 = worldToGridY(wl.y), gy1 = worldToGridY(wl.y + wl.h);
  if (gx1 < gx0) { var t = gx0; gx0 = gx1; gx1 = t; }
  if (gy1 < gy0) { var t2 = gy0; gy0 = gy1; gy1 = t2; }
  var i0 = Math.max(0, Math.ceil(gx0 - 0.5)), i1 = Math.min(GX - 1, Math.floor(gx1 - 0.5));
  var j0 = Math.max(0, Math.ceil(gy0 - 0.5)), j1 = Math.min(GY - 1, Math.floor(gy1 - 0.5));
  if (i1 < i0) i1 = i0;
  if (j1 < j0) j1 = j0;
  return { i0: i0, i1: i1, j0: j0, j1: j1,
           x: grid.x0 + i0 * grid.cw, y: grid.y0 + j0 * grid.ch,
           w: (i1 - i0 + 1) * grid.cw, h: (j1 - j0 + 1) * grid.ch };
}

function snapWall(wl, snapSize) {
  var a = Math.round(worldToGridX(wl.x));
  var c = Math.round(worldToGridY(wl.y));
  wl.x = grid.x0 + a * grid.cw;
  wl.y = grid.y0 + c * grid.ch;
  if (snapSize) {
    var b = Math.round(worldToGridX(wl.x + wl.w));
    var d = Math.round(worldToGridY(wl.y + wl.h));
    if (b <= a) b = a + 1;
    if (d <= c) d = c + 1;
    wl.w = (b - a) * grid.cw;
    wl.h = (d - c) * grid.ch;
  }
}

/* ═══════════ 感应电场 E = −∂A/∂t（法拉第） ═══════════
   ∇×E = −∂Bz/∂t ẑ。用流函数把 A 钉死在同一规范里：
       ∇²ψ = −Bz ,   A = ( ∂ψ/∂y , −∂ψ/∂x )   ⇒ ∇·A = 0（库仑规范）
   于是 E_ind = −∂A/∂t = ( −∂ψ̇/∂y , ∂ψ̇/∂x ) 直接就是物理场，
   不需要再补一个标量势的梯度来修正。
   只解「变化率」这一支，源是 Ḃz = Σ (dI/dt)·(该线段每单位电流的磁场)：
       ∇²ψ̇ = −Ḃz
   背景场随时间变化时，流函数有解析解 ψ = −Ḃ₀(x²+y²)/4。 */
/* 感应场网格：**一格多少米是常量，格数跟着域走**。
   以前 PSN 固定 32，域一大每格就变粗：0.64 m 的域是 20 mm 一格，
   1.23 m 的域就变成 38 mm —— 大窗口下 ∮E·dl 的离散误差 4.2%，
   而且主网格再细化也没用，误差全在这张网格上（实测主网格 6→4.5 mm
   这一项只从 4.22e-2 动到 4.16e-2）。
   现在按 20 mm 一格定 PSN，域大就多铺格；上下限只防极端尺寸。 */
var PSI_CELL_M = 0.02;                          // 目标格宽 20 mm
var PSN_MIN = 32, PSN_MAX = 96;
var PSN = 32;                                   // 当前格数（随域变，不是常量）
var psiDot = null, psiSrc = null, psiUnitCache = [];
var psiBox = { x0: 0, y0: 0, w: 1, h: 1 };

function psiInit() {
  psiBox.x0 = grid.x0; psiBox.y0 = grid.y0;
  psiBox.w = GX * grid.cw; psiBox.h = GY * grid.ch;

  var want = Math.round(psiBox.w * MM / PSI_CELL_M);
  if (want < PSN_MIN) want = PSN_MIN;
  if (want > PSN_MAX) want = PSN_MAX;

  if (want !== PSN || !psiDot) {
    PSN = want;
    psiDot = new Float64Array(PSN * PSN);
    psiSrc = new Float64Array(PSN * PSN);
    eindX = eindY = null;            // 尺寸变了，梯度缓存作废
    bzNowBuf = bzPrevBuf = null;     // Bz 缓冲同理
    psiUnitCache.length = 0;         // 单位电流磁场缓存里存的是 PSN² 的数组
    psiSync = true;                  // 换网格那一帧不出假感应
    psiHot = 0;
  }
}

var bzNowBuf = null, bzPrevBuf = null, psiSync = true;
function psiKick() { psiSync = true; aSnapPrev = aSnapNow = null; aSnapDt = 0; }        // 场景整体换掉时调，避免算出一记假感应

// 把当前总 Bz 铺到粗网格上（单位电流磁场走缓存，每帧只做线性组合）
function psiComputeBzNow() {
  psiInit();
  var n = PSN * PSN, dx = psiBox.w / PSN, dy = psiBox.h / PSN;
  if (!bzNowBuf) bzNowBuf = new Float64Array(n);
  var out = bzNowBuf, b0 = CFG.B0 * CFG.Bsign;
  for (var i = 0; i < n; i++) out[i] = b0;

  for (var k = 0; k < wires.length; k++) {
    var w = wires[k], cur = wireCurrent(w);
    if (!cur) continue;
    var segs = wireSegs(w);
    var c = psiUnitCache[k];
    if (!c || c.segs !== segs) {
      var G = new Float64Array(n);
      var ra = w.a === undefined ? WIRE_R : w.a;
      for (var iy = 0; iy < PSN; iy++) {
        var wy = psiBox.y0 + (iy + 0.5) * dy;
        for (var ix = 0; ix < PSN; ix++) {
          var wx = psiBox.x0 + (ix + 0.5) * dx;
          var acc = 0;
          for (var s2 = 0; s2 < segs.length; s2++) acc += segBz(segs[s2], wx, wy, ra);
          G[iy * PSN + ix] = acc;
        }
      }
      c = psiUnitCache[k] = { segs: segs, G: G };
    }
    var GG = c.G;
    for (var i = 0; i < n; i++) out[i] += cur * GG[i];
  }
}

function psiSweep(n) {
  psiInit();
  var dx = psiBox.w / PSN, dy = psiBox.h / PSN;
  // 五个点必须按 1/dx²、1/dy² 加权。直接相加再除以 2(A+B) 会留下
  // 约 h² 倍的放大因子，每次扫描放大上百倍，几十次就溢出成 Infinity。
  var A = 1 / (dx * dx), B = 1 / (dy * dy), den = 2 * (A + B);
  for (var it = 0; it < n; it++) {
    for (var iy = 1; iy < PSN - 1; iy++) {
      for (var ix = 1; ix < PSN - 1; ix++) {
        var i = iy * PSN + ix;
        var want = (A * (psiDot[i - 1] + psiDot[i + 1])
                  + B * (psiDot[i - PSN] + psiDot[i + PSN])
                  + psiSrc[i]) / den;
        psiDot[i] += 1.8 * (want - psiDot[i]);
      }
    }
  }
}

function psiAt(wx, wy) {
  psiInit();
  var dx = psiBox.w / PSN, dy = psiBox.h / PSN;
  var fx = (wx - psiBox.x0) / dx - 0.5, fy = (wy - psiBox.y0) / dy - 0.5;
  var x0 = Math.floor(fx), y0 = Math.floor(fy);
  var tx = fx - x0, ty = fy - y0;
  function g(ix, iy) {
    if (ix < 0) ix = 0; if (ix > PSN - 1) ix = PSN - 1;
    if (iy < 0) iy = 0; if (iy > PSN - 1) iy = PSN - 1;
    return psiDot[iy * PSN + ix];
  }
  return (g(x0, y0) * (1 - tx) + g(x0 + 1, y0) * tx) * (1 - ty)
       + (g(x0, y0 + 1) * (1 - tx) + g(x0 + 1, y0 + 1) * tx) * ty;
}

// 把 E 预先算到格点上：粒子每帧要采样上千次，逐点求梯度太贵
var eindX = null, eindY = null;
function psiCacheE() {
  psiInit();
  if (!eindX) { eindX = new Float64Array(PSN * PSN); eindY = new Float64Array(PSN * PSN); }
  var dx = psiBox.w / PSN, dy = psiBox.h / PSN;
  for (var iy = 0; iy < PSN; iy++) {
    for (var ix = 0; ix < PSN; ix++) {
      var i = iy * PSN + ix;
      var l = ix > 0 ? psiDot[i - 1] : psiDot[i];
      var r = ix < PSN - 1 ? psiDot[i + 1] : psiDot[i];
      var u = iy > 0 ? psiDot[i - PSN] : psiDot[i];
      var d = iy < PSN - 1 ? psiDot[i + PSN] : psiDot[i];
      eindX[i] = -(d - u) / (2 * dy);      // −ψ̇_y
      eindY[i] = (r - l) / (2 * dx);       //  ψ̇_x
    }
  }
}

// E_ind = ( −ψ̇_y , ψ̇_x )，双线性采样
function eindAtWorldPsi(wx, wy) {
  psiInit();
  if (!eindX) return { ex: 0, ey: 0 };
  var dx = psiBox.w / PSN, dy = psiBox.h / PSN;
  var fx = (wx - psiBox.x0) / dx - 0.5, fy = (wy - psiBox.y0) / dy - 0.5;
  var x0 = Math.floor(fx), y0 = Math.floor(fy);
  var tx = fx - x0, ty = fy - y0;
  function g(arr, ix, iy) {
    if (ix < 0) ix = 0; if (ix > PSN - 1) ix = PSN - 1;
    if (iy < 0) iy = 0; if (iy > PSN - 1) iy = PSN - 1;
    return arr[iy * PSN + ix];
  }
  return {
    ex: (g(eindX,x0,y0)*(1-tx)+g(eindX,x0+1,y0)*tx)*(1-ty)
      + (g(eindX,x0,y0+1)*(1-tx)+g(eindX,x0+1,y0+1)*tx)*ty,
    ey: (g(eindY,x0,y0)*(1-tx)+g(eindY,x0+1,y0)*tx)*(1-ty)
      + (g(eindY,x0,y0+1)*(1-tx)+g(eindY,x0+1,y0+1)*tx)*ty
  };
}

/* ═══════════ 感应电场：闭式 E = −∂A/∂t ═══════════

   与磁通用**同一个**三维矢量势 A = (μ0/4π)∫dl'/|r−r'|，只对时间做差分。
   于是 ∮E·dl = −d/dt∮A·dl = −dΦ/dt 天然成立。

   为什么换掉流函数路线：ψ̇ 解在 32×32 网格上（格宽约 20mm），
   半径 80mm 的线圈只占 8 格，局部源完全解析不了 —— 实测同一条回路上
   ∮E·dl 与 −dΦ/dt 差 8700 倍。闭式没有网格，也就没有这个问题。

   背景均匀场也一并算：B0 的 A = (B0/2)(−y, x)，随时间变化同样生电场。

   返回单位沿用旧约定 T·mm/s，调用方乘 KEIND 换 V/m。 */
var aSnapPrev = null, aSnapNow = null, aSnapDt = 0;

function aSnapshot() {
  var ws = [];
  for (var i = 0; i < wires.length; i++) {
    var cur = wireCurrent(wires[i]);
    if (!cur) { ws.push(null); continue; }
    /* 矢量势 A ∝ 1/r，比磁场光滑得多 —— 236 段是为了 B ∝ 1/d 的精度准备的，
       对 A 是纯浪费。抽稀到 64 段，几何误差仍是 0.1% 量级（fluxByA 早就这么干了）。
       抽稀结果挂在导线上，几何没变就复用，否则 aAtDiff 的引用比较快路径会失效。
       1080P 下采样点 250+，每点都要遍历全部段 —— 这一步是感应场最大的开销。 */
    var rawSegs = wireSegs(wires[i]);
    if (wires[i]._aFrom !== rawSegs) {
      wires[i]._aSegs = decimateLoop(rawSegs, 64);
      wires[i]._aFrom = rawSegs;
    }
    ws.push({ segs: wires[i]._aSegs, I: cur * wireTurns(wires[i]) });
  }
  /* 运动电荷对矢量势的贡献 A = μ0·q·v /(4π r)。
     这一项以前完全没有：aAt() 只累加背景场和导线。
     于是「拖动电荷 → 它的 B 变了 → 感应出 E」这条链在粒子那里是断的。
     只收集有速度的电荷，静止电荷的 A 是常数，进 ∂A/∂t 也贡献零。 */
  var cs = [];
  for (var ci = 0; ci < charges.length; ci++) {
    var cq = charges[ci];
    if (!cq.vx && !cq.vy) continue;
    cs.push({ x: cq.x, y: cq.y, q: cq.q, vx: cq.vx, vy: cq.vy });
  }
  /* 试验电荷（particles）同理，但这一项以前完全漏了 ——
     粒子运动会在 bzTotalAtWorld 里产生磁场（field.js 那条 K_CHARGE_B 项），
     却不进 A 快照，于是「粒子跑起来 → 感应出电场」整条链根本不存在。
     用户看到的现象就是：试验电荷飞得再快，感应场一层不变。
     单位一致：aAt 里 q 按 pC、v 按 m/s 直接用，和 charges 同口径。 */
  for (var pi = 0; pi < particles.length; pi++) {
    var pq = particles[pi];
    if (!pq.vx && !pq.vy) continue;
    cs.push({ x: pq.x, y: pq.y, q: pq.q, vx: pq.vx, vy: pq.vy });
  }
  return { bg: CFG.B0 * CFG.Bsign, ws: ws, cs: cs };
}

function aAt(sn, wx, wy) {
  if (!sn) return { ax: 0, ay: 0 };
  var ax = 0, ay = 0;
  // 均匀背景场：A = (bg/2)(−y, x)，位置 mm ⇒ 乘 1e-3 得到 T·m
  if (sn.bg) {
    var k2 = sn.bg * 1e-3 * 0.5;
    ax += -wy * k2; ay += wx * k2;
  }
  if (sn.cs) {
    /* A = (μ0/4π)·q·v/r。单位：q 是 pC、v 是 m/s、r 是 mm，
       展开 (1e-7)·(q·1e-12)·v/(r·1e-3) = 1e-16·q·v/r，得到 T·m。 */
    for (var ic = 0; ic < sn.cs.length; ic++) {
      var cc = sn.cs[ic];
      var rcx = wx - cc.x, rcy = wy - cc.y;
      var rcr = Math.sqrt(rcx * rcx + rcy * rcy);
      if (rcr < 1) rcr = 1;
      var kq = 1e-16 * cc.q / rcr;
      ax += kq * cc.vx;
      ay += kq * cc.vy;
    }
  }
  var ws = sn.ws;
  for (var i = 0; i < ws.length; i++) {
    var w = ws[i];
    if (!w) continue;
    var sg = w.segs, amp = w.I;
    for (var j = 0; j < sg.length; j++) {
      var e = sg[j];
      var dx = e.x2 - e.x1, dy = e.y2 - e.y1;
      var L = Math.sqrt(dx * dx + dy * dy);
      if (L < 1e-9) continue;
      var tx = dx / L, ty = dy / L;
      var rx = wx - e.x1, ry = wy - e.y1;
      var u = rx * tx + ry * ty;
      var dp = rx * ty - ry * tx;
      if (dp < 0) dp = -dp;
      if (dp < 1e-9) dp = 1e-9;
      var u2 = u - L;
      var r1 = u + Math.sqrt(u * u + dp * dp);
      var r2 = u2 + Math.sqrt(u2 * u2 + dp * dp);
      if (r1 < 1e-12) r1 = 1e-12;
      if (r2 < 1e-12) r2 = 1e-12;
      var c = 1e-7 * amp * Math.log(r1 / r2);
      ax += c * tx; ay += c * ty;
    }
  }
  return { ax: ax, ay: ay };
}

/* 单根有限长线段的矢量势（T·m），从 aAt 里抽出来的，供逐项差分复用。 */
/* 结果写进调用方给的 out，不返回新对象。
   检验里 eindAtWorld 会被调几十万次，每段导线 new 两个 {ax,ay}
   会让 GC 把主线程拖死（实测 runChecks 直接卡到超时）。 */
function segAAt(e, amp, wx, wy, out) {
  /* 单位向量和长度只依赖线段自己，第一次算完就挂上去。
     变压器场景下这个函数每帧被调两万多次（63 个采样点 × 362 段），
     每次都重算 sqrt + 两次除法是纯浪费。seg 对象由 wireSegs 生成，
     几何一变就是新对象，旧缓存自然失效。 */
  var tx = e._tx, ty = e._ty, L = e._len;
  if (tx === undefined) {
    var dx = e.x2 - e.x1, dy = e.y2 - e.y1;
    L = Math.sqrt(dx * dx + dy * dy);
    if (!(L > 1e-9)) { out.ax = 0; out.ay = 0; e._tx = 0; e._ty = 0; e._len = 0; return; }
    tx = dx / L; ty = dy / L;
    e._tx = tx; e._ty = ty; e._len = L;
  }
  if (!(L > 1e-9)) { out.ax = 0; out.ay = 0; return; }
  var rx = wx - e.x1, ry = wy - e.y1;
  var u = rx * tx + ry * ty;
  var dp = rx * ty - ry * tx;
  if (dp < 0) dp = -dp;
  if (dp < 1e-9) dp = 1e-9;
  var u2 = u - L;
  var r1 = u + Math.sqrt(u * u + dp * dp);
  var r2 = u2 + Math.sqrt(u2 * u2 + dp * dp);
  if (r1 < 1e-12) r1 = 1e-12;
  if (r2 < 1e-12) r2 = 1e-12;
  var c = 1e-7 * amp * Math.log(r1 / r2);
  out.ax = c * tx; out.ay = c * ty;
}

/* ═══ ∂A/∂t 必须逐项差分，不能先求和再相减 ═══

   第 45 轮修。现象：背景磁场里让试验电荷绕圈，感应电场只在 x/y 轴附近
   零星几个点上有值，其余全是 0。

   根因是浮点抵消（catastrophic cancellation）：
     · 背景场的 A 在 (-100mm, 0) 处是 -0.025 T·m
     · 运动电荷的贡献是 4e-19 T·m
   两者差 16 个数量级。双精度在 0.025 上的分辨率约 5e-18，
   所以粒子那点贡献在求和时就被丢掉了 —— 两帧的 A 完全相等，差分恒为 0。
   只有粒子贡献恰好跨过最低位的那几个点才「亮」，看着就像场只长在轴上。

   修法：把每一项单独相减，最后才把差加起来。
   量级一致的项目之间不会互相污染，背景场和静止导线直接差成 0。 */
var _aTmp0 = { ax: 0, ay: 0 }, _aTmp1 = { ax: 0, ay: 0 };
function aAtDiff(snP, snN, wx, wy) {
  var ax = 0, ay = 0;
  if (!snP && !snN) return { ax: 0, ay: 0 };

  // 均匀背景场：常数场对 ∂A/∂t 没有贡献，只有 B0 本身变了才算
  var bgP = (snP && snP.bg) || 0, bgN = (snN && snN.bg) || 0;
  if (bgN !== bgP) {
    var dk = (bgN - bgP) * 1e-3 * 0.5;
    ax += -wy * dk; ay += wx * dk;
  }

  // 电荷 / 粒子：按索引配对，逐项差分
  var cP = (snP && snP.cs) || [], cN = (snN && snN.cs) || [];
  var nC = Math.max(cP.length, cN.length);
  for (var ic = 0; ic < nC; ic++) {
    var a0x = 0, a0y = 0, a1x = 0, a1y = 0;
    var ca = cP[ic];
    if (ca) {
      var rax = wx - ca.x, ray = wy - ca.y;
      var ra = Math.sqrt(rax * rax + ray * ray); if (ra < 1) ra = 1;
      var ka = 1e-16 * ca.q / ra;
      a0x = ka * ca.vx; a0y = ka * ca.vy;
    }
    var cb = cN[ic];
    if (cb) {
      var rbx = wx - cb.x, rby = wy - cb.y;
      var rb = Math.sqrt(rbx * rbx + rby * rby); if (rb < 1) rb = 1;
      var kb = 1e-16 * cb.q / rb;
      a1x = kb * cb.vx; a1y = kb * cb.vy;
    }
    ax += a1x - a0x; ay += a1y - a0y;
  }

  // 导线：几何和电流都没动就整条跳过（这是绝大多数情况，也是性能关键）
  var wP = (snP && snP.ws) || [], wN = (snN && snN.ws) || [];
  var nW = Math.max(wP.length, wN.length);
  for (var iw = 0; iw < nW; iw++) {
    var wa = wP[iw], wb = wN[iw];
    /* 几何没变、只有电流在变（交流线圈就是这种）：
       A 对电流是线性的 —— segAAt(e, amp) = amp * segAAt(e, 1)，
       所以 ΔA = segAAt(e, Iₙ − Iₚ)，**只算一遍就够，不必算两遍再相减**。
       变压器场景下 362 段 × 63 个采样点，这一步把工作量直接砍一半。 */
    if (wa && wb && wa.segs === wb.segs) {
      var dI = wb.I - wa.I;
      if (dI === 0) continue;
      var sgSame = wb.segs;
      for (var jd = 0; jd < sgSame.length; jd++) {
        segAAt(sgSame[jd], dI, wx, wy, _aTmp0);
        ax += _aTmp0.ax; ay += _aTmp0.ay;
      }
      continue;
    }
    var sgA = (wa && wa.segs) || [], sgB = (wb && wb.segs) || [];
    var ampA = wa ? wa.I : 0, ampB = wb ? wb.I : 0;
    var nS = Math.max(sgA.length, sgB.length);
    for (var js = 0; js < nS; js++) {
      if (sgA[js]) segAAt(sgA[js], ampA, wx, wy, _aTmp0);
      else { _aTmp0.ax = 0; _aTmp0.ay = 0; }
      if (sgB[js]) segAAt(sgB[js], ampB, wx, wy, _aTmp1);
      else { _aTmp1.ax = 0; _aTmp1.ay = 0; }
      ax += _aTmp1.ax - _aTmp0.ax;
      ay += _aTmp1.ay - _aTmp0.ay;
    }
  }
  return { ax: ax, ay: ay };
}

function eindAtWorld(wx, wy) {
  if (!aSnapPrev || !(aSnapDt > 0)) return { ex: 0, ey: 0 };
  /* 逐项差分，不是先求和再相减 —— 理由见 aAtDiff 的注释。 */
  var d = aAtDiff(aSnapPrev, aSnapNow, wx, wy);
  var k = 1e3 / aSnapDt;                 // T·m/s → T·mm/s
  return { ex: -d.ax * k, ey: -d.ay * k };
}

/* 每帧推进一次 A 快照。电流变化与导线移动都会自动进 ∂A/∂t。 */
function eindSnapshot(dt) {
  aSnapPrev = aSnapNow;
  aSnapNow = aSnapshot();
  aSnapDt = dt;
}

/* 每帧推进：交流线圈的电流自己振荡，其余导线的 dI/dt 由帧差得到 */
var psiHot = 0, acT = 0;   // psiHot：源停止后还要继续松弛多少帧
var KEIND = 2e-4;         // 同样由 updateUnitScale() 覆写
/* ═══════════ 回路磁通与自感（SI） ═══════════
   回路磁通 Φ 现在走闭式矢量势 ∮A·dl（见文件后部的 fluxByA），
   不再解泊松方程。原来这里有一套 32×32 的 ψ 绝对值求解器
   （solveAbsPsi / fluxThroughLoop），因为「小线圈在大会圈里的净通量
   是两个大数相减」，离散误差直接淹没结果，互感误差 -470%，
   且 PSN 从 32 到 128 都不收敛。整套已删除。
   感应电场仍然只用 ψ̇，那套缓冲（psiDot / psiSrc）与本段无关。 */

/* 用 AMR 求「其它源在回路 w 内的磁通」。
   建树要几百毫秒，所以树缓存在 w._amr 上，只在几何变化（segs 换对象）时重建；
   每帧只更新 rhs 再热启动扫几十次。 */
/* ⚠️ 不要打开。这条路**未验证且已知是错的**：
   - 结果随计算域大小乱跳：pad 1.4→比值 0.25、2.5→1.28、6→−4.55，符号会翻
   - 全域源（均匀 Bz）下数值冻结在错误的不动点，扫 300/1000/3000 次一字不变
   - 边界条件改了系数结果完全不变，说明根本没生效
   加上性能也过不去：每帧约 150 ms（amrSetRhs 对每个叶子 × 240 条线段
   求源，约 72 万次调用，再加 60 次扫描）。阶段 4 的 Barnes–Hut 是同一类
   结论 —— 在交互路径上测量下来不划算。

   **回路磁通已改走闭式矢量势 fluxByA**，那是正确的路线
   （互感误差 -470% → +0.13%，见检验 K/L）。这段代码保留只是留档。 */
var USE_AMR_FLUX = false;

function bzFromOthers(wx, wy, skip) {
  var bz = CFG.B0 * CFG.Bsign;
  for (var j = 0; j < wires.length; j++) {
    if (j === skip) continue;
    var cur = wireCurrent(wires[j]);
    if (!cur) continue;
    var segs = wireSegs(wires[j]);
    var ra = wires[j].a === undefined ? WIRE_R : wires[j].a;
    var t = wireTurns(wires[j]);
    for (var q = 0; q < segs.length; q++) bz += t * cur * segBz(segs[q], wx, wy, ra);
  }
  return bz;
}

function loopExtFluxAMR(w, k) {
  var segs = wireSegs(w);
  // 域：包住回路，留余量
  var minx = 1e30, miny = 1e30, maxx = -1e30, maxy = -1e30;
  for (var i = 0; i < segs.length; i++) {
    var e = segs[i];
    minx = Math.min(minx, e.x1, e.x2); maxx = Math.max(maxx, e.x1, e.x2);
    miny = Math.min(miny, e.y1, e.y2); maxy = Math.max(maxy, e.y1, e.y2);
  }
  var cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
  var half = Math.max(maxx - minx, maxy - miny) * 1.4;

  // 加密要同时覆盖回路和所有源导线
  var allSegs = segs.slice();
  for (var j = 0; j < wires.length; j++) {
    if (j !== k) allSegs = allSegs.concat(wireSegs(wires[j]));
  }

  if (!w._amr || w._amrSegs !== segs || w._amrN !== allSegs.length) {
    w._amr = amrBuild(cx - half, cy - half, 2 * half, 8, amrRefineNearSegs(allSegs, 10));
    w._amrSegs = segs;
    w._amrN = allSegs.length;
  }
  var root = w._amr;
  amrSetRhs(root, function (x, y) { return bzFromOthers(x, y, k); });
  for (var it = 0; it < 60; it++) amrSweep(root, 1.8);

  var phi = 0;
  for (var n = 0; n < segs.length; n++) {
    var sg = segs[n];
    var mx = (sg.x1 + sg.x2) / 2, my = (sg.y1 + sg.y2) / 2;
    var lf = amrFindLeaf(root, mx, my);
    var hh = lf ? lf.h * 0.5 : 1;
    var ax = (amrSample(root, mx, my + hh) - amrSample(root, mx, my - hh)) / (2 * hh);
    var ay = -(amrSample(root, mx + hh, my) - amrSample(root, mx - hh, my)) / (2 * hh);
    phi += ax * (sg.x2 - sg.x1) + ay * (sg.y2 - sg.y1);
  }
  return phi;
}

/* 除 k 号回路自身以外，其它源在它内部产生的磁通（T·mm²）。
   走闭式矢量势：无网格、无边界条件、无迭代，也不涉及「大数相减」的抵消。
   曾用 32×32 泊松解，小线圈在大会圈里的净通量被离散误差整个淹没
   （实测 PSN 32→128 结果在 ±几倍之间乱跳，不收敛），互感误差达 -470%。 */
function loopExtFlux(w, k) {
  if (USE_AMR_FLUX) return loopExtFluxAMR(w, k);
  var segs = wireSegs(w);

  // 背景均匀场：Φ = B0 × 有向面积（鞋带公式）
  var area = 0;
  for (var i = 0; i < segs.length; i++) {
    var e0 = segs[i];
    area += e0.x1 * e0.y2 - e0.x2 * e0.y1;
  }
  var phi = CFG.B0 * CFG.Bsign * area * 0.5;

  var srcList = [];
  for (var j = 0; j < wires.length; j++) {
    if (j === k) continue;
    var cur = wireCurrent(wires[j]);
    if (!cur) continue;
    var amp = wireTurns(wires[j]) * cur;
    var sj = wireSegs(wires[j]);
    for (var q = 0; q < sj.length; q++) srcList.push({ e: sj[q], I: amp });
  }
  if (srcList.length) phi += fluxByA(segs, srcList);
  return phi;
}

/* 自感：圆环用解析式 L = μ0·R·[ln(8R/a) − 2]。
   这是有半径 a 之后才有限的量 —— 零粗细导线时它发散。
   非圆回路用等效圆近似（周长/(2π) 当半径），会在 README 注明是近似。 */
function loopSelfL(w) {
  var segs = wireSegs(w);
  if (w._Lsegs === segs && w._La === w.a && w._L !== undefined) return w._L;
  var a_m = (w.a === undefined ? WIRE_R : w.a) * MM;
  if (!(a_m > 0)) { w._L = 0; w._Lsegs = segs; return 0; }
  var R_m;
  if ((w.kind || 'seg') === 'circle') {
    R_m = w.r * MM;
  } else {
    var per = 0;
    for (var i = 0; i < segs.length; i++) {
      per += Math.sqrt(Math.pow(segs[i].x2 - segs[i].x1, 2) + Math.pow(segs[i].y2 - segs[i].y1, 2));
    }
    R_m = per * MM / (2 * Math.PI);
  }
  if (!(R_m > a_m)) { w._L = 0; w._Lsegs = segs; return 0; }
  w._L = MU0 * R_m * (Math.log(8 * R_m / a_m) - 2);
  w._Lsegs = segs; w._La = w.a;
  return w._L;
}

function updateInduced(dt) {
  acT += dt;
  for (var i = 0; i < wires.length; i++) {
    var w = wires[i];
    if (w.ac) w.I = w.ac.amp * Math.sin(2 * Math.PI * w.ac.freq * acT);
  }

  eindSnapshot(dt);

  // 闭合回路：L·dI/dt + R·I = −dΦ_ext/dt，后向欧拉保证稳定。
  {
    for (var i = 0; i < wires.length; i++) {
      var w = wires[i];
      if (!w.closed) continue;
      /* 电流由谁决定？
         闭合回路默认归 RL 方程管：L·dI/dt + R·I = −dΦ/dt。
         但只要程序里写了 I（_pDrive），就由程序接管 —— 相当于理想电流源。
         否则程序设的 I 每帧都会被 RL 拉回去，用户看到的是「设了 30A 只有 0.4A」，
         而且匝数越少（L ∝ N² 越小）被拉得越狠，看起来像「匝数少阻力大」。
         实际的物理是：程序设的是初值，RL 的稳态是 emf/R，时间常数 τ = L/R。 */
      if (w._pDrive && w.pOn !== false) continue;
      var nt2 = wireTurns(w);
      var L = loopSelfL(w) * nt2 * nt2;             // N 匝密绕：自感 xN^2
      if (!(L > 0)) continue;
      var phiWb = loopExtFlux(w, i) * 1e-6 * nt2;   // 磁链 xN          // T·mm² → Wb
      if (w._phiPrev === undefined) { w._phiPrev = phiWb; continue; }
      var emf = -(phiWb - w._phiPrev) / Math.max(dt, 1e-4);
      w._phiPrev = phiWb;
      var R = w.R === undefined ? 0.2 : w.R;
      if (R < 1e-9) R = 1e-9;
      var I0 = w.I || 0;
      var nI = (I0 + dt * emf / L) / (1 + dt * R / L);
      if (nI > 1e4) nI = 1e4;
      if (nI < -1e4) nI = -1e4;
      w.I = nI;
    }
  }

  // 直接对整场 Bz 做时间差分：电流变化、拖动导线、改形状，全都自动算进去。
  // 早先只跟踪 dI/dt，所以拖动导线不产生感应。
  psiComputeBzNow();
  var n = PSN * PSN;
  if (!bzPrevBuf) { bzPrevBuf = new Float64Array(bzNowBuf); psiSync = false; return; }
  if (psiSync) {                              // 换场景那一帧不产生感应
    bzPrevBuf.set(bzNowBuf); psiSync = false;
    psiSrc.fill(0); psiHot = 0;
    psiCacheE();
    return;
  }
  var mx = 0, bmax = 0;
  for (var i = 0; i < n; i++) {
    var d = (bzNowBuf[i] - bzPrevBuf[i]) / Math.max(dt, 1e-4);
    psiSrc[i] = d;                            // ∇²ψ̇ = −src，故 src = Ḃz
    if (Math.abs(d) > mx) mx = Math.abs(d);
    if (Math.abs(bzNowBuf[i]) > bmax) bmax = Math.abs(bzNowBuf[i]);
  }
  bzPrevBuf.set(bzNowBuf);
  // 阈值必须相对场本身，不能写绝对值：换成 SI 之后 Ḃz 小了 20 万倍，
  // 原来那个 1e-3 会让感应场永远不启动（实测踩过）。
  if (mx > bmax * 1e-3 + 1e-300) psiHot = 40;
  else if (psiHot > 0) { psiSrc.fill(0); psiHot--; }
  /* 有电荷在动 → 电场也在动 → 感应场必须活着。
     粒子推进和 drawEind 都拿 psiHot 当门槛，但 psiHot 原来只有 ψ 那条链
     （导线 Ḃz）会点亮。拖动电荷走的是 A 快照那条，不设这个标志的话，
     ∂A/∂t 算出来也没人看。 */
  for (var ci = 0; ci < charges.length; ci++) {
    var cmv = charges[ci];
    if (cmv.vx || cmv.vy) { if (psiHot < 20) psiHot = 20; break; }
  }
  /* 试验电荷同理。它是 particles 不是 charges，上面那个循环扫不到 ——
     结果就是：粒子飞得再快，∂A/∂t 在 eindAtWorld 里算得出来，
     但 drawEind 拿 psiHot <= 0 一挡，画面上什么都不显示。
     （第 44 轮补的：aSnapshot 收 particles + 这里点亮 psiHot，两条缺一不可。） */
  if (psiHot <= 0) {
    for (var pj = 0; pj < particles.length; pj++) {
      var pmv = particles[pj];
      if (pmv.vx || pmv.vy) { psiHot = 20; break; }
    }
  }
  if (psiHot > 0) { psiSweep(12); psiCacheE(); }
}

/* ═══════════ 用矢量势闭式解直接算磁通 ═══════════

   回路磁通 Φ = ∮A·dl。单根有限长线段的 A 有闭式解（∫ln 的解析积分），
   不需要解泊松方程、不需要网格、不需要边界条件、不需要迭代。

       A(r) = (μ0·I/4π) · [ ∫₀^L ds / |r − p1 − s·t̂| ] · t̂
   而 ∫ds/√(d²+s²) = asinh(s/d)，原函数是闭式的。

   ⚠️ 核必须是 **1/r**，不是 ln r。segBz 用的是三维毕奥–萨伐尔，这里必须
   用同一个三维核；早先误用了二维无限长线的 ln 核，结果差一个「换几何就变」
   的常数，只能靠标定 K 硬凑，怎么都通用不了。换成 1/r 核后与互感解析式
   吻合到 0.09%。

   代价 O(回路段数 × 源段数)，圆环 236×240 ≈ 5.7 万次 —— 微秒级。

   注：对无限长导线（WIRE_INF）会发散，这是矢量势的固有性质；
   闭合回路是有限段，不发散。所以此函数只适用于闭合回路。 */
/* 注：这里曾有一个单点矢量势函数 segA（返回 {ax, ay}）。
   fluxByA 为了性能把它内联了（每帧 3 万次对象分配是主要开销），
   内联后没有人再调用，已删除。数学形式见下面 fluxByA 里的注释。 */

/* ∮A·dl 只需要足够光滑地采样 A，不必跟随回路的绘制精度。
   236 段的圆环抽稀到 64 段，几何误差仍是 0.1% 量级。 */
function decimateLoop(segs, maxN) {
  var n = segs.length;
  if (n <= maxN) return segs;
  var g = Math.ceil(n / maxN), out = [];
  for (var i = 0; i < n; i += g) {
    var j = Math.min(i + g - 1, n - 1);
    out.push({ x1: segs[i].x1, y1: segs[i].y1, x2: segs[j].x2, y2: segs[j].y2 });
  }
  return out;
}

var _segBuf = null;
/* Φ = ∮A·dl，A 由所有源段线性叠加。返回 T·mm²。
   srcList: [{ e: 线段, I: 电流 }]。不再需要标定系数。

   性能：源段单位向量按帧预算一次；内层不分配对象（原先每帧 3 万次
   {ax,ay} 分配是主要开销）；两次 asinh 合并成一个 log。 */
function fluxByA(loopSegs, srcList) {
  loopSegs = decimateLoop(loopSegs, 64);
  var nsrc = srcList.length, j, k4;
  if (!nsrc) return 0;
  if (!_segBuf || _segBuf.length < nsrc * 4) _segBuf = new Float64Array(nsrc * 4);
  var B = _segBuf;
  for (j = 0; j < nsrc; j++) {
    var e = srcList[j].e;
    var ddx = e.x2 - e.x1, ddy = e.y2 - e.y1;
    var LL = Math.sqrt(ddx * ddx + ddy * ddy);
    if (LL < 1e-9) LL = 1e-9;
    k4 = j * 4;
    B[k4] = ddx / LL; B[k4 + 1] = ddy / LL; B[k4 + 2] = LL;
    B[k4 + 3] = 1e-7 * srcList[j].I;
  }
  var phi = 0;
  for (var i = 0; i < loopSegs.length; i++) {
    var ls = loopSegs[i];
    var mx = (ls.x1 + ls.x2) * 0.5, my = (ls.y1 + ls.y2) * 0.5;
    var ax = 0, ay = 0;
    for (j = 0; j < nsrc; j++) {
      k4 = j * 4;
      var se = srcList[j].e;
      var tx = B[k4], ty = B[k4 + 1], segL = B[k4 + 2], c0 = B[k4 + 3];
      var rx = mx - se.x1, ry = my - se.y1;
      var u = rx * tx + ry * ty;
      var dp = rx * ty - ry * tx;
      if (dp < 0) dp = -dp;
      if (dp < 1e-9) dp = 1e-9;
      // asinh(u/d) − asinh((u−L)/d) = ln[(u+√(u²+d²)) / ((u−L)+√((u−L)²+d²))]
      var u2 = u - segL;
      var r1 = u + Math.sqrt(u * u + dp * dp);
      var r2 = u2 + Math.sqrt(u2 * u2 + dp * dp);
      if (r1 < 1e-12) r1 = 1e-12;
      if (r2 < 1e-12) r2 = 1e-12;
      var c = c0 * Math.log(r1 / r2);
      ax += c * tx; ay += c * ty;
    }
    phi += ax * (ls.x2 - ls.x1) + ay * (ls.y2 - ls.y1);
  }
  return phi * 1e3;                 // T·m·mm → T·mm²
}
