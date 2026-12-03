/*! EMLAB · 日本語辞書。キー構成は webfun/i18n.js 冒頭のコメントを参照。
    区分：top.（上部バー）/ panel.（右パネル）/ preset.（シーン）/ ctx.（右クリックメニュー）
         / prog.（プログラム欄）/ unit.（単位）/ help.（使い方） */
WebfunI18n.add('ja', {
  /* ── 上部バー ── */
  'top.title': 'EMLAB · 電磁気ラボ',
  'top.sub': '電磁気ラボ',
  'top.charges': '電荷',
  'top.particles': '粒子',

  /* ── 右パネル ── */
  'panel.tools': 'ツール',
  'panel.select': '選択',
  'panel.selectTitle': 'クリック / ドラッグで範囲選択（Delete で選択を削除）',
  'panel.toolPos': '正電荷',
  'panel.toolNeg': '負電荷',
  'panel.wall': '金属の壁',
  'panel.dielectric': '誘電体ブロック',
  'panel.beam': '電子ビーム',
  'panel.probe': '試験電荷',
  'panel.wires': '導線',
  'panel.seg': '線分',
  'panel.segTitle': '2 点をドラッグ',
  'panel.line': '直線',
  'panel.lineTitle': '1 回クリックで無限長',
  'panel.circle': '円',
  'panel.circleTitle': '中心から半径をドラッグ',
  'panel.poly': '多角形',
  'panel.polyTitle': '点を順にクリックし、始点に戻って閉じる',
  'panel.pcharge': '電荷',
  'panel.mass': '質量',
  'panel.life': '寿命',
  'panel.trail': '軌跡',
  'panel.probeNote': '「試験電荷」ツールでドラッグし、離すと発射されます',
  'panel.efield': '背景電場 E',
  'panel.magnitude': '大きさ',
  'panel.direction': '向き',
  'panel.bfield': '背景磁場 B',
  'panel.into': '画面に入る ⊗',
  'panel.out': '画面から出る ⊙',
  'panel.wallParams': '壁のパラメータ',
  'panel.show': '表示',
  'panel.grid': 'グリッド',
  'panel.equi': '等電位線',
  'panel.arrow': '電界方向',
  'panel.lines': '電気力線',
  'panel.sigma': '誘導電荷',
  'panel.glow': '電界グロー',
  'panel.bmag': '磁場の向き',
  'panel.eind': '誘導電場',
  'panel.cdot': '電流粒子',
  'panel.probeTool': 'プローブ',
  'panel.probeToolTitle': 'クリックで設置；右クリックで読み取る量を選ぶ',
  'ctx.bg': '背景場',
  'ctx.bgE': '電界の大きさ',
  'ctx.bgEdir': '電界の向き',
  'ctx.bgB': '磁界 B',
  'ctx.bgProg': 'プログラム…',
  'ctx.bgClear': 'すべて消す',
  'prog.title.bg': '背景場プログラム',
  'prog.hint.bg': '背景場を式で制御：E0 / Edir / B0。例：E0 = 200 * sin(2*pi*t)',
  'ctx.chart': 'グラフ…',
  'chart.xaxis': 'x 軸',
  'chart.title': 'パラメータ履歴',
  'ctx.probe': 'プローブ',
  'ctx.probeOn': '数値を表示',
  'ctx.probeOff': '数値を隠す',
  'ctx.probeFields': '読み取る量',
  'field.phi': '電位 φ',
  'field.E': '合成電場 |E|',
  'field.Ex': 'x 成分 Ex',
  'field.Ey': 'y 成分 Ey',
  'field.Bz': '磁束密度 Bz',
  'field.Eind': '誘導電場 |Eind|',
  'panel.reset': 'リセット',
  'panel.pause': '一時停止',
  'panel.resume': '再開',

  /* ── シーン（ボタン名 + 説明） ── */
  'preset.menu': 'シーン',
  'preset.clear': 'シーンを消去',
  'preset.capIdle': '自分で配置：左クリックで置く、右クリックで設定',
  'preset.dipole': '双極子',
  'preset.cage': 'ファラデーケージ',
  'preset.mirror': '鏡像法',
  'preset.tip': '尖端効果',
  'preset.uniform': '一様電場',
  'preset.capacitor': '平行板コンデンサ',
  'preset.focus': '磁気集束',
  'preset.selector': '速度選別器',
  'preset.wire1': '直線導線',
  'preset.wire2': '平行二導線',
  'preset.coil': '円形コイル',
  'preset.transformer': '変圧器',
  'preset.cap.dipole': '双極子：正負の電荷の力線が頭と尾でつながる。等電位線は力線に直交する円',
  'preset.cap.cage': 'ファラデーケージ：外面の誘導電荷が外部電場を打ち消し、内部の電場はゼロ',
  'preset.cap.focus': '磁気集束：一様磁場の中で電子は円を描き、速さが旋回半径を決める',
  'preset.cap.uniform': '一様電場：力線は誘電体の境界面で屈折し、εr が大きいほど強く曲がる',
  'preset.cap.mirror': '鏡像法：接地板の誘導電荷は、板の後ろの鏡像電荷一つに等価',
  'preset.cap.tip': '尖端効果：曲率の大きいところは電荷密度も電場の強さも大きい',
  'preset.cap.selector': '速度選別器：v = E/B の粒子だけが力を受けずに直進する',
  'preset.cap.capacitor': '平行板コンデンサ：板の間は一様、縁では外へ広がる（端効果）',
  'preset.cap.wire1': '直線導線：磁場は導線を囲む同心円、B ∝ I/r（右手の法則）',
  'preset.cap.wire2': '平行二導線：電流が逆向きなら間で強まり、同向きなら打ち消し合う',
  'preset.cap.coil': '円形コイル：一周積分すると軸上で最も強く、外側では向きが逆',
  'preset.cap.transformer': '一次コイルに交流を流すと、外側の 200 巻の閉回路（R=1Ω）に一次と逆相の電流が誘導される——変圧器',

  /* ── 右クリックメニュー ── */
  'ctx.selected': '{0} 個のオブジェクトを選択中',
  'ctx.delete': '削除',
  'ctx.chargePos': '正電荷',
  'ctx.chargeNeg': '負電荷',
  'ctx.chargeQ': '電荷量 q',
  'ctx.flip': '極性を反転',
  'ctx.emitter': '電子ビーム',
  'ctx.speed': '速さ',
  'ctx.rate': '強さ',
  'ctx.particleMass': '粒子の質量',
  'ctx.particleLife': '粒子の寿命',
  'ctx.direction': '向き',
  'ctx.charge': '電荷',
  'ctx.positive': '正',
  'ctx.negative': '負',
  'ctx.wireHead': '電流の流れる導線 · {0}',
  'ctx.powerOff': '通電なし',
  'ctx.turnsSuffix': ' × {0} 巻',
  'ctx.current': '電流',
  'ctx.radius': '半径',
  'ctx.length': '長さ',
  'ctx.angle': '角度',
  'ctx.infinite': '無限長',
  'ctx.yes': 'はい',
  'ctx.no': 'いいえ',
  'ctx.turnsN': '巻数 N',
  'ctx.turnsVal': '{0} 巻',
  'ctx.resistance': '抵抗 R',
  'ctx.closeLoop': '閉回路',
  'ctx.openLoop': '回路を開く',
  'ctx.reverse': '逆向き',
  'ctx.powerOn': '通電する',
  'ctx.powerCut': '通電を切る',
  'ctx.wallCond': '金属の壁（導体）',
  'ctx.wallDielectric': '誘電体ブロック',
  'ctx.epsr': '誘電率 εr',
  'ctx.grounded': '接地',
  'ctx.toDielectric': '誘電体にする',
  'ctx.toMetal': '金属にする',
  'ctx.progEdit': 'プログラムを編集…（{0}）',
  'ctx.progRunning': '実行中',
  'ctx.progPaused': '一時停止中',
  'ctx.progNew': 'プログラム…',

  /* ── プログラム欄 ── */
  'prog.title': 'プログラム',
  'prog.title.bg': '背景場プログラム',
  'prog.helpTitle': 'プログラムの説明',
  'prog.close': '閉じる（保存しない）',
  'prog.srcPh': '毎フレーム 1 回実行されます。例：\nI = 3 * sin(2 * pi * t)',
  'prog.save': '保存',
  'prog.done': '完了',
  'prog.saved': '保存しました',
  'prog.confirm': 'プログラムはまだ保存されていません。閉じると失われます。',
  'prog.confirmYes': '保存せずに閉じる',
  'prog.confirmNo': '編集を続ける',
  'prog.titleFor': '{0} · プログラム',
  'prog.el.wire': '電流の流れる導線',
  'prog.el.charge': '点電荷',
  'prog.el.emitter': '電子ビーム',
  'prog.el.wall': '壁 / 誘電体',
  'prog.el.generic': '要素',
  'prog.varsNote': '物理量は SI です。位置と寸法はワールド座標の mm（スケールのあの mm）を使います。',
  'prog.doc.bg.bgE0': '電界の大きさ',
  'prog.doc.bg.bgEdir': '電界の向き',
  'prog.doc.bg.bgB0': '磁界の大きさ（画面垂直）',
  'prog.doc.bg.bgBsign': '磁界の向き：+1 画面手前、-1 画面奥',
  'prog.ex.bg.ac': '交番外部場',
  'prog.ex.bg.rot': '等速回転',
  'prog.ex.bg.drift': '回しつつ弱める',
  'prog.ex.bg': '例：交番外部場',
  'prog.doc.var': '変数',
  'prog.doc.meaning': '意味',
  'prog.doc.unit': '単位',
  'prog.doc.time': 'シミュレーション時間',
  'prog.doc.wire.I': '電流（符号が向き）',
  'prog.doc.wire.turns': '巻数',
  'prog.doc.wire.R': 'コイルの抵抗',
  'prog.doc.wire.len': '導線の長さ',
  'prog.doc.wire.ang': '導線の角度',
  'prog.doc.wire.xy': '中心位置',
  'prog.doc.wire.r': '半径（円形回路）',
  'prog.doc.emitter.Angle': '出射方向',
  'prog.doc.emitter.speed': '出射の初速度',
  'prog.doc.emitter.rate': '1 秒あたりの出射数',
  'prog.doc.emitter.mass': '粒子の質量',
  'prog.doc.emitter.life': '粒子の寿命',
  'prog.doc.emitter.q': '粒子の電荷',
  'prog.doc.emitter.xy': '位置',
  'prog.doc.charge.q': '電荷量（等価線電荷密度）',
  'prog.doc.charge.xy': '位置',
  'prog.doc.wall.eps': '相対誘電率',
  'prog.doc.wall.xy': '左上の位置',
  'prog.doc.wall.wh': '幅 / 高さ',
  'prog.ex.wire.ac': '交流 I = 3sin(2πt)',
  'prog.ex.wire.swap': '2 秒ごとに反転',
  'prog.ex.wire.ramp': '線形に増加',
  'prog.ex.emitter.spin': '回り続ける',
  'prog.ex.emitter.swing': '往復させる',
  'prog.ex.emitter.accel': 'だんだん速く回る',
  'prog.ex.charge.osc': '水平に往復',
  'prog.ex.charge.circle': '円を描く',
  'prog.ex.charge.pulse': '電荷量を脈動',
  'prog.ex.wall.eps': '誘電率を脈動',
  'prog.ex.wall.move': '左右に動く',
  'prog.e.badNum': '{0} 行目：数値が読めません',
  'prog.e.badSymbol': '{0} 行目：読めない記号「{1}」',
  'prog.e.indent': '{0} 行目：インデントが揃っていません（上のブロックと同じ深さにする必要があります）',
  'prog.e.missingOp': 'ここに「{0}」がありません',
  'prog.e.trailing': 'この行の後ろに余分なものがあります',
  'prog.e.emptyBlock': 'コロンの後が空です',
  'prog.e.forVar': 'for の後ろにループ変数名が必要です',
  'prog.e.forIn': 'for 変数 in range(...) の形で書いてください',
  'prog.e.exprEnd': '式が途中で終わっています',
  'prog.e.badExpr': '読めない書き方です（括弧か等号が足りない？）',
  'prog.e.empty': 'プログラムが空です',
  'prog.e.nan': '数値にならない値が出ました（0 で割った、または関数の範囲外？）',
  'prog.e.noVar': 'この変数はありません：{0}',
  'prog.e.unknownNode': '内部エラー：未知のノード {0}',
  'prog.e.unknownStmt': '内部エラー：未知の文 {0}',
  'prog.e.rangeOnly': 'for に続けられるのは range(...) だけです',
  'prog.e.stepZero': 'range の刻み幅に 0 は使えません',
  'prog.e.noFunc': 'この関数はありません：{0}',
  'prog.e.toomany': '{0} ステップ実行しても終わらないため停止しました。このコードは毎フレーム自動で 1 回実行されます —— ずっと何かを続けたいなら、たとえば Angle += 1 と書くだけで十分で、while True は不要です。',

  /* ── 単位（変数表で使用） ── */
  'unit.turns': '巻',
  'unit.deg': '度',
  'unit.perSec': '個/s',
  'unit.dimensionless': '無次元',

  /* ── 使い方 ── */
  'help.title': '使い方',
  'help.close': '閉じる (Esc)',
  'help.btn': '使い方',
  'help.btnTitle': '使い方 (?)',
  'help.missing': '<h3>説明ファイルが読み込めませんでした</h3><p><code>help.js</code> が見つかりません。index.html と同じディレクトリにあるか確認してください。</p>',

  'help.bg': `<h3>背景場プログラム</h3>
<p>このボックスは毎フレーム 1 回実行され、4 つの変数を操作できます。右クリックの背景場メニューにある 3 つのスライダーの「プログラム版」です。</p>
<table>
<tr><th>変数</th><th>意味</th><th>単位</th></tr>
<tr><td><code>E0</code></td><td>背景電界の大きさ</td><td>V/m</td></tr>
<tr><td><code>Edir</code></td><td>電界の向き、0° は +x 方向</td><td>度</td></tr>
<tr><td><code>B0</code></td><td>背景磁界の大きさ（画面に垂直）</td><td>T</td></tr>
<tr><td><code>Bsign</code></td><td><code>+1</code> 手前向き、<code>-1</code> 奥向き</td><td>±1</td></tr>
<tr><td><code>t</code></td><td>シミュレーション時間（読み取り専用）</td><td>s</td></tr>
</table>

<h3>書けるもの</h3>
<p>要素プログラムと同じ文法です：代入、<code>+= -= *= /=</code>、<code>if</code>、
<code>while</code>、<code>for</code>、四則演算、比較、<code>and or not</code>、括弧、
<code>sin cos sqrt min max abs atan2</code> などの関数。</p>
<p class="dim">文字列・リスト・独自関数は非対応 —— パラメータ調整用の小さな言語です。</p>

<h3>そのまま使える例</h3>
<p><b>交番電界</b>（0.5 Hz）</p>
<pre>E0 = 200 * sin(2 * pi * t)</pre>

<p><b>等速回転</b>（2 秒で 1 回転）</p>
<pre>Edir = 180 * t</pre>

<p><b>回しながら弱める</b></p>
<pre>E0 = 300 * exp(-0.3 * t)
Edir = 120 * t</pre>

<p><b>矩形波で反転</b>（<code>if</code> を使う）</p>
<pre>if sin(2 * pi * t) &gt; 0:
    Edir = 0
else:
    Edir = 180</pre>

<h3>注意点</h3>
<ul>
<li><b>毎フレーム実行されます。</b><code>while True: Edir += 1</code> は無限ループになるので止められます。
<code>Edir += 1</code> だけで毎フレーム 1 ずつ進みます。</li>
<li><b>プログラムを設定するとスライダーは効かなくなります</b>（次のフレームで上書きされるため）。
戻すには内容を空にして保存してください。</li>
<li><b>背景電界が変化すると磁界が誘導されます</b>（変位電流）。スライダーを動かすと誘導場が見えますが、
これは実際の物理現象です。</li>
<li><b>等電位線の間隔</b>は電界強度に応じて 1 / 2 / 5 × 10ⁿ に切り替わります。
1 桁の範囲内では一定です。</li>
</ul>
`,
  'help.body': `<h3>これは何か</h3>
<p>2 次元の電磁気サンドボックスです。電場は<b>毎フレーム ポアソン方程式を解いて</b>求め、磁場は<b>導線各区間のビオ–サバール則</b>
と<b>運動電荷の v×E/c²</b> の重ね合わせ、粒子は<b>ローレンツ力 + Boris 法</b>で進みます。
画面の数字はすべて実際に計算したもので、作り物のアニメーションはありません。</p>
<p class="dim">これは「2.5D」です：電荷は画面に垂直な無限長の線電荷で、導線は面内にあります。
そのため電場は 1/r で減衰し、磁場は画面に垂直になります。3 次元の場合とは違います。</p>

<h3>画面にあるもの</h3>
<ul>
<li><b>青い光</b>：電場の強さ。明るいほど強い。</li>
<li><b>同心の明るい環</b>：等電位線（電位が同じ点）。隣り合う線の間の電圧差はどこでも同じ。</li>
<li><b>小さな矢印</b>：電場の向き。矢印が大きいほど強い。</li>
<li><b>細い曲線</b>：電気力線。正電荷から出て負電荷に入る。</li>
<li><b>⊙ / ⊗ の記号</b>：磁場が画面から出る / 入る。そばの数字が磁束密度。</li>
<li><b>右下のスケール</b>：現在のズームでの実際の長さ。</li>
<li><b>上のバーの φ / |E| / εr</b>：カーソル位置の電位・電場の強さ・相対誘電率。</li>
</ul>

<h3>マウスとキーボード</h3>
<table>
<tr><td>左ドラッグ</td><td>選択中のツールで物体を置く</td></tr>
<tr><td>物体を右クリック</td><td>プロパティメニュー（電荷量・電流・巻数・抵抗…）</td></tr>
<tr><td>空白を右クリック</td><td><b>背景場メニュー</b>：電界の大きさ・向き、磁界、プログラム、クリア</td></tr>
<tr><td>物体をドラッグ</td><td>移動。導線を動かすと磁場が変わり、電場が誘導される</td></tr>
<tr><td>ホイール</td><td>ズーム</td></tr>
<tr><td>中ボタン / スペース+ドラッグ</td><td>平行移動</td></tr>
<tr><td>Ctrl+Z / Ctrl+Y</td><td>元に戻す / やり直す</td></tr>
<tr><td>スペース</td><td>一時停止 / 再開</td></tr>
<tr><td>Del</td><td>カーソル下の物体を削除</td></tr>
<tr><td>左下の ⧉</td><td>リンクをコピーすると、テーブルごと持ち運べる</td></tr>
</table>

<h3>右側のパネル</h3>
<ul>
<li><b>ツール</b>：クリックで何を置くかを選びます。切り替えるまでそのまま続きます。</li>
<li class="dim"><b>多角形の導線</b>：点を順にクリックします。最後の点からカーソルまで破線が伸びるので、
位置が決まったらクリック。始点に戻ると（点が大きくなり緑に変わる）閉じます。<kbd>Esc</kbd> かツールの切り替えで中止。</li>
<li><b>試験電荷</b>：質量・寿命・軌跡の長さ。同じ力でどれだけ速く押されるかは質量で決まります。</li>
<li><b>背景電場 E</b>：空間全体に一様な外部電場を加えます（大きさ + 向き）。</li>
<li><b>背景磁場 B</b>：画面に垂直な一様磁場を加えます。向きは画面に入るか出るか。</li>
<li><b>壁のパラメータ</b>：壁を置くときの電位 / 誘電率。</li>
<li><b>表示</b>：グリッド・等電位線・電場の向き・電気力線・誘導電荷・磁場の向き・
誘導電場・電流粒子を個別に切り替えます。</li>
</ul>
<p class="dim">各セクションの見出しはクリックで開閉でき、状態は記憶されます。</p>
<p class="dim">スライダーの隣の<b>数値欄にはいくらでも大きい値を入力できます</b> —— スライダーは粗調整用です。
範囲を超えるとスライダーは端で止まり、パラメータは入力した値のまま動きます。
効くのは物理的な下限だけです（質量・寿命 ≥ 1、軌跡 ≥ 0）。</p>

<h3>「閉回路」とは</h3>
<p>導線を右クリックすると、メニューに<b>閉回路</b>の項目があります。</p>
<ul>
<li><b>オフ</b>：ただの電流の流れる線です。電流は自分で決め、固定されます。</li>
<li><b>オン</b>：<b>本物の回路</b>になります —— 自己インダクタンス L を計算し、設定した抵抗 R で
<code>L·dI/dt + R·I = −dΦ/dt</code> を解きます。他の要素が作る磁束が変われば、自分で電流を誘導します。</li>
</ul>
<p>効果を見るには「変圧器」プリセットを選んでください：一次コイルに交流を流すと、外側の 200 巻の閉じた二次コイルに
一次と逆相の電流が誘導されます（レンツの法則）。</p>
<p class="dim">閉回路にしないと二次コイルは決して動きません —— 一番よくある混乱です。</p>

<h3>12 個のプリセット</h3>
<p>左上の「シーン ▾」から選びます。どれも調整済みの実験で、そのままパラメータをいじれます：</p>
<ul>
<li><b>双極子</b>：正と負が一つずつ。力線が頭と尾でつながる様子。</li>
<li><b>ファラデーケージ</b>：接地した金属の空洞。内部の電場はゼロ。</li>
<li><b>鏡像法</b>：点電荷 + 接地板。</li>
<li><b>尖端効果</b>：導体の縁に電場が集中。</li>
<li><b>一様電場</b>：背景電場 + 誘電体板。境界面で力線が屈折。</li>
<li><b>平行板コンデンサ</b>：板の間は一様、外側では端が広がる。</li>
<li><b>磁気集束 / 速度選別器</b>：磁場中の荷電粒子の円運動、E×B による選別。</li>
<li><b>直線導線 / 平行二導線 / 円形コイル</b>：3 種類の電流分布の磁場。</li>
<li><b>変圧器</b>：一次・二次コイルの誘導電流。</li>
</ul>

<h3>プログラム欄：要素を自分で動かす</h3>
<p>要素を右クリック → <b>プログラム…</b>、数行のコードで制御できます。<b>開くとシミュレーションは自動で一時停止</b>し、
<b>保存</b>か<b>完了</b>を押すと反映されます。</p>
<p>コードは<b>毎フレーム 1 回</b>実行され、<code>t</code> はシミュレーション時間（秒）です。つまり
<code>I = 3 * sin(2 * pi * t)</code> で導線が交流になります。</p>

<h3>3 つのボタン</h3>
<table>
<tr><th>ボタン</th><th>動き</th></tr>
<tr><td><b>保存</b></td><td>保存してすぐ反映。パネルは開いたままで続けて編集できます</td></tr>
<tr><td><b>完了</b></td><td>保存してパネルを閉じます</td></tr>
<tr><td>右上の <b>×</b></td><td><b>保存せずに</b>閉じます。変更があると先に確認します</td></tr>
</table>
<p class="dim"><b>×</b> で閉じると今回の変更は失われ、要素は元のままです。</p>

<h3>書き方</h3>
<p>Python 風で、<b>インデントが階層</b>です（コロンの後のインデントは「この条件のとき」）：</p>
<pre>I = 3 * sin(2 * pi * t)

if t &gt; 2:
    I = 0
else:
    I = 3</pre>
<p><b>使えるもの</b>：<code>= += -= *= /=</code>、<code>if / elif / else</code>、
<code>while</code>、<code>for i in range(n)</code>、四則演算、比較、
<code>and or not</code>、括弧。</p>
<p><b>関数</b>：<code>sin cos tan asin acos atan atan2 sqrt abs exp log
floor ceil round min max clamp sign deg rad hypot</code>、定数 <code>pi</code>、<code>e</code>。</p>
<p class="dim">文字列・リスト・自作関数はありません —— 書き間違えると何行目のどこが違うかを表示し、
黙って別の計算をすることはありません。</p>

<h3>要素ごとに変えられるもの</h3>
<p>物理量はすべて SI です。<b>位置と寸法はワールド座標の mm</b>（スケールのあの mm）で、
ラボ全体の幾何がこれを使っています。共通の変数は <code>t</code>（シミュレーション時間、s）だけです。</p>
<table>
<tr><th>要素</th><th>変数</th><th>意味</th><th>単位</th></tr>
<tr><td rowspan="7">電流の流れる導線</td><td><code>I</code></td><td>電流。符号が向き</td><td>A</td></tr>
<tr><td><code>turns</code></td><td>巻数</td><td>巻</td></tr>
<tr><td><code>R</code></td><td>コイルの抵抗</td><td>Ω</td></tr>
<tr><td><code>len</code> / <code>ang</code></td><td>長さ / 角度</td><td>mm / 度</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>中心位置</td><td>mm</td></tr>
<tr><td><code>r</code></td><td>半径（円形回路）</td><td>mm</td></tr>
<tr><td></td><td></td><td></td></tr>
<tr><td rowspan="7">電子ビーム</td><td><code>Angle</code></td><td>出射方向</td><td>度</td></tr>
<tr><td><code>speed</code></td><td>出射の初速度</td><td>m/s</td></tr>
<tr><td><code>rate</code></td><td>1 秒あたりの出射数</td><td>個/s</td></tr>
<tr><td><code>mass</code></td><td>粒子の質量</td><td>× 1e-12 kg</td></tr>
<tr><td><code>life</code></td><td>粒子の寿命</td><td>s</td></tr>
<tr><td><code>q</code></td><td>粒子の電荷</td><td>× 1 pC</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>位置</td><td>mm</td></tr>
<tr><td rowspan="2">点電荷</td><td><code>q</code></td><td>電荷量（等価線電荷密度）</td><td>× 1 nC/m</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>位置</td><td>mm</td></tr>
<tr><td rowspan="2">壁 / 誘電体</td><td><code>eps</code></td><td>相対誘電率</td><td>無次元</td></tr>
<tr><td><code>x</code>/<code>y</code>/<code>w</code>/<code>h</code></td><td>左上の位置・幅・高さ</td><td>mm</td></tr>
</table>

<h3>閉回路の電流は誰の担当か</h3>
<p><b>閉回路</b>にした導線の電流は、通常 <code>L·dI/dt + R·I = −dΦ/dt</code> で自分で決まります ——
磁束に駆動されるコイルであり、定電流源ではありません。</p>
<p>プログラムに <code>I = ...</code> を書いた瞬間、その回路の電流は<b>プログラムに渡され</b>、
理想電流源になります。RL 方程式はもう上書きしません。I を書かないプログラム（巻数だけ変えるなど）は
RL の計算に影響しません。</p>
<p class="dim">混乱しやすい理由：引き継ぐ前は、プログラムが設定した I を RL が毎フレーム引き戻します。
巻数が少ないほど自己インダクタンスが小さく（L ∝ N²）、引き戻しが速いので
「巻数が少ないと電流が妨げられる」ように見えます。実際に小さくなっているのは時定数 τ = L/R です。</p>

<h3>ほぼ確実に踏む落とし穴</h3>
<p>コードは毎フレーム 1 回なので、<code>while True: Angle += 1</code> は<b>無限ループ</b>です。
「ずっと回したい」なら <code>Angle += 1</code> と書くだけ —— 毎フレーム 1 度ずつ増えて回り続けます。</p>
<p class="dim">無限ループを書いてもページは固まりません：2 万ステップで止まり、
<code>Angle += 1</code> に変えるよう表示します。</p>
<p class="dim">プログラムの有無・実行中かどうかは右クリックメニューに出ます（「プログラムを編集…（実行中）」）。
元に戻す（Ctrl+Z）とプログラムも一緒に戻ります。</p>

<h3>どの数字を信じてよいか</h3>
<p>このプロジェクトの決まりは<b>独立した基準と照合していない結論は検証済みとしない</b>ことです。正直に並べます。</p>
<table>
<tr><th>安心してよい</th><th>根拠</th></tr>
<tr><td>静電場・導体・誘電体</td><td>平行板の一様性 0.02%、界面での D の連続性 1.000</td></tr>
<tr><td>導線の磁場</td><td>無限長導線 3e-7、円環の軸上 4e-4</td></tr>
<tr><td>回路の磁束 Φ</td><td>一様場 Φ=B₀πR² 誤差 3e-4、相互インダクタンス 1.3e-3</td></tr>
<tr><td>自己インダクタンス L</td><td>解析式、誤差 0</td></tr>
<tr><td>誘導電流の向き</td><td>レンツの法則 19/19 で符号が反転</td></tr>
<tr><td>ファラデーの法則</td><td>独立な 2 経路が 0.23% で一致</td></tr>
<tr><td>運動電荷の磁場</td><td>μ₀qv×r̂/4πr² に対して 2e-16、速度反転で正確に符号反転</td></tr>
<tr><td>変位電流の磁場</td><td>∂Bz/∂y = μ₀ε₀Ėx を直接検証、誤差 0</td></tr>
</table>
<p class="dim">運動電荷と変位電流の作る磁場は<b>導線より 10 桁小さい</b>
（1 pC が 4 m/s で飛ぶと 10 mm で 4e-15 T、1 A の導線は 2e-5 T）。
これは実際の物理的な大きさで、計算違いではありません。見たいときは導線と背景 B を消して
それだけにしてください —— 磁場の記号は視野内の相対的な強さで自動的に拡大されます。</p>
<p class="dim">未検証：等電位線の<b>数値位置</b>（形は合うが 0.5 程度のずれが未解明）、
誘導電場の<b>1 点の読み</b>（周回積分は正確、1 点には独立基準がない）、非円形回路の自己インダクタンスは
「等周長の円」で近似するので桁の目安程度です。</p>
<p class="dim"><b>帯電した物体をドラッグすると本当に磁場が生まれます</b>：B = v×E/c²、E は自身の電場。
手を離して止まれば磁場も消えます —— 静止した電荷に磁場はないのであって、描いていないわけではありません。</p>
<p class="dim">磁場の発生源は 4 つ：背景 B0、導線電流、運動電荷、そして電場が時間変化することで生じる<b>変位電流</b>
（背景 E のスライダーを動かすと、その変化自体が磁場を作ります）。</p>
`
});
