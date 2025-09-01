// Utilidades para evaluar funciones de usuario de forma segura
function buildUserFunction(expression) {
  const safeExpr = expression
    .replaceAll(/\^/g, '**')
    .replaceAll(/(?<![\w.])sin\(/g, 'Math.sin(')
    .replaceAll(/(?<![\w.])cos\(/g, 'Math.cos(')
    .replaceAll(/(?<![\w.])tan\(/g, 'Math.tan(')
    .replaceAll(/(?<![\w.])sqrt\(/g, 'Math.sqrt(')
    .replaceAll(/(?<![\w.])log\(/g, 'Math.log(')
    .replaceAll(/(?<![\w.])pi(?![\w.])/gi, 'Math.PI')
    .replaceAll(/(?<![\w.])e(?![\w.])/g, 'Math.E');
  
  const fn = new Function('x', `return (${safeExpr});`);
  return (x) => {
    const y = fn(Number(x));
    if (!Number.isFinite(y)) throw new Error('g(x) no es finito');
    return y;
  };
}

// Función para formatear números
function formatNumber(x) {
  return Number(x).toLocaleString('es-ES', { maximumFractionDigits: 11 });
}

// Método del Punto Fijo
function fixedPoint({ g, x0, tolerance, maxIter }) {
  const rows = [];
  let xk = x0;
  let xk_prev = x0; // Para almacenar el valor anterior
  
  for (let k = 0; k <= maxIter; k++) {
    const gxk = g(xk);
    const xk1 = gxk;
    const difference = Math.abs(xk1 - xk);
    
    // Calcular error relativo: |(x_k - x_{k-1}) / x_k| × 100%
    const relativeError = Math.abs(xk) > 0 ? Math.abs((xk - xk_prev) / xk) * 100 : 0;
    
    rows.push({ 
      k, 
      xk, 
      gxk, 
      difference,
      relativeError
    });
    
    // Verificar convergencia
    if (difference <= tolerance) {
      return { 
        root: xk1, 
        rows, 
        reason: '|x_{k+1} - x_k| <= tol', 
        k: k + 1 
      };
    }
    
    xk_prev = xk; // Guardar el valor actual como anterior para la siguiente iteración
    xk = xk1;
  }
  
  return { 
    root: xk, 
    rows, 
    reason: 'Máximo de iteraciones alcanzado' 
  };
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
        ${formatNumber(r.xk)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-green-400 font-bold ${finalClass}">
        ${formatNumber(r.gxk)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-orange-400 ${finalClass}">
        ${formatNumber(r.difference)}
      </td>
      <td class="px-4 py-3 text-right font-mono text-purple-400 ${finalClass}">
        ${formatNumber(r.relativeError)}
      </td>
    `;
    frag.appendChild(tr);
  }
  tbody.appendChild(frag);
}

// Renderizar resumen de resultados
function renderSummary({ root, reason, k }, g, x0) {
  const summaryDiv = document.getElementById('summary');
  
  // Determinar el color del criterio de parada
  let stopColor = 'text-yellow-400';
  if (reason.includes('tol')) {
    stopColor = 'text-green-400';
  } else if (reason.includes('Máximo')) {
    stopColor = 'text-red-400';
  }
  
  summaryDiv.innerHTML = `
    <div class="space-y-6">
      <!-- Resultado principal -->
      <div class="bg-gradient-to-r from-green-600 to-green-700 rounded-lg p-6 text-center">
        <h3 class="text-2xl font-bold text-white mb-2">Punto Fijo Encontrado</h3>
        <div class="text-4xl font-mono text-white">${formatNumber(root)}</div>
        <p class="text-green-100 mt-2">x = g(x) se cumple en este valor</p>
      </div>
      
      <!-- Información de la iteración -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="bg-gray-700 rounded-lg p-4">
          <div class="text-sm text-gray-400 mb-1">g(x) en el punto fijo:</div>
          <div class="text-xl font-mono text-green-400">${formatNumber(g(root))}</div>
        </div>
        <div class="bg-gray-700 rounded-lg p-4">
          <div class="text-sm text-gray-400 mb-1">Iteraciones realizadas:</div>
          <div class="text-xl font-mono text-blue-400">${k || rows.length}</div>
        </div>
      </div>
      
      <!-- Criterio de parada -->
      <div class="bg-gray-700 rounded-lg p-4">
        <div class="text-sm text-gray-400 mb-2">Criterio de Parada:</div>
        <div class="font-semibold ${stopColor}">${reason}</div>
      </div>
      
      <!-- Información del método -->
      <div class="bg-gray-700 rounded-lg p-4">
        <h4 class="font-semibold text-yellow-400 mb-2">Información del Método:</h4>
        <div class="text-sm text-gray-300 space-y-1">
          <div>• <strong>Valor inicial:</strong> x₀ = ${formatNumber(x0)}</div>
          <div>• <strong>Fórmula iterativa:</strong> x_{k+1} = g(x_k)</div>
          <div>• <strong>Condición de convergencia:</strong> |g'(x)| < 1 en el entorno del punto fijo</div>
          <div>• <strong>Criterio de parada:</strong> |x_{k+1} - x_k| < tolerancia</div>
        </div>
      </div>
    </div>
  `;
}

// Función para dibujar el gráfico
function drawPlot(g, minX, maxX, rows, gxTitle) {
  const canvas = document.getElementById('plot');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  
  // Limpiar canvas
  ctx.clearRect(0, 0, w, h);
  
  // Configurar coordenadas
  const margin = 40;
  const plotW = w - 2 * margin;
  const plotH = h - 2 * margin;
  
  const xToPx = (x) => margin + (x - minX) / (maxX - minX) * plotW;
  const yToPx = (y) => h - margin - (y - minY) / (maxY - minY) * plotH;
  
  // Encontrar rango Y
  let minY = Infinity, maxY = -Infinity;
  const step = (maxX - minX) / 200;
  
  for (let x = minX; x <= maxX; x += step) {
    try {
      const y1 = x; // y = x (identidad)
      const y2 = g(x); // y = g(x)
      minY = Math.min(minY, y1, y2);
      maxY = Math.max(maxY, y1, y2);
    } catch (e) {
      // Ignorar errores de evaluación
    }
  }
  
  // Agregar margen al rango Y
  const yRange = maxY - minY;
  minY -= yRange * 0.1;
  maxY += yRange * 0.1;
  
  // Dibujar ejes
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 1;
  
  // Eje X
  const xAxisY = yToPx(0);
  if (xAxisY >= 0 && xAxisY <= h) {
    ctx.beginPath();
    ctx.moveTo(0, xAxisY);
    ctx.lineTo(w, xAxisY);
    ctx.stroke();
  }
  
  // Eje Y
  const yAxisX = xToPx(0);
  if (yAxisX >= 0 && yAxisX <= w) {
    ctx.beginPath();
    ctx.moveTo(yAxisX, 0);
    ctx.lineTo(yAxisX, h);
    ctx.stroke();
  }
  
  // Dibujar función identidad (y = x)
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let firstPoint = true;
  
  for (let x = minX; x <= maxX; x += step) {
    const y = x;
    const px = xToPx(x);
    const py = yToPx(y);
    
    if (firstPoint) {
      ctx.moveTo(px, py);
      firstPoint = false;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  
  // Dibujar función g(x)
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.beginPath();
  firstPoint = true;
  
  for (let x = minX; x <= maxX; x += step) {
    try {
      const y = g(x);
      const px = xToPx(x);
      const py = yToPx(y);
      
      if (firstPoint) {
        ctx.moveTo(px, py);
        firstPoint = false;
      } else {
        ctx.lineTo(px, py);
      }
    } catch (e) {
      // Ignorar errores de evaluación
    }
  }
  ctx.stroke();
  
  // Dibujar iteraciones
  ctx.fillStyle = '#ef4444';
  for (const r of rows) {
    const px = xToPx(r.xk);
    const py = yToPx(r.gxk);
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Título
  ctx.fillStyle = '#333';
  ctx.font = 'bold 16px Open Sans';
  ctx.textAlign = 'center';
  const title = gxTitle ? `g(x) = ${gxTitle}` : 'g(x)';
  ctx.fillText(title, w / 2, 25);
}

// Manejador del formulario
function onSubmit(ev) {
  ev.preventDefault();
  
  const gx = document.getElementById('gx').value.trim();
  const x0 = Number(document.getElementById('x0').value);
  const tol = Number(document.getElementById('tol').value);
  const maxIter = Number(document.getElementById('maxIter').value);
  const plotMinX = Number(document.getElementById('xMin').value);
  const plotMaxX = Number(document.getElementById('xMax').value);
  
  const summary = document.getElementById('summary');
  const tbody = document.querySelector('#table tbody');
  
  summary.innerHTML = '';
  tbody.innerHTML = '';

  try {
    if (!gx) throw new Error('Ingresa una función de iteración g(x).');
    if (!Number.isFinite(x0)) throw new Error('Ingresa un valor inicial válido.');
    if (!(tol > 0)) throw new Error('La tolerancia debe ser positiva.');
    if (!(maxIter > 0)) throw new Error('Máx. iteraciones debe ser positivo.');

    const g = buildUserFunction(gx);
    const result = fixedPoint({ g, x0, tolerance: tol, maxIter });
    
    renderTable(result.rows);
    renderSummary(result, g, x0);
    drawPlot(g, plotMinX, plotMaxX, result.rows, gx);
    
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    summary.innerHTML = `<div class="text-red-400 font-semibold">${message}</div>`;
  }
}

// Manejador del botón reset
function onReset() {
  document.getElementById('fixed-point-form').reset();
  document.querySelector('#table tbody').innerHTML = '';
  document.getElementById('summary').innerHTML = '';
  
  const canvas = document.getElementById('plot');
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('fixed-point-form');
  const resetBtn = document.getElementById('reset');
  
  form.addEventListener('submit', onSubmit);
  resetBtn.addEventListener('click', onReset);

  // Ejecutar con valores por defecto
  form.dispatchEvent(new Event('submit'));
  
  // Preview en tiempo real
  const preview = () => {
    const gx = document.getElementById('gx').value.trim();
    const plotMinX = Number(document.getElementById('xMin').value);
    const plotMaxX = Number(document.getElementById('xMax').value);
    
    try {
      if (!gx || !Number.isFinite(plotMinX) || !Number.isFinite(plotMaxX) || plotMinX >= plotMaxX) return;
      const g = buildUserFunction(gx);
      drawPlot(g, plotMinX, plotMaxX, [], gx);
    } catch (_) { /* ignorar errores de preview */ }
  };
  
  ['gx','xMin','xMax','x0'].forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      element.addEventListener('input', preview);
    }
  });
});
