"use strict";
/* ═══════════ 预设场景 ═══════════ */
// 每个预设只做一件事：清场、摆物件、设初始参数。
// 真正让它们动起来的是 rebuildWalls()/hardReset()/layoutGrid()，
// 那一串由按钮的点击处理统一调用（见 ui.js 的 preset 绑定）。
// 说明文字与预设分开维护，方便改文案不动物理。

var PRESETS = {
  dipole: function () {
    clearScene();
    charges.push({ x: -110, y: 0, q: 2.4 });
    charges.push({ x: 110, y: 0, q: -2.4 });
    CFG.E0 = 0; CFG.B0 = 0; CFG.Edir = 0;
    CFG.show.equi = false;            // 偶极子看场线，别看等势线
  },
  cage: function () {
    clearScene();
    walls.push({ x: -96, y: -96, w: 30, h: 192, cond: true, eps: 1, grounded: true });
    walls.push({ x: 66, y: -96, w: 30, h: 192, cond: true, eps: 1, grounded: true });
    walls.push({ x: -96, y: -96, w: 192, h: 30, cond: true, eps: 1, grounded: true });
    walls.push({ x: -96, y: 66, w: 192, h: 30, cond: true, eps: 1, grounded: true });
    CFG.E0 = 7000; CFG.Edir = 0; CFG.B0 = 0;
  },
  focus: function () {
    clearScene();
    // 回旋半径 r = v/((q/m)B)。用 1 T（强永磁体的真实量级），
    // 粒子取 mass=0.01（q/m = 100 C/kg，纳米级带电尘埃），r 仍约 9 mm。
    // 旧的 B0=90 在 SI 下是 90 特斯拉，不可能。
    emitters.push({ x: -150, y: 0, dx: 1, dy: 0, q: -1, rate: 30, acc: 0, speed: 0.9, mass: 0.01, life: 20 });
    CFG.B0 = 1; CFG.Bsign = 1; CFG.E0 = 0;
  },
  uniform: function () {
    clearScene();
    // 中间放一块介质板：场线在界面折射，一眼看出 εr 在起作用
    walls.push({ x: -30, y: -110, w: 60, h: 220, cond: false, eps: 8 });
    CFG.E0 = 7000; CFG.Edir = 0; CFG.B0 = 0;
    CFG.show.equi = true;
  },

  // 一个点电荷 + 接地金属板：板上的感应电荷完全由镜像电荷解释
  mirror: function () {
    clearScene();
    charges.push({ x: -70, y: -30, q: 3 });
    walls.push({ x: 40, y: -170, w: 26, h: 340, cond: true, eps: 1, grounded: true });
    CFG.E0 = 0; CFG.B0 = 0;
    CFG.show.equi = true;
  },

  // 尖端效应：均匀场里一根细长导体，电荷全挤到末端
  tip: function () {
    clearScene();
    walls.push({ x: -10, y: -150, w: 20, h: 130, cond: true, eps: 1 });
    walls.push({ x: -3, y: -30, w: 6, h: 160, cond: true, eps: 1 });
    CFG.E0 = 7000; CFG.Edir = 90; CFG.B0 = 0;
    CFG.show.equi = false;
  },

  // 速度选择器：E 与 B 正交，只有 v = E/B 的粒子受力为零、直线穿过
  selector: function () {
    clearScene();
    // 选择速度 v = E/B。要点有三：
    //   1) E 与 B 垂直，且两者产生的力方向相反（Bsign 反号）
    //   2) E/B 必须落在发射速度附近，否则一支都过不去
    //   3) B 不能太大，否则未选中的粒子回旋半径小得看不见
    // 取 E=9 V/m、B=10 → v* = 0.9 m/s，正好是中间那束
    // 实测（q=-1、v 沿 +x）：Edir=90 的电场力指向 -y，Bsign=+1 的磁场力指向 +y，
    // 两者在 v = E/B = 0.9 m/s 处精确抵消；小于它电场赢、大于它磁场赢。
    // v* = E/B。B 从 10 T 降到 1 T 后，速度同比放大 10 倍仍是同一束被选中。
    CFG.E0 = 9; CFG.Edir = 90; CFG.B0 = 1; CFG.Bsign = 1;
    emitters.push({ x: -230, y: -60, dx: 1, dy: 0, q: -1, rate: 8, acc: 0, speed: 5.5, mass: 0.01, life: 30 });
    emitters.push({ x: -230, y: 0, dx: 1, dy: 0, q: -1, rate: 8, acc: 0, speed: 9, mass: 0.01, life: 30 });
    emitters.push({ x: -230, y: 60, dx: 1, dy: 0, q: -1, rate: 8, acc: 0, speed: 14, mass: 0.01, life: 30 });
    CFG.show.equi = false;
  },

  // 一根无限长直导线：磁场是同心圆，方向由右手定则决定
  wire1: function () {
    clearScene();
    CFG.B0 = 0; CFG.E0 = 0;
    wires.push({ kind: 'line', x: 0, y: 0, ang: 90, I: 3 });
  },

  // 平行双导线：电流反向时中间磁场叠加、同向时相互抵消
  wire2: function () {
    clearScene();
    CFG.B0 = 0; CFG.E0 = 0;
    wires.push({ kind: 'line', x: -80, y: 0, ang: 90, I: 3 });
    wires.push({ kind: 'line', x: 80, y: 0, ang: 90, I: -3 });
  },

  // 圆形线圈：用 24 段折线逼近，每段各自贡献毕奥-萨伐尔，叠加即为线圈磁场
  coil: function () {
    clearScene();
    CFG.B0 = 0; CFG.E0 = 0;
    wires.push({ kind: 'circle', x: 0, y: 0, r: 110, I: 2.5 });
  },

  // 变压器：主线圈通交流，感应出环形电场。自由电荷被非保守场推着绕圈走，
  // 每转一圈净做功不为零——这正是感应电场和静电场最本质的区别。
  transformer: function () {
    clearScene();
    CFG.B0 = 0; CFG.E0 = 0;
    wires.push({ kind: 'circle', x: 0, y: 0, r: 80, I: 0, ac: { amp: 3, freq: 0.5 } });
    // 副线圈：闭合回路，靠感应电动势自己产生电流（SI 下 R 用欧姆，L≈0.96µH）
    wires.push({ kind: 'circle', x: 0, y: 0, r: 150, I: 0, closed: true, R: 1.0, turns: 200 });
    // 不放试验电荷：纯感应电场到处是环向的，电荷会被一路加速着螺旋甩出去
    // （这正是非保守场做功的表现），想让它绕圈得有轴向磁场束缚，那是电子感应加速器。
  },

  // 平行板电容：左板接地，右板钉在固定电位，板间是均匀场
  capacitor: function () {
    clearScene();
    // 板长要够、间距要窄：间距远小于到「接地盒子」的距离，板间才是均匀场。
    // 否则一半通量直接漏向边界，场强会一路斜着变。
    walls.push({ x: -45, y: -320, w: 22, h: 640, cond: true, eps: 1, grounded: true });
    walls.push({ x: 23, y: -320, w: 22, h: 640, cond: true, eps: 1, fixedV: 21.6 });   // 伏特
    CFG.E0 = 0; CFG.B0 = 0;
    CFG.show.equi = true;
  },
};

/* 预设的说明文字已经搬进词典：preset.cap.<预设名>（中文基准见 i18n.zh.js）。
   原来这里是一张 PRESET_CAP 表，文案搬走之后它就没有别的用途了。 */

/* 加载预设的**唯一正确入口**。
   直接调 PRESETS.x() 只会摆好物件，不会重置求解器 ——
   从「平行板电容」切到「直导线」时，428 V/m 的旧电势会原样留在 φ 网格里
   （实测确认过）。这里的顺序不能改：墙是预设体加进去的，
   所以必须先跑预设体，再 rebuildWalls，再 hardReset。 */
function applyPreset(name) {
  var fn = PRESETS[name];
  if (!fn) return false;
  fn();
  rebuildWalls();
  cam.x = 0; cam.y = 0; cam.zoom = 1;
  layoutGrid();
  hardReset();
  psiKick();
  return true;
}
