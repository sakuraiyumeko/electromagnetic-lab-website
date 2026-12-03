"use strict";
/* ═══════════ 粒子：Boris 推进、发射、轨迹 ═══════════ */

// 质量与寿命在出生时定死：试验电荷用面板上的值，电子束用自己那套。
// 之前两者共用一个全局值，电子束一发射就被面板参数带跑。
function spawnParticle(x, y, vx, vy, q, mass, life) {
  if (particles.length > 900) particles.shift();
  particles.push({
    x: x, y: y, vx: vx, vy: vy, q: q,
    m: mass || CFG.pMass,
    life: life || CFG.pLife,
    beam: mass !== undefined,   // 电子束发出的，不受面板滑块影响
    age: 0, trail: []
  });
}

/* 磁场缓存的刷新阈值（世界单位 mm）。
   两次刷新之间粒子最多走 BSTEP，离导线 d 处场的相对变化约 BSTEP/d，
   取 0.5 mm 时 d > 5 mm 的误差 < 10%。取 2 mm 时掠近导线会明显跑偏。
   注意：这个缓存的精度验证做过两次、结果互相矛盾（53 mm vs 0.00 mm 偏差），
   尚未可靠确认，所以阈值取保守值。 */
var BSTEP = 0.5;
var SPEED_CAP = 15;     // 速度上限（m/s）。圆轨道约 4.2，留 3.5 倍余量

function stepParticles(dt) {
  for (var i = particles.length - 1; i >= 0; i--) {
    var p = particles[i];
    var f = fieldAtWorld(p.x, p.y);
    // 感应电场是非保守场，不属于 −∇φ，必须单独加一路
    var ei = psiHot > 0 ? eindAtWorld(p.x, p.y) : null;
    /* 磁场缓存：bzAtWorld 要对所有线段求和，是粒子推进的主要开销
       （实测 60 粒子 × 4 圈 = 11 ms/帧，绘制只要 0.4 ms）。
       B 在空间上是光滑的，粒子每步只走不到 1 mm，没必要每步重算。
       移动超过 BSTEP 才刷新：慢粒子省下大量求和，快粒子自动退化成每步重算。 */
    var B;
    if (p.bx === undefined || Math.abs(p.x - p.bx) + Math.abs(p.y - p.by) > BSTEP) {
      B = bzAtWorld(p.x, p.y);
      p.bx = p.x; p.by = p.y; p.bVal = B;
    } else {
      B = p.bVal;
    }
    /* 这里用的是 bzAtWorld（导线 + 背景 B），不含运动电荷和位移电流：
       电荷间磁力 vs 库仑力 ≈ v·B/E ~ 1e-7，算进来没有物理意义，
       却会把每步 O(N) 变成 O(N²)。显示和读数走 bzTotalAtWorld。 */
    // E 单位 V/m；世界坐标是 mm
    // 除以质量：重粒子在同样场里加速慢、回旋半径大，质量滑块才有物理意义
    var inv = QM * p.q * VM_PER_E / (p.m || 1);
    var exT = f.ex + (ei ? KEIND * ei.ex : 0);
    var eyT = f.ey + (ei ? KEIND * ei.ey : 0);
    var ax = inv * exT;
    var ay = inv * eyT;

    // Boris 推进：E 走半步 → B 做精确旋转 → E 再走半步
    // 前向欧拉在磁场里会让回旋半径单调变大，Boris 保体积、不增能量
    var qm = QM * p.q / (p.m || 1);
    p.vx += ax * dt * 0.5;
    p.vy += ay * dt * 0.5;
    if (B !== 0) {
      var th = qm * B * dt * 0.5;
      var vx0 = p.vx, vy0 = p.vy;
      var vxp = vx0 + vy0 * th;
      var vyp = vy0 - vx0 * th;
      var sc = 2 * th / (1 + th * th);
      p.vx = vx0 + vyp * sc;
      p.vy = vy0 - vxp * sc;
      p.vx += ax * dt * 0.5;
      p.vy += ay * dt * 0.5;
    } else {
      p.vx += ax * dt * 0.5;
      p.vy += ay * dt * 0.5;
    }

    // 限速只为防数值爆炸，不能低于正常轨道速度。
    // 原来钳在 3，而绕一个电荷需要 130 上下，等于所有粒子都被钉在原地然后掉落。
    var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (sp > SPEED_CAP) { p.vx *= SPEED_CAP / sp; p.vy *= SPEED_CAP / sp; }

    p.x += p.vx * dt / MM;
    p.y += p.vy * dt / MM;

    p.age += dt;
    if (p.age > p.life) { particles.splice(i, 1); continue; }
    // 拖尾上限用「点数」表示，实际数组是 x,y 成对，所以乘 2
    if (p.trail.length > CFG.trailLen * 2) p.trail.splice(0, 2);
    p.trail.push(p.x, p.y);

    if (p.x < grid.x0 - 400 || p.x > grid.x0 + GX * grid.cw + 400 ||
        p.y < grid.y0 - 400 || p.y > grid.y0 + GY * grid.ch + 400) {
      particles.splice(i, 1);
    }
  }
}
