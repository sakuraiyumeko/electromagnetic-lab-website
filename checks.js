"use strict";
/* ═══════════ 解析检验（每次改完物理引擎都要跑） ═══════════
   在控制台执行 runChecks() 即可。

   存在的理由：阶段 2a 合并核函数时把 KWIRE 漏在了调用点，
   感应场与磁场差 40 倍/1e4 倍，藏了两轮没人发现——
   因为检验是临时在控制台手写的，重构完想不起来重跑。
   现在固化下来，跑一次就知道有没有弄坏别处。

   六项检查各自独立，覆盖两条链路：
     磁场链路   A: 无限长导线 vs μ0I/2πd
               D: 圆环轴心 vs μ0I/2R
     感应链路   B: Ḃz 与 bzAtWorld 的真实时间导数一致（接缝处）
               C: 均匀 Ḃz → ∮E·dl = −πR²Ḃ
               E: 高斯源 → ∮E·dl = −2πBσ²(1−e^{−R²/2σ²})
     电路       F: 自感 vs μ0R[ln(8R/a)−2]
*/
function runChecks(gridOpt) {
  var res = [], prevW = wires.slice(), prevB0 = CFG.B0;
  var prevShow = CFG.show;

  function rec(name, ok, detail) { res.push({ name: name, ok: ok, detail: detail }); }
  function emf(Rr) {          // ∮E·dl，沿半径 Rr 的圆
    var s = 0, N = 720;
    for (var i = 0; i < N; i++) {
      var th = (i + 0.5) / N * Math.PI * 2;
      var E = eindAtWorldPsi(Math.cos(th) * Rr, Math.sin(th) * Rr);
      s += (E.ex * -Math.sin(th) + E.ey * Math.cos(th)) * (2 * Math.PI * Rr / N);
    }
    return s;
  }
  function blank() { wires.length = 0; CFG.B0 = 0; charges.length = 0; }

  /* 网格钉死：检验必须和窗口大小无关。
     同一份代码在 515px 窗口 25 项全绿、在 960px 窗口红 3 项 ——
     因为以前的分辨率跟着视口变。现在锁到「4.5 mm 一格、1.23 m 的域」，
     也就是产品在任何正常窗口下用的那套（960×720 实测 273×205 / 4.5 mm，
     同一套参数 25 项全绿）。跑完在 finally 里还原真实网格。 */
  var prevLock = GRID_LOCK, prevCam = { x: cam.x, y: cam.y, zoom: cam.zoom };
  /* 传 {gx,gy,cellM} 可以量别的分辨率（比精度曲线用） */
  GRID_LOCK = gridOpt || { gx: 284, gy: 213, cellM: 0.0045 };
  layoutGrid();

  try {

    /* ── A：无限长直导线 ── */
    blank();
    wires.push({ kind: 'line', x: 0, y: 0, ang: 90, I: 2.5 });
    var worstA = 0;
    [5, 10, 20, 40, 80].forEach(function (dw) {
      var b = Math.abs(bzAtWorld(dw, 0));
      var th = MU0 * 2.5 / (2 * Math.PI * dw * MM);
      worstA = Math.max(worstA, Math.abs(b / th - 1));
    });
    rec('A 无限长导线 B', worstA < 1e-6, '最大相对误差 ' + worstA.toExponential(2));

    /* ── D：圆环轴心 ── */
    blank();
    wires.push({ kind: 'circle', x: 0, y: 0, r: 60, I: 2 });
    var bc = Math.abs(bzAtWorld(0, 0)), thc = MU0 * 2 / (2 * 60 * MM);
    rec('D 圆环轴心 B', Math.abs(bc / thc - 1) < 1e-3,
        '相对误差 ' + Math.abs(bc / thc - 1).toExponential(2) + '（多边形近似）');

    /* ── B：感应源与磁场真实导数的接缝 ── */
    blank();
    wires.push({ kind: 'circle', x: 0, y: 0, r: 60, I: 2 });
    psiKick(); updateInduced(1 / 60);
    var dt = 1 / 60, dI = 6;
    // 取整数格心，避免「格心 vs 任意点」的取样误差
    var idx = [0.5 * PSN | 0, 0.25 * PSN | 0];
    var probes = idx.map(function (iy) { return idx.map(function (ix) { return [ix, iy]; }); })
                    .reduce(function (a, b) { return a.concat(b); }, []);
    var worstB = 0;
    var before = probes.map(function (p) {
      return bzAtWorld(psiBox.x0 + (p[0] + 0.5) * psiBox.w / PSN,
                       psiBox.y0 + (p[1] + 0.5) * psiBox.h / PSN);
    });
    wires[0].I += dI * dt;
    updateInduced(dt);
    probes.forEach(function (p, i) {
      var wx = psiBox.x0 + (p[0] + 0.5) * psiBox.w / PSN;
      var wy = psiBox.y0 + (p[1] + 0.5) * psiBox.h / PSN;
      var real = (bzAtWorld(wx, wy) - before[i]) / dt;
      var inner = psiSrc[p[1] * PSN + p[0]];
      if (Math.abs(real) > 1e-9) worstB = Math.max(worstB, Math.abs(inner / real - 1));
    });
    rec('B 感应源 = 磁场时间导数', worstB < 1e-3, '最大相对误差 ' + worstB.toExponential(2));

    /* ── C：均匀变化场 ── */
    blank(); psiInit(); psiDot.fill(0);
    var uni = 1;                                   // Ḃz = 1 T/s
    for (var i = 0; i < PSN * PSN; i++) psiSrc[i] = uni;
    for (var i = 0; i < 60; i++) psiSweep(20);
    psiCacheE();
    var worstC = 0;
    [50, 100, 150].forEach(function (Rr) {
      var th = -Math.PI * Rr * Rr * uni;
      worstC = Math.max(worstC, Math.abs(emf(Rr) / th - 1));
    });
    rec('C 均匀 Ḃz → ∮E·dl', worstC < 2e-2, '最大相对误差 ' + worstC.toExponential(2));

    /* ── E：高斯源 ── */
    psiDot.fill(0);
    var sig = 80, B0 = 1, dx = psiBox.w / PSN, dy = psiBox.h / PSN;
    for (var iy = 0; iy < PSN; iy++) {
      for (var ix = 0; ix < PSN; ix++) {
        var x = psiBox.x0 + (ix + 0.5) * dx, y = psiBox.y0 + (iy + 0.5) * dy;
        psiSrc[iy * PSN + ix] = B0 * Math.exp(-(x * x + y * y) / (2 * sig * sig));
      }
    }
    for (var i = 0; i < 80; i++) psiSweep(20);
    psiCacheE();
    var worstE = 0;
    [60, 120, 200].forEach(function (Rr) {
      var th = -2 * Math.PI * B0 * sig * sig * (1 - Math.exp(-Rr * Rr / (2 * sig * sig)));
      worstE = Math.max(worstE, Math.abs(emf(Rr) / th - 1));
    });
    rec('E 高斯源 → ∮E·dl', worstE < 3e-2, '最大相对误差 ' + worstE.toExponential(2));

    /* ── H：四叉树 AMR 解泊松（高斯源，解析解对照） ── */
    var sig = 80, BW = 1280, RR = 4 * sig;
    function refineFn(cx, cy, h) {
      var x0 = cx - h / 2, x1 = cx + h / 2, y0 = cy - h / 2, y1 = cy + h / 2;
      var nx = Math.max(x0, Math.min(0, x1)), ny = Math.max(y0, Math.min(0, y1));
      return nx * nx + ny * ny < RR * RR;
    }
    var aroot = amrBuild(-BW / 2, -BW / 2, BW, 6, refineFn);
    amrSetRhs(aroot, function (x, y) { return Math.exp(-(x * x + y * y) / (2 * sig * sig)); });
    for (var ai = 0; ai < 400; ai++) amrSweep(aroot, 1.8);
    function amrEmf(Rr) {
      var acc = 0, N = 360;
      for (var q = 0; q < N; q++) {
        var th = (q + 0.5) / N * Math.PI * 2, x = Math.cos(th) * Rr, y = Math.sin(th) * Rr;
        var lf = amrFindLeaf(aroot, x, y), hh = lf ? lf.h : 20;
        var fx = -(amrSample(aroot, x, y + hh) - amrSample(aroot, x, y - hh)) / (2 * hh);
        var fy = (amrSample(aroot, x + hh, y) - amrSample(aroot, x - hh, y)) / (2 * hh);
        acc += (fx * -Math.sin(th) + fy * Math.cos(th)) * (2 * Math.PI * Rr / N);
      }
      return acc;
    }
    var worstH = 0;
    [120, 200].forEach(function (Rr) {
      var th = -2 * Math.PI * sig * sig * (1 - Math.exp(-Rr * Rr / (2 * sig * sig)));
      worstH = Math.max(worstH, Math.abs(amrEmf(Rr) / th - 1));
    });
    var hLeaves = amrLeaves(aroot), hHang = 0;
    for (var hi = 0; hi < hLeaves.length; hi++) {
      for (var hk in hLeaves[hi].nb) if (hLeaves[hi].nb[hk].length > 1) { hHang++; break; }
    }
    rec('H AMR 四叉树解泊松', worstH < 2e-2 && hHang > 0,
        '最大相对误差 ' + worstH.toExponential(2) + '，叶子 ' + hLeaves.length + '，悬挂 ' + hHang);

    /* ── I：介质界面 D_n 连续 ──
       几何必须严格一维：两块导体板对称驱动（±50V），中间夹介质板。
       单侧驱动（0/100V）会让外边界接地的域产生严重不对称，测不出东西。
       精确解：E_介质 = E_空气 / εr（板间无自由电荷 ⇒ D_n 连续）。 */
    blank(); walls.length = 0; CFG.E0 = 0;
    walls.push({ x: -200, y: -600, w: 22, h: 1200, cond: true, eps: 1, fixedV: -50 });
    walls.push({ x:  200, y: -600, w: 22, h: 1200, cond: true, eps: 1, fixedV:  50 });
    walls.push({ x:  -60, y: -600, w: 120, h: 1200, cond: false, eps: 5 });
    rebuildWalls(); psiKick(); hardReset();
    for (var si = 0; si < 600; si++) sweep();
    var eDiel = Math.abs(fieldAtWorld(0, 0).ex) * VM_PER_E;
    var eAir = (Math.abs(fieldAtWorld(-120, 0).ex)
              + Math.abs(fieldAtWorld(120, 0).ex)) * 0.5 * VM_PER_E;
    var ratioI = eDiel / eAir;
    rec('I 介质界面 D_n 连续', Math.abs(ratioI - 0.2) < 0.02,
        'E介质/E空气 = ' + ratioI.toFixed(4) + '，理论 1/εr = 0.2000'
        + '（εr=5，板 ±50V，D 连续性 ' + (5 * ratioI).toFixed(3) + '）');
    walls.length = 0; CFG.E0 = 0;
    rebuildWalls(); psiKick(); hardReset();

    /* ── J：静电场无旋 ∮E·dl ≈ 0 ── */
    blank(); walls.length = 0; CFG.E0 = 0;
    charges.push({ x: -60, y: 20, q: 5 });
    walls.push({ x: 80, y: 0, w: 40, h: 300, cond: true });
    rebuildWalls(); psiKick(); hardReset();
    for (var sj = 0; sj < 300; sj++) sweep();
    function loopEx(x0, y0, x1, y1, n) {
      var sum = 0, i2, t, f;
      for (i2 = 0; i2 < n; i2++) {          // 下边
        t = (i2 + 0.5) / n; f = fieldAtWorld(x0 + (x1 - x0) * t, y0);
        sum += f.ex * (x1 - x0) / n;
      }
      for (i2 = 0; i2 < n; i2++) {          // 右边
        t = (i2 + 0.5) / n; f = fieldAtWorld(x1, y0 + (y1 - y0) * t);
        sum += f.ey * (y1 - y0) / n;
      }
      for (i2 = 0; i2 < n; i2++) {          // 上边
        t = (i2 + 0.5) / n; f = fieldAtWorld(x1 - (x1 - x0) * t, y1);
        sum += f.ex * (x0 - x1) / n;
      }
      for (i2 = 0; i2 < n; i2++) {          // 左边
        t = (i2 + 0.5) / n; f = fieldAtWorld(x0, y1 - (y1 - y0) * t);
        sum += f.ey * (y0 - y1) / n;
      }
      return sum;
    }
    var loop1 = loopEx(-120, -100, 40, 100, 200);
    var scale = Math.abs(fieldAtWorld(-90, 0).ex * VM_PER_E) + 1e-9;
    rec('J 静电场无旋 ∮E·dl≈0', Math.abs(loop1 / (scale * 360)) < 2e-2,
        '闭合回路积分 ' + loop1.toExponential(2) + '（场强尺度 '
        + scale.toExponential(2) + ' V/m）');
    charges.length = 0; walls.length = 0; CFG.E0 = 0;
    rebuildWalls(); psiKick(); hardReset();

    /* ── K：闭合回路磁通 Φ = B0·πR² ──
       均匀背景场的通量是纯解析的，用来钉住通量链路的绝对尺度。 */
    blank(); walls.length = 0; wires.length = 0; charges.length = 0;
    CFG.E0 = 0; CFG.B0 = 1; CFG.Bsign = 1;
    var kw = { kind: 'circle', x: 0, y: 0, r: 100, I: 0, closed: true, R: 1 };
    wires.push(kw);
    var phK = loopExtFlux(kw, 0), wantK = Math.PI * 100 * 100;
    rec('K 回路磁通 B0·πR²', Math.abs(phK / wantK - 1) < 5e-3,
        '实测 ' + phK.toFixed(2) + ' T·mm²，理论 ' + wantK.toFixed(2)
        + '，比值 ' + (phK / wantK).toFixed(5));
    wires.length = 0; CFG.B0 = 0;

    /* ── L：两个共面圆环的互感（椭圆积分解析式，AGM 求值） ──
       这一条才真正检验「源线圈 → 回路」的通量：净通量是两个大数相减
       （圈内正通量 vs 环形区负通量），32×32 泊松解在这里完全失效。 */
    var La = 50, Lb = 200, am = La * 1e-3, bm = Lb * 1e-3;
    var kL = Math.sqrt(4 * am * bm / Math.pow(am + bm, 2));
    var a0 = 1, b0 = Math.sqrt(1 - kL * kL), c0 = kL, sum = 0, p2 = 0.5;
    for (var nn = 0; nn < 40; nn++) {
      sum += p2 * c0 * c0;
      var an = (a0 + b0) * 0.5, bn = Math.sqrt(a0 * b0), cn = (a0 - b0) * 0.5;
      a0 = an; b0 = bn; c0 = cn; p2 *= 2;
    }
    var Kel = Math.PI / (2 * a0), Eel = Kel * (1 - sum);
    var ML = 4 * Math.PI * 1e-7 * Math.sqrt(am * bm)
           * ((2 / kL - kL) * Kel - (2 / kL) * Eel);
    var srcL = { kind: 'circle', x: 0, y: 0, r: La, I: 1 };
    var rcvL = { kind: 'circle', x: 0, y: 0, r: Lb, I: 0, closed: true };
    wires.push(srcL); wires.push(rcvL);
    var phL = loopExtFlux(rcvL, 1), wantL = ML / 1e-6;
    rec('L 共面圆环互感', Math.abs(phL / wantL - 1) < 1e-2,
        '实测 ' + phL.toFixed(6) + ' T·mm²，理论 ' + wantL.toFixed(6)
        + '，比值 ' + (phL / wantL).toFixed(5));
    wires.length = 0; CFG.B0 = 0;

    /* ── M：AMR 邻接完整性 ──
       用 amrFaceAudit 独立核对：每个面的真实邻居（靠 amrFindLeaf 从根逐层走，
       完全不碰 bk 桶索引）必须都能在 nb 里找到。
       任何缺失都意味着界面通量凭空漏掉。
       这一项曾长期失败：3448 个叶子里 432 个内部空面，根因是 amrBalance 里的
       amrTouch 用了「有正面积重叠」判定，而叶子互不重叠 ⇒ 2:1 平衡从未生效。 */
    var segsM = wireSegs({ kind: 'circle', x: 0, y: 0, r: 60 });
    var rootM = amrBuild(-150, -150, 300, 6, amrRefineNearSegs(segsM, 6));
    var auM = amrFaceAudit(rootM, 8);
    rec('M AMR 邻接完整性', auM.missing.length === 0 && auM.extra.length === 0,
        '叶子 ' + auM.leaves + '，缺失 ' + auM.missing.length
        + '，多余 ' + auM.extra.length);

    /* ── N：镜像法（接地板上方的线电荷）──
       接地板上方 d 处一条线电荷，板面法向场 E_n(x) ∝ d/(x²+d²)。
       只测**比值** E_n(x)/E_n(0) ⇒ 与电荷单位、refR 零点约定全都无关。 */
    blank(); walls.length = 0; CFG.E0 = 0;
    var dN = 100;
    charges.push({ x: 0, y: dN, q: 1 });
    walls.push({ x: -450, y: -220, w: 900, h: 220, cond: true, eps: 1, grounded: true });
    rebuildWalls(); psiKick(); hardReset();
    for (var sn = 0; sn < 400; sn++) sweep();
    var eN0 = Math.abs(fieldAtWorld(0, 6).ey), worstN = 0;
    [0, 25, 50, 100].forEach(function (x) {
      var got = Math.abs(fieldAtWorld(x, 6).ey) / eN0;
      var want = dN * dN / (x * x + dN * dN);
      var er = Math.abs(got / want - 1);
      if (er > worstN) worstN = er;
    });
    rec('N 镜像法 E_n ∝ d/(x²+d²)', worstN < 6e-2,
        '最大偏差 ' + (worstN * 100).toFixed(1) + '%（x ≤ d，d=100mm）');
    walls.length = 0; charges.length = 0;
    rebuildWalls(); psiKick(); hardReset();

    /* ── O：法拉第笼 ──
       电荷在闭合接地腔**外**时，腔内场必须为零。
       ⚠️ 反过来不成立：电荷在腔内时电势是盒子的格林函数，不是常数。
       第一次写这条检验就是搞反了，差点把它当成 bug 报出去。 */
    blank(); walls.length = 0; CFG.E0 = 0;
    charges.push({ x: 0, y: 300, q: 1 });
    walls.push({ x: -150, y: -150, w: 300, h: 20, cond: true, eps: 1, grounded: true });
    walls.push({ x: -150, y:  130, w: 300, h: 20, cond: true, eps: 1, grounded: true });
    walls.push({ x: -150, y: -150, w:  20, h: 300, cond: true, eps: 1, grounded: true });
    walls.push({ x:  130, y: -150, w:  20, h: 300, cond: true, eps: 1, grounded: true });
    rebuildWalls(); psiKick(); hardReset();
    for (var so = 0; so < 400; so++) sweep();
    var mxO = 0;
    [[0, 0], [0, 100], [100, 0], [-100, -100], [0, -100], [100, 100]].forEach(function (pt) {
      var fo = fieldAtWorld(pt[0], pt[1]);
      var eo = Math.sqrt(fo.ex * fo.ex + fo.ey * fo.ey);
      if (eo > mxO) mxO = eo;
    });
    var eOutO = Math.abs(fieldAtWorld(0, 200).ey) + 1e-30;
    rec('O 法拉第笼（电荷在腔外）', mxO / eOutO < 1e-6,
        '腔内最大 E / 腔外 = ' + (mxO / eOutO).toExponential(2));
    walls.length = 0; charges.length = 0;
    rebuildWalls(); psiKick(); hardReset();

    /* ── P：悬空导体的净感应电荷为零 ──
       均匀外场里的悬空导体，表面感应电荷 σ ∝ E_n 的通量总和必须为零
       （高斯定律：导体内部无净电荷）。按 drawInduced 的同一口径累加
       sg = φ_导体内 − φ_外，检查 Σsg / Σ|sg|。 */
    blank(); walls.length = 0; CFG.E0 = 100; CFG.Edir = 0;
    walls.push({ x: -60, y: -60, w: 120, h: 120, cond: true, eps: 1 });
    rebuildWalls(); psiKick(); hardReset();
    for (var sp = 0; sp < 400; sp++) sweep();
    var sumP = 0, absP = 0;
    for (var jp = 1; jp < GY - 1; jp++) {
      for (var ip = 1; ip < GX - 1; ip++) {
        var kp = jp * GX + ip;
        if (kind[kp] !== KIND_COND) continue;
        for (var dp = 0; dp < 4; dp++) {
          var dip = dp === 0 ? -1 : dp === 1 ? 1 : 0;
          var djp = dp === 2 ? -1 : dp === 3 ? 1 : 0;
          var nkp = (jp + djp) * GX + (ip + dip);
          if (kind[nkp] === KIND_COND || kind[nkp] === KIND_EDGE) continue;
          var sgp = phi[kp] - phi[nkp];
          sumP += sgp; absP += Math.abs(sgp);
        }
      }
    }
    rec('P 悬空导体净感应电荷为零', Math.abs(sumP / (absP || 1)) < 1e-3,
        '净/绝对 = ' + Math.abs(sumP / (absP || 1)).toExponential(2)
        + '（120 个表面）');
    walls.length = 0; CFG.E0 = 0;
    rebuildWalls(); psiKick(); hardReset();

    /* ── Q：电场线追踪 ──
       单个孤立点电荷的场线必须是直线（E 处处纯径向）。
       实测残差应在**一格以内** —— 场本身是从格点双线性插值来的，
       所以「直线」最多直到一个格宽，再准就是假的。

       这条曾经差到 93 个格宽：追踪器的退出条件写在「域外 200mm」，
       而 phiAtGrid 对域外坐标做钳制、域外场是纯切向的假象，
       于是场线贴着域边界一路滑下去。现在停在域内一格处。 */
    blank(); walls.length = 0; CFG.E0 = 0;
    charges.push({ x: 0, y: 0, q: 1 });
    rebuildWalls(); psiKick(); hardReset();
    for (var sq = 0; sq < 300; sq++) sweep();
    rebuildFieldLines();
    var worstQ = 0;
    for (var lq = 0; lq < fieldLines.length; lq++) {
      var pq = fieldLines[lq];
      var l0 = Math.sqrt(pq[0] * pq[0] + pq[1] * pq[1]);
      var uxq = pq[0] / l0, uyq = pq[1] / l0;
      for (var kq = 2; kq < pq.length; kq += 2) {
        var dq = Math.abs(pq[kq] * (-uyq) + pq[kq + 1] * uxq);
        if (dq > worstQ) worstQ = dq;
      }
    }
    rec('Q 电场线追踪（单电荷应为直线）', worstQ < 1.5 * grid.cw,
        '最大偏离 ' + worstQ.toFixed(2) + ' mm = '
        + (worstQ / grid.cw).toFixed(2) + ' 格宽（' + fieldLines.length + ' 条线）');
    charges.length = 0; fieldLines.length = 0;
    rebuildWalls(); psiKick(); hardReset();

    /* ── F：自感 ── */
    blank();
    var w = { kind: 'circle', x: 0, y: 0, r: 150, I: 0 };
    wires.push(w);
    var L = loopSelfL(w);
    var thL = MU0 * 0.15 * (Math.log(8 * 0.15 / (WIRE_R * MM)) - 2);
    rec('F 圆环自感', Math.abs(L / thL - 1) < 1e-9, '相对误差 ' + Math.abs(L / thL - 1).toExponential(2));

    /* ── S：运动电荷的磁场 ── */
    blank();
    particles.length = 0;
    var vS = 10;                                  // m/s，沿 +y
    particles.push({ x: 0, y: 0, vx: 0, vy: vS, q: 1, m: 1,
                     life: 1e9, age: 0, trail: [], bx: undefined });
    var bzS = bMovingChargesAtWorld(40, 0);       // r = 40 mm，沿 +x
    // 解析：θ=90°，B = (μ0/4π)·q·v/r²，方向 v(+y)×r̂(+x) = −ẑ
    var thS = (MU0 / (4 * Math.PI)) * Q_UNIT * vS / (0.04 * 0.04);
    rec('S 运动电荷 B=μ0qv×r̂/4πr²', Math.abs(bzS / -thS - 1) < 1e-9,
        'Bz = ' + bzS.toExponential(3) + ' T，解析 ' + (-thS).toExponential(3)
        + ' T，相对误差 ' + Math.abs(bzS / -thS - 1).toExponential(2));
    // v 反向要整体变号：v×r 是叉积，不是点积
    particles[0].vy = -vS;
    var bzS2 = bMovingChargesAtWorld(40, 0);
    rec('S2 速度反向 → B 变号', Math.abs(bzS2 + bzS) <= Math.abs(bzS) * 1e-12,
        'Bz(+v) = ' + bzS.toExponential(3) + '，Bz(−v) = ' + bzS2.toExponential(3));
    particles.length = 0;

    /* ── S3：放置电荷 B = v×E/c²，和 lab 自己的 E 对照 ── */
    charges.length = 0;
    charges.push({ x: 0, y: 0, q: 1, px: 0, py: 0, vx: 0, vy: 5 });
    hardReset();
    for (var s3 = 0; s3 < 300; s3++) sweep();
    var bP2 = bPlacedChargesAtWorld(40, 0);
    var fS3 = fieldAtWorld(40, 0);
    var eS3 = Math.sqrt(fS3.ex * fS3.ex + fS3.ey * fS3.ey) * VM_PER_E;
    // v = +y、E = +x ⇒ v×E 沿 −z
    var thB2 = -(5 * eS3) / C2;
    rec('S3 放置电荷 B = v×E/c²（用 lab 自己的 E）',
        Math.abs(bP2 / thB2 - 1) < 1e-2,
        'Bz = ' + bP2.toExponential(4) + ' T，v·E/c² = ' + thB2.toExponential(4)
        + ' T，比值 ' + (bP2 / thB2).toFixed(5) + '（|E| = ' + eS3.toFixed(2) + ' V/m）');

    /* ── S4：线电荷的 1/r 磁场，用 3D Biot–Savart 沿 z 积分独立算 ──
       这一条是给「2D 里到底有没有可用的磁场」下定论的：
       积分收敛 ⇒ 有；发散或阶梯函数 ⇒ 没有。 */
    var lam = 2 * Math.PI * EPS0 * 40 * MM * eS3;      // λ = 2πε0·r·E
    var Iline = lam * 5;                                // I = λv
    // 观测点 (40,40) mm；解析 Bz = μ0λv·y/(2π(x²+y²))
    var X4 = 0.04, Y4 = 0.04;
    var numB = 0, dz = 1e-3;
    for (var zz = -6; zz <= 6; zz += dz) {
      var rr = X4 * X4 + Y4 * Y4 + zz * zz;
      numB += Y4 / (rr * Math.sqrt(rr)) * dz;
    }
    numB *= MU0 * Iline / (4 * Math.PI);
    var anaB = MU0 * Iline * Y4 / (2 * Math.PI * (X4 * X4 + Y4 * Y4));
    rec('S4 线电荷磁场 = 3D Biot–Savart 沿 z 积分',
        Math.abs(numB / anaB - 1) < 1e-3,
        '数值积分 ' + numB.toExponential(4) + ' T，解析 ' + anaB.toExponential(4)
        + ' T，比值 ' + (numB / anaB).toFixed(5));
    charges.length = 0;

    /* ── T：位移电流 ── */
    var keepE = CFG.E0, keepD = CFG.Edir;
    CFG.E0 = 0; CFG.Edir = 0; dispB.px = null;
    updateDispB(1 / 60);                          // 第一帧只记录基准
    CFG.E0 = 12000;                               // 1/60 s 内 0 → 12000 V/m
    updateDispB(1 / 60);
    var rateT = 12000 * 60;                       // Ėx = 7.2e5 V/m/s
    var bT = bDispAtWorld(dispB.cx, dispB.cy + 100);   // y = +0.1 m
    var thT = MU0 * EPS0 * rateT * 0.1;
    rec('T 位移电流 Bz=μ0ε0Ėy', Math.abs(bT / thT - 1) < 1e-9,
        'Bz = ' + bT.toExponential(3) + ' T，解析 ' + thT.toExponential(3)
        + ' T，相对误差 ' + Math.abs(bT / thT - 1).toExponential(2));
    // 直接验偏微分方程本身：∂Bz/∂y 必须等于 μ0 ε0 Ėx
    var g1 = bDispAtWorld(dispB.cx, dispB.cy - 60);
    var g2 = bDispAtWorld(dispB.cx, dispB.cy + 60);
    var slopeT = (g2 - g1) / 0.12;                // 120 mm = 0.12 m
    var thSlope = MU0 * EPS0 * rateT;
    rec('T2 ∇×B = μ0ε0∂E/∂t', Math.abs(slopeT / thSlope - 1) < 1e-9,
        '∂Bz/∂y = ' + slopeT.toExponential(3) + ' T/m，μ0ε0Ėx = '
        + thSlope.toExponential(3) + '，相对误差 '
        + Math.abs(slopeT / thSlope - 1).toExponential(2));
    CFG.E0 = keepE; CFG.Edir = keepD; dispB.px = null; updateDispB(1 / 60);

    /* ── U：编程框的表达式与循环 ── */
    var env0 = { t: 0, pi: Math.PI };
    progExec(progParse('a = 0' + String.fromCharCode(10) + 'for i in range(1, 5):' + String.fromCharCode(10) + '    a += i * 2'),
             env0, { n: 0, limit: 5000 });
    rec('U 编程框：表达式 / 缩进 / 循环', env0.a === 20,
        'a = ' + env0.a + '（2+4+6+8 应为 20）');

    /* ── V：死循环必须被步数上限拦住 ── */
    var errV = null;
    try {
      progExec(progParse('while True:' + String.fromCharCode(10) + '    a += 1'),
               { a: 0 }, { n: 0, limit: 2000 });
    } catch (e2) { errV = e2; }
    rec('V 编程框：死循环会停下', !!(errV && errV.toomany),
        '步数上限 2000，抛出了 '
        + (errV ? (errV.toomany ? 'TOOMANY' : errV.message) : '没有错误'));

    /* ── W：程序写回元素变量 ── */
    var wW = { kind: 'line', x: 0, y: 0, ang: 90, I: 0,
               p: 'I = 3 * sin(2 * pi * t)' };
    var keepT = simT;
    simT = 0.25;
    progRunOne(wW, 'wire', 1 / 60);
    simT = keepT;
    rec('W 编程框：写回元素变量', Math.abs(wW.I - 3) < 1e-9,
        'I = ' + wW.I.toFixed(6) + '（3·sin(2π·0.25) 应为 3）');


    /* ── X：同心共面圆环的互感 ──
       第 43 轮加的。起因：变压器副边峰值只有 170 µA，用户问「这对不对」。
       这里用椭圆积分的闭式解独立算一遍，把 fluxByA 这条路径钉住。
       （副边电流 = N·M·dI/dt / |R + jωL|，M 对一分，电流就对一分。） */
    wires.length = 0;
    wires.push({ kind: 'circle', x: 0, y: 0, r: 80, I: 1 });
    wires.push({ kind: 'circle', x: 0, y: 0, r: 150, I: 0 });
    var Mnum = loopExtFlux(wires[1], 1) * 1e-6;   // T·mm² → Wb；除以 1 A 即亨利
    var r1m = 0.08, r2m = 0.15;
    var mMod = 4 * r1m * r2m / ((r1m + r2m) * (r1m + r2m));
    var kMod = Math.sqrt(mMod);
    function ellipQ(m, wantK) {        // Simpson，N 取偶数
      var N = 200, h = (Math.PI / 2) / N, s = 0;
      for (var q = 0; q <= N; q++) {
        var tt = q * h;
        var f = Math.sqrt(1 - m * Math.sin(tt) * Math.sin(tt));
        var v = wantK ? 1 / f : f;
        s += (q === 0 || q === N) ? v : (q % 2 ? 4 * v : 2 * v);
      }
      return s * h / 3;
    }
    var Kq = ellipQ(mMod, true), Eq = ellipQ(mMod, false);
    var Mth = MU0 * Math.sqrt(r1m * r2m)
              * ((2 / kMod - kMod) * Kq - (2 / kMod) * Eq);
    var errX = Math.abs(Mnum / Mth - 1);
    rec('X 同心圆环互感', errX < 0.01,
        (Mnum * 1e9).toFixed(2) + ' nH vs 解析 ' + (Mth * 1e9).toFixed(2)
        + ' nH，差 ' + (errX * 100).toFixed(2) + '%');
    wires.length = 0;
  } finally {
    GRID_LOCK = prevLock;
    cam.x = prevCam.x; cam.y = prevCam.y; cam.zoom = prevCam.zoom;
    layoutGrid();                    // 回到真实网格
    updateUnitScale();
    wires.length = 0; Array.prototype.push.apply(wires, prevW);
    CFG.B0 = prevB0; psiKick();
  }

  var allOk = res.every(function (r) { return r.ok; });
  if (typeof console !== 'undefined') {
    console.log('%c解析检验 ' + (allOk ? '全部通过' : '有失败项'),
      'color:' + (allOk ? '#56d26f' : '#d4543f'));
    res.forEach(function (r) { console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.name + '   ' + r.detail); });
  }
  return { ok: allOk, results: res };
}
