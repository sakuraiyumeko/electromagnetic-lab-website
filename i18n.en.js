/*! EMLAB · English dictionary. Key layout is documented at the top of webfun/i18n.js
    Areas: top. (bar) / panel. (side panel) / preset. (scenes) / ctx. (context menu)
           / prog. (program box) / unit. (readout units) / help. (instructions) */
WebfunI18n.add('en', {
  /* ── top bar ── */
  'top.title': 'EMLAB · Electromagnetic Lab',
  'top.sub': 'Electromagnetic Lab',
  'top.charges': 'Charges',
  'top.particles': 'Particles',

  /* ── side panel ── */
  'panel.tools': 'Tools',
  'panel.select': 'Select',
  'panel.selectTitle': 'Click or drag a selection box (Delete removes the selection)',
  'panel.toolPos': 'Positive charge',
  'panel.toolNeg': 'Negative charge',
  'panel.wall': 'Metal wall',
  'panel.dielectric': 'Dielectric block',
  'panel.beam': 'Electron beam',
  'panel.probe': 'Test charge',
  'panel.wires': 'Wires',
  'panel.seg': 'Segment',
  'panel.segTitle': 'Drag two points',
  'panel.line': 'Line',
  'panel.lineTitle': 'One click — infinite length',
  'panel.circle': 'Circle',
  'panel.circleTitle': 'Drag the radius out of the centre',
  'panel.poly': 'Polygon',
  'panel.polyTitle': 'Click point by point, return to the start to close',
  'panel.pcharge': 'Charge',
  'panel.mass': 'Mass',
  'panel.life': 'Lifetime',
  'panel.trail': 'Trail',
  'panel.probeNote': 'Drag with the "Test charge" tool — releasing launches it',
  'panel.efield': 'Background E field',
  'panel.magnitude': 'Magnitude',
  'panel.direction': 'Direction',
  'panel.bfield': 'Background B field',
  'panel.into': 'Into the screen ⊗',
  'panel.out': 'Out of the screen ⊙',
  'panel.wallParams': 'Wall parameters',
  'panel.show': 'Display',
  'panel.grid': 'Grid',
  'panel.equi': 'Equipotentials',
  'panel.arrow': 'E field dir',
  'panel.lines': 'Field lines',
  'panel.sigma': 'Induced charge',
  'panel.glow': 'E field glow',
  'panel.bmag': 'B direction',
  'panel.eind': 'Induced E-field',
  'panel.cdot': 'Current dots',
  'panel.probeTool': 'Probe',
  'panel.probeToolTitle': 'Click to drop a probe; right-click to choose what it reads',
  'ctx.bg': 'Background field',
  'ctx.bgE': 'E magnitude',
  'ctx.bgEdir': 'E direction',
  'ctx.bgB': 'B field',
  'ctx.bgProg': 'Program…',
  'ctx.bgClear': 'Clear everything',
  'prog.title.bg': 'Background field program',
  'prog.hint.bg': 'Drive the background field: E0 / Edir / B0. E.g. E0 = 200 * sin(2*pi*t)',
  'ctx.chart': 'Chart…',
  'chart.xaxis': 'x axis',
  'chart.title': 'History',
  'ctx.probe': 'Probe',
  'ctx.probeOn': 'Show values',
  'ctx.probeOff': 'Hide values',
  'ctx.probeFields': 'Read which quantities',
  'field.phi': 'potential phi',
  'field.E': 'field |E|',
  'field.Ex': 'component Ex',
  'field.Ey': 'component Ey',
  'field.Bz': 'flux density Bz',
  'field.Eind': 'induced |Eind|',
  'panel.reset': 'Reset',
  'panel.pause': 'Pause',
  'panel.resume': 'Resume',

  /* ── preset scenes (buttons + captions) ── */
  'preset.menu': 'Scenes',
  'preset.clear': 'Clear the scene',
  'preset.capIdle': 'Build your own: left click places, right click edits',
  'preset.dipole': 'Dipole',
  'preset.cage': 'Faraday cage',
  'preset.mirror': 'Method of images',
  'preset.tip': 'Point effect',
  'preset.uniform': 'Uniform field',
  'preset.capacitor': 'Parallel-plate capacitor',
  'preset.focus': 'Magnetic focusing',
  'preset.selector': 'Velocity selector',
  'preset.wire1': 'Straight wire',
  'preset.wire2': 'Two parallel wires',
  'preset.coil': 'Circular coil',
  'preset.transformer': 'Transformer',
  'preset.cap.dipole': 'Dipole: the field lines of the two charges join head to tail; the equipotentials are circles orthogonal to them',
  'preset.cap.cage': 'Faraday cage: induced charge on the outer surface cancels the external field, leaving no field inside',
  'preset.cap.focus': 'Magnetic focusing: electrons circle in a uniform field, and the speed sets the cyclotron radius',
  'preset.cap.uniform': 'Uniform field: field lines refract at the dielectric interface, the more so the larger εr is',
  'preset.cap.mirror': 'Method of images: the induced charge on the grounded plate is equivalent to one mirror charge behind it',
  'preset.cap.tip': 'Point effect: where the curvature is high, the charge density and the field strength are high too',
  'preset.cap.selector': 'Velocity selector: only particles with v = E/B feel no force and pass straight through',
  'preset.cap.capacitor': 'Parallel-plate capacitor: uniform field between the plates, fringing outwards at the edges',
  'preset.cap.wire1': 'Straight wire: the field forms concentric circles around the wire, B ∝ I/r (right-hand rule)',
  'preset.cap.wire2': 'Two parallel wires: opposing currents add up in between, parallel currents cancel there',
  'preset.cap.coil': 'Circular coil: integrating around the whole loop, the field is strongest on the axis and reversed outside',
  'preset.cap.transformer': 'AC in the primary; the closed 200-turn outer loop (R=1Ω) induces a current in antiphase with the primary — a transformer',

  /* ── context menu ── */
  'ctx.selected': '{0} objects selected',
  'ctx.delete': 'Delete',
  'ctx.chargePos': 'Positive charge',
  'ctx.chargeNeg': 'Negative charge',
  'ctx.chargeQ': 'Charge q',
  'ctx.flip': 'Flip polarity',
  'ctx.emitter': 'Electron beam',
  'ctx.speed': 'Speed',
  'ctx.rate': 'Rate',
  'ctx.particleMass': 'Particle mass',
  'ctx.particleLife': 'Particle lifetime',
  'ctx.direction': 'Direction',
  'ctx.charge': 'Charge',
  'ctx.positive': 'Positive',
  'ctx.negative': 'Negative',
  'ctx.wireHead': 'Current-carrying wire · {0}',
  'ctx.powerOff': 'no current',
  'ctx.turnsSuffix': ' × {0} turns',
  'ctx.current': 'Current',
  'ctx.radius': 'Radius',
  'ctx.length': 'Length',
  'ctx.angle': 'Angle',
  'ctx.infinite': 'Infinite',
  'ctx.yes': 'Yes',
  'ctx.no': 'No',
  'ctx.turnsN': 'Turns N',
  'ctx.turnsVal': '{0} turns',
  'ctx.resistance': 'Resistance R',
  'ctx.closeLoop': 'Closed loop',
  'ctx.openLoop': 'Open the loop',
  'ctx.reverse': 'Reverse',
  'ctx.powerOn': 'Power on',
  'ctx.powerCut': 'Power off',
  'ctx.wallCond': 'Metal wall (conductor)',
  'ctx.wallDielectric': 'Dielectric block',
  'ctx.epsr': 'Permittivity εr',
  'ctx.grounded': 'Grounded',
  'ctx.toDielectric': 'Make dielectric',
  'ctx.toMetal': 'Make metal',
  'ctx.progEdit': 'Edit program… ({0})',
  'ctx.progRunning': 'running',
  'ctx.progPaused': 'paused',
  'ctx.progNew': 'Program…',

  /* ── program box ── */
  'prog.title': 'Program',
  'prog.title.bg': 'Background field program',
  'prog.helpTitle': 'Programming docs',
  'prog.close': 'Close (without saving)',
  'prog.srcPh': 'Runs once per frame. For example:\nI = 3 * sin(2 * pi * t)',
  'prog.save': 'Save',
  'prog.done': 'Done',
  'prog.saved': 'Saved',
  'prog.confirm': 'The program is not saved yet — closing loses it.',
  'prog.confirmYes': 'Discard and close',
  'prog.confirmNo': 'Keep editing',
  'prog.titleFor': '{0} · program',
  'prog.el.wire': 'Current-carrying wire',
  'prog.el.charge': 'Point charge',
  'prog.el.emitter': 'Electron beam',
  'prog.el.wall': 'Wall / dielectric',
  'prog.el.generic': 'Element',
  'prog.varsNote': 'Quantities are SI. Positions and sizes use world coordinates in mm (the mm on the scale bar).',
  'prog.doc.bg.bgE0': 'E magnitude',
  'prog.doc.bg.bgEdir': 'E direction',
  'prog.doc.bg.bgB0': 'B magnitude (out of screen)',
  'prog.doc.bg.bgBsign': 'B sign: +1 out of screen, -1 into it',
  'prog.ex.bg.ac': 'Alternating field',
  'prog.ex.bg.rot': 'Rotate steadily',
  'prog.ex.bg.drift': 'Rotate and fade',
  'prog.ex.bg': 'Example: alternating field',
  'prog.doc.var': 'Variable',
  'prog.doc.meaning': 'Meaning',
  'prog.doc.unit': 'Unit',
  'prog.doc.time': 'Simulation time',
  'prog.doc.wire.I': 'Current; the sign is the direction',
  'prog.doc.wire.turns': 'Turns',
  'prog.doc.wire.R': 'Coil resistance',
  'prog.doc.wire.len': 'Wire length',
  'prog.doc.wire.ang': 'Wire angle',
  'prog.doc.wire.xy': 'Centre position',
  'prog.doc.wire.r': 'Radius (circular loop)',
  'prog.doc.emitter.Angle': 'Emission direction',
  'prog.doc.emitter.speed': 'Initial speed',
  'prog.doc.emitter.rate': 'Particles emitted per second',
  'prog.doc.emitter.mass': 'Particle mass',
  'prog.doc.emitter.life': 'Particle lifetime',
  'prog.doc.emitter.q': 'Particle charge',
  'prog.doc.emitter.xy': 'Position',
  'prog.doc.charge.q': 'Charge (equivalent line charge density)',
  'prog.doc.charge.xy': 'Position',
  'prog.doc.wall.eps': 'Relative permittivity',
  'prog.doc.wall.xy': 'Top-left corner',
  'prog.doc.wall.wh': 'Width / height',
  'prog.ex.wire.ac': 'AC, I = 3sin(2πt)',
  'prog.ex.wire.swap': 'Reverse every 2 s',
  'prog.ex.wire.ramp': 'Linear ramp',
  'prog.ex.emitter.spin': 'Keep spinning',
  'prog.ex.emitter.swing': 'Swing back and forth',
  'prog.ex.emitter.accel': 'Spin faster and faster',
  'prog.ex.charge.osc': 'Horizontal oscillation',
  'prog.ex.charge.circle': 'Draw a circle',
  'prog.ex.charge.pulse': 'Pulsing charge',
  'prog.ex.wall.eps': 'Pulsing permittivity',
  'prog.ex.wall.move': 'Move left and right',
  'prog.e.badNum': 'Line {0}: cannot read that number',
  'prog.e.badSymbol': 'Line {0}: unknown symbol "{1}"',
  'prog.e.indent': 'Line {0}: the indentation does not line up (it must match the block above)',
  'prog.e.missingOp': 'Missing "{0}" here',
  'prog.e.trailing': 'Something extra after this line',
  'prog.e.emptyBlock': 'Nothing after the colon',
  'prog.e.forVar': 'for needs a loop variable name',
  'prog.e.forIn': 'Usage: for <var> in range(...)',
  'prog.e.exprEnd': 'The expression is incomplete',
  'prog.e.badExpr': 'Cannot read this (a bracket or an equals sign missing?)',
  'prog.e.empty': 'The program is empty',
  'prog.e.nan': 'The result is not a number (division by zero, or a function out of range?)',
  'prog.e.noVar': 'No such variable: {0}',
  'prog.e.unknownNode': 'Internal error: unknown node {0}',
  'prog.e.unknownStmt': 'Internal error: unknown statement {0}',
  'prog.e.rangeOnly': 'for can only iterate over range(...)',
  'prog.e.stepZero': 'the range step cannot be 0',
  'prog.e.noFunc': 'No such function: {0}',
  'prog.e.toomany': 'Stopped after {0} steps without finishing. This code runs automatically once per frame — to keep doing something, just write (for example) Angle += 1; you do not need while True.',

  /* ── readout units (used by the variable table) ── */
  'unit.turns': 'turns',
  'unit.deg': 'deg',
  'unit.perSec': '1/s',
  'unit.dimensionless': '—',

  /* ── instructions ── */
  'help.title': 'Instructions',
  'help.close': 'Close (Esc)',
  'help.btn': 'Help',
  'help.btnTitle': 'Instructions (?)',
  'help.missing': '<h3>The instructions did not load</h3><p><code>help.js</code> is missing. Make sure it sits in the same directory as index.html.</p>',

  'help.bg': `<h3>Background field programming</h3>
<p>This box runs once per frame and drives four variables — the scriptable version of the three sliders in the right-click background menu.</p>
<table>
<tr><th>Variable</th><th>Meaning</th><th>Unit</th></tr>
<tr><td><code>E0</code></td><td>Background E magnitude</td><td>V/m</td></tr>
<tr><td><code>Edir</code></td><td>E direction, 0° points along +x</td><td>deg</td></tr>
<tr><td><code>B0</code></td><td>Background B magnitude, out of screen</td><td>T</td></tr>
<tr><td><code>Bsign</code></td><td><code>+1</code> out of screen, <code>-1</code> into it</td><td>±1</td></tr>
<tr><td><code>t</code></td><td>Simulation time (read-only)</td><td>s</td></tr>
</table>

<h3>What you can write</h3>
<p>Same syntax as the element programmer: assignment, <code>+= -= *= /=</code>, <code>if</code>,
<code>while</code>, <code>for</code>, arithmetic, comparisons, <code>and or not</code>, parentheses,
and functions like <code>sin cos sqrt min max abs atan2</code>.</p>
<p class="dim">No strings, lists or user functions — this box tunes parameters, it is not a general-purpose language.</p>

<h3>Ready-to-use examples</h3>
<p><b>Alternating field</b> (0.5 Hz)</p>
<pre>E0 = 200 * sin(2 * pi * t)</pre>

<p><b>Steady rotation</b> (one turn every 2 s)</p>
<pre>Edir = 180 * t</pre>

<p><b>Rotate while fading</b></p>
<pre>E0 = 300 * exp(-0.3 * t)
Edir = 120 * t</pre>

<p><b>Square-wave reversal</b> (using <code>if</code>)</p>
<pre>if sin(2 * pi * t) &gt; 0:
    Edir = 0
else:
    Edir = 180</pre>

<h3>Things to know</h3>
<ul>
<li><b>Runs every frame.</b> So <code>while True: Edir += 1</code> would hang and gets stopped —
just write <code>Edir += 1</code>, it advances by itself each frame.</li>
<li><b>Once a program is set, the sliders stop working</b> (the program overwrites them next frame).
Clear the box and save to hand control back.</li>
<li><b>A changing background E induces a magnetic field</b> (displacement current), so you will see
induced field appear while dragging the E slider. That is real physics, not a bug.</li>
<li><b>Equipotential spacing</b> snaps to 1 / 2 / 5 × 10ⁿ as the field strength changes —
it stays fixed within one order of magnitude.</li>
</ul>
`,
  'help.body': `<h3>What this is</h3>
<p>A two-dimensional electromagnetic sandbox. The electric field is <b>solved from Poisson's equation every frame</b>; the magnetic field is the superposition of the <b>piecewise Biot–Savart field of the wires</b>
and the <b>v×E/c² field of moving charges</b>; the particles follow the <b>Lorentz force with a Boris pusher</b>.
Every number on screen is really computed — there is no canned animation.</p>
<p class="dim">Note that this is "2.5D": the charges are infinite line charges perpendicular to the screen and the wires lie in the plane.
So the electric field falls off as 1/r and the magnetic field is perpendicular to the screen, which is not the 3-D case.</p>

<h3>What is on the screen</h3>
<ul>
<li><b>Blue glow</b>: electric field strength — the brighter, the stronger.</li>
<li><b>Bright rings</b>: equipotential lines (points at the same potential); neighbouring lines differ by the same voltage.</li>
<li><b>Small arrows</b>: the direction of the electric field, larger arrows meaning a stronger field.</li>
<li><b>Thin curves</b>: field lines, starting on positive charges and ending on negative ones.</li>
<li><b>⊙ / ⊗ marks</b>: the magnetic field coming out of / into the screen, with the flux density as a number beside it.</li>
<li><b>Scale bar, bottom right</b>: the real length at the current zoom.</li>
<li><b>φ / |E| / εr in the top bar</b>: potential, field strength and relative permittivity under the cursor.</li>
</ul>

<h3>Mouse and keyboard</h3>
<table>
<tr><td>Left drag</td><td>Place objects with the current tool</td></tr>
<tr><td>Right-click an object</td><td>Open the property menu (charge, current, turns, resistance…)</td></tr>
<tr><td>Drag an object</td><td>Move it. Move a wire and its magnetic field changes, which induces an E-field</td></tr>
<tr><td>Wheel</td><td>Zoom</td></tr>
<tr><td>Middle drag / Space+drag</td><td>Pan</td></tr>
<tr><td>Ctrl+Z / Ctrl+Y</td><td>Undo / redo</td></tr>
<tr><td>Space</td><td>Pause / resume</td></tr>
<tr><td>Del</td><td>Delete the object under the cursor</td></tr>
<tr><td>⧉ at the bottom left</td><td>The copied link carries the whole tabletop</td></tr>
</table>

<h3>The right-hand panel</h3>
<ul>
<li><b>Tools</b>: choose what a click places. It stays selected until you switch tools.</li>
<li class="dim"><b>Polygon wire</b>: click point by point, with a dashed rubber band running from the last point to the cursor;
click once the position looks right. Click back on the starting point (the dot grows and turns green) to close it; <kbd>Esc</kbd> or switching tools gives up.</li>
<li><b>Test charge</b>: mass, lifetime, trail length. The mass decides how fast the same force can push it.</li>
<li><b>Background E</b>: adds a uniform external field to the whole space (magnitude + direction).</li>
<li class="dim"><b>Background fields are in the right-click menu now</b>: right-click empty space to set magnitude and direction. For a time-varying field open “Program…” there — <code>E0 = 200 * sin(2 * pi * t)</code> gives an alternating field.</li>
<li><b>Wall parameters</b>: the potential / permittivity used when you place a wall.</li>
<li><b>Display</b>: grid, equipotentials, field direction, field lines, induced charge, magnetic field direction,
induced E-field, current dots — each one toggled separately.</li>
</ul>
<p class="dim">Every section header can be collapsed and the state is remembered.</p>
<p class="dim">The <b>number box beside a slider accepts arbitrarily large values</b> — the slider only does the coarse adjustment.
When a value is beyond the slider's range the slider stays at its end and the parameter follows what you typed.
Only the physical lower bounds still apply (mass, lifetime ≥ 1, trail ≥ 0).</p>

<h3>What a "closed loop" is</h3>
<p>Right-click a wire and there is a <b>closed loop</b> item in the menu.</p>
<ul>
<li><b>Unticked</b>: it is only a current-carrying line; you set the current and it stays fixed.</li>
<li><b>Ticked</b>: it becomes a <b>real circuit</b> — the program computes its self-inductance L and, with the resistance R you set,
solves <code>L·dI/dt + R·I = −dΦ/dt</code>. Whenever the magnetic flux others produce changes, it induces a current by itself.</li>
</ul>
<p>To see the effect, pick the "transformer" preset: the primary coil carries AC, and the closed 200-turn secondary around it induces
a current in antiphase with the primary (Lenz's law).</p>
<p class="dim">Without a tick on closed loop the secondary never moves — this is the most common source of confusion.</p>

<h3>12 presets</h3>
<p>Pick one from "Scenes ▾" in the top left; each is a prepared experiment whose parameters you can tune straight away:</p>
<ul>
<li><b>Dipole</b>: one positive and one negative charge; watch the field lines join head to tail.</li>
<li><b>Faraday cage</b>: a grounded metal cavity where the field inside is zero.</li>
<li><b>Method of images</b>: a point charge plus a grounded plate.</li>
<li><b>Point effect</b>: field concentration at the edge of a conductor.</li>
<li><b>Uniform field</b>: a background field plus a dielectric slab; watch the lines refract at the interface.</li>
<li><b>Parallel-plate capacitor</b>: a uniform field between the plates, spreading out at the edges.</li>
<li><b>Magnetic focusing / velocity selector</b>: charged particles circling in a magnetic field, and filtered by E×B.</li>
<li><b>Straight wire / two parallel wires / circular coil</b>: the magnetic field of three current distributions.</li>
<li><b>Transformer</b>: the induced current in the primary and secondary coils.</li>
</ul>

<h3>The program box: let an element move by itself</h3>
<p>Right-click any element → <b>Program…</b>, and a few lines of code control it. <b>Opening the program box pauses the simulation</b>;
the change takes effect once you press <b>Save</b> or <b>Done</b>.</p>
<p>The code runs <b>once per frame</b> and <code>t</code> is the simulation time in seconds. So
<code>I = 3 * sin(2 * pi * t)</code> turns the wire into an AC circuit.</p>

<h3>The three buttons</h3>
<table>
<tr><th>Button</th><th>Effect</th></tr>
<tr><td><b>Save</b></td><td>Stores it and applies it at once; the panel stays open so you can keep editing</td></tr>
<tr><td><b>Done</b></td><td>Stores it and closes the panel</td></tr>
<tr><td><b>×</b> in the top right</td><td>Closes <b>without saving</b>. If you changed something it asks first, so a slip of the mouse costs nothing</td></tr>
</table>
<p class="dim">If you close with <b>×</b>, this round of edits is lost and the element stays as it was.</p>

<h3>Syntax</h3>
<p>Python style, where <b>indentation is the nesting</b> (an indented block after a colon means "under this condition"):</p>
<pre>I = 3 * sin(2 * pi * t)

if t &gt; 2:
    I = 0
else:
    I = 3</pre>
<p><b>Supported</b>: <code>= += -= *= /=</code>, <code>if / elif / else</code>,
<code>while</code>, <code>for i in range(n)</code>, the four arithmetic operators, comparisons,
<code>and or not</code>, brackets.</p>
<p><b>Functions</b>: <code>sin cos tan asin acos atan atan2 sqrt abs exp log
floor ceil round min max clamp sign deg rad hypot</code>, plus the constants <code>pi</code> and <code>e</code>.</p>
<p class="dim">No strings, lists or user-defined functions — a mistake reports which line and what is wrong with it,
rather than quietly computing something else.</p>

<h3>What each element exposes</h3>
<p>Every physical quantity is SI. <b>Positions and sizes use world coordinates in mm</b> (the mm on the scale bar),
which is what the whole lab's geometry uses. The only shared variable is <code>t</code> (simulation time, s).</p>
<table>
<tr><th>Element</th><th>Variable</th><th>Meaning</th><th>Unit</th></tr>
<tr><td rowspan="7">Current-carrying wire</td><td><code>I</code></td><td>Current; the sign is the direction</td><td>A</td></tr>
<tr><td><code>turns</code></td><td>Turns</td><td>turns</td></tr>
<tr><td><code>R</code></td><td>Coil resistance</td><td>Ω</td></tr>
<tr><td><code>len</code> / <code>ang</code></td><td>Length / angle</td><td>mm / deg</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>Centre position</td><td>mm</td></tr>
<tr><td><code>r</code></td><td>Radius (circular loop)</td><td>mm</td></tr>
<tr><td></td><td></td><td></td></tr>
<tr><td rowspan="7">Electron beam</td><td><code>Angle</code></td><td>Emission direction</td><td>deg</td></tr>
<tr><td><code>speed</code></td><td>Initial speed</td><td>m/s</td></tr>
<tr><td><code>rate</code></td><td>Particles emitted per second</td><td>1/s</td></tr>
<tr><td><code>mass</code></td><td>Particle mass</td><td>× 1e-12 kg</td></tr>
<tr><td><code>life</code></td><td>Particle lifetime</td><td>s</td></tr>
<tr><td><code>q</code></td><td>Particle charge</td><td>× 1 pC</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>Position</td><td>mm</td></tr>
<tr><td rowspan="2">Point charge</td><td><code>q</code></td><td>Charge (equivalent line charge density)</td><td>× 1 nC/m</td></tr>
<tr><td><code>x</code> / <code>y</code></td><td>Position</td><td>mm</td></tr>
<tr><td rowspan="2">Wall / dielectric</td><td><code>eps</code></td><td>Relative permittivity</td><td>dimensionless</td></tr>
<tr><td><code>x</code>/<code>y</code>/<code>w</code>/<code>h</code></td><td>Top-left corner, width, height</td><td>mm</td></tr>
</table>

<h3>Who owns the current of a closed loop</h3>
<p>For a wire marked <b>closed loop</b>, the current is normally solved from <code>L·dI/dt + R·I = −dΦ/dt</code>
by itself — it is a coil driven by magnetic flux, not a constant current source.</p>
<p>As soon as your program writes <code>I = ...</code>, that loop's current is <b>handed over to the program</b>,
which makes it an ideal current source; the RL equation no longer overrides it. A program that never writes I (one that only changes the turns, say)
leaves the RL integration alone.</p>
<p class="dim">Why this confuses people: before the hand-over, the RL equation pulls your program's I back every frame.
Fewer turns means less self-inductance (L ∝ N²), so it pulls back faster, and it looks as though "fewer turns obstruct the current more".
What actually shrank is the time constant τ = L/R.</p>

<h3>The pitfall almost everyone hits</h3>
<p>The code runs once per frame, so <code>while True: Angle += 1</code> is an <b>infinite loop</b>.
For the "keep turning" you want, just write <code>Angle += 1</code> — one more per frame, which keeps turning forever.</p>
<p class="dim">Writing an infinite loop for real will not freeze the page either: it stops after 20 000 steps
and shows this message telling you to change it to <code>Angle += 1</code>.</p>
<p class="dim">Whether an element has a program and whether it is running is spelled out in the right-click menu ("Edit program… (running)").
Undo (Ctrl+Z) rolls the program back as well.</p>

<h3>Which numbers you can trust</h3>
<p>The rule in this project is: <b>a conclusion that has not been checked against an independent reference does not count as verified</b>. Here is the honest list.</p>
<table>
<tr><th>Safe to trust</th><th>Basis</th></tr>
<tr><td>Electrostatics, conductors, dielectrics</td><td>Parallel-plate uniformity 0.02%, D continuous across the interface to 1.000</td></tr>
<tr><td>Wire magnetic field</td><td>Infinite wire 3e-7, loop axis 4e-4</td></tr>
<tr><td>Loop flux Φ</td><td>Uniform field Φ=B₀πR² error 3e-4, mutual inductance 1.3e-3</td></tr>
<tr><td>Self-inductance L</td><td>Analytic formula, error 0</td></tr>
<tr><td>Direction of the induced current</td><td>Lenz's law, sign flipped 19/19</td></tr>
<tr><td>Faraday's law</td><td>Two independent routes agree to 0.23%</td></tr>
<tr><td>Magnetic field of a moving charge</td><td>2e-16 against μ₀qv×r̂/4πr², exact sign flip when the velocity reverses</td></tr>
<tr><td>Magnetic field of the displacement current</td><td>∂Bz/∂y = μ₀ε₀Ėx checked directly, error 0</td></tr>
</table>
<p class="dim">The magnetic fields of moving charges and of displacement currents are <b>10 orders of magnitude smaller than a wire's</b>
(1 pC flying past at 4 m/s gives 4e-15 T at 10 mm, whereas a 1 A wire gives 2e-5 T).
That is the real physical magnitude, not a computation error. To see them, remove the wires and the background B and
leave only them — the field marks then rescale automatically to the relative strength within the view.</p>
<p class="dim">Not verified: the <b>numerical position</b> of the equipotential lines (the shape is right, but a deviation of about 0.5 is unexplained);
<b>single-point readings</b> of the induced E-field (the loop integral is accurate, a single point has no independent reference); the self-inductance of
non-circular loops uses an "equal-perimeter circle" approximation and is only good to an order of magnitude.</p>
<p class="dim"><b>Dragging a charged object really does produce a magnetic field</b>: B = v×E/c², with E taken from its own field.
Stop and let go and the field goes away with the motion — a charge at rest simply has no magnetic field; it is not that we failed to draw it.</p>
<p class="dim">The magnetic field now has four sources: the background B0, the wire currents, moving charges, and the <b>displacement current</b>
produced by an electric field that changes with time (so dragging the background E slider makes that very change generate a field).</p>
`
});
