/**
 * Solver Module — Math Genius Offline
 * Pure JS math engine: arithmetic, algebra, geometry, trig, stats, matrices, units.
 */

const Solver = (() => {
  'use strict';

  /* ---- Angle mode helper ---- */
  let _angleMode = 'deg'; // deg | rad | grad
  function setAngleMode(m) { _angleMode = m; }
  function _toRad(x) {
    if (_angleMode === 'rad')  return x;
    if (_angleMode === 'grad') return x * Math.PI / 200;
    return x * Math.PI / 180; // deg
  }
  function _fromRad(x) {
    if (_angleMode === 'rad')  return x;
    if (_angleMode === 'grad') return x * 200 / Math.PI;
    return x * 180 / Math.PI;
  }

  /* ============================================================
     1. GENERAL EXPRESSION EVALUATOR
     ============================================================ */
  function evaluate(expr) {
    const cleaned = _preprocess(expr);
    const steps = [];
    try {
      const result = _evalExpr(cleaned, steps);
      const formatted = _format(result);
      return { ok: true, result: formatted, raw: result, steps, type: 'arithmetic' };
    } catch (e) {
      return { ok: false, error: e.message, steps: [] };
    }
  }

  function _preprocess(expr) {
    return expr.trim()
      .replace(/×/g, '*').replace(/÷/g, '/')
      .replace(/\^/g, '**')
      .replace(/π/g, String(Math.PI))
      .replace(/\bpi\b/gi, String(Math.PI))
      .replace(/\be\b/g, String(Math.E))
      .replace(/(\d)([\(a-zA-Z])/g, '$1*$2')
      .replace(/(\))([\(\d])/g, '$1*$2');
  }

  function _evalExpr(expr, steps) {
    // Replace math functions
    const processed = expr
      .replace(/\bsqrt\s*\(([^()]+)\)/g,  (_, a) => _evalExpr(a, steps) ** 0.5)
      .replace(/\bcbrt\s*\(([^()]+)\)/g,  (_, a) => Math.cbrt(_evalExpr(a, steps)))
      .replace(/\babs\s*\(([^()]+)\)/g,   (_, a) => Math.abs(_evalExpr(a, steps)))
      .replace(/\bsin\s*\(([^()]+)\)/g,   (_, a) => Math.sin(_toRad(_evalExpr(a, steps))))
      .replace(/\bcos\s*\(([^()]+)\)/g,   (_, a) => Math.cos(_toRad(_evalExpr(a, steps))))
      .replace(/\btan\s*\(([^()]+)\)/g,   (_, a) => Math.tan(_toRad(_evalExpr(a, steps))))
      .replace(/\basin\s*\(([^()]+)\)/g,  (_, a) => _fromRad(Math.asin(_evalExpr(a, steps))))
      .replace(/\bacos\s*\(([^()]+)\)/g,  (_, a) => _fromRad(Math.acos(_evalExpr(a, steps))))
      .replace(/\batan\s*\(([^()]+)\)/g,  (_, a) => _fromRad(Math.atan(_evalExpr(a, steps))))
      .replace(/\bsinh\s*\(([^()]+)\)/g,  (_, a) => Math.sinh(_evalExpr(a, steps)))
      .replace(/\bcosh\s*\(([^()]+)\)/g,  (_, a) => Math.cosh(_evalExpr(a, steps)))
      .replace(/\btanh\s*\(([^()]+)\)/g,  (_, a) => Math.tanh(_evalExpr(a, steps)))
      .replace(/\bln\s*\(([^()]+)\)/g,    (_, a) => Math.log(_evalExpr(a, steps)))
      .replace(/\blog2\s*\(([^()]+)\)/g,  (_, a) => Math.log2(_evalExpr(a, steps)))
      .replace(/\blog\s*\(([^()]+)\)/g,   (_, a) => Math.log10(_evalExpr(a, steps)))
      .replace(/\bexp\s*\(([^()]+)\)/g,   (_, a) => Math.exp(_evalExpr(a, steps)))
      .replace(/\bfloor\s*\(([^()]+)\)/g, (_, a) => Math.floor(_evalExpr(a, steps)))
      .replace(/\bceil\s*\(([^()]+)\)/g,  (_, a) => Math.ceil(_evalExpr(a, steps)))
      .replace(/\bround\s*\(([^()]+)\)/g, (_, a) => Math.round(_evalExpr(a, steps)))
      .replace(/\bsign\s*\(([^()]+)\)/g,  (_, a) => Math.sign(_evalExpr(a, steps)));

    /* eslint-disable no-new-func */
    return Function('"use strict"; return (' + processed + ')')();
  }

  function _format(n, precision = 12) {
    if (!isFinite(n)) return String(n);
    if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
    const p = parseFloat(n.toPrecision(precision));
    if (Math.abs(p) >= 1e12 || (Math.abs(p) < 1e-6 && p !== 0)) {
      return p.toExponential(6).replace(/\.?0+e/, 'e');
    }
    const s = p.toString();
    return s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  }

  /* ============================================================
     2. FRACTIONS
     ============================================================ */
  function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }

  function parseFraction(s) {
    s = s.trim();
    if (s.includes('/')) {
      const [n, d] = s.split('/').map(x => parseFloat(x.trim()));
      if (isNaN(n) || isNaN(d) || d === 0) throw new Error('Invalid fraction');
      return { n, d };
    }
    return { n: parseFloat(s), d: 1 };
  }

  function simplifyFraction(n, d) {
    const g = gcd(Math.round(n), Math.round(d));
    return { n: n / g, d: d / g };
  }

  function solveFraction(n1, d1, op, n2, d2) {
    const steps = [];
    let rn, rd;
    steps.push(`Fractions: ${n1}/${d1} ${op} ${n2}/${d2}`);
    switch (op) {
      case '+': case '-':
        rd = lcm(d1, d2);
        const m1 = rd / d1, m2 = rd / d2;
        rn = op === '+' ? n1 * m1 + n2 * m2 : n1 * m1 - n2 * m2;
        steps.push(`LCD = ${rd}`);
        steps.push(`= ${n1 * m1}/${rd} ${op} ${n2 * m2}/${rd}`);
        steps.push(`= ${rn}/${rd}`);
        break;
      case '*':
        rn = n1 * n2; rd = d1 * d2;
        steps.push(`Multiply numerators: ${n1} × ${n2} = ${rn}`);
        steps.push(`Multiply denominators: ${d1} × ${d2} = ${rd}`);
        break;
      case '/':
        rn = n1 * d2; rd = d1 * n2;
        steps.push(`Reciprocal of second: ${d2}/${n2}`);
        steps.push(`= ${n1}/${d1} × ${d2}/${n2} = ${rn}/${rd}`);
        break;
      default: throw new Error('Unknown operator');
    }
    const s = simplifyFraction(rn, rd);
    if (s.n !== rn || s.d !== rd) steps.push(`Simplified: ${s.n}/${s.d}`);
    const dec = s.n / s.d;
    const result = Number.isInteger(dec) ? String(dec) : `${s.n}/${s.d} = ${_format(dec)}`;
    return { ok: true, result, steps, type: 'fraction' };
  }

  /* ============================================================
     3. PERCENTAGE
     ============================================================ */
  function solvePercentage(type, a, b) {
    const steps = [];
    let result;
    a = parseFloat(a); b = parseFloat(b);
    switch (type) {
      case 'of':   // X% of Y
        steps.push(`${a}% of ${b} = (${a}/100) × ${b}`);
        result = (a / 100) * b;
        steps.push(`= ${_format(result)}`);
        break;
      case 'what': // X is what % of Y
        steps.push(`(${a} / ${b}) × 100`);
        result = (a / b) * 100;
        steps.push(`= ${_format(result)}%`);
        break;
      case 'change': // % change from a to b
        steps.push(`((${b} - ${a}) / |${a}|) × 100`);
        result = ((b - a) / Math.abs(a)) * 100;
        steps.push(`= ${_format(result)}%`);
        break;
      case 'add':  // add X% to Y
        steps.push(`${b} + (${a}% × ${b})`);
        result = b + (a / 100) * b;
        steps.push(`= ${b} + ${_format((a/100)*b)} = ${_format(result)}`);
        break;
      case 'sub':  // subtract X% from Y
        steps.push(`${b} - (${a}% × ${b})`);
        result = b - (a / 100) * b;
        steps.push(`= ${b} - ${_format((a/100)*b)} = ${_format(result)}`);
        break;
      default: throw new Error('Unknown percentage type');
    }
    return { ok: true, result: _format(result), steps, type: 'percentage' };
  }

  /* ============================================================
     4. ALGEBRA — LINEAR & QUADRATIC
     ============================================================ */
  function solveLinear(a, b) {
    // ax + b = 0  =>  x = -b/a
    a = parseFloat(a); b = parseFloat(b);
    const steps = [
      `Equation: ${a}x + ${b} = 0`,
      `${a}x = ${-b}`,
      `x = ${-b} / ${a}`,
    ];
    if (a === 0) {
      if (b === 0) return { ok: true, result: 'All real numbers (infinite solutions)', steps, type: 'algebra' };
      return { ok: true, result: 'No solution', steps, type: 'algebra' };
    }
    const x = -b / a;
    steps.push(`x = ${_format(x)}`);
    return { ok: true, result: `x = ${_format(x)}`, steps, type: 'algebra' };
  }

  function solveQuadratic(a, b, c) {
    a = parseFloat(a); b = parseFloat(b); c = parseFloat(c);
    const steps = [
      `Equation: ${a}x² + ${b}x + ${c} = 0`,
      `Discriminant Δ = b² - 4ac = ${b}² - 4(${a})(${c})`,
    ];
    const disc = b * b - 4 * a * c;
    steps.push(`Δ = ${_format(disc)}`);
    if (a === 0) return solveLinear(b, c);
    if (disc < 0) {
      const real = _format(-b / (2 * a));
      const imag = _format(Math.sqrt(-disc) / (2 * a));
      steps.push(`Δ < 0 → Complex roots`);
      steps.push(`x = (${-b} ± √${-disc}i) / ${2 * a}`);
      return { ok: true, result: `x₁ = ${real} + ${imag}i, x₂ = ${real} - ${imag}i`, steps, type: 'algebra' };
    }
    if (disc === 0) {
      const x = _format(-b / (2 * a));
      steps.push(`Δ = 0 → One real root`);
      steps.push(`x = -b / 2a = ${x}`);
      return { ok: true, result: `x = ${x} (double root)`, steps, type: 'algebra' };
    }
    const x1 = _format((-b + Math.sqrt(disc)) / (2 * a));
    const x2 = _format((-b - Math.sqrt(disc)) / (2 * a));
    steps.push(`x = (-b ± √Δ) / 2a`);
    steps.push(`x₁ = (${-b} + √${_format(disc)}) / ${2 * a} = ${x1}`);
    steps.push(`x₂ = (${-b} - √${_format(disc)}) / ${2 * a} = ${x2}`);
    return { ok: true, result: `x₁ = ${x1}, x₂ = ${x2}`, steps, type: 'algebra' };
  }

  /* ============================================================
     5. GEOMETRY
     ============================================================ */
  const Geometry = {
    circleArea(r) {
      const steps = [`A = π × r²`, `A = π × ${r}² = ${_format(Math.PI * r * r)}`];
      return { ok: true, result: _format(Math.PI * r * r), steps, type: 'geometry' };
    },
    circleCircumference(r) {
      const steps = [`C = 2πr`, `C = 2 × π × ${r} = ${_format(2 * Math.PI * r)}`];
      return { ok: true, result: _format(2 * Math.PI * r), steps, type: 'geometry' };
    },
    rectangleArea(w, h) {
      const steps = [`A = w × h = ${w} × ${h} = ${_format(w * h)}`];
      return { ok: true, result: _format(w * h), steps, type: 'geometry' };
    },
    rectanglePerimeter(w, h) {
      const steps = [`P = 2(w + h) = 2(${w} + ${h}) = ${_format(2 * (w + h))}`];
      return { ok: true, result: _format(2 * (w + h)), steps, type: 'geometry' };
    },
    triangleArea(b, h) {
      const steps = [`A = ½ × b × h`, `A = ½ × ${b} × ${h} = ${_format(0.5 * b * h)}`];
      return { ok: true, result: _format(0.5 * b * h), steps, type: 'geometry' };
    },
    triangleHeron(a, b, c) {
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s-a) * (s-b) * (s-c));
      const steps = [
        `Heron's formula: A = √(s(s-a)(s-b)(s-c))`,
        `s = (${a}+${b}+${c})/2 = ${s}`,
        `A = √(${s}×${_format(s-a)}×${_format(s-b)}×${_format(s-c)}) = ${_format(area)}`,
      ];
      return { ok: true, result: _format(area), steps, type: 'geometry' };
    },
    pythagorean(a, b) {
      const c = Math.sqrt(a * a + b * b);
      const steps = [
        `Pythagorean theorem: c = √(a² + b²)`,
        `c = √(${a}² + ${b}²) = √(${a*a} + ${b*b}) = √${a*a+b*b}`,
        `c = ${_format(c)}`,
      ];
      return { ok: true, result: _format(c), steps, type: 'geometry' };
    },
    sphereVolume(r) {
      const v = (4/3) * Math.PI * r ** 3;
      const steps = [`V = (4/3)πr³`, `V = (4/3) × π × ${r}³ = ${_format(v)}`];
      return { ok: true, result: _format(v), steps, type: 'geometry' };
    },
    sphereSurface(r) {
      const s = 4 * Math.PI * r * r;
      const steps = [`SA = 4πr²`, `SA = 4 × π × ${r}² = ${_format(s)}`];
      return { ok: true, result: _format(s), steps, type: 'geometry' };
    },
    cylinderVolume(r, h) {
      const v = Math.PI * r * r * h;
      const steps = [`V = πr²h`, `V = π × ${r}² × ${h} = ${_format(v)}`];
      return { ok: true, result: _format(v), steps, type: 'geometry' };
    },
    coneVolume(r, h) {
      const v = (1/3) * Math.PI * r * r * h;
      const steps = [`V = (1/3)πr²h`, `V = (1/3) × π × ${r}² × ${h} = ${_format(v)}`];
      return { ok: true, result: _format(v), steps, type: 'geometry' };
    },
    trapezoidArea(a, b, h) {
      const area = ((a + b) / 2) * h;
      const steps = [`A = ((a+b)/2) × h`, `A = ((${a}+${b})/2) × ${h} = ${_format(area)}`];
      return { ok: true, result: _format(area), steps, type: 'geometry' };
    },
    ellipseArea(a, b) {
      const area = Math.PI * a * b;
      const steps = [`A = πab`, `A = π × ${a} × ${b} = ${_format(area)}`];
      return { ok: true, result: _format(area), steps, type: 'geometry' };
    },
  };

  /* ============================================================
     6. TRIGONOMETRY
     ============================================================ */
  function solveTrig(fn, value) {
    value = parseFloat(value);
    const steps = [];
    let result;
    switch (fn) {
      case 'sin':  steps.push(`sin(${value}°) =`); result = Math.sin(_toRad(value)); break;
      case 'cos':  steps.push(`cos(${value}°) =`); result = Math.cos(_toRad(value)); break;
      case 'tan':  steps.push(`tan(${value}°) =`); result = Math.tan(_toRad(value)); break;
      case 'asin': steps.push(`arcsin(${value}) =`); result = _fromRad(Math.asin(value)); break;
      case 'acos': steps.push(`arccos(${value}) =`); result = _fromRad(Math.acos(value)); break;
      case 'atan': steps.push(`arctan(${value}) =`); result = _fromRad(Math.atan(value)); break;
      case 'sinh': steps.push(`sinh(${value}) =`); result = Math.sinh(value); break;
      case 'cosh': steps.push(`cosh(${value}) =`); result = Math.cosh(value); break;
      case 'tanh': steps.push(`tanh(${value}) =`); result = Math.tanh(value); break;
      default: throw new Error('Unknown trig function');
    }
    if (!isFinite(result)) return { ok: false, error: 'Result is undefined for this input' };
    steps.push(_format(result));
    return { ok: true, result: _format(result), steps, type: 'trigonometry' };
  }

  /* ============================================================
     7. STATISTICS
     ============================================================ */
  function parseNumbers(input) {
    return input.split(/[\s,;]+/).map(x => parseFloat(x.trim())).filter(x => !isNaN(x));
  }

  function solveStats(input) {
    const nums = parseNumbers(input);
    if (nums.length === 0) return { ok: false, error: 'No valid numbers found' };
    const sorted = [...nums].sort((a, b) => a - b);
    const n = nums.length;
    const sum = nums.reduce((s, x) => s + x, 0);
    const mean = sum / n;
    const variance = nums.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
    const sampleVariance = n > 1 ? nums.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : 0;
    const stdDev = Math.sqrt(variance);
    const sampleStdDev = Math.sqrt(sampleVariance);
    const mid = Math.floor(n / 2);
    const median = n % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    // Mode
    const freq = {}; nums.forEach(x => freq[x] = (freq[x] || 0) + 1);
    const maxFreq = Math.max(...Object.values(freq));
    const mode = Object.keys(freq).filter(k => freq[k] === maxFreq).map(Number);
    const range = sorted[n - 1] - sorted[0];
    const q1 = sorted[Math.floor(n / 4)];
    const q3 = sorted[Math.floor(3 * n / 4)];
    const iqr = q3 - q1;
    const steps = [
      `n = ${n}`, `Sum = ${_format(sum)}`, `Mean = ${_format(mean)}`,
      `Median = ${_format(median)}`,
      `Mode = ${mode.map(_format).join(', ')} (freq: ${maxFreq})`,
      `Range = ${_format(range)}`, `Std Dev (pop) = ${_format(stdDev)}`,
      `Std Dev (sample) = ${_format(sampleStdDev)}`,
      `Variance (pop) = ${_format(variance)}`, `IQR = ${_format(iqr)}`,
      `Min = ${_format(sorted[0])}`, `Max = ${_format(sorted[n-1])}`,
    ];
    const result = `Mean: ${_format(mean)}, Median: ${_format(median)}, StdDev: ${_format(stdDev)}`;
    return {
      ok: true, result, steps, type: 'statistics',
      data: { n, sum, mean, median, mode, range, stdDev, sampleStdDev, variance, min: sorted[0], max: sorted[n-1], q1, q3, iqr },
    };
  }

  /* ============================================================
     8. MATRICES (2×2 and 3×3)
     ============================================================ */
  const Matrix = {
    _fmt(m) { return m.map(r => '[' + r.map(_format).join(', ') + ']').join('\n'); },

    add(A, B) {
      const R = A.map((r, i) => r.map((v, j) => v + B[i][j]));
      const steps = [`Matrix addition: A + B`, this._fmt(R)];
      return { ok: true, result: this._fmt(R), steps, type: 'matrix' };
    },
    subtract(A, B) {
      const R = A.map((r, i) => r.map((v, j) => v - B[i][j]));
      const steps = [`Matrix subtraction: A - B`, this._fmt(R)];
      return { ok: true, result: this._fmt(R), steps, type: 'matrix' };
    },
    multiply(A, B) {
      const rows = A.length, cols = B[0].length, inner = B.length;
      const R = Array.from({ length: rows }, (_, i) =>
        Array.from({ length: cols }, (__, j) =>
          A[i].reduce((s, _, k) => s + A[i][k] * B[k][j], 0)
        )
      );
      const steps = [`Matrix multiplication: A × B`, this._fmt(R)];
      return { ok: true, result: this._fmt(R), steps, type: 'matrix' };
    },
    determinant2(A) {
      const d = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      const steps = [
        `det(A) = a₁₁×a₂₂ - a₁₂×a₂₁`,
        `= ${A[0][0]}×${A[1][1]} - ${A[0][1]}×${A[1][0]}`,
        `= ${_format(d)}`,
      ];
      return { ok: true, result: _format(d), steps, type: 'matrix' };
    },
    determinant3(A) {
      const [a,b,c] = A[0], [d,e,f] = A[1], [g,h,i] = A[2];
      const d3 = a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g);
      const steps = [
        `det(A) = a(ei−fh) − b(di−fg) + c(dh−eg)`,
        `= ${a}(${e}×${i}−${f}×${h}) − ${b}(${d}×${i}−${f}×${g}) + ${c}(${d}×${h}−${e}×${g})`,
        `= ${_format(d3)}`,
      ];
      return { ok: true, result: _format(d3), steps, type: 'matrix' };
    },
    transpose(A) {
      const R = A[0].map((_, i) => A.map(r => r[i]));
      const steps = [`Transpose: rows become columns`, this._fmt(R)];
      return { ok: true, result: this._fmt(R), steps, type: 'matrix' };
    },
    inverse2(A) {
      const d = A[0][0]*A[1][1] - A[0][1]*A[1][0];
      if (d === 0) return { ok: false, error: 'Matrix is singular (det = 0)' };
      const R = [[A[1][1]/d, -A[0][1]/d], [-A[1][0]/d, A[0][0]/d]];
      const steps = [`det(A) = ${_format(d)}`, `A⁻¹ = (1/det) × adjugate`, this._fmt(R)];
      return { ok: true, result: this._fmt(R), steps, type: 'matrix' };
    },
    scalarMultiply(A, k) {
      const R = A.map(r => r.map(v => v * k));
      const steps = [`Scalar multiply by ${k}`, this._fmt(R)];
      return { ok: true, result: this._fmt(R), steps, type: 'matrix' };
    },
  };

  /* ============================================================
     9. UNIT CONVERTER
     ============================================================ */
  const UnitConverter = {
    categories: {
      length: {
        units: ['m','km','cm','mm','mi','yd','ft','in','nm','µm'],
        toBase: { m:1, km:1000, cm:0.01, mm:0.001, mi:1609.344, yd:0.9144, ft:0.3048, 'in':0.0254, nm:1e-9, 'µm':1e-6 },
      },
      mass: {
        units: ['kg','g','mg','lb','oz','t','st'],
        toBase: { kg:1, g:0.001, mg:1e-6, lb:0.453592, oz:0.0283495, t:1000, st:6.35029 },
      },
      temperature: {
        units: ['°C','°F','K','°R'],
        special: true,
      },
      area: {
        units: ['m²','km²','cm²','mm²','ft²','in²','ac','ha'],
        toBase: { 'm²':1,'km²':1e6,'cm²':1e-4,'mm²':1e-6,'ft²':0.092903,'in²':6.4516e-4,'ac':4046.86,'ha':10000 },
      },
      volume: {
        units: ['L','mL','m³','ft³','in³','gal','qt','pt','cup','tbsp','tsp'],
        toBase: { L:1, mL:0.001,'m³':1000,'ft³':28.3168,'in³':0.016387,'gal':3.78541,'qt':0.946353,'pt':0.473176,'cup':0.236588,'tbsp':0.0147868,'tsp':0.00492892 },
      },
      speed: {
        units: ['m/s','km/h','mph','kn','ft/s'],
        toBase: { 'm/s':1,'km/h':1/3.6,'mph':0.44704,'kn':0.514444,'ft/s':0.3048 },
      },
      time: {
        units: ['s','ms','µs','min','h','d','wk','mo','yr'],
        toBase: { s:1,'ms':0.001,'µs':1e-6,'min':60,'h':3600,'d':86400,'wk':604800,'mo':2629800,'yr':31557600 },
      },
      energy: {
        units: ['J','kJ','cal','kcal','Wh','kWh','eV','BTU'],
        toBase: { J:1, kJ:1000, cal:4.184, kcal:4184, Wh:3600, kWh:3.6e6, eV:1.602e-19, BTU:1055.06 },
      },
      pressure: {
        units: ['Pa','kPa','MPa','bar','atm','psi','mmHg','torr'],
        toBase: { Pa:1, kPa:1000, MPa:1e6, bar:1e5, atm:101325, psi:6894.76, mmHg:133.322, torr:133.322 },
      },
      digital: {
        units: ['bit','byte','KB','MB','GB','TB','PB'],
        toBase: { bit:1, byte:8, KB:8192, MB:8388608, GB:8589934592, TB:8796093022208, PB:9007199254740992 },
      },
    },

    convert(value, fromUnit, toUnit, category) {
      const v = parseFloat(value);
      if (isNaN(v)) return { ok: false, error: 'Invalid value' };
      const cat = this.categories[category];
      if (!cat) return { ok: false, error: 'Unknown category' };
      const steps = [`Converting ${value} ${fromUnit} to ${toUnit}`];

      if (cat.special && category === 'temperature') {
        const result = this._convertTemp(v, fromUnit, toUnit);
        steps.push(`= ${_format(result)} ${toUnit}`);
        return { ok: true, result: `${_format(result)} ${toUnit}`, steps, type: 'converter' };
      }

      const base = v * cat.toBase[fromUnit];
      const result = base / cat.toBase[toUnit];
      steps.push(`${value} ${fromUnit} × ${cat.toBase[fromUnit]} = ${_format(base)} (base)`);
      steps.push(`${_format(base)} ÷ ${cat.toBase[toUnit]} = ${_format(result)} ${toUnit}`);
      return { ok: true, result: `${_format(result)} ${toUnit}`, steps, type: 'converter' };
    },

    _convertTemp(v, from, to) {
      // Normalize to Celsius
      let c;
      switch (from) {
        case '°C': c = v; break;
        case '°F': c = (v - 32) * 5/9; break;
        case 'K':  c = v - 273.15; break;
        case '°R': c = (v - 491.67) * 5/9; break;
        default:   c = v;
      }
      switch (to) {
        case '°C': return c;
        case '°F': return c * 9/5 + 32;
        case 'K':  return c + 273.15;
        case '°R': return (c + 273.15) * 9/5;
        default:   return c;
      }
    },
  };

  /* ============================================================
     10. AUTO-DETECT & DISPATCH
     ============================================================ */
  function autoSolve(input) {
    input = input.trim();
    if (!input) return { ok: false, error: 'Please enter a mathematical expression' };

    // Detect quadratic: ax²+bx+c=0
    const quadratic = input.match(/^([-\d.]+)\s*x\s*[\^²²]\s*2?\s*([+\-]\s*[\d.]+)\s*x\s*([+\-]\s*[\d.]+)\s*=\s*0$/i)
      || input.match(/quadratic[:\s]+([-\d.]+)[,\s]+([-\d.]+)[,\s]+([-\d.]+)/i);
    if (quadratic) return solveQuadratic(quadratic[1], quadratic[2], quadratic[3]);

    // Detect linear: ax+b=0 or ax=b
    const linear = input.match(/^([-\d.]+)\s*x\s*([+\-]\s*[\d.]+)\s*=\s*0$/i)
      || input.match(/^([-\d.]+)\s*x\s*=\s*([-\d.]+)$/i);
    if (linear) {
      if (input.includes('=0') || input.includes('= 0'))
        return solveLinear(linear[1], linear[2]);
      return solveLinear(linear[1], -(parseFloat(linear[2])));
    }

    // Try general expression
    return evaluate(input);
  }

  /* ============================================================
     PUBLIC API
     ============================================================ */
  return {
    evaluate, autoSolve, setAngleMode,
    solveFraction, solvePercentage, solveLinear, solveQuadratic,
    solveTrig, solveStats, Geometry, Matrix, UnitConverter,
    parseNumbers, gcd, lcm, _format,
  };
})();
