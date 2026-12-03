"use strict";
/* ═══════════ 全局状态：单位常量、DOM 句柄、相机/网格、物件数组、CFG ═══════════
   从 main.js 拆出来的。这里只有 var 声明和字面量，没有可执行的副作用
   （唯一一句 document.getElementById 需要 DOM 已就绪，脚本在 body 末尾）。
   加载顺序放在 core.js 之后 —— 其余模块只在这里读，不在这里写。 */

/* ═══════════════════════════════════════════════════════════
   单位约定
   ─────────────────────────────────────────────────────────
   1 世界单位 = 1 mm          电荷单位 q0 = 1 pC
   电势 φ 以伏特显示，场强 E 以 V/m 显示
   试验电荷比荷 q/m = 1 C/kg（界面上写明，它决定看到的速度）
   ═══════════════════════════════════════════════════════════ */

var EPS0 = 8.8541878128e-12;   // 真空介电常数
var L0 = 1e-9;                 // 线电荷密度单位 1 nC/m
var K2 = L0 / (2 * Math.PI * EPS0);   // ≈ 17.98 V
var MM = 1e-3;                 // 1 世界单位 → 米
var QM = 1;                    // 试验电荷比荷 C/kg

/* 说明：这是二维截面。电荷是垂直于屏幕的无限长线电荷，
   电势按 φ = -(λ/2πε₀)·ln r 衰减。二维 Laplace 的 Green 函数是 ln r，
   所以网格解、边界条件、解析解三者才自洽。 */

/* ── 画布 / 相机 ── */
var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var W = 1, H = 1, DPR = 1;
var VW = 1, VH = 1;        // 可视区尺寸（扣掉右侧面板），居中换算都用它
var enclosed = null;
var cam = { x: 0, y: 0, zoom: 1 };   // 屏幕中心对应的世界坐标（mm）

/* ── 求解网格 ── */
var GX = 160, GY = 120, GN = 0;
var phi, phiOld, eps, kind, body, rho;
var grid = { x0: 0, y0: 0, cw: 1, ch: 1 };

/* 位移电流的状态：背景电场 E = E0·(cos θ, sin θ) 的时间导数。
   每帧由 updateDispB(dt) 从 CFG.E0 / CFG.Edir 的帧间变化算出来。
   cx/cy 是 Bz=0 的基准点（取计算域中心），px/py 是上一帧的 E 分量。 */
var dispB = { ex: 0, ey: 0, live: false, cx: 0, cy: 0, px: null, py: null };

/* 编程框用的仿真时间与帧号：t 是秒，暂停时不走。 */
var simT = 0, frameCount = 0;   // 世界单位
var cellM = 0.006;                            // 一格多少米（用于显示换算）

var KIND_VAC = 0, KIND_COND = 1, KIND_DIEL = 2, KIND_EDGE = 3;

/* ── 场景 ── */
var selection = [];   // 当前选中的元素 [{type,i,o}]，见 ui.js 的 selSetOne / selHas
var boxSel = null;    // 框选矩形 {x0,y0,x1,y1}（世界坐标），null 表示没在框选

var charges = [];     // {x,y,q}      q 单位 pC
/* 探针：纯读数的物件，不参与任何计算。
   { x, y, on, f: { phi, E, Ex, Ey, Bz, Eind } } —— f 是「显示哪几项」的开关。 */
var probes = [];
var particles = [];   // {x,y,vx,vy,q,trail}
var emitters = [];    // {x,y,dx,dy,q,rate,acc,speed}
var walls = [];
var wires = [];       // 载流导线 {x,y,len,ang,I}：躺在平面内，磁场垂直于平面

/* ── 参数 ── */
var CFG = {
  tool: 'select',
  qMag: 1,            // pC
  beamSpeed: 0.6,
  pMass: 1,           // 粒子质量（越大越钝，回旋半径越大）
  pLife: 9,           // 粒子寿命（秒）
  pQ: 1,              // 试验电荷的电荷量（pC，可正可负）
  trailLen: 80,       // 拖尾点数（0 = 不留拖尾）
  E0: 0,              // V/m
  Edir: 0,            // 度
  B0: 0,              // T
  Bsign: 1,           // +1 指向屏内, -1 指向屏外
  wallEps: 4,
  timeScale: 0.35,
  paused: false,
  show: { grid: true, equi: false, arrow: false, lines: false, sigma: false, bmag: false, eind: false, cdot: false, glow: false }
};

var V_PER_PHI = 1;    // φ_grid → V
var VM_PER_E = 1;     // E_grid → V/m

/* ═══════════════ 相机与网格 ═══════════════ */




/* ═══════════════ 墙 → 网格 ═══════════════ */



/* ═══════════════ 边界条件（远处的场） ═══════════════ */

/* ═══════════════ 求解：∇·(ε∇φ) = -ρ ═══════════════ */
var OMEGA = 1.86;

/* 解析场：三维点电荷 φ = Σ q/r（r 以格为单位）
   网格解只负责「被墙掰弯」的修正量 —— 边界和初值都用解析解，
   所以无墙时结果就是精确的库仑场，有墙时自动满足 Laplace 方程。 */




var pendingSweeps = 0;


// 被导体完全包住的腔体里，如果没有自由电荷，高斯定律要求内部无场、整体等势。
// 这类解虽然也能靠迭代收敛出来，但格子尺度上会留下零点几个百分点残差，
// 而辉光按 pow(0.62) 拉伸，残差会被放大成肉眼可见的「漏场」。直接按结论置位。


/* ═══════════════ 场采样 ═══════════════ */


/* ═══════════════ 粒子 ═══════════════ */


/* ═══════════════ 渲染 ═══════════════ */
var SS = 2;                       // 渲染超采样倍数
var off = document.createElement('canvas');
var octx = off.getContext('2d');
var img = null, pix = null;
var offCw = 0, offCh = 0;      // 离屏画布容量（按可视区，不按计算域）

var ACCENT = [111, 123, 255];








/* ═══════════════ 电场线：沿 E 方向积分出流线 ═══════════════ */
// fieldLines 在 render.js 里声明
var flPath = null, flKey = '';   // 屏幕坐标路径缓存




