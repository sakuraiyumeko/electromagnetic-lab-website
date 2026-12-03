/*! 电磁实验室 · 中文词典（基准）。键名规则见 webfun/i18n.js 顶部注释。
    分区前缀：top.（顶栏）/ panel.（右侧面板）/ preset.（预设场景）/ ctx.（右键菜单）
             / prog.（编程框）/ unit.（读数单位）/ help.（使用说明） */
WebfunI18n.add('zh', {
  /* ── 顶栏 ── */
  'top.title': 'EMLAB · 电磁实验室',
  'top.sub': '电磁实验室',
  'top.charges': '电荷',
  'top.particles': '粒子',

  /* ── 右侧面板 ── */
  'panel.tools': '工具',
  'panel.select': '鼠标',
  'panel.selectTitle': '点选 / 拖动框选（Delete 删除选中）',
  'panel.toolPos': '正电荷',
  'panel.toolNeg': '负电荷',
  'panel.wall': '金属墙',
  'panel.dielectric': '介质块',
  'panel.beam': '电子束',
  'panel.probe': '试验电荷',
  'panel.wires': '导线',
  'panel.seg': '线段',
  'panel.segTitle': '拖两点',
  'panel.line': '直线',
  'panel.lineTitle': '点一下，无限长',
  'panel.circle': '圆',
  'panel.circleTitle': '从圆心拖出半径',
  'panel.poly': '多边形',
  'panel.polyTitle': '逐点点击，回到起点闭合',
  'panel.pcharge': '电荷',
  'panel.mass': '质量',
  'panel.life': '寿命',
  'panel.trail': '拖尾',
  'panel.probeNote': '用「试验电荷」工具拖出，松手即发射',
  'panel.efield': '背景电场 E',
  'panel.magnitude': '大小',
  'panel.direction': '方向',
  'panel.bfield': '背景磁场 B',
  'panel.into': '指向屏内 ⊗',
  'panel.out': '指向屏外 ⊙',
  'panel.wallParams': '墙参数',
  'panel.show': '显示',
  'panel.grid': '网格',
  'panel.equi': '等势线',
  'panel.arrow': '电场方向',
  'panel.lines': '电场线',
  'panel.sigma': '感应电荷',
  'panel.glow': '电场辉光',
  'panel.bmag': '磁场方向',
  'panel.eind': '感应电场',
  'panel.cdot': '电流粒子',
  'panel.probeTool': '探针',
  'panel.probeToolTitle': '点一下放一个探针；右键可选要读哪些量',
  'ctx.bg': '背景场',
  'ctx.bgE': '电场大小 E',
  'ctx.bgEdir': '电场方向',
  'ctx.bgB': '磁场 B',
  'ctx.bgProg': '编程…',
  'ctx.bgClear': '清空全部',
  'prog.title.bg': '背景场编程',
  'prog.hint.bg': '写方程控制背景场：E0 / Edir / B0 都能改。例：E0 = 200 * sin(2*pi*t)',
  'ctx.chart': '图表…',
  'chart.xaxis': 'x 轴',
  'chart.title': '参数曲线',
  'ctx.probe': '探针',
  'ctx.probeOn': '打开数值显示',
  'ctx.probeOff': '关闭数值显示',
  'ctx.probeFields': '探测哪些量',
  'field.phi': '电势 φ',
  'field.E': '合场强 |E|',
  'field.Ex': 'x 分量 Ex',
  'field.Ey': 'y 分量 Ey',
  'field.Bz': '磁感应强度 Bz',
  'field.Eind': '感应电场 |Eind|',
  'panel.reset': '重置',
  'panel.pause': '暂停',
  'panel.resume': '继续',

  /* ── 预设场景（按钮名 + 说明） ── */
  'preset.menu': '场景',
  'preset.clear': '清空场景',
  'preset.capIdle': '自己摆：左键放东西，右键改属性',
  'preset.dipole': '偶极子',
  'preset.cage': '法拉第笼',
  'preset.mirror': '镜像法',
  'preset.tip': '尖端效应',
  'preset.uniform': '均匀场',
  'preset.capacitor': '平行板电容',
  'preset.focus': '磁聚焦',
  'preset.selector': '速度选择器',
  'preset.wire1': '直导线',
  'preset.wire2': '平行双导线',
  'preset.coil': '圆形线圈',
  'preset.transformer': '变压器',
  'preset.cap.dipole': '偶极子：正负电荷的场线首尾相接，等势线是和场线正交的圆',
  'preset.cap.cage': '法拉第笼：外表面感应电荷把外场抵消掉，腔内无场',
  'preset.cap.focus': '磁聚焦：均匀磁场里电子走圆，速度决定回旋半径',
  'preset.cap.uniform': '均匀场：场线穿过介质板时在界面折射，εr 越大折得越厉害',
  'preset.cap.mirror': '镜像法：接地板上的感应电荷，等效于板后一个镜像电荷',
  'preset.cap.tip': '尖端效应：曲率大的地方电荷密度高、场强也高',
  'preset.cap.selector': '速度选择器：只有 v = E/B 的粒子受力为零、直线穿过',
  'preset.cap.capacitor': '平行板电容：板间场强均匀，边缘会外扩（边缘效应）',
  'preset.cap.wire1': '直导线：磁场是绕导线的同心圆，B ∝ I/r（右手定则）',
  'preset.cap.wire2': '平行双导线：电流反向时中间磁场叠加，同向时相互抵消',
  'preset.cap.coil': '圆形线圈：沿整圈积分，轴心处磁场最强，圈外方向相反',
  'preset.cap.transformer': '主线圈通交流，外圈 200 匝闭合回路（R=1Ω），感应电流与主线圈反相——变压器',

  /* ── 右键菜单 ── */
  'ctx.selected': '已选 {0} 个物件',
  'ctx.delete': '删除',
  'ctx.chargePos': '正电荷',
  'ctx.chargeNeg': '负电荷',
  'ctx.chargeQ': '电量 q',
  'ctx.flip': '翻转极性',
  'ctx.emitter': '电子束',
  'ctx.speed': '速度',
  'ctx.rate': '强度',
  'ctx.particleMass': '粒子质量',
  'ctx.particleLife': '粒子寿命',
  'ctx.direction': '方向',
  'ctx.charge': '电荷',
  'ctx.positive': '正',
  'ctx.negative': '负',
  'ctx.wireHead': '载流导线 · {0}',
  'ctx.powerOff': '已断电',
  'ctx.turnsSuffix': ' × {0} 匝',
  'ctx.current': '电流',
  'ctx.radius': '半径',
  'ctx.length': '长度',
  'ctx.angle': '角度',
  'ctx.infinite': '无限长',
  'ctx.yes': '是',
  'ctx.no': '否',
  'ctx.turnsN': '匝数 N',
  'ctx.turnsVal': '{0} 匝',
  'ctx.resistance': '电阻 R',
  'ctx.closeLoop': '闭合回路',
  'ctx.openLoop': '断开回路',
  'ctx.reverse': '反向',
  'ctx.powerOn': '通电',
  'ctx.powerCut': '断电',
  'ctx.wallCond': '金属墙（导体）',
  'ctx.wallDielectric': '介质块',
  'ctx.epsr': '介电常数 εr',
  'ctx.grounded': '接地',
  'ctx.toDielectric': '变介质',
  'ctx.toMetal': '变金属',
  'ctx.progEdit': '编辑程序…（{0}）',
  'ctx.progRunning': '运行中',
  'ctx.progPaused': '已暂停',
  'ctx.progNew': '编程…',

  /* ── 编程框 ── */
  'prog.title': '编程',
  'prog.title.bg': '背景场编程',
  'prog.helpTitle': '编程说明',
  'prog.close': '关闭（不保存）',
  'prog.srcPh': '每帧执行一次。例如：\nI = 3 * sin(2 * pi * t)',
  'prog.save': '保存',
  'prog.done': '完成',
  'prog.saved': '已保存',
  'prog.confirm': '程序还没保存，关掉就没了。',
  'prog.confirmYes': '不保存，关闭',
  'prog.confirmNo': '继续编辑',
  'prog.titleFor': '{0} · 编程',
  'prog.el.wire': '载流导线',
  'prog.el.charge': '点电荷',
  'prog.el.emitter': '电子束',
  'prog.el.wall': '墙 / 介质',
  'prog.el.generic': '元素',
  'prog.varsNote': '物理量是 SI。位置和尺寸用世界坐标 mm（比例尺上那个 mm）。',
  'prog.doc.bg.bgE0': '电场大小',
  'prog.doc.bg.bgEdir': '电场方向',
  'prog.doc.bg.bgB0': '磁场大小（垂直屏幕）',
  'prog.doc.bg.bgBsign': '磁场指向：+1 穿出屏幕，-1 穿入',
  'prog.ex.bg.ac': '交变外场',
  'prog.ex.bg.rot': '匀速旋转',
  'prog.ex.bg.drift': '边转边减弱',
  'prog.ex.bg': '示例：交变外场',
  'prog.doc.var': '变量',
  'prog.doc.meaning': '含义',
  'prog.doc.unit': '单位',
  'prog.doc.time': '仿真时间',
  'prog.doc.wire.I': '电流（正负号 = 方向）',
  'prog.doc.wire.turns': '匝数',
  'prog.doc.wire.R': '线圈电阻',
  'prog.doc.wire.len': '导线长度',
  'prog.doc.wire.ang': '导线角度',
  'prog.doc.wire.xy': '中心位置',
  'prog.doc.wire.r': '半径（圆形回路）',
  'prog.doc.emitter.Angle': '发射方向',
  'prog.doc.emitter.speed': '出射初速度',
  'prog.doc.emitter.rate': '每秒发射几个',
  'prog.doc.emitter.mass': '粒子质量',
  'prog.doc.emitter.life': '粒子寿命',
  'prog.doc.emitter.q': '粒子电荷',
  'prog.doc.emitter.xy': '位置',
  'prog.doc.charge.q': '电量（等效线电荷密度）',
  'prog.doc.charge.xy': '位置',
  'prog.doc.wall.eps': '相对介电常数',
  'prog.doc.wall.xy': '左上角位置',
  'prog.doc.wall.wh': '宽 / 高',
  'prog.ex.wire.ac': '交流 I = 3sin(2πt)',
  'prog.ex.wire.swap': '每 2 秒换向',
  'prog.ex.wire.ramp': '线性增强',
  'prog.ex.emitter.spin': '一直转圈',
  'prog.ex.emitter.swing': '来回摆动',
  'prog.ex.emitter.accel': '越转越快',
  'prog.ex.charge.osc': '水平往复',
  'prog.ex.charge.circle': '画圆',
  'prog.ex.charge.pulse': '电量脉动',
  'prog.ex.wall.eps': '介电常数脉动',
  'prog.ex.wall.move': '左右移动',
  'prog.e.badNum': '第 {0} 行：数字没看懂',
  'prog.e.badSymbol': '第 {0} 行：看不懂的符号「{1}」',
  'prog.e.indent': '第 {0} 行：缩进对不齐（这里要缩进到和上面的块一样深）',
  'prog.e.missingOp': '这里缺「{0}」',
  'prog.e.trailing': '这一行后面有多余的东西',
  'prog.e.emptyBlock': '冒号后面是空的',
  'prog.e.forVar': 'for 后面要跟循环变量名',
  'prog.e.forIn': 'for 变量 in range(...)',
  'prog.e.exprEnd': '表达式没写完',
  'prog.e.badExpr': '看不懂的写法（可能是少了括号或等号）',
  'prog.e.empty': '程序是空的',
  'prog.e.nan': '算出了非数字（除以 0 或者函数越界了？）',
  'prog.e.noVar': '没有这个变量：{0}',
  'prog.e.unknownNode': '内部错误：未知节点 {0}',
  'prog.e.unknownStmt': '内部错误：未知语句 {0}',
  'prog.e.rangeOnly': 'for 只能跟 range(...)',
  'prog.e.stepZero': 'range 的步长不能是 0',
  'prog.e.noFunc': '没有这个函数：{0}',
  'prog.e.toomany': '跑了 {0} 步还没结束，已经停下。这段代码每帧会自动执行一次 —— 想让它一直做某件事，直接写（比如）Angle += 1 就行，不需要 while True。',

  /* ── 读数单位（编程框变量表用） ── */
  'unit.turns': '匝',
  'unit.deg': '度',
  'unit.perSec': '个/s',
  'unit.dimensionless': '无量纲',

  /* ── 使用说明 ── */
  'help.title': '使用说明',
  'help.close': '关闭 (Esc)',
  'help.btn': '使用说明',
  'help.btnTitle': '使用说明 (?)',
  'help.missing': '<h3>说明文件没加载上</h3><p>找不到 <code>help.js</code>。请确认它和 index.html 放在同一个目录里。</p>',

  'help.bg': `<h3>背景场编程</h3>
<p>这个框每帧跑一次，能改四个变量。它们就是右键背景菜单里那三个滑块的「程序版」。</p>
<table>
<tr><th>变量</th><th>含义</th><th>单位</th></tr>
<tr><td><code>E0</code></td><td>背景电场的大小</td><td>V/m</td></tr>
<tr><td><code>Edir</code></td><td>电场方向，0° 指向 +x</td><td>度</td></tr>
<tr><td><code>B0</code></td><td>背景磁场大小，垂直屏幕</td><td>T</td></tr>
<tr><td><code>Bsign</code></td><td><code>+1</code> 穿出屏幕、<code>-1</code> 穿入</td><td>±1</td></tr>
<tr><td><code>t</code></td><td>仿真时间（只读）</td><td>s</td></tr>
</table>

<h3>能写什么</h3>
<p>和元素编程框是同一套语法：赋值、<code>+= -= *= /=</code>、<code>if</code>、
<code>while</code>、<code>for</code>、四则运算、比较、<code>and or not</code>、括号、
<code>sin cos sqrt min max abs atan2</code> 之类的函数。</p>
<p class="dim">不支持字符串、列表、自定义函数 —— 这个框是调参数的，不是写程序的。</p>

<h3>几个能直接用的例子</h3>
<p><b>交变外场</b>（0.5 Hz，来回摆）</p>
<pre>E0 = 200 * sin(2 * pi * t)</pre>

<p><b>匀速旋转</b>（每 2 秒转一圈）</p>
<pre>Edir = 180 * t</pre>

<p><b>边转边减弱</b></p>
<pre>E0 = 300 * exp(-0.3 * t)
Edir = 120 * t</pre>

<p><b>方波换向</b>（用 <code>if</code>）</p>
<pre>if sin(2 * pi * t) &gt; 0:
    Edir = 0
else:
    Edir = 180</pre>

<h3>几点要注意</h3>
<ul>
<li><b>每帧执行一次。</b>所以写 <code>while True: Edir += 1</code> 会死循环被拦下来，
直接写 <code>Edir += 1</code> 就行 —— 它每帧自己加一次。</li>
<li><b>程序接管后，滑块就不管用了</b>（下一帧程序会把它写回去）。
想交还控制权，把内容清空再保存。</li>
<li><b>背景电场变化会激发磁场</b>（位移电流项），所以拖电场时画面上会出现感应场，
那是真的物理，不是 bug。</li>
<li><b>等势线的疏密</b>会随场强自动换档（1 / 2 / 5 × 10ⁿ），
一个数量级内保持不变。</li>
</ul>
`,
  'help.body': `<h3>这是什么</h3>
<p>一个二维电磁沙盒。电场是<b>逐帧解泊松方程</b>算出来的；磁场由<b>导线逐段毕奥–萨伐尔</b>
和<b>运动电荷的 v×E/c²</b> 叠加而成；粒子靠<b>洛伦兹力 + Boris 推进</b>。
画面上所有数字都是真算的，没有预设动画。</p>
<p class="dim">注意这是「2.5D」：电荷是垂直于屏幕的无限长线电荷，导线躺在平面里。
所以电场按 1/r 衰减、磁场垂直于屏幕，不是三维情形。</p>

<h3>画面上有什么</h3>
<ul>
<li><b>蓝色辉光</b>：电场强度，越亮越强。</li>
<li><b>一圈圈亮环</b>：等势线（电位相同的点），相邻两条之间差同一个电压。</li>
<li><b>小箭头</b>：电场方向，箭头越大场越强。</li>
<li><b>细长曲线</b>：电场线，从正电荷出发、到负电荷终止。</li>
<li><b>⊙ / ⊗ 标记</b>：磁场穿出 / 穿入屏幕，旁边的数字是磁感应强度。</li>
<li><b>右下标尺</b>：当前缩放下的实际长度。</li>
<li><b>顶栏 φ / |E| / εr</b>：鼠标位置处的电位、场强、相对介电常数。</li>
</ul>

<h3>鼠标和键盘</h3>
<table>
<tr><td>左键拖动</td><td>按当前工具放置物件</td></tr>
<tr><td>右键物件</td><td>打开属性菜单（电荷量、电流、匝数、电阻…）</td></tr>
<tr><td>右键空白处</td><td><b>背景场菜单</b>：电场大小 / 方向、磁场大小、编程、清空背景</td></tr>
<tr><td>直接拖动物件</td><td>移动它。导线一动磁场就变，会感应出电场</td></tr>
<tr><td>滚轮</td><td>缩放</td></tr>
<tr><td>中键 / 空格+拖</td><td>平移</td></tr>
<tr><td>Ctrl+Z / Ctrl+Y</td><td>撤销 / 重做</td></tr>
<tr><td>空格</td><td>暂停 / 继续</td></tr>
<tr><td>Del</td><td>删掉鼠标下的物件</td></tr>
<tr><td>左下角的 ⧉</td><td>复制链接会带着整张桌子</td></tr>
</table>

<h3>右侧面板</h3>
<ul>
<li><b>工具</b>：选「点下去要放什么」。放完会一直保持，直到换工具。</li>
<li class="dim"><b>多边形导线</b>：逐点点击，从最后一个点到鼠标一直拉着一根虚线，
看到位置对了再点。点回起点（圆点变大变绿）就闭合；<kbd>Esc</kbd> 或换工具放弃。</li>
<li><b>试验电荷</b>：质量、寿命、拖尾长度。质量决定同样的力能推多快。</li>
<li><b>背景电场 E</b>：给整个空间加一个均匀外场（大小 + 方向）。</li>
<li><b>背景磁场 B</b>：加一个垂直于屏幕的均匀磁场，方向穿入或穿出。</li>
<li class="dim"><b>背景场现在在右键菜单里</b>：右键点空白处就能调大小和方向。
想让它随时间变，点那里的「编程…」——
<code>E0 = 200 * sin(2 * pi * t)</code> 就是交变外场。</li>
<li><b>墙参数</b>：放墙时用的电位 / 介电常数。</li>
<li><b>显示</b>：网格、等势线、电场方向、电场线、感应电荷、磁场方向、
感应电场、电流粒子、<b>电场辉光</b>。
<span class="dim">「电场辉光」是底色那层蓝紫光，和「等势线」是两件事——
关掉辉光等势线还在。卡的时候优先关辉光和感应电场，都是纯视觉层，
不影响任何物理和探针读数。</span></li>
</ul>
<p class="dim">每个分区标题可以点开/收起，状态会记住。</p>
<p class="dim">滑块旁边的<b>数字框可以输入任意大的值</b>——滑块只负责粗调，
值超出量程时滑块会停在自己那一端，参数照你输入的值走。
只有物理下限还生效（质量、寿命 ≥ 1，拖尾 ≥ 0）。</p>

<h3>「闭合回路」是什么</h3>
<p>右键一根导线，菜单里有一项<b>闭合回路</b>。</p>
<ul>
<li><b>不勾</b>：它只是一根通电的线，电流由你设定，固定不变。</li>
<li><b>勾上</b>：它变成一段<b>真正的电路</b> —— 程序为它算自感 L，按你设的电阻 R，
求解 <code>L·dI/dt + R·I = −dΦ/dt</code>。别人产生的磁通一变，它就自动感应出电流。</li>
</ul>
<p>想看效果选「变压器」预设：主线圈通交流电，外面 200 匝的闭合副线圈会感应出
和主线圈反相的电流（楞次定律）。</p>
<p class="dim">不勾闭合回路，副线圈永远不会动 —— 这是最常见的一个困惑。</p>

<h3>12 个预设</h3>
<p>左上角「场景 ▾」里挑，每个都是配好的实验，可以直接调参数玩：</p>
<ul>
<li><b>偶极子</b>：一正一负，看场线首尾相接。</li>
<li><b>法拉第笼</b>：接地金属腔，腔内场为零。</li>
<li><b>镜像法</b>：点电荷 + 接地板。</li>
<li><b>尖端效应</b>：导体边缘场强集中。</li>
<li><b>均匀场</b>：背景场 + 介质板，看场线在界面折射。</li>
<li><b>平行板电容</b>：板间场强均匀，边缘外扩。</li>
<li><b>磁聚焦 / 速度选择器</b>：带电粒子在磁场里打圈、被 E×B 筛选。</li>
<li><b>直导线 / 平行双导线 / 圆形线圈</b>：三种电流分布的磁场。</li>
<li><b>变压器</b>：主副线圈的感应电流。</li>
</ul>

<h3>编程框：让元素自己动起来</h3>
<p>右键任何元素 → <b>编程…</b>，写几行代码就能控制它。<b>打开编程框时画面会自动暂停</b>，
改完按<b>保存</b>或<b>完成</b>才会生效。</p>
<p>代码<b>每帧执行一次</b>，<code>t</code> 是仿真时间（秒）。所以
<code>I = 3 * sin(2 * pi * t)</code> 让导线变成交流的。</p>

<h3>三个按钮</h3>
<table>
<tr><th>按钮</th><th>作用</th></tr>
<tr><td><b>保存</b></td><td>存下并立即生效，面板不关，可以接着改</td></tr>
<tr><td><b>完成</b></td><td>存下并关闭面板</td></tr>
<tr><td>右上角 <b>×</b></td><td><b>不保存</b>直接关。改过内容会先问一句，防止手滑</td></tr>
</table>
<p class="dim">按 <b>×</b> 关掉的话，这次改的东西就丢了，元素还是原来的样子。</p>

<h3>写法</h3>
<p>Python 风格，<b>缩进就是层级</b>（冒号后面缩进表示"在这个条件下"）：</p>
<pre>I = 3 * sin(2 * pi * t)

if t &gt; 2:
    I = 0
else:
    I = 3</pre>
<p><b>能用的</b>：<code>= += -= *= /=</code>、<code>if / elif / else</code>、
<code>while</code>、<code>for i in range(n)</code>、四则运算、比较、
<code>and or not</code>、括号。</p>
<p><b>函数</b>：<code>sin cos tan asin acos atan atan2 sqrt abs exp log
floor ceil round min max clamp sign deg rad hypot</code>，常量 <code>pi</code>、<code>e</code>。</p>
<p class="dim">没有字符串、列表、自定义函数——写错了会提示第几行哪里不对，
不会悄悄算错。</p>

<h3>每个元素能改什么</h3>
<p>物理量都是 SI。<b>位置和尺寸用世界坐标 mm</b>（就是比例尺上的那个 mm），
整台 lab 的几何都用它。公共变量只有 <code>t</code>（仿真时间，s）。</p>
<table>
<tr><th>元素</th><th>变量</th><th>含义</th><th>单位</th></tr>
<tr><td rowspan="7">载流导线</td><td><code>I</code></td><td>电流，正负号是方向</td><td>A</td></tr>
<tr><td><code>turns</code></td><td>匝数</td><td>匝</td></tr>
<tr><td><code>R</code></td><td>线圈电阻</td><td>Ω</td></tr>
<tr><td><code>len</code> / <code>ang</code></td><td>长度 / 角度</td><td>mm / 度</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>中心位置</td><td>mm</td></tr>
<tr><td><code>r</code></td><td>半径（圆形回路）</td><td>mm</td></tr>
<tr><td></td><td></td><td></td></tr>
<tr><td rowspan="7">电子束</td><td><code>Angle</code></td><td>发射方向</td><td>度</td></tr>
<tr><td><code>speed</code></td><td>出射初速度</td><td>m/s</td></tr>
<tr><td><code>rate</code></td><td>每秒发射几个</td><td>个/s</td></tr>
<tr><td><code>mass</code></td><td>粒子质量</td><td>× 1e-12 kg</td></tr>
<tr><td><code>life</code></td><td>粒子寿命</td><td>s</td></tr>
<tr><td><code>q</code></td><td>粒子电荷</td><td>× 1 pC</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>位置</td><td>mm</td></tr>
<tr><td rowspan="2">点电荷</td><td><code>q</code></td><td>电量（等效线电荷密度）</td><td>× 1 nC/m</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>位置</td><td>mm</td></tr>
<tr><td rowspan="2">墙 / 介质</td><td><code>eps</code></td><td>相对介电常数</td><td>无量纲</td></tr>
<tr><td><code>x</code>/<code>y</code>/<code>w</code>/<code>h</code></td><td>左上角位置、宽高</td><td>mm</td></tr>
</table>

<h3>闭合回路的电流归谁管</h3>
<p>打了<b>闭合回路</b>的导线，电流平时由 <code>L·dI/dt + R·I = −dΦ/dt</code>
自己算 —— 它是个被磁通驱动的线圈，不是恒流源。</p>
<p>一旦你在程序里写了 <code>I = ...</code>，这个回路的电流就<b>交给程序</b>，
相当于理想电流源，RL 方程不再覆盖它。没写 I 的程序（比如只改匝数）
不影响 RL 自己算。</p>
<p class="dim">为什么容易困惑：没接管之前，程序设的 I 每帧都会被 RL 拉回去。
匝数越少自感越小（L ∝ N²），拉得越快，看起来就像「匝数少对电流阻碍更大」。
实际是时间常数 τ = L/R 变小了。</p>

<h3>一个几乎一定会踩的坑</h3>
<p>代码是每帧跑一次的，所以 <code>while True: Angle += 1</code> 是<b>死循环</b>。
你想要的"一直转"直接写 <code>Angle += 1</code> 就行——每帧加 1，自然一直转。</p>
<p class="dim">真写了死循环也不会把页面卡死：跑到 2 万步会自己停下，
并把这句话显示出来告诉你改成 <code>Angle += 1</code>。</p>
<p class="dim">元素有没有程序、在不在跑，右键菜单里会写出来（「编辑程序…（运行中）」）。
撤销（Ctrl+Z）会把程序一起退掉。</p>

<h3>哪些数字能信</h3>
<p>这个项目的规矩是：<b>没有独立基准对照过的结论，不算已验证</b>。如实列出。</p>
<table>
<tr><th>可以放心看</th><th>依据</th></tr>
<tr><td>静电场、导体、介质</td><td>平行板均匀度 0.02%，介质界面 D 连续 1.000</td></tr>
<tr><td>导线磁场</td><td>无限长导线 3e-7，圆环轴心 4e-4</td></tr>
<tr><td>回路磁通 Φ</td><td>均匀场 Φ=B₀πR² 误差 3e-4，互感 1.3e-3</td></tr>
<tr><td>自感 L</td><td>解析式，误差 0</td></tr>
<tr><td>感应电流方向</td><td>楞次定律 19/19 反号</td></tr>
<tr><td>法拉第定律</td><td>两条独立路线吻合 0.23%</td></tr>
<tr><td>运动电荷的磁场</td><td>对 μ₀qv×r̂/4πr² 误差 2e-16，速度反向精确变号</td></tr>
<tr><td>位移电流的磁场</td><td>直接验 ∂Bz/∂y = μ₀ε₀Ėx，误差 0</td></tr>
</table>
<p class="dim">运动电荷和位移电流产生的磁场<b>比导线小 10 个数量级</b>
（1 pC 以 4 m/s 飞过时，10 mm 处只有 4e-15 T，而 1 A 导线是 2e-5 T）。
这是真实的物理量级，不是没算对。想看它们：把导线和背景 B 都去掉，
只剩它们自己——磁场符号会按视野内的相对强弱自动缩放。</p>
<p class="dim">未验证：等势线的<b>数值位置</b>（形状对，但有 0.5 左右的偏差没查清）；
感应电场的<b>单点读数</b>（回路积分准，单点没独立基准）；非圆回路的自感用
「等周长圆」近似，只能当量级。</p>
<p class="dim"><b>拖动带电物体是会真的产生磁场的</b>：B = v×E/c²，E 用它自己的场。
松手停下，磁场随之消失 —— 静止电荷本来就没有磁场，不是没画出来。</p>
<p class="dim">磁场现在有四个来源：背景 B0、导线电流、运动电荷、以及电场随时间变化
带来的<b>位移电流</b>（所以拖背景 E 的滑杆时，那段变化本身也会生出磁场）。</p>
`
});
