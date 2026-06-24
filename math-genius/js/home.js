/**
 * Home Page Script — Math Genius Offline
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const mathInput    = document.getElementById('mathInput');
  const solveBtn     = document.getElementById('solveBtn');
  const clearInputBtn = document.getElementById('clearInputBtn');
  const resultCard   = document.getElementById('resultCard');
  const resultExpr   = document.getElementById('resultExpr');
  const resultValue  = document.getElementById('resultValue');
  const resultSteps  = document.getElementById('resultSteps');
  const copyBtn      = document.getElementById('copyResultBtn');
  const favBtn       = document.getElementById('favResultBtn');
  const exportBtn    = document.getElementById('exportResultBtn');
  const recentList   = document.getElementById('recentHistory');
  const solverSection = document.getElementById('solverSection');
  const panelsContainer = document.getElementById('panels');

  let lastResult = null;

  /* ---- Chip inserts ---- */
  document.querySelectorAll('.chip[data-insert]').forEach(chip => {
    chip.addEventListener('click', () => {
      const pos = mathInput.selectionStart;
      const val = mathInput.value;
      const insert = chip.dataset.insert;
      mathInput.value = val.slice(0, pos) + insert + val.slice(pos);
      mathInput.focus();
      mathInput.setSelectionRange(pos + insert.length, pos + insert.length);
    });
  });

  /* ---- Clear ---- */
  clearInputBtn.addEventListener('click', () => {
    mathInput.value = '';
    resultCard.classList.remove('visible');
    mathInput.focus();
  });

  /* ---- Solve ---- */
  function solve() {
    const input = mathInput.value.trim();
    if (!input) { Utils.toast('Please enter an expression', 'warning'); mathInput.focus(); return; }

    const btnText = solveBtn.innerHTML;
    solveBtn.innerHTML = '<div class="spinner"></div>';
    solveBtn.disabled = true;

    // slight delay for UX
    setTimeout(() => {
      solveBtn.innerHTML = btnText;
      solveBtn.disabled = false;

      const res = Solver.autoSolve(input);
      if (res.ok) {
        lastResult = { expression: input, result: res.result, steps: res.steps, type: res.type };
        showResult(lastResult);
        const settings = Storage.getSettings();
        if (settings.saveHistory) {
          Storage.addHistory(lastResult);
          loadRecent();
        }
      } else {
        Utils.toast(res.error || 'Could not solve', 'error');
        resultCard.classList.remove('visible');
      }
    }, 120);
  }

  solveBtn.addEventListener('click', solve);
  mathInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); solve(); }
  });

  /* ---- Show result ---- */
  function showResult(item) {
    const settings = Storage.getSettings();
    resultExpr.textContent  = item.expression;
    resultValue.textContent = Utils.formatNumber(item.result);
    resultCard.classList.add('visible');

    // Steps
    resultSteps.innerHTML = '';
    if (settings.showSteps && item.steps && item.steps.length) {
      const title = document.createElement('div');
      title.className = 'steps-title';
      title.innerHTML = '📝 Step-by-step solution';
      resultSteps.appendChild(title);
      item.steps.forEach((step, i) => {
        const div = document.createElement('div');
        div.className = 'step-item';
        div.style.animationDelay = `${i * 80}ms`;
        div.innerHTML = `<div class="step-num">${i + 1}</div><div class="step-text">${step}</div>`;
        resultSteps.appendChild(div);
      });
    }

    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---- Result action buttons ---- */
  copyBtn.addEventListener('click', () => {
    if (lastResult) Utils.copyToClipboard(lastResult.result);
  });

  favBtn.addEventListener('click', () => {
    if (!lastResult) return;
    const added = Storage.addFavorite(lastResult);
    if (added) {
      favBtn.textContent = '★';
      Utils.toast('Saved to favorites', 'success');
    } else {
      Utils.toast('Already in favorites', 'info');
    }
  });

  exportBtn.addEventListener('click', () => {
    if (lastResult) Utils.exportAsText(lastResult);
  });

  /* ---- Quick access cards ---- */
  document.querySelectorAll('.quick-card[data-solver]').forEach(card => {
    card.addEventListener('click', () => {
      const tab = card.dataset.solver;
      solverSection.classList.remove('hidden');
      activateSolverTab(tab);
      solverSection.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---- Solver tabs ---- */
  document.querySelectorAll('#solverTabs .solver-tab').forEach(btn => {
    btn.addEventListener('click', () => activateSolverTab(btn.dataset.tab));
  });

  function activateSolverTab(tab) {
    document.querySelectorAll('#solverTabs .solver-tab').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === tab)
    );
    renderSolverPanel(tab);
  }

  /* ---- Solver Panels Renderer ---- */
  function renderSolverPanel(tab) {
    panelsContainer.innerHTML = '';
    const panel = document.createElement('div');
    panel.className = 'solver-panel active';

    switch (tab) {
      case 'algebra':    panel.innerHTML = algebraHTML();    break;
      case 'geometry':   panel.innerHTML = geometryHTML();   break;
      case 'trig':       panel.innerHTML = trigHTML();       break;
      case 'stats':      panel.innerHTML = statsHTML();      break;
      case 'matrix':     panel.innerHTML = matrixHTML();     break;
      case 'fractions':  panel.innerHTML = fractionsHTML();  break;
      case 'percentage': panel.innerHTML = percentageHTML(); break;
      case 'converter':  panel.innerHTML = converterHTML();  break;
    }
    panelsContainer.appendChild(panel);
    bindPanelEvents(tab, panel);
  }

  /* ---- Panel Solve helper ---- */
  function panelSolve(res) {
    if (res.ok) {
      lastResult = { expression: '', result: res.result, steps: res.steps, type: res.type };
      showResult(lastResult);
      const settings = Storage.getSettings();
      if (settings.saveHistory) { Storage.addHistory(lastResult); loadRecent(); }
    } else {
      Utils.toast(res.error || 'Invalid input', 'error');
    }
  }

  function val(id) { return (document.getElementById(id) || {}).value || ''; }

  /* ---- ALGEBRA ---- */
  function algebraHTML() {
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Equation Solver</h3>
      <div class="flex gap-8 mb-12">
        <button class="solver-tab active" data-alg="linear" style="font-size:0.8rem;">Linear ax+b=0</button>
        <button class="solver-tab" data-alg="quadratic" style="font-size:0.8rem;">Quadratic ax²+bx+c=0</button>
      </div>
      <div id="linearForm">
        <div class="form-row">
          <div class="form-group"><label class="form-label">a (coefficient of x)</label><input id="linA" class="input-field" type="number" value="2" step="any"/></div>
          <div class="form-group"><label class="form-label">b (constant)</label><input id="linB" class="input-field" type="number" value="-6" step="any"/></div>
        </div>
        <p class="text-muted text-sm mt-12">Solves: <code>ax + b = 0</code></p>
      </div>
      <div id="quadForm" class="hidden">
        <div class="form-row triple">
          <div class="form-group"><label class="form-label">a (x²)</label><input id="quadA" class="input-field" type="number" value="1" step="any"/></div>
          <div class="form-group"><label class="form-label">b (x)</label><input id="quadB" class="input-field" type="number" value="-5" step="any"/></div>
          <div class="form-group"><label class="form-label">c (constant)</label><input id="quadC" class="input-field" type="number" value="6" step="any"/></div>
        </div>
        <p class="text-muted text-sm mt-12">Solves: <code>ax² + bx + c = 0</code></p>
      </div>
      <button class="btn btn-primary mt-16" id="solveAlgBtn">⚡ Solve Equation</button>
    </div>`;
  }

  function bindAlgebra(panel) {
    let mode = 'linear';
    panel.querySelectorAll('[data-alg]').forEach(btn => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.alg;
        panel.querySelectorAll('[data-alg]').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('linearForm').classList.toggle('hidden', mode !== 'linear');
        document.getElementById('quadForm').classList.toggle('hidden', mode !== 'quadratic');
      });
    });
    panel.querySelector('#solveAlgBtn').addEventListener('click', () => {
      if (mode === 'linear') {
        panelSolve(Solver.solveLinear(val('linA'), val('linB')));
      } else {
        panelSolve(Solver.solveQuadratic(val('quadA'), val('quadB'), val('quadC')));
      }
    });
  }

  /* ---- GEOMETRY ---- */
  function geometryHTML() {
    const shapes = [
      ['circle-area','Circle Area','r','Radius'],
      ['circle-circ','Circumference','r','Radius'],
      ['rect-area','Rectangle Area','w,h','Width,Height'],
      ['rect-perim','Rectangle Perimeter','w,h','Width,Height'],
      ['tri-area','Triangle Area (b,h)','b,h','Base,Height'],
      ['tri-heron','Triangle Heron','a,b,c','Side a,Side b,Side c'],
      ['pythagorean','Pythagorean (a,b→c)','a,b','Leg a,Leg b'],
      ['sphere-vol','Sphere Volume','r','Radius'],
      ['sphere-sa','Sphere Surface Area','r','Radius'],
      ['cyl-vol','Cylinder Volume','r,h','Radius,Height'],
      ['cone-vol','Cone Volume','r,h','Radius,Height'],
      ['trap-area','Trapezoid Area','a,b,h','Side a,Side b,Height'],
      ['ellipse-area','Ellipse Area','a,b','Semi-axis a,Semi-axis b'],
    ];
    const opts = shapes.map(([v,l]) => `<option value="${v}">${l}</option>`).join('');
    const inputs = shapes.map(([v,,params,labels]) => {
      const fields = params.split(',').map((p,i) => `<div class="form-group"><label class="form-label">${labels.split(',')[i]}</label><input id="geo_${p.trim()}_${v}" class="input-field geo-input" data-shape="${v}" data-param="${p.trim()}" type="number" value="5" step="any"/></div>`).join('');
      return `<div class="form-row geo-fields" id="geo_${v}" style="display:none">${fields}</div>`;
    }).join('');
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Geometry Formulas</h3>
      <div class="form-group mb-12"><label class="form-label">Shape / Formula</label><select id="geoShape" class="input-field">${opts}</select></div>
      ${inputs}
      <button class="btn btn-primary mt-16" id="solveGeoBtn">⚡ Calculate</button>
    </div>`;
  }

  function bindGeometry(panel) {
    const shapeSelect = panel.querySelector('#geoShape');
    function showShape(v) {
      panel.querySelectorAll('.geo-fields').forEach(f => f.style.display = 'none');
      const el = document.getElementById('geo_' + v);
      if (el) el.style.display = '';
    }
    showShape(shapeSelect.value);
    shapeSelect.addEventListener('change', () => showShape(shapeSelect.value));
    panel.querySelector('#solveGeoBtn').addEventListener('click', () => {
      const shape = shapeSelect.value;
      const params = {};
      document.querySelectorAll(`.geo-input[data-shape="${shape}"]`).forEach(el => {
        params[el.dataset.param] = parseFloat(el.value);
      });
      let res;
      const G = Solver.Geometry;
      switch (shape) {
        case 'circle-area':  res = G.circleArea(params.r);           break;
        case 'circle-circ':  res = G.circleCircumference(params.r);  break;
        case 'rect-area':    res = G.rectangleArea(params.w, params.h); break;
        case 'rect-perim':   res = G.rectanglePerimeter(params.w, params.h); break;
        case 'tri-area':     res = G.triangleArea(params.b, params.h); break;
        case 'tri-heron':    res = G.triangleHeron(params.a, params.b, params.c); break;
        case 'pythagorean':  res = G.pythagorean(params.a, params.b); break;
        case 'sphere-vol':   res = G.sphereVolume(params.r);         break;
        case 'sphere-sa':    res = G.sphereSurface(params.r);        break;
        case 'cyl-vol':      res = G.cylinderVolume(params.r, params.h); break;
        case 'cone-vol':     res = G.coneVolume(params.r, params.h); break;
        case 'trap-area':    res = G.trapezoidArea(params.a, params.b, params.h); break;
        case 'ellipse-area': res = G.ellipseArea(params.a, params.b); break;
        default: return Utils.toast('Unknown shape', 'error');
      }
      panelSolve(res);
    });
  }

  /* ---- TRIGONOMETRY ---- */
  function trigHTML() {
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Trigonometry</h3>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Function</label>
          <select id="trigFn" class="input-field">
            <option value="sin">sin</option><option value="cos">cos</option>
            <option value="tan">tan</option><option value="asin">arcsin</option>
            <option value="acos">arccos</option><option value="atan">arctan</option>
            <option value="sinh">sinh</option><option value="cosh">cosh</option>
            <option value="tanh">tanh</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Value</label>
          <input id="trigVal" class="input-field" type="number" value="45" step="any" />
        </div>
      </div>
      <p class="text-muted text-sm mt-12">Angle mode is set in <a href="pages/settings.html" style="color:var(--accent-primary)">Settings</a></p>
      <button class="btn btn-primary mt-16" id="solveTrigBtn">⚡ Calculate</button>
    </div>`;
  }

  function bindTrig(panel) {
    panel.querySelector('#solveTrigBtn').addEventListener('click', () => {
      panelSolve(Solver.solveTrig(val('trigFn'), val('trigVal')));
    });
  }

  /* ---- STATISTICS ---- */
  function statsHTML() {
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Statistics</h3>
      <div class="form-group">
        <label class="form-label">Numbers (separated by commas or spaces)</label>
        <textarea id="statsInput" class="input-field" rows="3"
          placeholder="e.g. 4, 8, 15, 16, 23, 42"></textarea>
      </div>
      <p class="text-muted text-sm">Calculates: mean, median, mode, range, std dev, variance, IQR</p>
      <button class="btn btn-primary mt-16" id="solveStatsBtn">⚡ Calculate</button>
    </div>`;
  }

  function bindStats(panel) {
    panel.querySelector('#solveStatsBtn').addEventListener('click', () => {
      const input = (document.getElementById('statsInput') || {}).value || '';
      panelSolve(Solver.solveStats(input));
    });
  }

  /* ---- MATRIX ---- */
  function matrixHTML() {
    const ops = [
      ['add','A + B'],['sub','A - B'],['mul','A × B'],
      ['det2','det(A) 2×2'],['det3','det(A) 3×3'],
      ['transpose','Transpose A'],['inverse2','Inverse A (2×2)'],
      ['scalar','Scalar × A'],
    ];
    const opts = ops.map(([v,l]) => `<option value="${v}">${l}</option>`).join('');
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Matrix Operations</h3>
      <div class="form-group mb-16">
        <label class="form-label">Operation</label>
        <select id="matOp" class="input-field">${opts}</select>
      </div>
      <div id="matInputs"></div>
      <button class="btn btn-primary mt-16" id="solveMatBtn">⚡ Calculate</button>
    </div>`;
  }

  function bindMatrix(panel) {
    const opSel = panel.querySelector('#matOp');
    const inputsDiv = panel.querySelector('#matInputs');

    function renderMatrixInputs() {
      const op = opSel.value;
      const needsB = ['add','sub','mul'].includes(op);
      const size = op === 'det3' ? 3 : 2;
      inputsDiv.innerHTML = '';
      if (op === 'scalar') {
        inputsDiv.innerHTML = `<div class="form-group mb-12"><label class="form-label">Scalar k</label><input id="matScalar" class="input-field" type="number" value="2" step="any"/></div>`;
      }
      inputsDiv.innerHTML += renderMatGrid('A', size);
      if (needsB) inputsDiv.innerHTML += renderMatGrid('B', size);
    }

    function renderMatGrid(name, size) {
      let html = `<div class="mb-12"><div class="form-label mb-12">Matrix ${name}</div><div class="matrix-grid" style="grid-template-columns:repeat(${size},1fr);gap:6px;">`;
      for (let i = 0; i < size; i++)
        for (let j = 0; j < size; j++)
          html += `<input class="matrix-cell" id="mat${name}_${i}_${j}" type="number" value="${i===j?1:0}" step="any"/>`;
      html += '</div></div>';
      return html;
    }

    function getMatrix(name, size) {
      return Array.from({ length: size }, (_, i) =>
        Array.from({ length: size }, (__, j) => parseFloat(document.getElementById(`mat${name}_${i}_${j}`).value || 0))
      );
    }

    renderMatrixInputs();
    opSel.addEventListener('change', renderMatrixInputs);

    panel.querySelector('#solveMatBtn').addEventListener('click', () => {
      const op = opSel.value;
      const size = op === 'det3' ? 3 : 2;
      const M = Solver.Matrix;
      let res;
      const A = getMatrix('A', size);
      try {
        switch (op) {
          case 'add':       res = M.add(A, getMatrix('B', size));       break;
          case 'sub':       res = M.subtract(A, getMatrix('B', size));  break;
          case 'mul':       res = M.multiply(A, getMatrix('B', size));  break;
          case 'det2':      res = M.determinant2(A);                    break;
          case 'det3':      res = M.determinant3(A);                    break;
          case 'transpose': res = M.transpose(A);                       break;
          case 'inverse2':  res = M.inverse2(A);                        break;
          case 'scalar':    res = M.scalarMultiply(A, parseFloat(document.getElementById('matScalar').value)); break;
          default: return Utils.toast('Unknown op', 'error');
        }
        panelSolve(res);
      } catch(e) { Utils.toast(e.message, 'error'); }
    });
  }

  /* ---- FRACTIONS ---- */
  function fractionsHTML() {
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Fraction Calculator</h3>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Numerator 1</label><input id="fn1" class="input-field" type="number" value="3" step="any"/></div>
        <div class="form-group"><label class="form-label">Denominator 1</label><input id="fd1" class="input-field" type="number" value="4" step="any"/></div>
      </div>
      <div class="form-group mb-12">
        <label class="form-label">Operation</label>
        <div class="flex gap-8" style="flex-wrap:wrap">
          <button class="solver-tab active" data-fop="+">+ Add</button>
          <button class="solver-tab" data-fop="-">− Subtract</button>
          <button class="solver-tab" data-fop="*">× Multiply</button>
          <button class="solver-tab" data-fop="/">÷ Divide</button>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Numerator 2</label><input id="fn2" class="input-field" type="number" value="1" step="any"/></div>
        <div class="form-group"><label class="form-label">Denominator 2</label><input id="fd2" class="input-field" type="number" value="2" step="any"/></div>
      </div>
      <button class="btn btn-primary mt-16" id="solveFracBtn">⚡ Calculate</button>
    </div>`;
  }

  function bindFractions(panel) {
    let fop = '+';
    panel.querySelectorAll('[data-fop]').forEach(btn => {
      btn.addEventListener('click', () => {
        fop = btn.dataset.fop;
        panel.querySelectorAll('[data-fop]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });
    panel.querySelector('#solveFracBtn').addEventListener('click', () => {
      panelSolve(Solver.solveFraction(
        parseFloat(val('fn1')), parseFloat(val('fd1')),
        fop,
        parseFloat(val('fn2')), parseFloat(val('fd2'))
      ));
    });
  }

  /* ---- PERCENTAGE ---- */
  function percentageHTML() {
    const types = [
      ['of','Find X% of Y'],['what','X is what % of Y'],
      ['change','% Change from A to B'],['add','Add X% to Y'],['sub','Subtract X% from Y'],
    ];
    const opts = types.map(([v,l]) => `<option value="${v}">${l}</option>`).join('');
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Percentage Calculator</h3>
      <div class="form-group mb-12">
        <label class="form-label">Type</label>
        <select id="pctType" class="input-field">${opts}</select>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label" id="pctLabel1">X (%)</label><input id="pctA" class="input-field" type="number" value="25" step="any"/></div>
        <div class="form-group"><label class="form-label" id="pctLabel2">Y (value)</label><input id="pctB" class="input-field" type="number" value="200" step="any"/></div>
      </div>
      <button class="btn btn-primary mt-16" id="solvePctBtn">⚡ Calculate</button>
    </div>`;
  }

  function bindPercentage(panel) {
    panel.querySelector('#solvePctBtn').addEventListener('click', () => {
      panelSolve(Solver.solvePercentage(val('pctType'), val('pctA'), val('pctB')));
    });
  }

  /* ---- CONVERTER ---- */
  function converterHTML() {
    const cats = Object.keys(Solver.UnitConverter.categories);
    const catOpts = cats.map(c => `<option value="${c}">${c.charAt(0).toUpperCase()+c.slice(1)}</option>`).join('');
    return `<div class="solver-form">
      <h3 class="section-title mb-12">Unit Converter</h3>
      <div class="form-group mb-12">
        <label class="form-label">Category</label>
        <select id="convCat" class="input-field">${catOpts}</select>
      </div>
      <div class="converter-row">
        <div class="form-group">
          <label class="form-label">Value</label>
          <input id="convVal" class="input-field" type="number" value="1" step="any"/>
        </div>
        <div class="converter-arrow" id="convSwap">⇄</div>
        <div class="form-group">
          <label class="form-label">Result</label>
          <input id="convResult" class="input-field" readonly style="cursor:default;background:var(--bg-input)"/>
        </div>
      </div>
      <div class="form-row mt-12">
        <div class="form-group"><label class="form-label">From</label><select id="convFrom" class="input-field"></select></div>
        <div class="form-group"><label class="form-label">To</label><select id="convTo" class="input-field"></select></div>
      </div>
      <button class="btn btn-primary mt-16" id="solveConvBtn">⚡ Convert</button>
    </div>`;
  }

  function bindConverter(panel) {
    const catSel   = panel.querySelector('#convCat');
    const fromSel  = panel.querySelector('#convFrom');
    const toSel    = panel.querySelector('#convTo');
    const swapBtn  = panel.querySelector('#convSwap');
    const convVal  = panel.querySelector('#convVal');
    const convRes  = panel.querySelector('#convResult');

    function populateUnits(cat) {
      const units = Solver.UnitConverter.categories[cat].units || [];
      [fromSel, toSel].forEach((sel, idx) => {
        sel.innerHTML = units.map((u, i) => `<option value="${u}" ${i===idx?'selected':''}>${u}</option>`).join('');
      });
      if (units.length > 1) toSel.selectedIndex = 1;
    }
    populateUnits(catSel.value);
    catSel.addEventListener('change', () => populateUnits(catSel.value));

    swapBtn.addEventListener('click', () => {
      const tmp = fromSel.value;
      fromSel.value = toSel.value;
      toSel.value = tmp;
    });

    function doConvert() {
      const res = Solver.UnitConverter.convert(convVal.value, fromSel.value, toSel.value, catSel.value);
      if (res.ok) {
        convRes.value = res.result;
        panelSolve(res);
      } else {
        Utils.toast(res.error, 'error');
      }
    }

    panel.querySelector('#solveConvBtn').addEventListener('click', doConvert);
    convVal.addEventListener('input', Utils.debounce(doConvert, 400));
  }

  /* ---- Bind all panels ---- */
  function bindPanelEvents(tab, panel) {
    switch (tab) {
      case 'algebra':    bindAlgebra(panel);    break;
      case 'geometry':   bindGeometry(panel);   break;
      case 'trig':       bindTrig(panel);       break;
      case 'stats':      bindStats(panel);      break;
      case 'matrix':     bindMatrix(panel);     break;
      case 'fractions':  bindFractions(panel);  break;
      case 'percentage': bindPercentage(panel); break;
      case 'converter':  bindConverter(panel);  break;
    }
  }

  /* ---- Load recent history ---- */
  function loadRecent() {
    const history = Storage.getHistory().slice(0, 5);
    if (!history.length) {
      recentList.innerHTML = `<div class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-title">No calculations yet</div>
        <div class="empty-desc">Start solving math problems above</div>
      </div>`;
      return;
    }
    recentList.innerHTML = history.map(item => `
      <div class="history-item" data-expr="${encodeURIComponent(item.expression)}" data-result="${encodeURIComponent(item.result)}">
        <div class="history-icon">🧮</div>
        <div class="history-content">
          <div class="history-expr">${item.expression}</div>
          <div class="history-result">= ${Utils.formatNumber(item.result)}</div>
        </div>
        <div class="history-time">${Utils.timeAgo(item.timestamp)}</div>
        <div class="history-actions">
          <button class="history-btn" data-action="copy" title="Copy">📋</button>
          <button class="history-btn" data-action="fav" title="Favorite">⭐</button>
        </div>
      </div>
    `).join('');

    recentList.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', e => {
        if (e.target.closest('.history-btn')) return;
        const expr = decodeURIComponent(item.dataset.expr);
        mathInput.value = expr;
        mathInput.scrollIntoView({ behavior: 'smooth' });
        solve();
      });
    });

    recentList.querySelectorAll('[data-action="copy"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const result = decodeURIComponent(btn.closest('.history-item').dataset.result);
        Utils.copyToClipboard(result);
      });
    });

    recentList.querySelectorAll('[data-action="fav"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const histItem = btn.closest('.history-item');
        Storage.addFavorite({
          expression: decodeURIComponent(histItem.dataset.expr),
          result: decodeURIComponent(histItem.dataset.result),
        });
        btn.textContent = '★';
        Utils.toast('Saved to favorites', 'success');
      });
    });

    Utils.staggerChildren(recentList, 60);
  }

  /* ---- Init ---- */
  loadRecent();
  Utils.addRippleAll('.btn');

  // Focus input on load
  setTimeout(() => mathInput && mathInput.focus(), 300);
});
