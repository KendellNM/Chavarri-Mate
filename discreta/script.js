// ==============================
// Utilidades Comunes
// ==============================

function buildUserFunction(expression) {
  const safeExpr = expression
    .replaceAll(/\^/g, '**')
    .replaceAll(/(?<![\w.])sin\(/g, 'Math.sin(')
    .replaceAll(/(?<![\w.])sen\(/gi, 'Math.sin(')
    .replaceAll(/(?<![\w.])cos\(/g, 'Math.cos(')
    .replaceAll(/(?<![\w.])tan\(/g, 'Math.tan(')
    .replaceAll(/(?<![\w.])log\(/g, 'Math.log(')
    .replaceAll(/(?<![\w.])ln\(/g, 'Math.log(')
    .replaceAll(/(?<![\w.])sqrt\(/g, 'Math.sqrt(')
    .replaceAll(/(?<![\w.])abs\(/g, 'Math.abs(')
    .replaceAll(/(?<![\w.])exp\(/g, 'Math.exp(')
    .replaceAll(/(?<![\w.])pow\(/g, 'Math.pow(')
    .replaceAll(/(?<![\w.])pi(?![\w.])/gi, 'Math.PI')
    .replaceAll(/(?<![\w.])e(?![\w.])/g, 'Math.E');
  // eslint-disable-next-line no-new-func
  const fn = new Function('x', `return (${safeExpr});`);
  return (x) => {
    const y = fn(Number(x));
    if (!Number.isFinite(y)) throw new Error('f(x) no es finito');
    return y;
  };
}

function formatNumber(x) {
  return Number(x).toLocaleString('es-ES', { maximumFractionDigits: 12 });
}

function drawPlot(f, plotMinX, plotMaxX, rows, title, ab, canvasId) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const margin = 40;
  const plotW = w - margin * 2;
  const plotH = h - margin * 2;

  const N = 400;
  const xs = [];
  const ys = [];
  let ymin = Infinity, ymax = -Infinity;
  for (let i = 0; i <= N; i++) {
    const x = plotMinX + (i / N) * (plotMaxX - plotMinX);
    let y = f(x);
    if (!Number.isFinite(y)) y = NaN;
    xs.push(x); ys.push(y);
    if (Number.isFinite(y)) { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
  }
  if (!Number.isFinite(ymin) || !Number.isFinite(ymax)) { ymin = -1; ymax = 1; }
  if (ymax === ymin) { ymax += 1; ymin -= 1; }

  const xToPx = (x) => margin + ((x - plotMinX) / (plotMaxX - plotMinX)) * plotW;
  const yToPx = (y) => margin + (1 - (y - ymin) / (ymax - ymin)) * plotH;

  // Cuadrícula y ejes
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const yy = margin + (i / 10) * plotH;
    ctx.beginPath(); ctx.moveTo(margin, yy); ctx.lineTo(margin + plotW, yy); ctx.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    const xx = margin + (i / 10) * plotW;
    ctx.beginPath(); ctx.moveTo(xx, margin); ctx.lineTo(xx, margin + plotH); ctx.stroke();
  }

  ctx.strokeStyle = '#475569';
  if (plotMinX <= 0 && 0 <= plotMaxX) {
    const x0 = xToPx(0);
    ctx.beginPath(); ctx.moveTo(x0, margin); ctx.lineTo(x0, margin + plotH); ctx.stroke();
  }
  if (ymin <= 0 && 0 <= ymax) {
    const y0 = yToPx(0);
    ctx.beginPath(); ctx.moveTo(margin, y0); ctx.lineTo(margin + plotW, y0); ctx.stroke();
  }

  // Ticks y números en ejes
  const computeTicks = (min, max, target = 8) => {
    const span = max - min;
    const raw = span / target;
    const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
    const candidates = [1, 2, 2.5, 5, 10].map(m => m * pow10);
    let step = candidates[0];
    for (const c of candidates) if (Math.abs(c - raw) < Math.abs(step - raw)) step = c;
    const start = Math.ceil(min / step) * step;
    const ticks = [];
    for (let v = start; v <= max + 1e-12; v += step) ticks.push(Number(v.toFixed(12)));
    return { step, ticks };
  };
  ctx.fillStyle = '#9ca3af';
  ctx.font = '10px system-ui, -apple-system, Segoe UI, Roboto';
  // X ticks
  const xt = computeTicks(plotMinX, plotMaxX);
  for (const v of xt.ticks) {
    const px = xToPx(v);
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(px, margin + plotH); ctx.lineTo(px, margin + plotH + 4); ctx.stroke();
    ctx.fillText(String(v), px - 8, margin + plotH + 16);
  }
  // Y ticks
  const yt = computeTicks(ymin, ymax);
  for (const v of yt.ticks) {
    const py = yToPx(v);
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(margin - 4, py); ctx.lineTo(margin, py); ctx.stroke();
    ctx.fillText(String(v), 6, py + 3);
  }

  // Gráfica f(x)
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= N; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!Number.isFinite(y)) { started = false; continue; }
    const px = xToPx(x), py = yToPx(y);
    if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
  }
  ctx.stroke();

  // Título y leyenda
  ctx.fillStyle = '#9ca3af';
  ctx.font = '12px system-ui, -apple-system, Segoe UI, Roboto';
  const ttl = title ? `f(x) = ${title}` : 'f(x)';
  ctx.fillText(ttl, margin, 20);
  // Leyenda: línea verde
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(w - 170, 10, 18, 3);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('función', w - 145, 16);
  // Leyenda: puntos a,b (azul) y c (ámbar)
  ctx.fillStyle = '#60a5fa';
  ctx.beginPath(); ctx.arc(w - 170 + 6, 28, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5e7eb'; ctx.fillText('a, b', w - 145, 32);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(w - 170 + 6, 46, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5e7eb'; ctx.fillText('c (iteraciones)', w - 145, 50);

  // Marcar a, b y puntos medios c (si están definidos)
  if (ab) {
    const { a, b } = ab;
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(xToPx(a), yToPx(f(a)), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(xToPx(b), yToPx(f(b)), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f59e0b';
  for (const r of rows) {
    const px = xToPx(r.c);
    const py = yToPx(r.fc);
    ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// ==============================
// Método de Bisección
// ==============================

function bisection({ f, a, b, tolerance, maxIter }) {
  const rows = [];
  let fa = f(a);
  let fb = f(b);
  if (fa === 0) return { root: a, rows, reason: 'f(a)=0' };
  if (fb === 0) return { root: b, rows, reason: 'f(b)=0' };
  if (fa * fb > 0) throw new Error('f(a) y f(b) tienen el mismo signo. No hay garantía de raíz.');

  let left = a;
  let right = b;
  for (let k = 1; k <= maxIter; k++) {
    const c = (left + right) / 2;
    const fc = f(c);
    rows.push({ k, a: left, b: right, c, fa, fb, fc, width: Math.abs(right - left) });
    if (Math.abs(fc) <= tolerance) {
      return { root: c, rows, reason: '|f(c)|<=tol', k };
    }
    if (fa * fc < 0) {
      right = c;
      fb = fc;
    } else {
      left = c;
      fa = fc;
    }
  }
  const root = (left + right) / 2;
  return { root, rows, reason: 'Máximo de iteraciones alcanzado' };
}

function renderBisectionTable(rows) {
  const tbody = document.querySelector('#biseccion #table tbody');
  tbody.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.k}</td>
      <td>${formatNumber(r.a)}</td>
      <td>${formatNumber(r.b)}</td>
      <td>${formatNumber(r.c)}</td>
      <td>${formatNumber(r.fa)}</td>
      <td>${formatNumber(r.fb)}</td>
      <td>${formatNumber(r.fc)}</td>
      <td>${formatNumber(r.width)}</td>
    `;
    frag.appendChild(tr);
  }
  tbody.appendChild(frag);
}

function renderBisectionSummary({ root, reason }, f) {
  const el = document.querySelector('#biseccion #summary');
  const value = f(root);
  el.innerHTML = `
    <div><strong>Raíz aproximada:</strong> <span class="ok">${formatNumber(root)}</span></div>
    <div><strong>f(raíz):</strong> ${formatNumber(value)}</div>
    <div><strong>Parada:</strong> ${reason}</div>
  `;
}

function onBisectionSubmit(ev) {
  ev.preventDefault();
  const fx = document.querySelector('#biseccion #fx').value.trim();
  const a = Number(document.querySelector('#biseccion #a').value);
  const b = Number(document.querySelector('#biseccion #b').value);
  const tol = Number(document.querySelector('#biseccion #tol').value);
  const maxIter = Number(document.querySelector('#biseccion #maxIter').value);
  const plotMinX = Number(document.querySelector('#biseccion #xMin').value);
  const plotMaxX = Number(document.querySelector('#biseccion #xMax').value);
  const summary = document.querySelector('#biseccion #summary');
  const tbody = document.querySelector('#biseccion #table tbody');
  summary.textContent = '';
  tbody.innerHTML = '';

  try {
    if (!fx) throw new Error('Ingresa una función.');
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('Ingresa a y b válidos.');
    if (a >= b) throw new Error('Debe cumplirse a < b.');
    if (!(tol > 0)) throw new Error('La tolerancia debe ser positiva.');
    if (!(maxIter > 0)) throw new Error('Máx. iteraciones debe ser positivo.');

    const f = buildUserFunction(fx);
    const result = bisection({ f, a, b, tolerance: tol, maxIter });
    renderBisectionTable(result.rows);
    renderBisectionSummary(result, f);
    drawPlot(f, plotMinX, plotMaxX, result.rows, fx, { a, b }, 'biseccion-plot');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    summary.innerHTML = `<span class="bad">${message}</span>`;
  }
}

function onBisectionReset() {
  document.querySelector('#biseccion-form').reset();
  document.querySelector('#biseccion #table tbody').innerHTML = '';
  const summary = document.querySelector('#biseccion #summary');
  summary.textContent = '';
  const canvas = document.querySelector('#biseccion #plot');
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

document.addEventListener('DOMContentLoaded', () => {
  const bisectionForm = document.querySelector('#biseccion-form');
  if (bisectionForm) {
    bisectionForm.addEventListener('submit', onBisectionSubmit);
    document.querySelector('#biseccion #reset').addEventListener('click', onBisectionReset);

    // Render inicial con valores por defecto y previsualización al cambiar entradas
    bisectionForm.dispatchEvent(new Event('submit'));
    const preview = () => {
      const fx = document.querySelector('#biseccion #fx').value.trim();
      const plotMinX = Number(document.querySelector('#biseccion #xMin').value);
      const plotMaxX = Number(document.querySelector('#biseccion #xMax').value);
      try {
        if (!fx || !Number.isFinite(plotMinX) || !Number.isFinite(plotMaxX) || plotMinX >= plotMaxX) return;
        const f = buildUserFunction(fx);
        drawPlot(f, plotMinX, plotMaxX, [], fx, null, 'biseccion-plot');
      } catch (_) { /* ignora errores de preview */ }
    };
    ['fx','xMin','xMax','a','b'].forEach(id => {
      document.querySelector(`#biseccion #${id}`).addEventListener('input', preview);
    });
  }
});

// ==============================
// Método de Falsa Posición
// ==============================

function falsePosition({ f, a, b, tolerance, maxIter }) {
  const rows = [];
  let left = a;
  let right = b;
  let fa = f(left);
  let fb = f(right);
  if (fa === 0) return { root: left, rows, reason: 'f(a)=0' };
  if (fb === 0) return { root: right, rows, reason: 'f(b)=0' };
  if (fa * fb > 0) throw new Error('f(a) y f(b) deben tener signos opuestos.');

  for (let k = 1; k <= maxIter; k++) {
    const c = right - fb * (right - left) / (fb - fa); // fórmula regula falsi
    const fc = f(c);
    rows.push({ k, a: left, b: right, c, fa, fb, fc });
    if (fc === 0) return { root: c, rows, reason: 'f(c)=0 (raíz exacta)', k };
    if (Math.abs(fc) <= tolerance) return { root: c, rows, reason: '|f(c)|≤ε', k };
    if (fa * fc < 0) {
      right = c; fb = fc;
    } else {
      left = c; fa = fc;
    }
  }
  const root = right - fb * (right - left) / (fb - fa);
  return { root, rows, reason: 'Máximo de iteraciones alcanzado' };
}

function renderFalsePositionTable(rows) {
  const tbody = document.querySelector('#falsa-posicion #table tbody');
  tbody.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.k}</td>
      <td>${formatNumber(r.a)}</td>
      <td>${formatNumber(r.b)}</td>
      <td>${formatNumber(r.c)}</td>
      <td>${formatNumber(r.fa)}</td>
      <td>${formatNumber(r.fb)}</td>
      <td>${formatNumber(r.fc)}</td>
    `;
    frag.appendChild(tr);
  }
  tbody.appendChild(frag);
}

function renderFalsePositionSummary({ root, reason }, f, a, b) {
  const el = document.querySelector('#falsa-posicion #summary');
  const value = f(root);
  const fa0 = f(a); const fb0 = f(b);
  const signOk = fa0 * fb0 < 0;
  el.innerHTML = `
    <div><strong>Raíz aproximada:</strong> <span class="ok">${formatNumber(root)}</span></div>
    <div><strong>f(raíz):</strong> ${formatNumber(value)}</div>
    <div><strong>Parada:</strong> ${reason}</div>
    <div><strong>Condición inicial f(a)·f(b) < 0:</strong> ${signOk ? '<span class="ok">sí</span>' : '<span class="bad">no</span>'}</div>
  `;
}

function onFalsePositionSubmit(ev) {
  ev.preventDefault();
  const fx = document.querySelector('#falsa-posicion #fx').value.trim();
  const a = Number(document.querySelector('#falsa-posicion #a').value);
  const b = Number(document.querySelector('#falsa-posicion #b').value);
  const tol = Number(document.querySelector('#falsa-posicion #tol').value);
  const maxIter = Number(document.querySelector('#falsa-posicion #maxIter').value);
  const plotMinX = Number(document.querySelector('#falsa-posicion #xMin').value);
  const plotMaxX = Number(document.querySelector('#falsa-posicion #xMax').value);
  const summary = document.querySelector('#falsa-posicion #summary');
  const tbody = document.querySelector('#falsa-posicion #table tbody');
  summary.textContent = '';
  tbody.innerHTML = '';

  try {
    if (!fx) throw new Error('Ingresa una función.');
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('Ingresa a y b válidos.');
    if (a >= b) throw new Error('Debe cumplirse a < b.');
    if (!(tol > 0)) throw new Error('La tolerancia debe ser positiva.');
    if (!(maxIter > 0)) throw new Error('Máx. iteraciones debe ser positivo.');

    const f = buildUserFunction(fx);
    const result = falsePosition({ f, a, b, tolerance: tol, maxIter });
    renderFalsePositionTable(result.rows);
    renderFalsePositionSummary(result, f, a, b);
    drawPlot(f, plotMinX, plotMaxX, result.rows, fx, { a, b }, 'falsa-posicion-plot');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    summary.innerHTML = `<span class="bad">${message}</span>`;
  }
}

function onFalsePositionReset() {
  document.querySelector('#fp-form').reset();
  document.querySelector('#falsa-posicion #table tbody').innerHTML = '';
  const summary = document.querySelector('#falsa-posicion #summary');
  summary.textContent = '';
  const canvas = document.querySelector('#falsa-posicion #plot');
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

document.addEventListener('DOMContentLoaded', () => {
  const fpForm = document.querySelector('#fp-form');
  if (fpForm) {
    fpForm.addEventListener('submit', onFalsePositionSubmit);
    document.querySelector('#falsa-posicion #reset').addEventListener('click', onFalsePositionReset);

    fpForm.dispatchEvent(new Event('submit'));
    const preview = () => {
      const fx = document.querySelector('#falsa-posicion #fx').value.trim();
      const plotMinX = Number(document.querySelector('#falsa-posicion #xMin').value);
      const plotMaxX = Number(document.querySelector('#falsa-posicion #xMax').value);
      try {
        if (!fx || !Number.isFinite(plotMinX) || !Number.isFinite(plotMaxX) || plotMinX >= plotMaxX) return;
        const f = buildUserFunction(fx);
        drawPlot(f, plotMinX, plotMaxX, [], fx, null, 'falsa-posicion-plot');
      } catch (_) { /* ignore preview errors */ }
    };
    ['fx','xMin','xMax','a','b'].forEach(id => {
      document.querySelector(`#falsa-posicion #${id}`).addEventListener('input', preview);
    });
  }
});

// ==============================
// Sistema de Punto Flotante
// ==============================

function truncar11(x){
  let str = x.toString();
  if(str.includes("e")) return x.toExponential(11);
  if(str.includes(".")){
    let [entero, dec] = str.split(".");
    return entero + "." + dec.substring(0,11);
  }
  return str;
}

function calcularPuntoFlotante(){
  let b = parseInt(document.querySelector('#punto-flotante #base').value);
  let t = parseInt(document.querySelector('#punto-flotante #t').value);
  let m = parseInt(document.querySelector('#punto-flotante #m').value);
  let M = parseInt(document.querySelector('#punto-flotante #M').value);

  document.querySelector('#punto-flotante #sistema').innerText = `F(${b},${t},${m},${M})`;

  let elementos = 2 * (b-1) * Math.pow(b, t-1) * (M - m + 1) + 1;
  document.querySelector('#punto-flotante #elementos').innerText = `Cantidad de elementos: ${elementos}`;

  let maximo = (1 - Math.pow(b, -t)) * Math.pow(b, M);
  document.querySelector('#punto-flotante #maximo').innerText = `Número más grande: ${truncar11(maximo)}`;

  let minimo = Math.pow(b, m-1);
  document.querySelector('#punto-flotante #minimo').innerText = `Número más pequeño: ${truncar11(minimo)}`;
}

function resetearPuntoFlotante(){
  document.querySelector('#punto-flotante #base').value = 10;
  document.querySelector('#punto-flotante #t').value = 3;
  document.querySelector('#punto-flotante #m').value = -2;
  document.querySelector('#punto-flotante #M').value = 2;
  document.querySelector('#punto-flotante #sistema').innerText = 'F(b,t,m,M): —';
  document.querySelector('#punto-flotante #elementos').innerText = 'Cantidad de elementos: —';
  document.querySelector('#punto-flotante #maximo').innerText = 'Número más grande: —';
  document.querySelector('#punto-flotante #minimo').innerText = 'Número más pequeño: —';
}

document.addEventListener('DOMContentLoaded', () => {
  const calcBtn = document.querySelector('#punto-flotante .calc');
  const resetBtn = document.querySelector('#punto-flotante .reset');
  if (calcBtn) {
    calcBtn.addEventListener('click', calcularPuntoFlotante);
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', resetearPuntoFlotante);
  }
});

// ==============================
// Calculadora de Errores
// ==============================

function calculateErrors() {
  const valorVerdadero = parseFloat(document.querySelector('#errores #trueValue').value);
  const valorAproximado = parseFloat(document.querySelector('#errores #approximateValue').value);

  const errorValorVerdadero = document.querySelector('#errores #trueValueError');
  const errorValorAproximado = document.querySelector('#errores #approximateValueError');
  const resultados = document.querySelector('#errores #results');

  let tieneError = false;

  if (isNaN(valorVerdadero)) {
    errorValorVerdadero.style.display = 'block';
    tieneError = true;
  } else {
    errorValorVerdadero.style.display = 'none';
  }

  if (isNaN(valorAproximado)) {
    errorValorAproximado.style.display = 'block';
    tieneError = true;
  } else {
    errorValorAproximado.style.display = 'none';
  }

  if (tieneError) {
    resultados.style.display = 'none';
    return;
  }

  if (valorVerdadero === 0) {
    alert('El valor verdadero no puede ser cero para calcular el error relativo');
    return;
  }

  const errorVerdadero = Math.abs(valorVerdadero - valorAproximado);
  const errorRelativo = errorVerdadero / Math.abs(valorVerdadero);
  const errorPorcentual = errorRelativo * 100;

  document.querySelector('#errores #etResult').textContent = errorVerdadero.toFixed(11);
  document.querySelector('#errores #erResult').textContent = errorRelativo.toFixed(11);
  document.querySelector('#errores #percentageResult').textContent = errorPorcentual.toFixed(11) + '%';

  resultados.style.display = 'block';
}

document.addEventListener('DOMContentLoaded', function() {
  const calculateBtn = document.querySelector('#errores .calculate-btn');
  if (calculateBtn) {
    calculateBtn.addEventListener('click', calculateErrors);
  }

  const entradas = document.querySelectorAll('#errores input');
  entradas.forEach(entrada => {
    entrada.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        calculateErrors();
      }
    });
  });
});
