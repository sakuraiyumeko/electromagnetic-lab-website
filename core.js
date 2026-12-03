"use strict";
/* ═══════════ 基础状态：常量、相机、网格划分、坐标换算 ═══════════ */

/* ═══════════ 单位换算层（全部 SI） ═══════════
   阶段 3a：旧的「手感常数」路径已删除。现在所有物理量都是真单位：
   长度 m（世界坐标 mm 只在入口出口换算）、B 用 T、E 用 V/m、
   q 用 C、m 用 kg、R 用 Ω、L 用 H。 */
var MU0 = 4 * Math.PI * 1e-7;              // 真空磁导率
var EPS0 = 8.8541878128e-12;               // 真空介电常数
var C2 = 1 / (MU0 * EPS0);                 // c²，光速平方（m²/s²）
/* 运动电荷磁场的系数：(μ0/4π)·1e6。
   世界坐标是 mm、速度是 m/s，把 r 从 mm 换成 m 会多出 1e6。
   展开：B = (μ0/4π) q (v × r_m)/|r_m|³，
   而 r_m = r_mm·1e-3 ⇒ (v × r_m)/|r_m|³ = (v × r_mm)/|r_mm|³ · 1e6。 */
var K_CHARGE_B = MU0 / (4 * Math.PI) * 1e6;  // = 0.1
var Q_UNIT = 1e-12;                        // 电荷单位 = 1 pC
// 质量单位要配得上电荷单位，否则 QM 就不是真的比荷。
// 取 1e-12 kg：约 1 µm 的带电微粒（尘埃），带 1 pC 时 q/m = 1 C/kg。
// 这是近饱和带电的实际量级，不是凑出来的数。
// 需要更大的比荷时不要改这里 —— 质量是逐粒子/逐发射器的，在预设里改 mass 即可。
var M_UNIT = 1e-12;


function updateUnitScale() {
  V_PER_PHI = K2;              // φ_grid → V
  VM_PER_E = K2 / cellM;       // E_grid → V/m
  // 线段闭式解 cross·(la+lb)/den 在 L→∞ 时化为 2/d（不是 1/d），
  // 所以配上 μ0/(4π·MM) 才是 B = μ0·I/(2π·d)。实测比值 2.0000 反推出来的。
  KWIRE = MU0 / (4 * Math.PI * MM);
  // eindAtWorld 返回 T·mm/s（对世界坐标求梯度），换 V/m 要乘 MM
  KEIND = MM;
  // 比荷：q 以 pC 计、m 以质量单位计，QM = Q_UNIT/M_UNIT 才是真的 C/kg
  QM = Q_UNIT / M_UNIT;
}

/* ── 分辨率：一格多少米 ────────────────────────────────────────────
   这是整台 lab 唯一的空间分辨率，**不随窗口大小变**。

   以前是「按 0.006 米算格子数，再把格子数夹在 170..260 之间」，
   等于窗口越大格子越粗、窗口越小格子越细 —— 同一张桌子换个显示器，
   离散误差就不一样，检验里 3 项（高斯源环流、场线追踪、放置电荷磁场）
   就是被这个坑掉的：小窗口 25 项全绿，大窗口红 3 项。

   现在反过来：先钉死 cellM，再算要铺多少格。
     · 视口变大 → 多铺格子，域跟着变宽，格子尺寸不变
     · 视口很小 → 多铺到 170 格，域比视口大一圈，格子尺寸还是不变
     · 上界 420/340 只防超大窗口把帧率吃光（三米宽的视口才碰得到）
   域宽由格子数决定：fullW = GX · cellM，所以 grid.cw 恒等于 cellM/MM。 */
var CELL_M = 0.0045;         // 一格 4.5 mm（6 mm 时「放置电荷磁场」那项差 1.7%，4.5 mm 收进 1% 以内）
var GRID_LOCK = null;        // 检验专用：{gx, gy, cellM} 临时钉死网格，跑完还原

function layoutGrid() {
  // 计算域比视口大一圈：物体滑出屏幕后仍然参与求解，粒子也不会一过边就被删。
  var MG = 0.14;
  var viewW = W / cam.zoom, viewH = H / cam.zoom;

  var gx, gy, cm;
  if (GRID_LOCK) {
    gx = GRID_LOCK.gx; gy = GRID_LOCK.gy; cm = GRID_LOCK.cellM;
  } else {
    // 缩放仍然换分辨率（放大就看得更细，这是原来的手感），但**窗口大小不再影响它**
    cm = CELL_M / cam.zoom;
    var needW = viewW * (1 + 2 * MG) * MM;             // 想盖住视口需要多宽（米）
    gx = Math.round(needW / cm);
    if (gx < 170) gx = 170;                            // 下限：能表示多细的缝
    if (gx > 420) {                                    // 超大视口：宁可稍粗，也要盖住视口
      gx = 420;
      cm = needW / gx;
    }
    gy = Math.round(gx * viewH / viewW);
    if (gy < 110) { gy = 110; if (gy * cm < viewH * (1 + 2 * MG) * MM) cm = viewH * (1 + 2 * MG) * MM / gy; }
    if (gy > 340) gy = 340;
  }

  var fullW = gx * cm / MM;        // 域宽（世界 mm）—— 由格子数定，不再反过来
  var fullH = gy * cm / MM;
  GX = gx; GY = gy; GN = GX * GY;
  cellM = cm;

  grid.cw = fullW / GX;
  grid.ch = fullH / GY;
  // 格线钉在世界坐标上（对齐到 cw 的整数倍），不跟着相机连续滑动。
  // 否则平移时每格的世界位置一直在漂，吸附到格子上的墙就会一格一格地跳。
  grid.x0 = Math.floor((cam.x - fullW / 2) / grid.cw) * grid.cw;
  grid.y0 = Math.floor((cam.y - fullH / 2) / grid.ch) * grid.ch;

  phi = new Float32Array(GN);
  phiOld = new Float32Array(GN);
  eps = new Float32Array(GN);
  kind = new Uint8Array(GN);
  body = new Int16Array(GN);
  rho = new Float32Array(GN);
  // 离屏画布交给 renderField 按「可视区」管理，这里只作废，避免步长和容量对不上
  offCw = 0; offCh = 0;
  img = null; pix = null;

  updateUnitScale();
  rebuildWalls();
  hardReset();
}

/* 电流的人话格式：1.5 A / 32 mA / 0.4 µA */
function fmtCurrent(I) {
  var a = Math.abs(I);
  if (a >= 1) return I.toFixed(2) + ' A';
  if (a >= 1e-3) return (I * 1e3).toFixed(2) + ' mA';
  if (a >= 1e-6) return (I * 1e6).toFixed(2) + ' µA';
  return I.toExponential(2) + ' A';
}

function worldToGridX(wx) { return (wx - grid.x0) / grid.cw; }

function worldToGridY(wy) { return (wy - grid.y0) / grid.ch; }

function gridToWorldX(gx) { return grid.x0 + (gx + 0.5) * grid.cw; }

function gridToWorldY(gy) { return grid.y0 + (gy + 0.5) * grid.ch; }

function screenToWorld(sx, sy) {
  return {
    x: cam.x + (sx - VW / 2) / cam.zoom,
    y: cam.y + (sy - VH / 2) / cam.zoom
  };
}
