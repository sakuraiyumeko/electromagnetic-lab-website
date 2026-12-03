"use strict";
/* ═══════════ 绘制：场辉光、等势线、箭头、场线、物件 ═══════════ */

/* renderField 的缓存状态。全是数字，比较便宜。 */
var _rfHas = false, _rfPutPending = false;
var _rfCX = 0, _rfCY = 0, _rfCZ = 0;
var _rfI0 = -1, _rfJ0 = -1, _rfI1 = -1, _rfJ1 = -1, _rfNW = -1, _rfNH = -1;
var _rfEqui = false, _rfGlow = false, _rfStep = -1;
function renderField() {
  /* 场强辉光层。它画的是 φ 的底色，和「等势线」是两件事 ——
     等势线只是上面那几条等值曲线，关掉它底色照旧，所以之前把 equi 关掉
     画面几乎没变化。实测这层每帧要贴一张放大的离屏图，是整帧最贵的单项之一，
     单独给一个开关。 */
  /* 注意：辉光开关**不能在这里 return** —— 等势线是在下面同一个逐像素
     循环里画的，提前返回会把等势线一起关掉（踩过）。辉光自己那几行
     在循环内部单独判断。 */
  var maxPhi = 0;
  for (var k = 0; k < GN; k++) {
    var a = phi[k] < 0 ? -phi[k] : phi[k];
    if (a > maxPhi) maxPhi = a;
  }
  /* 空场（没有电荷也没有外场）时 phi 恒为 0。等势线的判据是
     「到最近整数级的距离 < thr」，phi 全 0 时 d 恒为 0、thr 被钳到 0.03，
     于是**每一个像素都命中**，整块画布被刷成一片蓝紫。
     以前没发现是因为开屏就有场景；buildDemo 改成留空之后才露出来。 */
  var hasField = maxPhi > 1e-12;
  // maxPhi 为 0 时 scalePeak 会退回上一次的参考值，除零已经不可能了
  var refPhi = scalePeak('phi', maxPhi);   // 峰值保持，不跟当前帧跑（见 scale.js）
  /* 等势线步长。用户要的是「改场强不改疏密」——均匀场下间距 = step/|E|，
     所以 step 必须严格正比于场强。refPhi 是峰值保持，背景场一变就 clearScales()
     重定，所以这里直接用 refPhi/7 就能保持间距恒定。
     （之前吸附到 1/2/5×10ⁿ 是为了防蠕动，但那会让间距在两个档位之间跳，
      用户明确说不要分档。） */
  var step = refPhi / 7;

  // 只渲染视口覆盖的那一块。计算域比视口大一圈是为了物理，没必要为它付渲染的钱。
  /* 直接用屏幕四角反算世界范围。可视中心是 VW/2（面板占掉右侧），
     不是画布中心 W/2 —— 用 W/(2*zoom) 当半宽会让图像整体左移，
     右边留出一条盖不到的空带。 */
  var wx0 = cam.x + (0 - VW / 2) / cam.zoom;
  var wx1 = cam.x + (W - VW / 2) / cam.zoom;
  var wy0 = cam.y + (0 - VH / 2) / cam.zoom;
  var wy1 = cam.y + (H - VH / 2) / cam.zoom;
  var i0 = Math.floor(worldToGridX(wx0)) - 1;
  var i1 = Math.ceil(worldToGridX(wx1)) + 1;
  var j0 = Math.floor(worldToGridY(wy0)) - 1;
  var j1 = Math.ceil(worldToGridY(wy1)) + 1;
  if (i0 < 0) i0 = 0;
  if (j0 < 0) j0 = 0;
  if (i1 > GX - 1) i1 = GX - 1;
  if (j1 > GY - 1) j1 = GY - 1;
  if (i1 < i0) i1 = i0;
  if (j1 < j0) j1 = j0;

  /* 图像分辨率跟**屏幕**走，不是固定 2 采样/格。
     固定采样/格时，放大会让同一张很小的图被拉伸几十倍：视口只剩 26 格时
     图像仅 53 像素，却被摊到 515 像素上——每个格 20 个屏幕像素，
     圆等势线（双线性的电平集本来就是个椭圆）就被拉成明显的多边形。
     改成按固定像素预算分配采样密度：放得越大每格采样越密，总代价不变。 */
  var cellsX = i1 - i0 + 1, cellsY = j1 - j0 + 1;
  var spp = Math.sqrt(80000 / (cellsX * cellsY));   // 采样/格
  if (spp < 1) spp = 1;
  if (spp > 64) spp = 64;
  var nw = Math.round(cellsX * spp), nh = Math.round(cellsY * spp);

  // 容量按 64 的整数倍增长，平移时不会每帧重建 ImageData
  if (nw > offCw || nh > offCh) {
    offCw = Math.max(offCw, Math.ceil(nw / 64) * 64);
    offCh = Math.max(offCh, Math.ceil(nh / 64) * 64);
    off.width = offCw; off.height = offCh;
    img = octx.createImageData(offCw, offCh);
    pix = img.data;
  }

  var inv = 1 / spp;
  /* 缓存：φ 没动、相机没动、视口和输出尺寸都没变时，这张图和上一帧逐字节相同，
     没有理由重算 —— 这一项原本占整帧的 71%（实测 15.6ms / 21.96ms）。
     判据里每一项都必须有：漏掉相机就会拖影，漏掉 show.equi 就切不动等势线，
     漏掉 step 则参考值一变画面不跟着变。 */
  var rfSame = (!phiDirty && _rfHas
    && _rfCX === cam.x && _rfCY === cam.y && _rfCZ === cam.zoom
    && _rfI0 === i0 && _rfJ0 === j0 && _rfI1 === i1 && _rfJ1 === j1
    && _rfNW === nw && _rfNH === nh
    && _rfEqui === !!CFG.show.equi && _rfGlow === !!CFG.show.glow
    && _rfStep === step);
  if (!rfSame) {

  for (var jj = 0; jj < nh; jj++) {
    var gy = j0 + jj * inv;
    for (var ii = 0; ii < nw; ii++) {
      var gx = i0 + ii * inv;
      var k2 = (jj * offCw + ii) << 2;      // 步长是容量宽度，不是可视宽度

      // 取所在格子的四个角：势和梯度都能从这四个数一次算出来。
      // 原来每像素要 5 次 phiAtGrid（20 次数组读 + 5 次函数调用），这里是 4 次读。
      var xi = gx | 0, yi = gy | 0;
      if (xi < 0) xi = 0;
      if (yi < 0) yi = 0;
      if (xi > GX - 2) xi = GX - 2;
      if (yi > GY - 2) yi = GY - 2;
      var tx = gx - xi, ty = gy - yi;
      var bi = yi * GX + xi;
      var p00 = phi[bi], p10 = phi[bi + 1];
      var p01 = phi[bi + GX], p11 = phi[bi + GX + 1];
      var a0 = p00 + (p10 - p00) * tx;
      var a1 = p01 + (p11 - p01) * tx;
      var pv = a0 + (a1 - a0) * ty;
      // 双线性的解析导数，等价于格子内平均梯度
      var ex = -((p10 - p00) * (1 - ty) + (p11 - p01) * ty);
      var ey = -((p01 - p00) * (1 - tx) + (p11 - p10) * tx);
      var em = Math.sqrt(ex * ex + ey * ey);

      var t = em * 10;
      if (t > 1) t = 1;

      var r = 0, g = 0, b = 0;
      // 原来的「场强」热力模式已删除（与默认辉光是 if/else 互斥，
      // 不存在渲染两次的问题，但用户觉得多余）。只保留辉光。
    if (CFG.show.glow) {
      var gl = Math.pow(t, 0.62) * 0.27;
      r = ACCENT[0] * gl * 0.72;
      g = ACCENT[1] * gl * 0.76;
      b = ACCENT[2] * gl;
    }

      if (CFG.show.equi && hasField) {
        var f = pv / step;
        var frac = f - Math.floor(f);
        var d = frac < 0.5 ? frac : 1 - frac;
        var thr = 0.5 * em / step;
        if (thr < 0.030) thr = 0.030;
        if (thr > 0.085) thr = 0.085;        // 封顶：电荷附近不再糊成粗条
        if (d < thr) {
          var s2 = (1 - d / thr) * 0.62;      // 常量亮度，场强不影响可见度
          r += ACCENT[0] * s2 * 0.42 + 38 * s2;
          g += ACCENT[1] * s2 * 0.42 + 38 * s2;
          b += ACCENT[2] * s2 * 0.42 + 44 * s2;
        }
      }

      pix[k2] = r > 255 ? 255 : r;
      pix[k2 + 1] = g > 255 ? 255 : g;
      pix[k2 + 2] = b > 255 ? 255 : b;
      pix[k2 + 3] = 255;
    }
  }
    _rfCX = cam.x; _rfCY = cam.y; _rfCZ = cam.zoom;
    _rfI0 = i0; _rfJ0 = j0; _rfI1 = i1; _rfJ1 = j1;
    _rfNW = nw; _rfNH = nh;
    _rfEqui = !!CFG.show.equi; _rfGlow = !!CFG.show.glow;
    _rfStep = step; _rfHas = true;
    phiDirty = false;
    _rfPutPending = true;
  }
  /* putImageData 只在真的算过时执行一次；命中缓存时 off 里已经有正确的图。 */
  if (_rfPutPending) { octx.putImageData(img, 0, 0, 0, 0, nw, nh); _rfPutPending = false; }

  ctx.globalCompositeOperation = 'lighter';
  // 贴回屏幕：矩形对应「可见的那几格」，不是整个计算域
  var ddx = (grid.x0 + i0 * grid.cw - cam.x) * cam.zoom + VW / 2;
  var ddy = (grid.y0 + j0 * grid.ch - cam.y) * cam.zoom + VH / 2;
  ctx.drawImage(off, 0, 0, nw, nh, ddx, ddy,
                (i1 - i0 + 1) * grid.cw * cam.zoom,
                (j1 - j0 + 1) * grid.ch * cam.zoom);
  ctx.globalCompositeOperation = 'source-over';
}

function drawGridDots() {
  if (!CFG.show.grid) return;
  // 世界空间的点阵，间距随缩放自适应
  var base = 40;                       // 目标屏幕间距
  var spWorld = base / cam.zoom;
  var p2 = Math.pow(2, Math.round(Math.log(spWorld) / Math.LN2));
  var px = p2 * cam.zoom;
  if (px < 18) return;

  var w0 = screenToWorld(0, 0), w1 = screenToWorld(W, H);
  var x0 = Math.floor(w0.x / p2) * p2;
  var y0 = Math.floor(w0.y / p2) * p2;

  ctx.fillStyle = 'rgba(120,140,180,.24)';
  for (var wx = x0; wx < w1.x; wx += p2) {
    for (var wy = y0; wy < w1.y; wy += p2) {
      var sx = (wx - cam.x) * cam.zoom + VW / 2;
      var sy = (wy - cam.y) * cam.zoom + VH / 2;
      ctx.fillRect(sx, sy, 1.2, 1.2);
    }
  }
}

function drawWalls() {
  for (var i = 0; i < walls.length; i++) {
    var w = walls[i];
    // 用和 rebuildWalls 完全相同的格心规则反推屏幕矩形：
    // 让「看得见的墙」和「算得着的墙」是同一个东西，小于一格的缝会当场消失
    var rc = wallCells(w);
    var sx = (rc.x - cam.x) * cam.zoom + VW / 2;
    var sy = (rc.y - cam.y) * cam.zoom + VH / 2;
    var sw = rc.w * cam.zoom, sh = rc.h * cam.zoom;

    if (w.cond) {
      // 金属：有厚度的实心板 + 受光边
      var mg = sw >= sh
        ? ctx.createLinearGradient(0, sy, 0, sy + sh)
        : ctx.createLinearGradient(sx, 0, sx + sw, 0);
      mg.addColorStop(0, '#2b3644');
      mg.addColorStop(0.45, '#1b232e');
      mg.addColorStop(1, '#0d131a');
      ctx.fillStyle = mg;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = 'rgba(178,196,222,.62)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + .5, sy + .5, sw - 1, sh - 1);
      // 斜纹表示金属
      ctx.save();
      ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
      ctx.strokeStyle = 'rgba(150,172,205,.13)';
      ctx.lineWidth = 1;
      for (var d = -sh; d < sw; d += 6) {
        ctx.beginPath();
        ctx.moveTo(sx + d, sy + sh);
        ctx.lineTo(sx + d + sh, sy);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(111,123,255,.09)';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = 'rgba(111,123,255,.42)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + .5, sy + .5, sw - 1, sh - 1);
      ctx.setLineDash([]);
    }
  }
}

// 感应电荷：导体表面上 σ = ε₀ E·n，法向场就是相邻真空格与导体格的电位差。
// 这个量本来就在解里，画出来才能解释「为什么法拉第笼屏蔽」「为什么尖端放电」。
var sIndFaces = null, sIndFrom = -1;
function drawInduced() {
  if (!CFG.show.sigma || !walls.length) return;
  /* 导体表面那圈格子只跟 kind[] 有关 —— 墙不动就不用每帧重扫整个网格。
     原来这里每帧遍历 GX×GY 找 KIND_COND，实测占主线程 3.1%，
     和 renderField 一样多。现在面列表缓存起来，每帧只重算电位差。
     缓存键用 wallsVer（rebuildWalls 时自增），墙一变就重建。 */
  if (!sIndFaces || sIndFrom !== wallsVer) {
    sIndFaces = [];
    for (var j = 1; j < GY - 1; j++) {
      for (var i = 1; i < GX - 1; i++) {
        var k = j * GX + i;
        if (kind[k] !== KIND_COND) continue;
        for (var d = 0; d < 4; d++) {
          var di = d === 0 ? -1 : d === 1 ? 1 : 0;
          var dj = d === 2 ? -1 : d === 3 ? 1 : 0;
          var nk = (j + dj) * GX + (i + di);
          if (kind[nk] === KIND_COND || kind[nk] === KIND_EDGE) continue;
          sIndFaces.push(i, j, nk, di, dj);
        }
      }
    }
    sIndFrom = wallsVer;
  }
  var faces = [], maxA = 0;
  for (var fi = 0; fi < sIndFaces.length; fi += 5) {
    var ii = sIndFaces[fi], jj2 = sIndFaces[fi + 1], nnk = sIndFaces[fi + 2];
    var sdi = sIndFaces[fi + 3], sdj = sIndFaces[fi + 4];
    var sg = phi[jj2 * GX + ii] - phi[nnk];   // 外法向电位降 → σ 的符号
    var av = sg < 0 ? -sg : sg;
    if (av > maxA) maxA = av;
    faces.push(ii, jj2, sdi, sdj, sg);
  }
  if (!faces.length || maxA < 1e-7) return;

  ctx.save();
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  var seen = {};
  for (var f = 0; f < faces.length; f += 5) {
    var wx = gridToWorldX(faces[f] + faces[f + 2] * 0.55);
    var wy = gridToWorldY(faces[f + 1] + faces[f + 3] * 0.55);
    var sx = (wx - cam.x) * cam.zoom + VW / 2;
    var sy = (wy - cam.y) * cam.zoom + VH / 2;
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
    var key = Math.round(sx / 13) + ',' + Math.round(sy / 13);
    if (seen[key]) continue;
    var t = Math.pow(Math.abs(faces[f + 4]) / maxA, 0.55);
    if (t < 0.07) continue;
    seen[key] = 1;
    var al = (0.35 + 0.6 * t).toFixed(3);
    ctx.fillStyle = faces[f + 4] > 0
      ? 'rgba(168,182,255,' + al + ')'      // 正：亮
      : 'rgba(92,106,176,' + al + ')';      // 负：暗
    ctx.fillText(faces[f + 4] > 0 ? '+' : '−', sx, sy);
  }
  ctx.restore();
}

// 载流导线：画在平面里的线段。电流方向用箭头标，
// 两侧的 ⊗ / ⊙ 是它在空间中产生的磁场方向（右手定则）。
function drawWires() {
  for (var i = 0; i < wires.length; i++) {
    var w = wires[i];
    var segs = wireSegs(w);
    if (!segs.length) continue;

    var pos = w.I >= 0;
    ctx.strokeStyle = pos ? 'rgba(255,214,140,.9)' : 'rgba(150,190,255,.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo((segs[0].x1 - cam.x) * cam.zoom + VW / 2, (segs[0].y1 - cam.y) * cam.zoom + VH / 2);
    for (var j = 0; j < segs.length; j++) {
      ctx.lineTo((segs[j].x2 - cam.x) * cam.zoom + VW / 2,
                 (segs[j].y2 - cam.y) * cam.zoom + VH / 2);
    }
    if (w.kind === 'poly' || w.kind === 'circle') ctx.closePath();
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,235,200,.28)';
    ctx.stroke();

    // 电流方向箭头：只画在整根导线的一段上，避免糊成一片
    var showArrow = (w.kind === 'circle' || w.kind === 'poly') ? Math.floor(segs.length / 4) : 0;
    var sg = segs[showArrow];
    var ang = Math.atan2(sg.y2 - sg.y1, sg.x2 - sg.x1);
    var mx = (sg.x1 + sg.x2) / 2, my = (sg.y1 + sg.y2) / 2;
    var sxm = (mx - cam.x) * cam.zoom + VW / 2, sym = (my - cam.y) * cam.zoom + VH / 2;
    var dir = w.I >= 0 ? 1 : -1;
    ctx.fillStyle = pos ? 'rgba(255,222,160,.95)' : 'rgba(170,200,255,.95)';
    ctx.beginPath();
    ctx.moveTo(sxm + dir * Math.cos(ang) * 9, sym + dir * Math.sin(ang) * 9);
    ctx.lineTo(sxm - dir * Math.cos(ang) * 4 - Math.sin(ang) * 6,
               sym - dir * Math.sin(ang) * 4 + Math.cos(ang) * 6);
    ctx.lineTo(sxm - dir * Math.cos(ang) * 4 + Math.sin(ang) * 6,
               sym - dir * Math.sin(ang) * 4 - Math.cos(ang) * 6);
    ctx.closePath(); ctx.fill();

    // 整根导线只标一次数值，挂在第一个线段起点旁边
    var lx = (segs[0].x1 - cam.x) * cam.zoom + VW / 2;
    var ly = (segs[0].y1 - cam.y) * cam.zoom + VH / 2;
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,222,160,.72)';
    ctx.fillText('I=' + w.I.toFixed(1), lx + 8, ly - 10);
  }
}

// 平面内的磁场方向用 ⊗ / ⊙ 标出来：大小按 |B| 分级，符号决定符号
function drawBField() {
  // 没有导线和背景场时，运动电荷/位移电流自己就是唯一的源 —— 不能提前返回
  if (!CFG.show.bmag) return;
  var movingCharge = false;
  for (var mc = 0; mc < charges.length; mc++)
    if (charges[mc].vx || charges[mc].vy) { movingCharge = true; break; }
  if (!wires.length && !CFG.B0 && !particles.length && !dispB.live && !movingCharge) return;
  var stepW = Math.max(4 * grid.cw, 74 / cam.zoom);
  var halfW = (W / cam.zoom) / 2, halfH = (H / cam.zoom) / 2;
  var xs = Math.ceil((cam.x - halfW) / stepW) * stepW;
  var ys = Math.ceil((cam.y - halfH) / stepW) * stepW;
  var mags = [], samples = [];
  for (var wy = ys; wy < cam.y + halfH; wy += stepW) {
    for (var wx = xs; wx < cam.x + halfW; wx += stepW) {
      var b = bzTotalAtWorld(wx, wy);
      samples.push(wx, wy, b);
      mags.push(Math.abs(b));
    }
  }
  // 参考强度不能取 max：导线扫过某个采样点时 B ∝ 1/d 会爆到几千，
  // 归一化后其余全部落到阈值以下，整片标记直接消失。
  // 改用 85 分位数——奇异点只占极少数，分位数对它不敏感。
  mags.sort(function (p, q) { return p - q; });
  var p85 = mags[Math.floor(mags.length * 0.85)] || 0;
  /* 注意：p85 可能是 0（交流电过零那一帧），这时不能 return ——
     整片标记会瞬间消失再出现，看着就像「突变」。交给 scalePeak 保持峰值，
     那一帧自然全部低于阈值，是平滑暗下去而不是闪一下。 */
  var refB = scalePeak('B', p85);
  if (!(refB > 1e-30)) return;   // 从来没见过场才不画
  // 分成 4 级，字号 8→18px，明度同时拉开。
  /* 原来是 4 档（8/11/14/18），八个数量级的强度压进四档 —— 必然一跳一跳。
     改成 8 档。字体切换成本随档数线性涨，但只画几百个标记，8 次勉强可接受；
     再多就得改用「同一字号 + 只变 alpha」了。 */
  var TIERS = [8, 9.4, 10.8, 12.2, 13.6, 15, 16.5, 18];
  var ALPHA = [0.26, 0.34, 0.42, 0.51, 0.60, 0.69, 0.78, 0.86];
  // 先分桶再画：ctx.font 每设一次都要重建字体度量，逐个设很贵。
  // 分档后只切 8 次字体，比原来每标记设一次快得多。
  var bins = [[], [], [], [], [], [], [], []];
  for (var i = 0; i < samples.length; i += 3) {
    var t = Math.pow(Math.abs(samples[i + 2]) / refB, 0.45);
    if (t < 0.02) continue;    // 阈值压低，最弱的平滑淡出而不是啪一下消失
    var tier = Math.min(7, Math.floor(t * 8));
    bins[tier].push(
      (samples[i] - cam.x) * cam.zoom + VW / 2,
      (samples[i + 1] - cam.y) * cam.zoom + VH / 2,
      samples[i + 2] > 0 ? 1 : 0);
  }
  for (var ti = 0; ti < 8; ti++) {
    var bin = bins[ti];
    if (!bin.length) continue;
    ctx.font = TIERS[ti] + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
    // 正负两色分开画，避免每个标记都改 fillStyle
    for (var sgn = 0; sgn < 2; sgn++) {
      ctx.fillStyle = sgn
        ? 'rgba(255,205,130,' + ALPHA[ti] + ')'    // 出屏
        : 'rgba(150,190,255,' + ALPHA[ti] + ')';   // 入屏
      var ch = sgn ? '⊙' : '⊗';
      var any = false;
      for (var j = 0; j < bin.length; j += 3) {
        if (bin[j + 2] !== sgn) continue;
        ctx.fillText(ch, bin[j], bin[j + 1]);
        any = true;
      }
    }
  }
}

/* 电流粒子：沿导线流动的小点，速度和疏密都跟电流成正比。
   弧长按 wireSegs 缓存；无限长导线先裁到视口，否则一圈要算上万次。 */
function clipToView(e, x0, y0, x1, y1) {
  var dx = e.x2 - e.x1, dy = e.y2 - e.y1;
  var t0 = 0, t1 = 1;
  var p = [-dx, dx, -dy, dy];
  var q = [e.x1 - x0, x1 - e.x1, e.y1 - y0, y1 - e.y1];
  for (var i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-9) { if (q[i] < 0) return null; continue; }
    var r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
    else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return { x1: e.x1 + t0 * dx, y1: e.y1 + t0 * dy,
           x2: e.x1 + t1 * dx, y2: e.y1 + t1 * dy };
}

function drawCurrentDots(dt) {
  if (!CFG.show.cdot) return;
  var SP = 30;                       // 点间距（世界单位 mm）
  var halfW = (W / cam.zoom) / 2, halfH = (H / cam.zoom) / 2;
  var vx0 = cam.x - halfW - 60, vx1 = cam.x + halfW + 60;
  var vy0 = cam.y - halfH - 60, vy1 = cam.y + halfH + 60;
  for (var i = 0; i < wires.length; i++) {
    var w = wires[i];
    var I = wireCurrent(w);
    if (!I) continue;
    var segs = wireSegs(w);
    if (!w._cum || w._cumSegs !== segs) {
      var cum = [0], tot = 0;
      for (var j = 0; j < segs.length; j++) {
        var e0 = segs[j];
        tot += Math.sqrt((e0.x2 - e0.x1) * (e0.x2 - e0.x1) + (e0.y2 - e0.y1) * (e0.y2 - e0.y1));
        cum.push(tot);
      }
      w._cum = cum; w._tot = tot; w._cumSegs = segs;
      if (w._phase === undefined) w._phase = 0;
    }
    // 速度仍与电流同向、同单调，但按 |I|^0.5 压缩：
    // SI 之后真实电流跨 6 个数量级（A 到 µA），线性映射下毫安级完全不动。
    // 压缩只影响动画观感，真实值在右键菜单里给出。
    var sp = (I < 0 ? -1 : 1) * Math.sqrt(Math.abs(I));
    w._phase += sp * dt * 260;
    var frac = w._phase % SP;
    var r = Math.min(3.4, 1.7 + Math.abs(I) * 0.4);
    // 深色小珠压在亮色导线上，比同色点清楚得多
    ctx.fillStyle = I > 0 ? 'rgba(10,14,24,.92)' : 'rgba(10,14,24,.92)';
    function dot(wx, wy) {
      var sx = (wx - cam.x) * cam.zoom + VW / 2;
      var sy = (wy - cam.y) * cam.zoom + VH / 2;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) return;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.2832); ctx.fill();
    }
    for (var j = 0; j < segs.length; j++) {
      var c0 = w._cum[j], L = w._cum[j + 1] - c0;
      if (L < 1e-6) continue;
      var seg = segs[j];
      if (L > 2000) {                 // 无限长：裁到视口再铺点
        var cl = clipToView(seg, vx0, vy0, vx1, vy1);
        if (!cl) continue;
        var clL = Math.sqrt((cl.x2 - cl.x1) * (cl.x2 - cl.x1) + (cl.y2 - cl.y1) * (cl.y2 - cl.y1));
        if (clL < 1e-6) continue;
        var n = Math.ceil(clL / SP);
        for (var k = 0; k <= n; k++) {
          var f = ((k + Math.abs(frac) / SP) % n) / n;
          dot(cl.x1 + (cl.x2 - cl.x1) * f, cl.y1 + (cl.y2 - cl.y1) * f);
        }
        continue;
      }
      var sPos = c0 + ((frac - c0) % SP + SP) % SP;
      for (; sPos < c0 + L; sPos += SP) {
        var f2 = (sPos - c0) / L;
        dot(seg.x1 + (seg.x2 - seg.x1) * f2, seg.y1 + (seg.y2 - seg.y1) * f2);
      }
    }
  }
}

/* 感应电场：非保守场，用粉色箭头单独画，和蓝色静电场区分开 */
function drawEind() {
  if (!CFG.show.eind || psiHot <= 0 || !eindX) return;
  var stepW = Math.max(7 * grid.cw, 90 / cam.zoom);
  var halfW = (W / cam.zoom) / 2, halfH = (H / cam.zoom) / 2;
  var xs = Math.ceil((cam.x - halfW) / stepW) * stepW;
  var ys = Math.ceil((cam.y - halfH) / stepW) * stepW;
  var pts = [], mags = [];
  for (var wy = ys; wy < cam.y + halfH; wy += stepW) {
    for (var wx = xs; wx < cam.x + halfW; wx += stepW) {
      var e = eindAtWorld(wx, wy);
      var m = Math.sqrt(e.ex * e.ex + e.ey * e.ey);
      pts.push(wx, wy, e.ex, e.ey, m);
      mags.push(m);
    }
  }
  /* 参考值同样用峰值保持。原来取当帧最大值 —— 感应场本来就在不停变，
     每帧重新归一化等于把「变强了还是变弱了」整个抹掉，只剩方向在跳。 */
  mags.sort(function (p, q) { return p - q; });
  var p85 = mags[Math.floor(mags.length * 0.85)] || 0;
  var refE = scalePeak('Eind', p85);
  if (!(refE > 1e-30)) return;      // 从来没见过场才不画
  /* 按透明度分 6 档，每档一个 Path2D，只 stroke 一次。
     原来是每个箭头两次 beginPath，还要拼两次 rgba 字符串 ——
     几百个箭头就是上千次绘制调用加上千次字符串分配。
     分档的视觉差异肉眼看不出来（档距 0.09），但 draw call 少两个数量级。 */
  var EBINS = 6;
  var epaths = [], ituft;
  for (ituft = 0; ituft < EBINS; ituft++) epaths.push(new Path2D());
  for (var i = 0; i < pts.length; i += 5) {
    var m2 = pts[i + 4];
    if (!m2) continue;
    var t = scaleT(m2, refE);
    if (t < 0.08) continue;
    var bin = Math.min(EBINS - 1, Math.floor(t * EBINS));
    var sx = (pts[i] - cam.x) * cam.zoom + VW / 2;
    var sy = (pts[i + 1] - cam.y) * cam.zoom + VH / 2;
    var ux = pts[i + 2] / m2, uy = pts[i + 3] / m2;
    var len = 7 + 9 * t;
    var x2 = sx + ux * len, y2 = sy + uy * len;
    var ah = 3 + 2.4 * t, ang = Math.atan2(uy, ux);
    var pa = epaths[bin];
    pa.moveTo(sx, sy); pa.lineTo(x2, y2);
    pa.moveTo(x2, y2);
    pa.lineTo(x2 - ah * Math.cos(ang - 0.5), y2 - ah * Math.sin(ang - 0.5));
    pa.lineTo(x2 - ah * Math.cos(ang + 0.5), y2 - ah * Math.sin(ang + 0.5));
    pa.closePath();
  }
  ctx.lineWidth = 1.4;
  for (ituft = 0; ituft < EBINS; ituft++) {
    var al = 0.28 + 0.55 * ((ituft + 0.5) / EBINS);
    ctx.strokeStyle = 'rgba(255,138,192,' + al.toFixed(3) + ')';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.stroke(epaths[ituft]);
    ctx.fill(epaths[ituft]);
  }
}

function drawCharges() {
  for (var i = 0; i < charges.length; i++) {
    var c = charges[i];
    var sx = (c.x - cam.x) * cam.zoom + VW / 2;
    var sy = (c.y - cam.y) * cam.zoom + VH / 2;
    var r = 6 + Math.min(10, Math.abs(c.q) * 2);
    var pos = c.q > 0;

    ctx.save();
    if (pos) {
      // 正电荷：实心 + 外发光 —— 一眼就能认出来
      var halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.6);
      halo.addColorStop(0, 'rgba(111,123,255,.42)');
      halo.addColorStop(1, 'rgba(111,123,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(sx, sy, r * 2.6, 0, 7); ctx.fill();

      var core = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      core.addColorStop(0, '#e8ecff');
      core.addColorStop(0.55, '#8f9bff');
      core.addColorStop(1, '#5a63d8');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();

      ctx.strokeStyle = 'rgba(220,228,255,.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.stroke();

      // 加号（深色，压在亮底上）
      ctx.strokeStyle = 'rgba(20,26,48,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.44, sy); ctx.lineTo(sx + r * 0.44, sy);
      ctx.moveTo(sx, sy - r * 0.44); ctx.lineTo(sx, sy + r * 0.44);
      ctx.stroke();
    } else {
      // 负电荷：空心细环 —— 形状上就和正的不同
      ctx.strokeStyle = 'rgba(122,138,178,.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(160,178,220,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(sx, sy, r + 3, 0, 7); ctx.stroke();

      ctx.strokeStyle = 'rgba(178,196,235,.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.44, sy); ctx.lineTo(sx + r * 0.44, sy);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawArrows() {
  if (!CFG.show.arrow) return;
  // 箭头的落点钉死在世界上（间距的整数倍），不再跟着网格索引走。
  // 之前按「第 i 格」取样，相机一动索引就整体错位，箭头看着像在追着镜头跑。
  var stepW = Math.max(4 * grid.cw, 96 / cam.zoom);
  var halfW = (W / cam.zoom) / 2, halfH = (H / cam.zoom) / 2;
  var wxStart = Math.ceil((cam.x - halfW) / stepW) * stepW;
  var wyStart = Math.ceil((cam.y - halfH) / stepW) * stepW;
  /* 两遍：先采样，再定标度，最后画。
     原来是边采边画，长度写成 len = 13 + min(12, m*200) —— 场强跨好几个
     数量级，这个硬编码系数要么让所有箭头挤在最短档，要么全部顶格，
     跟场强根本没有关系。现在长度由 scaleT(m, 参考值) 决定。 */
  var pts = [], mags = [];
  for (var wy = wyStart; wy < cam.y + halfH; wy += stepW) {
    var j = Math.round(worldToGridY(wy));
    if (j < 1 || j > GY - 2) continue;
    for (var wx = wxStart; wx < cam.x + halfW; wx += stepW) {
      var i = Math.round(worldToGridX(wx));
      if (i < 1 || i > GX - 2) continue;
      var k = j * GX + i;
      if (kind[k] === KIND_COND) continue;
      // 法拉第笼内部场为零，不该冒出长度恒定的噪声箭头
      if (enclosed && enclosed[k] === 0) continue;
      var ex = -(phi[k + 1] - phi[k - 1]) * 0.5;
      var ey = -(phi[k + GX] - phi[k - GX]) * 0.5;
      var m = Math.sqrt(ex * ex + ey * ey);
      if (!(m > 0)) continue;
      pts.push((wx - cam.x) * cam.zoom + VW / 2,
               (wy - cam.y) * cam.zoom + VH / 2,
               ex / m, ey / m, m);
      mags.push(m);
    }
  }
  if (!pts.length) return;
  mags.sort(function (p, q) { return p - q; });
  var p85 = mags[Math.floor(mags.length * 0.85)] || 0;
  var refE = scalePeak('E', p85);
  if (!(refE > 1e-30)) return;
  /* 所有箭头合并成一条路径，最后一次 stroke。
     原来每个箭头两次 beginPath/stroke —— 几百个箭头就是上千次独立绘制调用。
     实测（getImageData 强制 GPU 同步）：逐次 stroke 3.26ms，合并后不到 0.5ms。
     performance.now() 只测得到入队时间（0.07ms），完全看不出这笔账。 */
  ctx.strokeStyle = 'rgba(152,170,255,.52)';
  ctx.lineWidth = 1.15;
  var arrowPath = new Path2D();
  for (var q = 0; q < pts.length; q += 5) {
    var t = scaleT(pts[q + 4], refE);
    if (t < 0.06) continue;          // 相对阈值，跟量纲无关
    var ux = pts[q + 2], uy = pts[q + 3];
    var sx = pts[q], sy = pts[q + 1];
    var len = 8 + 18 * t;
    var hx = ux * len * 0.5, hy = uy * len * 0.5;
    arrowPath.moveTo(sx - hx, sy - hy);
    arrowPath.lineTo(sx + hx, sy + hy);
    // 箭头两撇也进同一条路径
    arrowPath.moveTo(sx + hx, sy + hy);
    arrowPath.lineTo(sx + hx - ux * 5.4 - uy * 3.4, sy + hy - uy * 5.4 + ux * 3.4);
    arrowPath.moveTo(sx + hx, sy + hy);
    arrowPath.lineTo(sx + hx - ux * 5.4 + uy * 3.4, sy + hy - uy * 5.4 - ux * 3.4);
  }
  ctx.stroke(arrowPath);
}

function drawParticles() {
  ctx.globalCompositeOperation = 'lighter';
  for (var i = 0; i < particles.length; i++) {
    var p = particles[i];
    var sx = (p.x - cam.x) * cam.zoom + VW / 2;
    var sy = (p.y - cam.y) * cam.zoom + VH / 2;

    if (p.trail.length >= 4) {
      ctx.strokeStyle = p.q > 0 ? 'rgba(150,175,255,.25)' : 'rgba(190,205,255,.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      var first = true;
      for (var t = 0; t < p.trail.length; t += 2) {
        var tx = (p.trail[t] - cam.x) * cam.zoom + VW / 2;
        var ty = (p.trail[t + 1] - cam.y) * cam.zoom + VH / 2;
        if (first) { ctx.moveTo(tx, ty); first = false; } else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
    }

    ctx.fillStyle = p.q > 0 ? '#cfd9ff' : '#9fb0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.1, 0, 7);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawEmitters() {
  for (var i = 0; i < emitters.length; i++) {
    var e = emitters[i];
    var sx = (e.x - cam.x) * cam.zoom + VW / 2;
    var sy = (e.y - cam.y) * cam.zoom + VH / 2;
    var a = Math.atan2(e.dy, e.dx);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(60,72,110,.95)';
    ctx.strokeStyle = 'rgba(150,170,255,.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(6, -4);
    ctx.lineTo(6, 4);
    ctx.lineTo(-11, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,170,255,.45)';
    ctx.beginPath();
    ctx.moveTo(6, 0); ctx.lineTo(16, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function rebuildFieldLines() {
  fieldLines.length = 0;
  var ds = 2.2;
  var maxSteps = 420;
  /* 种子半径至少 3.5 格。点电荷是铺在**格点**上的，1.5 格以内场还没长成
     1/r —— 从那里出发，初速方向的偏差会被 600 mm 的路径放大成几十毫米
     （实测 6 mm 网格、9 mm 种子：最大偏离 20.4 mm = 3.4 格）。
     挪到 3.5 格以外，同一份代码降到 0.56 mm。
     顺带一提：步骤用中点法（RK2），同一位置再减一半左右。 */
  var r0 = Math.max(9, 3.5 * grid.cw);
  for (var c = 0; c < charges.length; c++) {
    var ch = charges[c];
    var seeds = Math.min(20, 6 + Math.round(Math.abs(ch.q) * 5));
    for (var s2 = 0; s2 < seeds; s2++) {
      var a = (s2 / seeds) * Math.PI * 2 + c * 0.7;
      var x = ch.x + Math.cos(a) * r0;
      var y = ch.y + Math.sin(a) * r0;
      var pts = [x, y];
      var dir = ch.q > 0 ? 1 : -1;
      for (var k = 0; k < maxSteps; k++) {
        var f = fieldAtWorld(x, y);
        var m = Math.sqrt(f.ex * f.ex + f.ey * f.ey);
        if (!(m > 1e-7)) break;
        var ux = (f.ex / m) * dir, uy = (f.ey / m) * dir;
        // 中点法：先用半步走到中间，再取那里的方向走整步
        var fx2 = fieldAtWorld(x + ux * ds * 0.5, y + uy * ds * 0.5);
        var m2 = Math.sqrt(fx2.ex * fx2.ex + fx2.ey * fx2.ey);
        if (m2 > 1e-7) { ux = (fx2.ex / m2) * dir; uy = (fx2.ey / m2) * dir; }
        x += ux * ds;
        y += uy * ds;
        /* 一出域就停。phiAtGrid 对域外坐标做**钳制**，域外的场是
           纯切向的假象 —— 原来要跑到域外 200mm 才停，于是场线会贴着
           域边界一路滑下去（实测角度从 −164° 滑到 −126°），
           画到屏幕上看就是一串莫名其妙的贴边线。
           停的位置要再往里留一格：phiAtGrid 把格坐标钳在 GX−1.001，
           所以边界内侧最后一格开始场就已经退化了。 */
        if (x < grid.x0 + grid.cw || x > grid.x0 + (GX - 2) * grid.cw ||
            y < grid.y0 + grid.ch || y > grid.y0 + (GY - 2) * grid.ch) { pts.push(x, y); break; }
        var gi = worldToGridX(x) | 0, gj = worldToGridY(y) | 0;
        if (gi >= 0 && gj >= 0 && gi < GX && gj < GY && kind[gj * GX + gi] === KIND_COND){ pts.push(x, y); break; }
        pts.push(x, y);
      }
      if (pts.length >= 4) fieldLines.push(pts);
    }
  }
}

var flBake = null, flBakeCtx = null, flBakeKey = '';
var fieldLines = [];             // 每条线是一串 [x0,y0,x1,y1,...] 世界坐标
var flVer = -1, flCamKey = '';   // 上次重算时的场版本号与相机

function drawFieldLines() {
  if (!CFG.show.lines) return;
  // 场变了就重算，没变就不算。原来固定每 6 帧刷一次，拖动时会明显落后。
  var camKey = cam.x + '|' + cam.y + '|' + cam.zoom;
  var dirty = false;
  /* 拖动物件时 φ 每帧都在变，场线也就每帧重建 —— 40 条 × 420 步 × 2 次取场，
     实测拖动时帧率掉 35。视觉上 3 帧一更新（约 20Hz）看不出来，
     所以拖动期间节流到每 3 帧重建一次；松手后立刻恢复到逐帧。 */
  var draggingObj = (typeof pointer !== 'undefined') && pointer.down
      && (pointer.mode === 'move' || pointer.mode === 'wall');
  var wantFl = (fieldVer !== flVer || camKey !== flCamKey);
  if (wantFl && draggingObj && (frameCount % 3) !== 0) wantFl = false;
  if (wantFl) {
    rebuildFieldLines();
    flVer = fieldVer; flCamKey = camKey; dirty = true;
  }
  if (!fieldLines.length) { flPath = null; return; }
  // 屏幕坐标的路径只和「场 + 相机 + 画布尺寸」有关，三者不变就不必重建
  var key = cam.x + '|' + cam.y + '|' + cam.zoom + '|' + W + '|' + H;
  if (!flPath || dirty || key !== flKey) {
    flPath = new Path2D();
    // 点距只有约 2px，逐点连纯属浪费；每 3 个取 1 个，6.6px 仍然光滑
    for (var i = 0; i < fieldLines.length; i++) {
      var pts = fieldLines[i];
      flPath.moveTo((pts[0] - cam.x) * cam.zoom + VW / 2,
                    (pts[1] - cam.y) * cam.zoom + VH / 2);
      for (var t = 6; t < pts.length; t += 6) {
        flPath.lineTo((pts[t] - cam.x) * cam.zoom + VW / 2,
                      (pts[t + 1] - cam.y) * cam.zoom + VH / 2);
      }
      var last = pts.length - 2;                       // 端点单独补，别被抽稀吃掉
      flPath.lineTo((pts[last] - cam.x) * cam.zoom + VW / 2,
                    (pts[last + 1] - cam.y) * cam.zoom + VH / 2);
    }
    flKey = key;
  }
  /* 烘焙到离屏位图，每帧只 drawImage。
     直接 stroke 一个 6 万多点的 Path2D，实测 9.37ms —— 而这段时间场线根本
     没变，纯属每帧重画同一条路径。位图拷贝比重新 stroking 便宜一个数量级。
     位图背景透明，所以不会盖住下面已经画好的图层。 */
  if (!flBake || flBake.width !== W || flBake.height !== H) {
    flBake = document.createElement('canvas');
    flBake.width = W; flBake.height = H;
    flBakeCtx = flBake.getContext('2d');
    flBakeKey = '';
  }
  /* 烘焙键必须带 flVer。原来只带相机和画布尺寸 —— 拖动电荷时
     相机没动、flKey 不变，于是永远贴那张旧位图：场线看着留在原地。
     路径明明重建了，只是没重新烘焙。 */
  var bakeKey = flKey + '|' + W + 'x' + H + '|' + flVer;
  if (bakeKey !== flBakeKey) {
    flBakeCtx.clearRect(0, 0, W, H);
    flBakeCtx.strokeStyle = 'rgba(111,123,255,.26)';
    flBakeCtx.lineWidth = 1;
    flBakeCtx.stroke(flPath);
    flBakeKey = bakeKey;
  }
  ctx.drawImage(flBake, 0, 0);
}
/* 选中高亮 + 框选矩形。虚线框，金色，画在所有物件之上。 */
function drawSelection() {
  /* 剪掉已经被删掉的对象。删除有好几条路径（单选菜单、批量菜单、
     Delete、擦除），任何一条漏掉清选中就会留下一个孤零零的框。 */
  if (selection.length) {
    var live = [];
    for (var q = 0; q < selection.length; q++) {
      var hq = selection[q];
      var arr = hq.type === 'charge' ? charges
              : hq.type === 'emitter' ? emitters
              : hq.type === 'wall' ? walls
              : hq.type === 'wire' ? wires : null;
      if (arr && arr.indexOf(hq.o) >= 0) live.push(hq);
    }
    selection.length = 0;
    for (var q2 = 0; q2 < live.length; q2++) selection.push(live[q2]);
  }
  var S = 1 / cam.zoom;
  ctx.save();
  ctx.setLineDash([4 * S, 3 * S]);
  ctx.lineWidth = 1.6 * S;
  ctx.strokeStyle = 'rgba(255,190,70,.95)';
  function sx(x) { return (x - cam.x) * cam.zoom + VW / 2; }
  function sy(y) { return (y - cam.y) * cam.zoom + VH / 2; }
  for (var i = 0; i < selection.length; i++) {
    var h = selection[i], o = h.o;
    ctx.beginPath();
    if (h.type === 'wall') {
      ctx.rect(sx(o.x) - 1, sy(o.y) - 1, o.w * cam.zoom + 2, o.h * cam.zoom + 2);
    } else if (h.type === 'wire' && o.kind === 'circle') {
      ctx.arc(sx(o.x), sy(o.y), Math.max(4, o.r * cam.zoom), 0, Math.PI * 2);
    } else {
      ctx.arc(sx(o.x), sy(o.y), Math.max(6, 14 * S * cam.zoom), 0, Math.PI * 2);
    }
    ctx.stroke();
  }
  if (boxSel) {
    ctx.setLineDash([5 * S, 4 * S]);
    ctx.strokeStyle = 'rgba(130,170,255,.9)';
    ctx.fillStyle = 'rgba(111,123,255,.10)';
    var x0 = sx(Math.min(boxSel.x0, boxSel.x1)), y0 = sy(Math.min(boxSel.y0, boxSel.y1));
    var w = Math.abs(boxSel.x1 - boxSel.x0) * cam.zoom, hh = Math.abs(boxSel.y1 - boxSel.y0) * cam.zoom;
    ctx.fillRect(x0, y0, w, hh);
    ctx.strokeRect(x0, y0, w, hh);
  }
  ctx.restore();
}

function drawScaleBar() {
  var mPerPx = MM / cam.zoom;
  var targetM = 110 * mPerPx;
  var e10 = Math.pow(10, Math.floor(Math.log(targetM) / Math.LN10));
  var n = targetM / e10;
  var pick = n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10;
  var meters = pick * e10;
  var px = meters / mPerPx;

  /* 默认摆在右下角。之前是「永远贴着右侧面板的左边缘」，
     但面板通常到不了屏幕底部，比例尺白白被推到画面中间去了。
     现在先放到最右边，只有面板真的压到这块区域时才往左让。 */
  var y = H - 52;
  var rightEdge = W - 26;
  var panel = document.getElementById('panel');
  if (panel) {
    var pr = panel.getBoundingClientRect();
    var cr = cv.getBoundingClientRect();
    var panelLeft = pr.left - cr.left;          // 换算到画布坐标
    var panelBottom = pr.bottom - cr.top;
    // 比例尺占的矩形：横向 rightEdge-px..rightEdge，纵向 y-18..y+8
    var overlaps = panelLeft < rightEdge && panelBottom > y - 18;
    if (overlaps) rightEdge = panelLeft - 22;
  }
  rightEdge = Math.max(px + 26, rightEdge);     // 别被挤出左边缘
  var x = rightEdge - px;
  ctx.save();
  ctx.strokeStyle = 'rgba(160,180,205,.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y - 5); ctx.lineTo(x, y);
  ctx.lineTo(x + px, y);
  ctx.lineTo(x + px, y - 5);
  ctx.stroke();

  var label = meters >= 0.999 ? meters.toFixed(meters < 10 ? 1 : 0) + ' m'
                              : (meters * 1000).toFixed(0) + ' mm';
  ctx.fillStyle = 'rgba(160,180,205,.75)';
  ctx.font = '11px ui-monospace,menlo,monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + px / 2, y - 10);
  ctx.restore();
}

/* ═══════════ 探针 ═══════════
   探针是个**纯读数**的物件：不产生任何场、不参与求解，
   只是在画布上戳一个点，把该点的场量读出来。

   六项可选，右键菜单多选：
     phi  电势        E   合场强      Ex/Ey  分量
     Bz   总磁感应强度（背景+导线+运动电荷+位移电流）
     Eind 感应电场 |−∂A/∂t|

   ⚠️ Eind 的边界（第 40 轮实测，见 README）：
     均匀背景场   精确（实测/解析 = 1.0000）
     闭合回路     可靠（中心严格为 0，尺度律与解析一致）
     **非闭合直导线  不可靠** —— A 本身对数发散，读数随导线长度变
   （200 / 400 / 800 / 1600 mm → 单调涨 2.5 倍）
   所以带星标：有直导线时只能看量级和方向，别拿它当数。 */

var PROBE_ROWS = [
  { k: 'phi',  unit: 'V'   },
  { k: 'E',    unit: 'V/m' },
  { k: 'Ex',   unit: 'V/m' },
  { k: 'Ey',   unit: 'V/m' },
  { k: 'Bz',   unit: 'T'   },
  { k: 'Eind', unit: 'V/m', star: 1 }   // 非闭合电流下只可信量级，见 README
];

/* 一次把六项都算出来。探针数量是个位数，重复算没关系，
   换来的是「用户点哪几项就显示哪几项」不用分支。 */
function probeRead(p) {
  var f = fieldAtWorld(p.x, p.y);
  var ex = f.ex * VM_PER_E, ey = f.ey * VM_PER_E;
  var ei = psiHot > 0 ? eindAtWorld(p.x, p.y) : null;
  return {
    phi: phiAtGrid(f.gx, f.gy) * V_PER_PHI,
    E: Math.sqrt(ex * ex + ey * ey),
    Ex: ex,
    Ey: ey,
    Bz: bzTotalAtWorld(p.x, p.y),
    Eind: ei ? Math.sqrt(ei.ex * ei.ex + ei.ey * ei.ey) * KEIND : 0
  };
}

function fmtProbe(v, key) {
  if (!isFinite(v)) return '—';
  if (v === 0) return '0';
  if (key === 'Bz') return fmtB(v);
  var a = v < 0 ? -v : v;
  if (a >= 1e4 || a < 1e-3) return v.toExponential(2);
  return String(+v.toPrecision(4));
}

function drawProbes() {
  if (!probes.length) return;
  for (var i = 0; i < probes.length; i++) {
    var p = probes[i];
    var sx = (p.x - cam.x) * cam.zoom + VW / 2;
    var sy = (p.y - cam.y) * cam.zoom + VH / 2;
    if (sx < -120 || sy < -120 || sx > W + 120 || sy > H + 120) continue;

    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, 4.2, 0, 6.2832);
    ctx.strokeStyle = 'rgba(111,123,255,.92)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4, 0, 6.2832);
    ctx.fillStyle = 'rgba(111,123,255,.92)';
    ctx.fill();
    ctx.restore();

    if (p.on) drawProbeBox(p, sx, sy);
  }
}

function drawProbeBox(p, sx, sy) {
  var v = probeRead(p);
  var rows = [];
  for (var i = 0; i < PROBE_ROWS.length; i++) {
    var r = PROBE_ROWS[i];
    if (!p.f || !p.f[r.k]) continue;
    rows.push(fmtProbe(v[r.k], r.k) + ' ' + r.unit + (r.star ? ' *' : ''));
  }
  if (!rows.length) return;

  ctx.save();
  ctx.font = '10.5px ui-monospace,SFMono-Regular,Menlo,monospace';
  var wmax = 0;
  for (i = 0; i < rows.length; i++) {
    var tw = ctx.measureText(rows[i]).width;
    if (tw > wmax) wmax = tw;
  }
  var padX = 7, padY = 5, lh = 13;
  var bw = wmax + padX * 2;
  var bh = rows.length * lh + padY * 2 - 2;

  var bx = sx + 11, by = sy - bh - 9;
  if (bx + bw > VW - 6) bx = sx - bw - 11;    // 右边放不下就翻到左边
  if (bx < 6) bx = 6;
  if (by < 6) by = sy + 11;                    // 上边放不下就翻到下边
  if (by + bh > H - 8) by = H - 8 - bh;

  ctx.fillStyle = 'rgba(6,9,14,.88)';
  ctx.strokeStyle = 'rgba(111,123,255,.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx + .5, by + .5, bw, bh, 5);
  else ctx.rect(bx + .5, by + .5, bw, bh);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(169,195,255,.95)';
  for (i = 0; i < rows.length; i++) {
    ctx.fillText(rows[i], bx + padX, by + padY + i * lh + lh / 2 - 1);
  }
  ctx.restore();
}
