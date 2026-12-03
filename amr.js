"use strict";
/* ═══════════ 自适应网格（AMR）：四叉树 + 悬挂节点 ═══════════

   为什么需要：均匀网格要分辨导线半径 a（1 mm），格宽得 < 0.5 mm，
   即 512² 以上 —— 阶段 0 探针实测 512² 的 V-cycle 要 62 ms，不可行。
   而全场绝大部分区域是空的，只有导线附近需要高分辨率。

   离散：单元中心有限体积。
       ∇²ψ = −src  →  每格 Σ_faces (ψ_face − ψ_c) = −src·h²
   →   ψ_c = [Σ_faces ψ_face + src·h²] / 4
   粗格贴着两个细格时，face 值取两个细格的平均（悬挂节点）。
   2:1 平衡保证一面最多两个细邻居，取平均即可。

   ⚠ 只负责网格与离散，多重网格加速还没加。
     先证明离散格式本身收敛到解析解，再谈加速。
*/

function amrNode(x, y, h, depth) {
  return { x: x, y: y, h: h, d: depth, v: 0, rhs: 0, kids: null, nb: null };
}

function amrBuild(x0, y0, w, maxDepth, refineFn) {
  var root = amrNode(x0, y0, w, 0);
  (function sub(n) {
    if (n.d >= maxDepth || !refineFn(n.x + n.h / 2, n.y + n.h / 2, n.h)) return;
    amrSplit(n);
    for (var i = 0; i < 4; i++) sub(n.kids[i]);
  })(root);
  amrBalance(root, maxDepth);
  amrLink(root);
  // 叶子表在 build 之后就不再变，缓存下来。
  // 每次 amrSweep 都重建一个几千元素的数组，一帧几十次扫描就是几十次分配。
  root._leaves = amrLeaves(root);
  root._stamp = (root._stamp || 0) + 1;
  return root;
}

function amrSplit(n) {
  var h2 = n.h / 2;
  n.kids = [amrNode(n.x, n.y, h2, n.d + 1), amrNode(n.x + h2, n.y, h2, n.d + 1),
            amrNode(n.x, n.y + h2, h2, n.d + 1), amrNode(n.x + h2, n.y + h2, h2, n.d + 1)];
  for (var i = 0; i < 4; i++) n.kids[i].v = n.v;
}

function amrLeaves(root) {
  if (root._leaves) return root._leaves;
  var out = [];
  (function walk(n) {
    if (n.kids) { for (var i = 0; i < 4; i++) walk(n.kids[i]); }
    else out.push(n);
  })(root);
  return out;
}

/* 两个格子是否「相接」：闭矩形相交，含只共边/共点。
   ⚠️ 必须用严格不等式。原来的写法是 a.x+a.h <= b.x+e，
   那是「有正面积重叠」的判定 —— 而四叉树的叶子**互不重叠**，
   于是对任意两个叶子都返回 false，2:1 平衡一次都没触发过。
   后果：树里出现 d2 紧贴 d4 这种跨两级的邻居，amrLink 只查 n.d±1，
   永远找不到，表现为 3448 个叶子里 432 个内部空面（四方向各 108，完全对称）。
   用 amrFaceAudit() 独立核对才定位到这一层。 */
function amrTouch(a, b) {
  var e = Math.min(a.h, b.h) * 1e-9;
  return !(a.x + a.h < b.x - e || b.x + b.h < a.x - e ||
           a.y + a.h < b.y - e || b.y + b.h < a.y - e);
}

/* 2:1 平衡：相邻叶子层级最多差 1。反复细分「有更细邻居」的叶子直到稳定。 */
function amrBalance(root, maxDepth) {
  for (var guard = 0; guard < 300; guard++) {
    /* 按层收集所有叶子。 */
    var byLevel = [], maxD = 0, i, k;
    /* 只收**叶子**。若把内部节点也收进来，后面 amrSplit 会重建 4 个新孩子，
       把整棵子树冲掉 —— 实测树会塌成 4 个叶子。 */
    (function walk(n) {
      if (n.kids) { for (var q = 0; q < 4; q++) walk(n.kids[q]); return; }
      (byLevel[n.d] || (byLevel[n.d] = [])).push(n);
      if (n.d > maxD) maxD = n.d;
    })(root);

    /* 2:1 平衡的正确方向：发现「细格旁边有粗格」时要分裂**粗格**，
       而不是继续分裂细格。之前写反了 —— 实测出现 d4 紧贴 d2
       （层级差 2），amrLink 只查相邻三层，直接漏成空面。 */
    var toSplit = [];
    for (var d = 0; d < maxD; d++) {
      var lvl = byLevel[d];
      if (!lvl) continue;
      for (k = 0; k < lvl.length; k++) {
        var n = lvl[k];
        if (n.d >= maxDepth) continue;
        var bad = false;
        // 查 n.d+2 及更深的层有没有与之相接的叶子
        for (var dd = d + 2; dd <= maxD && !bad; dd++) {
          var deep = byLevel[dd];
          if (!deep) continue;
          for (i = 0; i < deep.length; i++) {
            if (amrTouch(n, deep[i])) { bad = true; break; }
          }
        }
        if (bad) toSplit.push(n);
      }
    }
    if (!toSplit.length) break;
    for (i = 0; i < toSplit.length; i++) amrSplit(toSplit[i]);
  }
}

/* 邻居表：每面收集**所有**贴面的叶子（可能 1 个同层/粗，也可能 2 个更细）。
   注意必须扫全部层级：早先只往粗的方向找，而悬挂节点的邻居恰恰更细，
   结果一个都找不到，"悬挂 0" 且解整体偏小 15 倍。 */
function amrLink(root) {
  var leaves = amrLeaves(root), i, maxD = 0;
  for (i = 0; i < leaves.length; i++) if (leaves[i].d > maxD) maxD = leaves[i].d;
  var bk = [];
  for (i = 0; i <= maxD; i++) bk.push({});
  /* 桶索引用**相对坐标** (x − root.x)/h，处处非负。
     早先用 x/h：对负的半整数，Math.round 向 +∞ 取整而 Math.floor 向 −∞ 取整，
     两者错开一格 —— 第三象限的格子因此大量找不到邻居
     （实测 3448 个叶子里 392 个内部空面，样例全在第三象限）。 */
  function bkey(n) {
    return Math.round((n.x - root.x) / n.h) + ',' + Math.round((n.y - root.y) / n.h);
  }
  for (i = 0; i < leaves.length; i++) {
    var L = leaves[i];
    bk[L.d][bkey(L)] = L;
  }
  for (i = 0; i < leaves.length; i++) {
    var n = leaves[i], hh = n.h, e = hh * 1e-6;
    n.nb = { N: [], S: [], E: [], W: [] };
    /* 沿面取 3 个取样点去找邻居。
       早先只用面**中点**：一个面被两个细格共占时，中点正好落在它们的公共边上，
       查表可能只命中所一个、也可能都没命中 ——
       结果面只被接了一半，通量漏算，线性重现残差 0.68h。
       三个点（1/4、1/2、3/4）能覆盖两种情况。 */
    var dirs = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };
    for (var key in dirs) {
      var nx2 = dirs[key][0], ny2 = dirs[key][1], found = [];
      var tx = ny2 !== 0 ? 1 : 0, ty = nx2 !== 0 ? 1 : 0;   // 沿面方向
      for (var f = 1; f <= 3; f++) {
        var t = f / 4;
        var px = n.x + hh / 2 + nx2 * hh / 2 + tx * (t - 0.5) * hh;
        var py = n.y + hh / 2 + ny2 * hh / 2 + ty * (t - 0.5) * hh;
        var dlo = Math.max(0, n.d - 1), dhi = Math.min(maxD, n.d + 1);
        for (var d = dlo; d <= dhi; d++) {
          var h = root.h / Math.pow(2, d);
          var gx = Math.floor((px - root.x) / h), gy = Math.floor((py - root.y) / h);
          for (var ax = -1; ax <= 1; ax++) {
            for (var ay = -1; ay <= 1; ay++) {
              var c = bk[d][(gx + ax) + ',' + (gy + ay)];
              if (!c || c === n) continue;
              if (found.indexOf(c) >= 0) continue;
              if (amrTouchFace(n, c, key)) found.push(c);
            }
          }
        }
      }
      n.nb[key] = found;
    }
  }
}

function amrTouchFace(n, c, dir) {
  var e = Math.min(n.h, c.h) * 1e-4;
  var ov = (a0, a1, b0, b1) => a0 < b1 - e && b0 < a1 - e;
  if (dir === 'N') return Math.abs(c.y - (n.y + n.h)) < e && ov(c.x, c.x + c.h, n.x, n.x + n.h);
  if (dir === 'S') return Math.abs((c.y + c.h) - n.y) < e && ov(c.x, c.x + c.h, n.x, n.x + n.h);
  if (dir === 'E') return Math.abs(c.x - (n.x + n.h)) < e && ov(c.y, c.y + c.h, n.y, n.y + n.h);
  return Math.abs((c.x + c.h) - n.x) < e && ov(c.y, c.y + c.h, n.y, n.y + n.h);
}

/* ═══════════ 逐面通量（守恒形式） ═══════════

   每个 (格子, 面邻居) 对的系数：
       coef = min(h_自己, h_邻居) / 中心距
   - 同层：min=h，距离=h  → coef = 1（退化成普通五点格式）
   - 自己是粗格、邻居是细格：min = h_细 = h_粗/2，距离 = 0.75h_粗 → coef = 2/3
   - 自己是细格、邻居是粗格：min = h_细，距离 = 0.75h_粗 → coef = 2/3  ← 与上面相等

   两边系数相等，作用力与反作用力成对抵消，界面通量由构造保证守恒。
   上一版用的是 h_自己/距离：粗格侧 h_粗/0.75h_粗 = 4/3，
   细格侧 h_细/0.75h_粗 = 1/3，差 4 倍，界面漏通量。 */
function amrCoef(n, g) {
  var dx = (g.x + g.h / 2) - (n.x + n.h / 2);
  var dy = (g.y + g.h / 2) - (n.y + n.h / 2);
  var d = Math.sqrt(dx * dx + dy * dy) || n.h;
  return Math.min(n.h, g.h) / d;
}

// 域边界：邻居视为 ψ=0，距离 = h/2 + h/2 = h ⇒ coef = 1
/* 域边界条件。默认 0，但对「闭合回路源」这是错的：
   Bz ∝ 1/r³ ⇒ 满足 ∇²ψ = −Bz 的解是 ψ = KWIRE·m/r，
   在边界 R 处仍有内部量级的相当一部分（实测 40% 量级），
   强行取 0 会把通量完全带偏 —— 这就是结果随域大小乱跳的原因。
   调用方设 AMR_BC 为 f(x,y) 给出远场 ψ。 */
var AMR_BC = null;

function amrCellSolve(n, omega) {
  var num = 0, den = 0;
  for (var key in n.nb) {
    var g = n.nb[key];
    if (!g || !g.length) {
      /* 边界面：Dirichlet 值在**面心**，距格心 h/2，
         所以通量系数是 h/(h/2) = **2**，不是 1。
         取 1 相当于把边界推到一整格之外，对线性场引入 h/2 的偏差
         （实测线性重现 r/h≈0.5~0.8）。 */
      den += 2;
      if (AMR_BC) {
        var gx2 = n.x + n.h / 2, gy2 = n.y + n.h / 2;
        if (key === 'N') gy2 = n.y + n.h;
        else if (key === 'S') gy2 = n.y;
        else if (key === 'E') gx2 = n.x + n.h;
        else gx2 = n.x;
        num += 2 * AMR_BC(gx2, gy2);
      }
      continue;
    }
    for (var j = 0; j < g.length; j++) {
      var c = amrCoef(n, g[j]);
      num += c * g[j].v;
      den += c;
    }
  }
  var want = (num + n.rhs * n.h * n.h) / (den || 4);
  return n.v + (omega === undefined ? 1.8 : omega) * (want - n.v);
}

function amrSweep(root, omega) {
  var leaves = amrLeaves(root);
  for (var i = 0; i < leaves.length; i++) leaves[i].v = amrCellSolve(leaves[i], omega);
}

/* 通量形式的残差，与 amrCellSolve 用同一套系数：
       r = −src·h² − (Σ coef·ψ_nb − den·ψ_c) */
function amrResidual(root) {
  var leaves = amrLeaves(root), m = 0, sum2 = 0;
  for (var i = 0; i < leaves.length; i++) {
    var n = leaves[i], num = 0, den = 0;
    for (var key in n.nb) {
      var g = n.nb[key];
      if (!g || !g.length) {
        den += 2;
        if (AMR_BC) {
          var fx = n.x + n.h / 2, fy = n.y + n.h / 2;
          if (key === 'N') fy = n.y + n.h;
          else if (key === 'S') fy = n.y;
          else if (key === 'E') fx = n.x + n.h;
          else fx = n.x;
          num += 2 * AMR_BC(fx, fy);
        }
        continue;
      }
      for (var j = 0; j < g.length; j++) {
        var c = amrCoef(n, g[j]);
        num += c * g[j].v;
        den += c;
      }
    }
    var rr = -n.rhs * n.h * n.h - (num - den * n.v);
    if (Math.abs(rr) > m) m = Math.abs(rr);
    sum2 += rr * rr;
  }
  return { max: m, rms: Math.sqrt(sum2 / leaves.length) };
}

/* 源项在格子内取子采样平均，而不是只取格心。
   源里有很薄的载流环时，格心点采样会整个漏掉尖峰 ——
   域越大、同 depth 下格子越粗，漏得越厉害，通量就越离谱。
   sub=1 退回点采样（对光滑源够用，且快 sub² 倍）。 */
function amrSetRhs(root, fn, sub) {
  var leaves = amrLeaves(root);
  var q = sub === undefined ? 1 : sub;
  if (q <= 1) {
    for (var i = 0; i < leaves.length; i++) {
      var n = leaves[i];
      n.rhs = fn(n.x + n.h / 2, n.y + n.h / 2);
    }
    return;
  }
  var inv = 1 / q, w = n => 0;
  for (var i2 = 0; i2 < leaves.length; i2++) {
    var m = leaves[i2], sum = 0;
    for (var a = 0; a < q; a++) {
      for (var b = 0; b < q; b++) {
        sum += fn(m.x + (a + 0.5) * inv * m.h, m.y + (b + 0.5) * inv * m.h);
      }
    }
    m.rhs = sum / (q * q);
  }
}

function amrFindLeaf(n, x, y) {
  if (!n) return null;
  if (x < n.x || x > n.x + n.h || y < n.y || y > n.y + n.h) return null;
  if (!n.kids) return n;
  for (var i = 0; i < 4; i++) {
    var got = amrFindLeaf(n.kids[i], x, y);
    if (got) return got;
  }
  return null;
}

/* 一阶重构采样：ψ(x) = ψ_c + ∇ψ·(x − x_c)
   梯度用面邻居估：东面对 (vE − v)/dE，西面对 (v − vW)/dW，两者取平均。
   对线性场精确；比"格心常值"好得多，且天然处理悬挂节点
   —— 因为面邻居的值本来就是按 min(h)/距离 加权来的。 */
function amrGrad(n) {
  var gx = 0, gy = 0, cx = 0, cy = 0;
  for (var key in n.nb) {
    var g = n.nb[key];
    if (!g || !g.length) continue;
    var num = 0, den = 0;
    for (var j = 0; j < g.length; j++) {
      var c = amrCoef(n, g[j]);
      num += c * g[j].v; den += c;
    }
    var avg = num / den;
    var dx = (g[0].x + g[0].h / 2) - (n.x + n.h / 2);
    var dy = (g[0].y + g[0].h / 2) - (n.y + n.h / 2);
    var d = Math.sqrt(dx * dx + dy * dy) || n.h;
    var dphi = (avg - n.v) / d;
    if (key === 'E') { gx += dphi; cx++; }
    else if (key === 'W') { gx += -dphi; cx++; }
    else if (key === 'N') { gy += dphi; cy++; }
    else if (key === 'S') { gy += -dphi; cy++; }
  }
  return { gx: cx ? gx / cx : 0, gy: cy ? gy / cy : 0 };
}

function amrSample(root, x, y) {
  var n = amrFindLeaf(root, x, y);
  if (!n) return 0;
  var gr = amrGrad(n);
  return n.v + gr.gx * (x - (n.x + n.h / 2)) + gr.gy * (y - (n.y + n.h / 2));
}

/* ── 加密判据（放在模块里，不要让调用方手写） ──
   手写判据极易出错：曾用「格心到圆环的距离 < 8」，
   而大格子确实穿过圆环、格心却远在 8 之外 —— 树一个叶子都没分。
   正确做法是算「格子到线段的**最小**距离」，盒子对线段有闭式解。 */
function amrBoxSegDist(x0, y0, x1, y1, e) {
  var dx = e.x2 - e.x1, dy = e.y2 - e.y1;
  var L2 = dx * dx + dy * dy;
  var t = 0;
  if (L2 > 1e-18) {
    t = ((x0 + x1) / 2 - e.x1) * dx + ((y0 + y1) / 2 - e.y1) * dy;
    t = Math.max(0, Math.min(1, t / L2));
  }
  var px = e.x1 + t * dx, py = e.y1 + t * dy;
  var qx = Math.max(x0, Math.min(px, x1));
  var qy = Math.max(y0, Math.min(py, y1));
  return Math.sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy));
}

/* 给线段建一个粗格桶索引，再返回判据。
   朴素版对每个候选格扫全部线段：建 depth=10 的树时候选格约 4^10 = 100 万，
   乘 240 条线段就是 2.4 亿次距离计算 —— 实测直接超时。
   分桶之后每格只看附近几个桶，代价降两个数量级。 */
function amrRefineNearSegs(segs, band) {
  var minx = 1e30, miny = 1e30, maxx = -1e30, maxy = -1e30, i, e;
  for (i = 0; i < segs.length; i++) {
    e = segs[i];
    minx = Math.min(minx, e.x1, e.x2); maxx = Math.max(maxx, e.x1, e.x2);
    miny = Math.min(miny, e.y1, e.y2); maxy = Math.max(maxy, e.y1, e.y2);
  }
  var w = maxx - minx, hh = maxy - miny;
  var n = Math.max(1, Math.min(64, Math.round(Math.sqrt(segs.length)) + 1));
  var cell = Math.max(w, hh) / n || 1;
  var bx = minx, by = miny;
  var buckets = {}, ni, nj;
  for (i = 0; i < segs.length; i++) {
    e = segs[i];
    var gx0 = Math.floor((Math.min(e.x1, e.x2) - bx) / cell);
    var gx1 = Math.floor((Math.max(e.x1, e.x2) - bx) / cell);
    var gy0 = Math.floor((Math.min(e.y1, e.y2) - by) / cell);
    var gy1 = Math.floor((Math.max(e.y1, e.y2) - by) / cell);
    for (ni = gx0; ni <= gx1; ni++) {
      for (nj = gy0; nj <= gy1; nj++) {
        var key = ni + ',' + nj;
        (buckets[key] || (buckets[key] = [])).push(e);
      }
    }
  }
  return function (cx, cy, h) {
    var x0 = cx - h / 2, x1 = cx + h / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    // 查覆盖格子范围的桶（外扩一格，保证 band 内的线段不漏）
    var gx0 = Math.floor((x0 - band - bx) / cell);
    var gx1 = Math.floor((x1 + band - bx) / cell);
    var gy0 = Math.floor((y0 - band - by) / cell);
    var gy1 = Math.floor((y1 + band - by) / cell);
    for (ni = gx0; ni <= gx1; ni++) {
      for (nj = gy0; nj <= gy1; nj++) {
        var list = buckets[ni + ',' + nj];
        if (!list) continue;
        for (var k = 0; k < list.length; k++) {
          if (amrBoxSegDist(x0, y0, x1, y1, list[k]) < band) return true;
        }
      }
    }
    return false;
  };
}

/* ── 用 AMR 求回路磁通 ──
   给定「源函数」（已经算好的 Bz(x,y)）和一条闭合回路的线段表，
   在回路与源附近加密、解 ∇²ψ = −Bz、再沿回路做 ∮A·dl，A = (ψ_y, −ψ_x)。

   为什么值得替换均匀网格：之前用 32×32 均匀网格算互感通量，
   与解析估算差约 4 倍 —— 回路只跨 7 个格子。
   现在可以在导线附近把格子加密到 mm 级，远处保持粗。 */
function amrFluxThroughLoop(srcFn, loopSegs, opts) {
  opts = opts || {};
  var depth = opts.depth === undefined ? 8 : opts.depth;
  var band = opts.band === undefined ? 8 : opts.band;
  var sweeps = opts.sweeps === undefined ? 120 : opts.sweeps;
  var n;

  // 域：包住回路，留一圈余量
  var minx = 1e30, miny = 1e30, maxx = -1e30, maxy = -1e30;
  for (n = 0; n < loopSegs.length; n++) {
    var e = loopSegs[n];
    minx = Math.min(minx, e.x1, e.x2); maxx = Math.max(maxx, e.x1, e.x2);
    miny = Math.min(miny, e.y1, e.y2); maxy = Math.max(maxy, e.y1, e.y2);
  }
  var cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
  var half = Math.max(maxx - minx, maxy - miny) * (opts.pad || 1.6);

  /* 加密必须同时覆盖**源**和回路。
     只加密回路时，源（很薄的载流环）落在粗格里，而源项是在格心**点采样**的
     —— 一个尖峰直接被漏掉，通量连符号都是错的（实测 -7.9e-1 vs 参考 +2.8e-1）。 */
  var refSegs = loopSegs;
  if (opts.srcSegs) refSegs = loopSegs.concat(opts.srcSegs);
  /* 渐近边界条件：ψ_far = KWIRE·m/r（m 是源的磁矩，单位 A·mm²）。
     只对闭合回路源成立；给了 dipole 才启用。 */
  AMR_BC = (opts.dipole && opts.dipole !== 0)
    ? function (x, y) {
        var rr = Math.sqrt(x * x + y * y) || 1;
        return KWIRE * opts.dipole / rr;
      }
    : null;
  var root = amrBuild(cx - half, cy - half, 2 * half, depth, amrRefineNearSegs(refSegs, band));
  amrSetRhs(root, srcFn, opts.sub || 1);
  for (var it = 0; it < sweeps; it++) amrSweep(root, 1.8);

  // ∮A·dl，A = (ψ_y, −ψ_x)，用一阶重构采样
  var phi = 0;
  for (n = 0; n < loopSegs.length; n++) {
    var s = loopSegs[n];
    var mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
    var lf = amrFindLeaf(root, mx, my);
    var hh = lf ? lf.h * 0.5 : 1;
    var ax = (amrSample(root, mx, my + hh) - amrSample(root, mx, my - hh)) / (2 * hh);
    var ay = -(amrSample(root, mx + hh, my) - amrSample(root, mx - hh, my)) / (2 * hh);
    phi += ax * (s.x2 - s.x1) + ay * (s.y2 - s.y1);
  }
  return { flux: phi, root: root, leaves: amrLeaves(root).length };
}

/* ═══════════ 逐面校验器 ═══════════

   用四叉树本身（amrFindLeaf 从根逐层往下走）独立地求出每个面的真实邻居，
   再和 amrLink 用「桶索引 + 3 取样点」得到的 nb 对比。
   两条路径唯一的公共部分是节点几何，所以差集就是 amrLink 的 bug。

   amrFindLeaf 完全不用 bk 桶索引，因此也能验证桶索引本身是对的。 */
function amrFaceAudit(root, samples) {
  var leaves = amrLeaves(root), N = samples || 16;
  var dirs = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };
  var missing = [], extra = [];
  for (var i = 0; i < leaves.length; i++) {
    var n = leaves[i], hh = n.h;
    for (var key in dirs) {
      var dx = dirs[key][0], dy = dirs[key][1];
      var tx = dy !== 0 ? 1 : 0, ty = dx !== 0 ? 1 : 0;
      var want = [];
      for (var f = 0; f < N; f++) {
        var t = (f + 0.5) / N;
        var off = hh * 0.5 + hh * 1e-3;             // 刚过面一点点
        var px = n.x + hh * 0.5 + dx * off + tx * (t - 0.5) * hh;
        var py = n.y + hh * 0.5 + dy * off + ty * (t - 0.5) * hh;
        var c = amrFindLeaf(root, px, py);
        if (c && c !== n && want.indexOf(c) < 0) want.push(c);
      }
      var have = n.nb[key];
      for (var q = 0; q < want.length; q++) {
        if (have.indexOf(want[q]) < 0) missing.push({ n: n, dir: key, other: want[q] });
      }
      for (var w = 0; w < have.length; w++) {
        if (want.indexOf(have[w]) < 0) extra.push({ n: n, dir: key, other: have[w] });
      }
    }
  }
  return {
    missing: missing, extra: extra,
    emptyInternal: missing.filter(function (o) {
      return o.n.nb[o.dir].length === 0;
    }).length,
    leaves: leaves.length
  };
}
