"use strict";
/* ═══════════ 参数-时间图表（可拖拽悬浮窗） ═══════════

   右键任意元素 →「图表…」，把它的某个参数随仿真时间的变化画出来。
   参考 pidlab 的波形面板：环形缓冲 + 滚动时窗 + 自动量程。

   为什么单独一个文件：emlab 的单文件已经够长了，图表是一块独立的
   可视化和交互（拖拽、关闭、多曲线），塞进 ui.js 会把它撑爆。 */

var CHART_WIN = 8;          // 时窗（秒）
var CHART_CAP = 1200;       // 环形缓冲容量（8 秒 × 60fps × 2.5 倍余量）
var chartEl = null;         // 悬浮窗
var chartCv = null, chartCtx = null;
var chartTarget = null, chartType = null, chartSeries = [], chartPicked = {}, chartXKey = 'time';

/* 每种元素能画哪些参数。key 是内部名，取值函数从对象上直接读。 */
var CHART_VARS = {
  wire: [
    ['I', function (o) { return o.I || 0; }],
    ['x', function (o) { return o.x; }],
    ['y', function (o) { return o.y; }],
    ['r', function (o) { return o.r === undefined ? 0 : o.r; }],
    ['len', function (o) { return o.len === undefined ? 0 : o.len; }],
    ['ang', function (o) { return o.ang === undefined ? 0 : o.ang; }],
    ['turns', function (o) { return o.turns === undefined ? 1 : o.turns; }],
    ['R', function (o) { return o.R === undefined ? 0 : o.R; }]
  ],
  charge: [
    ['q', function (o) { return o.q; }],
    ['x', function (o) { return o.x; }],
    ['y', function (o) { return o.y; }],
    ['vx', function (o) { return o.vx || 0; }],
    ['vy', function (o) { return o.vy || 0; }],
    ['speed', function (o) { return Math.sqrt((o.vx || 0) * (o.vx || 0) + (o.vy || 0) * (o.vy || 0)); }]
  ],
  wall: [
    ['x', function (o) { return o.x; }],
    ['y', function (o) { return o.y; }],
    ['w', function (o) { return o.w; }],
    ['h', function (o) { return o.h; }],
    ['eps', function (o) { return o.eps; }]
  ],
  emitter: [
    ['rate', function (o) { return o.rate; }],
    ['speed', function (o) { return o.speed; }],
    ['q', function (o) { return o.q; }],
    ['mass', function (o) { return o.mass; }],
    ['life', function (o) { return o.life; }]
  ],
  probe: [
    ['phi', function (o) { return probeRead(o).phi; }],
    ['E', function (o) { return probeRead(o).E; }],
    ['Ex', function (o) { return probeRead(o).Ex; }],
    ['Ey', function (o) { return probeRead(o).Ey; }],
    ['Bz', function (o) { return probeRead(o).Bz; }],
    ['Eind', function (o) { return probeRead(o).Eind; }]
  ]
};

/* x 轴可选。选 time 就是普通时间序列；选别的参数就把两条曲线画成
   相图（I–R、q–x 之类），看轨迹和滞回时有用。
   相图没有时间信息，曲线按采样顺序连。 */
function chartAxisList() {
  return chartVarList().concat([['time', null]]);
}

function chartVarList() { return CHART_VARS[chartType] || []; }

/* 打开/切换目标。同一个元素再点一次就是关掉。 */
function openChart(type, o) {
  if (chartTarget === o && chartEl && chartEl.classList.contains('on')) { closeChart(); return; }
  chartTarget = o;
  chartType = type;
  chartSeries = [];
  chartPicked = {};
  chartXKey = 'time';
  var list = chartVarList();
  if (!list.length) return;
  chartPicked[list[0][0]] = true;      // 默认先画第一条

  ensureChartDom();
  renderChartPicker();
  renderChartAxis();
  document.getElementById('chartTitle').textContent =
    WebfunI18n.t('chart.title') + ' · ' + WebfunI18n.t('prog.el.' + (type === 'charge' ? 'charge' : type));
  chartEl.classList.add('on');
}

function closeChart() {
  if (chartEl) chartEl.classList.remove('on');
  chartTarget = null;
  chartSeries = [];
}

function chartIsOpen() { return !!chartEl && chartEl.classList.contains('on'); }

/* 建 DOM 一次，之后只更新内容。 */
function ensureChartDom() {
  if (chartEl) return;
  chartEl = document.createElement('div');
  chartEl.id = 'chartWin';
  chartEl.innerHTML =
    '<div id="chartHead">' +
      '<b id="chartTitle"></b>' +
      '<span class="chartHeadBtns">' +
        '<button id="chartClear" class="xbtn" title="clear">⌫</button>' +
        '<button id="chartClose" class="xbtn">×</button>' +
      '</span>' +
    '</div>' +
    '<div id="chartPick"></div>' +
      '<div id="chartAxis"></div>' +
    '<canvas id="chartCv"></canvas>';
  document.body.appendChild(chartEl);

  chartCv = document.getElementById('chartCv');
  chartCtx = chartCv.getContext('2d');
  document.getElementById('chartClose').addEventListener('click', closeChart);
  document.getElementById('chartClear').addEventListener('click', function () { chartSeries = []; });

  /* 拖拽：抓手是整个标题栏，拖动时不选中文字 */
  var head = document.getElementById('chartHead');
  var drag = null;
  head.addEventListener('pointerdown', function (e) {
    if (e.target.tagName === 'BUTTON') return;
    var r = chartEl.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    head.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  head.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var x = e.clientX - drag.dx, y = e.clientY - drag.dy;
    x = Math.max(4, Math.min(window.innerWidth - chartEl.offsetWidth - 4, x));
    y = Math.max(4, Math.min(window.innerHeight - 40, y));
    chartEl.style.left = x + 'px';
    chartEl.style.top = y + 'px';
  });
  head.addEventListener('pointerup', function () { drag = null; });
  head.addEventListener('pointercancel', function () { drag = null; });

  /* 默认位置：右上角偏下，别盖住顶栏和右侧面板 */
  chartEl.style.left = Math.max(10, window.innerWidth - 380) + 'px';
  chartEl.style.top = '90px';
}

/* 参数选择：一排小按钮，可多选。 */
function renderChartPicker() {
  var box = document.getElementById('chartPick');
  if (!box) return;
  box.innerHTML = '';
  var list = chartVarList();
  for (var i = 0; i < list.length; i++) {
    (function (key) {
      var b = document.createElement('button');
      b.textContent = key;
      b.className = chartPicked[key] ? 'on' : '';
      b.addEventListener('click', function () {
        chartPicked[key] = !chartPicked[key];
        b.className = chartPicked[key] ? 'on' : '';
        chartSeries = [];        // 换了曲线就重来，免得量程跳
      });
      box.appendChild(b);
    })(list[i][0]);
  }

/* x 轴选择：单选，和参数按钮分开一行。 */
function renderChartAxis() {
  var box = document.getElementById('chartAxis');
  if (!box) return;
  box.innerHTML = '';
  var lab = document.createElement('span');
  lab.className = 'axlab';
  lab.textContent = WebfunI18n.t('chart.xaxis');
  box.appendChild(lab);
  var list = chartAxisList();
  for (var i = 0; i < list.length; i++) {
    (function (key) {
      var b = document.createElement('button');
      b.textContent = key;
      b.className = chartXKey === key ? 'on' : '';
      b.addEventListener('click', function () {
        chartXKey = key;
        chartSeries = [];
        renderChartAxis();
      });
      box.appendChild(b);
    })(list[i][0]);
  }
}
}

/* 每帧调用（main.js 的 loop 里）。目标被删了就自动关掉。 */
function chartTick(dt) {
  if (!chartIsOpen() || !chartTarget) return;
  var arr = chartType === 'wire' ? wires
          : chartType === 'charge' ? charges
          : chartType === 'wall' ? walls
          : chartType === 'emitter' ? emitters
          : chartType === 'probe' ? probes : null;
  if (!arr || arr.indexOf(chartTarget) < 0) { closeChart(); return; }

  var list = chartVarList(), v = {};
  var any = false;
  for (var i = 0; i < list.length; i++) {
    if (!chartPicked[list[i][0]]) continue;
    v[list[i][0]] = list[i][1](chartTarget);
    any = true;
  }
  if (!any) return;

  var xv2 = simT;
  if (chartXKey !== 'time') {
    var xf = null;
    for (var xi = 0; xi < list.length; xi++) if (list[xi][0] === chartXKey) { xf = list[xi][1]; break; }
    if (xf) xv2 = xf(chartTarget);
  }
  chartSeries.push({ t: simT, x: xv2, v: v });
  if (chartSeries.length > CHART_CAP) chartSeries.shift();
  drawChart();
}

/* 滚动时窗 + 自动量程。量程取窗内的 min/max 并留 12% 余量，
   上下都贴着数据走 —— 参数动一点点也看得见。 */
function drawChart() {
  if (!chartCtx) return;
  var dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  var w = 324, h = 170;
  if (chartCv.width !== Math.round(w * dpr)) {
    chartCv.width = Math.round(w * dpr);
    chartCv.height = Math.round(h * dpr);
    chartCv.style.width = w + 'px';
    chartCv.style.height = h + 'px';
  }
  var c = chartCtx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#05070a';
  c.fillRect(0, 0, w, h);

  var L = 48, R = w - 10, T = 10, B = h - 22;
  var t1 = simT, t0 = t1 - CHART_WIN;

  /* 量程：把所有被选中的曲线合起来算 */
  var lo = Infinity, hi = -Infinity, keys = [], k;
  for (k in chartPicked) if (chartPicked[k]) keys.push(k);
  for (var i = 0; i < chartSeries.length; i++) {
    var s = chartSeries[i];
    if (s.t < t0) continue;
    for (var j = 0; j < keys.length; j++) {
      var val = s.v[keys[j]];
      if (val === undefined || !isFinite(val)) continue;
      if (val < lo) lo = val;
      if (val > hi) hi = val;
    }
  }
  if (!isFinite(lo)) { lo = 0; hi = 1; }
  if (hi - lo < 1e-12) { var mid = (lo + hi) / 2; lo = mid - 1; hi = mid + 1; }
  var pad = (hi - lo) * 0.12;
  lo -= pad; hi += pad;

  var useTime = (chartXKey === 'time');
  var xmin = Infinity, xmax = -Infinity;
  if (!useTime) {
    for (var qi = 0; qi < chartSeries.length; qi++) {
      var qx = chartSeries[qi].x;
      if (!isFinite(qx)) continue;
      if (qx < xmin) xmin = qx;
      if (qx > xmax) xmax = qx;
    }
    if (!isFinite(xmin)) { xmin = 0; xmax = 1; }
    if (xmax - xmin < 1e-12) { xmin -= 1; xmax += 1; }
  }
  var xv = useTime
    ? function (tv) { return L + ((tv - t0) / CHART_WIN) * (R - L); }
    : function (tv) { return L + ((tv - xmin) / (xmax - xmin)) * (R - L); };
  var yv = function (v) { return T + (1 - (v - lo) / (hi - lo)) * (B - T); };

  /* 网格 + 纵轴刻度 */
  c.font = '10px ui-monospace, monospace';
  c.textBaseline = 'middle';
  c.strokeStyle = '#101a22';
  c.lineWidth = 1;
  for (var g = 0; g <= 4; g++) {
    var yy = T + (g / 4) * (B - T);
    c.beginPath(); c.moveTo(L, yy + 0.5); c.lineTo(R, yy + 0.5); c.stroke();
    c.fillStyle = '#3c4d5b'; c.textAlign = 'right';
    c.fillText(chartFmt(hi - (g / 4) * (hi - lo)), L - 6, yy);
  }
  /* 横轴：秒 */
  c.fillStyle = '#2f3f4c'; c.textAlign = 'center';
  for (var q = 0; q <= 4; q++) {
    var tx = L + (q / 4) * (R - L);
    c.strokeStyle = '#0d151c';
    c.beginPath(); c.moveTo(tx + 0.5, T); c.lineTo(tx + 0.5, B); c.stroke();
    var xlab = useTime
      ? (q === 4 ? 'now' : '-' + (CHART_WIN - q * CHART_WIN / 4).toFixed(0) + 's')
      : chartFmt(xmin + (q / 4) * (xmax - xmin));
    c.fillText(xlab, tx, B + 11);
  }

  /* 曲线 */
  var COLORS = ['#56d26f', '#ffb454', '#4ea8ff', '#ff5cc8', '#6ee7c0'];
  for (var ki = 0; ki < keys.length; ki++) {
    c.strokeStyle = COLORS[ki % COLORS.length];
    c.lineWidth = 1.6;
    c.beginPath();
    var on = false;
    for (var si = 0; si < chartSeries.length; si++) {
      var pt = chartSeries[si];
      if (useTime && pt.t < t0) continue;
      var pxx = useTime ? pt.t : pt.x;
      var val2 = pt.v[keys[ki]];
      if (val2 === undefined || !isFinite(val2)) continue;
      var px = xv(pxx), py = yv(val2);
      if (on) c.lineTo(px, py); else { c.moveTo(px, py); on = true; }
    }
    c.stroke();
  }

  /* 图例 */
  c.textAlign = 'left'; c.font = '10px ui-monospace, monospace';
  for (var li = 0; li < keys.length; li++) {
    c.fillStyle = COLORS[li % COLORS.length];
    c.fillText(keys[li], L + 4 + li * 54, T + 9);
  }
}

/* 纵轴刻度用紧凑写法，跨度大时走科学计数 */
function chartFmt(v) {
  var a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 10000 || a < 0.01) return v.toExponential(1);
  if (a >= 10) return v.toFixed(0);
  if (a >= 1) return v.toFixed(1);
  return v.toFixed(3);
}
