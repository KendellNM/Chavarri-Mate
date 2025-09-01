// Utilidades para evaluar funciones de usuario de forma segura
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

// Método de Falsa Posición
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

// Renderizar tabla de iteraciones
function renderTable(rows) {
  const tbody = document.querySelector('#table tbody');
  tbody.innerHTML = '';
  
  const frag = document.createDocumentFragment();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const tr = document.createElement('tr');
    
    // Alternar colores de filas para mejor legibilidad
    if (i % 2 === 0) {
      tr.className = 'bg-gray-700 hover:bg-gray-600 transition-colors duration-200';
    } else {
      tr.className = 'bg-gray-800 hover:bg-gray-700 transition-colors duration-200';
    }
    
    // Determinar si esta es la iteración final (convergencia)
    const isFinal = i === rows.length - 1;
    const finalClass = isFinal ? 'border-2 border-green-500' : '';
    
    tr.innerHTML = `
      <td class="px-4 py-3 text-center font-bold ${finalClass}">
        <span class="bg-indigo-600 text-white px-2 py-1 rounded-full text-xs">${r.k}</span>
      </td>
      <td class="px-4 py-3 text-right font-mono text-blue-300 ${finalClass}">
        ${formatNumber(r.a)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-blue-300 ${finalClass}">
        ${formatNumber(r.b)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-green-400 font-bold ${finalClass}">
        ${formatNumber(r.c)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-purple-300 ${finalClass}">
        ${formatNumber(r.fa)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-purple-300 ${finalClass}">
        ${formatNumber(r.fb)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-yellow-400 font-bold ${finalClass}">
        ${formatNumber(r.fc)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-orange-400 ${finalClass}">
        ${formatNumber(r.width)}
      </td>
    `;
    frag.appendChild(tr);
  }
  tbody.appendChild(frag);
}

// Renderizar resumen de resultados
function renderSummary({ root, reason, k }, f, a, b) {
  const el = document.getElementById('summary');
  const value = f(root);
  const fa0 = f(a); 
  const fb0 = f(b);
  const signOk = fa0 * fb0 < 0;
  
  // Determinar el color del criterio de parada
  let reasonColor = 'text-gray-300';
  if (reason.includes('f(c)')) {
    reasonColor = 'text-green-400';
  } else if (reason.includes('iteraciones')) {
    reasonColor = 'text-orange-400';
  } else {
    reasonColor = 'text-blue-400';
  }
  
  el.innerHTML = `
    <div class="space-y-4">
      <!-- Resultado principal -->
      <div class="bg-gradient-to-r from-green-900 to-green-800 p-4 rounded-lg border-l-4 border-green-500">
        <div class="flex justify-between items-center">
          <span class="text-lg font-bold text-gray-200">Raíz Aproximada:</span>
          <span class="text-2xl font-bold text-green-400 font-mono">${formatNumber(root)}</span>
        </div>
      </div>
      
      <!-- Información adicional -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="bg-gray-700 p-3 rounded-lg">
          <div class="flex justify-between items-center">
            <span class="text-gray-300 font-medium">f(raíz):</span>
            <span class="text-yellow-400 font-mono font-bold">${formatNumber(value)}</span>
          </div>
        </div>
        
        <div class="bg-gray-700 p-3 rounded-lg">
          <div class="flex justify-between items-center">
            <span class="text-gray-300 font-medium">Iteraciones:</span>
            <span class="text-blue-400 font-mono font-bold">${k || 'N/A'}</span>
          </div>
        </div>
      </div>
      
      <!-- Criterio de parada -->
      <div class="bg-gray-700 p-3 rounded-lg">
        <div class="flex justify-between items-center">
          <span class="text-gray-300 font-medium">Criterio de Parada:</span>
          <span class="${reasonColor} font-semibold">${reason}</span>
        </div>
      </div>
      
      <!-- Condición inicial -->
      <div class="bg-gray-700 p-3 rounded-lg">
        <div class="flex justify-between items-center">
          <span class="text-gray-300 font-medium">Condición inicial f(a)·f(b) < 0:</span>
          <span class="${signOk ? 'text-green-400' : 'text-red-400'} font-bold">${signOk ? '✓ Sí' : '✗ No'}</span>
        </div>
        <div class="mt-2 text-xs text-gray-400">
          f(${formatNumber(a)}) = ${formatNumber(fa0)}, f(${formatNumber(b)}) = ${formatNumber(fb0)}
        </div>
      </div>
      
      <!-- Información del método -->
      <div class="bg-indigo-900 p-3 rounded-lg border-l-4 border-indigo-500">
        <div class="text-sm text-gray-300">
          <strong>Método de Falsa Posición (Regula Falsi):</strong> Utiliza interpolación lineal entre los puntos (a,f(a)) y (b,f(b)) para encontrar una mejor aproximación de la raíz.
        </div>
      </div>
    </div>
  `;
}

// Función para dibujar el gráfico
function drawPlot(f, plotMinX, plotMaxX, rows, title, ab) {
  const canvas = document.getElementById('plot');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  
  ctx.clearRect(0, 0, w, h);

  const margin = 50;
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
    if (Number.isFinite(y)) { 
      ymin = Math.min(ymin, y); 
      ymax = Math.max(ymax, y); 
    }
  }
  
  if (!Number.isFinite(ymin) || !Number.isFinite(ymax)) { 
    ymin = -1; ymax = 1; 
  }
  if (ymax === ymin) { 
    ymax += 1; ymin -= 1; 
  }

  const xToPx = (x) => margin + ((x - plotMinX) / (plotMaxX - plotMinX)) * plotW;
  const yToPx = (y) => margin + (1 - (y - ymin) / (ymax - ymin)) * plotH;

  // Cuadrícula
  ctx.strokeStyle = '#E0E0E0';
  ctx.lineWidth = 1;
  
  for (let i = 0; i <= 10; i++) {
    const yy = margin + (i / 10) * plotH;
    ctx.beginPath(); 
    ctx.moveTo(margin, yy); 
    ctx.lineTo(margin + plotW, yy); 
    ctx.stroke();
  }
  
  for (let i = 0; i <= 10; i++) {
    const xx = margin + (i / 10) * plotW;
    ctx.beginPath(); 
    ctx.moveTo(xx, margin); 
    ctx.lineTo(xx, margin + plotH); 
    ctx.stroke();
  }

  // Ejes
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 2;
  
  if (plotMinX <= 0 && 0 <= plotMaxX) {
    const x0 = xToPx(0);
    ctx.beginPath(); 
    ctx.moveTo(x0, margin); 
    ctx.lineTo(x0, margin + plotH); 
    ctx.stroke();
  }
  
  if (ymin <= 0 && 0 <= ymax) {
    const y0 = yToPx(0);
    ctx.beginPath(); 
    ctx.moveTo(margin, y0); 
    ctx.lineTo(margin + plotW, y0); 
    ctx.stroke();
  }

  // Función
  ctx.strokeStyle = '#4A90E2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  let started = false;
  
  for (let i = 0; i <= N; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!Number.isFinite(y)) { 
      started = false; 
      continue; 
    }
    const px = xToPx(x), py = yToPx(y);
    if (!started) { 
      ctx.moveTo(px, py); 
      started = true; 
    } else { 
      ctx.lineTo(px, py); 
    }
  }
  ctx.stroke();

  // Puntos a, b y c
  if (ab) {
    const { a, b } = ab;
    ctx.fillStyle = '#F5A623';
    ctx.beginPath();
    ctx.arc(xToPx(a), yToPx(f(a)), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(xToPx(b), yToPx(f(b)), 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#50E3C2';
  for (const r of rows) {
    const px = xToPx(r.c);
    const py = yToPx(r.fc);
    ctx.beginPath(); 
    ctx.arc(px, py, 4, 0, Math.PI * 2); 
    ctx.fill();
  }

  // Título
  ctx.fillStyle = '#333';
  ctx.font = 'bold 16px Open Sans';
  ctx.textAlign = 'center';
  const ttl = title ? `f(x) = ${title}` : 'f(x)';
  ctx.fillText(ttl, w / 2, 25);
}



// Manejador del formulario
function onSubmit(ev) {
  ev.preventDefault();
  
  const fx = document.getElementById('fx').value.trim();
  const a = Number(document.getElementById('a').value);
  const b = Number(document.getElementById('b').value);
  const tol = Number(document.getElementById('tol').value);
  const maxIter = Number(document.getElementById('maxIter').value);
  const plotMinX = Number(document.getElementById('xMin').value);
  const plotMaxX = Number(document.getElementById('xMax').value);
  
  const summary = document.getElementById('summary');
  const tbody = document.querySelector('#table tbody');
  
  summary.innerHTML = '';
  tbody.innerHTML = '';

  try {
    if (!fx) throw new Error('Ingresa una función.');
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('Ingresa a y b válidos.');
    if (a >= b) throw new Error('Debe cumplirse a < b.');
    if (!(tol > 0)) throw new Error('La tolerancia debe ser positiva.');
    if (!(maxIter > 0)) throw new Error('Máx. iteraciones debe ser positivo.');

    const f = buildUserFunction(fx);
    const result = falsePosition({ f, a, b, tolerance: tol, maxIter });
    
    renderTable(result.rows);
    renderSummary(result, f, a, b);
    drawPlot(f, plotMinX, plotMaxX, result.rows, fx, { a, b });
    
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    summary.innerHTML = `<div class="text-red-400 font-semibold">${message}</div>`;
  }
}

// Manejador del botón reset
function onReset() {
  document.getElementById('false-position-form').reset();
  document.querySelector('#table tbody').innerHTML = '';
  document.getElementById('summary').innerHTML = '';
  
  const canvas = document.getElementById('plot');
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('false-position-form');
  const resetBtn = document.getElementById('reset');
  
  form.addEventListener('submit', onSubmit);
  resetBtn.addEventListener('click', onReset);

  // Ejecutar con valores por defecto
  form.dispatchEvent(new Event('submit'));
  
  // Preview en tiempo real
  const preview = () => {
    const fx = document.getElementById('fx').value.trim();
    const plotMinX = Number(document.getElementById('xMin').value);
    const plotMaxX = Number(document.getElementById('xMax').value);
    
    try {
      if (!fx || !Number.isFinite(plotMinX) || !Number.isFinite(plotMaxX) || plotMinX >= plotMaxX) return;
      const f = buildUserFunction(fx);
      drawPlot(f, plotMinX, plotMaxX, [], fx);
    } catch (_) { /* ignorar errores de preview */ }
  };
  
  ['fx','xMin','xMax','a','b'].forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      element.addEventListener('input', preview);
    }
  });
});
