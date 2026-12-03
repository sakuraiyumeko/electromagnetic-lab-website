"use strict";
/* ═══════════ 撤销 / 重做 ═══════════ */
// 整场快照，而不是逐操作写「逆操作」：
// 新增物件类型时不用改这里，也就不会漏掉某一种操作的还原逻辑。
// 快照内容：电荷、墙、发射器、导线（剔除派生的 segs）、CFG、相机。
// 不包含粒子——它们是瞬态的，撤销不该让死掉的粒子复活。

/* ═══════════════ 撤销 / 重做 ═══════════════ */
// 状态很小（几个物件 + 一组参数），直接整场快照最省心：
// 不用为每种操作写「逆操作」，也就不会出现逆向逻辑写漏的问题。
var hist = [], histIdx = -1, HIST_MAX = 80;

function snapNow() {
  return JSON.stringify({
    c: charges, w: walls, e: emitters, p: probes,
    /* 导线要存**全部**字段。早先只挑了 kind/x/y/r/len/ang/pts/I，
       于是 closed（闭合回路）、R（电阻）、turns（匝数）、power、ac
       全都在撤销后丢失 —— 撤销一次变压器，副线圈就不再是闭合回路了，
       看起来像「撤销把东西弄坏了」。
       segs 是派生缓存（几何一变就重建），_ 开头的是内部缓存，都不存。 */
    wr: wires.map(function (t) {
      var o = {};
      for (var k in t) {
        if (k === 'segs' || k.charAt(0) === '_') continue;
        o[k] = t[k];
      }
      return o;
    }),
    cfg: CFG,
    cam: { x: cam.x, y: cam.y, zoom: cam.zoom }
  });
}

var TOGGLES = [['btnGrid', 'grid'], ['btnEqui', 'equi'], ['btnArrow', 'arrow'],
               ['btnLines', 'lines'], ['btnSigma', 'sigma'],
               ['btnBmag', 'bmag']];

function applySnap(str) {
  var o = JSON.parse(str);
  charges.length = 0; Array.prototype.push.apply(charges, o.c);
  probes.length = 0; Array.prototype.push.apply(probes, o.p || []);
  walls.length = 0; Array.prototype.push.apply(walls, o.w);
  emitters.length = 0; Array.prototype.push.apply(emitters, o.e);
  wires.length = 0; Array.prototype.push.apply(wires, o.wr);
  if (typeof psiKick === 'function') psiKick();   // undo 是瞬变，别算成感应
  dragWire = null; dragWall = null; dragObj = null;
  if (typeof polyDraft !== 'undefined') polyDraft = null;
  /* 撤销不应该改变「在跑还是在暂停」。快照是在各种时刻拍的，
     比如编程框保存时 CFG.paused 正好是 true（打开面板会暂停），
     直接照搬会让 Ctrl+Z 之后整个 lab 冻住。 */
  var wasPaused = CFG.paused;
  CFG = o.cfg;
  CFG.paused = wasPaused;
  cam.x = o.cam.x; cam.y = o.cam.y; cam.zoom = o.cam.zoom;
  rebuildWalls();
  layoutGrid();
  hardReset();
  syncInputs();
  if (typeof presetListEl !== 'undefined') presetListEl.classList.remove('on');
  for (var i = 0; i < TOGGLES.length; i++) {
    var b = document.getElementById(TOGGLES[i][0]);
    if (b) b.classList.toggle('on', !!CFG.show[TOGGLES[i][1]]);
  }
}

/* 场景版本号。i18n.js 那条「每 500ms 轮询地址栏」的路用它做脏检查 ——
   原来是每次都 get() + JSON.stringify 一遍，哪怕场景一个字都没改。
   Performance 里这一项占 1.5%，全是白算的。 */
var _stateVer = 0;
function stateVersion() { return _stateVer; }
function stateDirty() { _stateVer++; }

var _lastShapeSig = null;
function commit() {
  stateDirty();
  /* 只在「物件增删」时重来可视化标度，不能每次 commit 都清。
     拖动结束也会走 commit —— 那时候清掉参考值，画面亮度会当场跳一下，
     用户看到的就是「松手前后的渲染不一样」。数量没变就保留标度。 */
  var sig = charges.length + '|' + walls.length + '|' + wires.length + '|' +
            emitters.length + '|' + probes.length + '|' + particles.length;
  if (sig !== _lastShapeSig) { clearScales(); _lastShapeSig = sig; }
  var s = snapNow();
  if (histIdx >= 0 && hist[histIdx] === s) return;   // 没变化就不占位置
  hist.length = histIdx + 1;                          // 新操作会丢弃「重做」分支
  hist.push(s);
  if (hist.length > HIST_MAX) hist.shift();
  histIdx = hist.length - 1;
}

function undo() {
  if (histIdx <= 0) return false;
  histIdx--; applySnap(hist[histIdx]);
  return true;
}

function redo() {
  if (histIdx >= hist.length - 1) return false;
  histIdx++; applySnap(hist[histIdx]);
  return true;
}

