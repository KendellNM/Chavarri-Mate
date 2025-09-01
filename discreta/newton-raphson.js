// Funciones auxiliares
function buildUserFunction(expression) {
    try {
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
            if (!Number.isFinite(y)) throw new Error('f(x) no es finito');
            return y;
        };
    } catch (error) {
        throw new Error(`Error en la función: ${error.message}`);
    }
}

// Función para calcular automáticamente la derivada
function calculateDerivative(expression) {
    try {
        // Simplificar la expresión
        let expr = expression.trim().toLowerCase();
        
        // Reglas básicas de derivación
        // 1. Derivada de x^n es n*x^(n-1)
        expr = expr.replace(/(\d+)\*x\^(\d+)/g, (match, coef, power) => {
            const newCoef = parseInt(coef) * parseInt(power);
            const newPower = parseInt(power) - 1;
            if (newPower === 0) return newCoef.toString();
            if (newPower === 1) return `${newCoef}*x`;
            return `${newCoef}*x^${newPower}`;
        });
        
        // 2. Derivada de x^n (sin coeficiente)
        expr = expr.replace(/x\^(\d+)/g, (match, power) => {
            const newPower = parseInt(power) - 1;
            if (newPower === 0) return '1';
            if (newPower === 1) return `${power}*x`;
            return `${power}*x^${newPower}`;
        });
        
        // 3. Derivada de x (sin exponente)
        expr = expr.replace(/(?<!\^)x(?!\^)/g, '1');
        
        // 4. Derivada de constantes
        expr = expr.replace(/(\d+)(?!\*x|\*)/g, '0');
        
        // 5. Derivada de sin(x)
        expr = expr.replace(/sin\(x\)/g, 'cos(x)');
        
        // 6. Derivada de cos(x)
        expr = expr.replace(/cos\(x\)/g, '-sin(x)');
        
        // 7. Derivada de tan(x)
        expr = expr.replace(/tan\(x\)/g, '1/cos(x)^2');
        
        // 8. Derivada de sqrt(x)
        expr = expr.replace(/sqrt\(x\)/g, '1/(2*sqrt(x))');
        
        // 9. Derivada de log(x)
        expr = expr.replace(/log\(x\)/g, '1/x');
        
        // 10. Derivada de e^x
        expr = expr.replace(/e\^x/g, 'e^x');
        
        // 11. Derivada de π*x
        expr = expr.replace(/pi\*x/g, 'pi');
        
        // 12. Derivada de π*x^n
        expr = expr.replace(/pi\*x\^(\d+)/g, (match, power) => {
            const newPower = parseInt(power) - 1;
            if (newPower === 0) return 'pi';
            if (newPower === 1) return `${power}*pi*x`;
            return `${power}*pi*x^${newPower}`;
        });
        
        // 13. Derivada de e*x
        expr = expr.replace(/e\*x/g, 'e');
        
        // 14. Derivada de e*x^n
        expr = expr.replace(/e\*x\^(\d+)/g, (match, power) => {
            const newPower = parseInt(power) - 1;
            if (newPower === 0) return 'e';
            if (newPower === 1) return `${power}*e*x`;
            return `${power}*e*x^${newPower}`;
        });
        
        // 15. Derivada de constantes multiplicadas por x
        expr = expr.replace(/(\d+)\*x(?!\^)/g, '$1');
        
        // 16. Derivada de constantes multiplicadas por x^n
        expr = expr.replace(/(\d+)\*x\^(\d+)/g, (match, coef, power) => {
            const newCoef = parseInt(coef) * parseInt(power);
            const newPower = parseInt(power) - 1;
            if (newPower === 0) return newCoef.toString();
            if (newPower === 1) return `${newCoef}*x`;
            return `${newCoef}*x^${newPower}`;
        });
        
        // Limpiar expresiones como 0*x, 1*x, etc.
        expr = expr.replace(/0\*[^+-\s]+/g, '0');
        expr = expr.replace(/1\*x/g, 'x');
        expr = expr.replace(/x\*1/g, 'x');
        
        // Limpiar términos con 0
        expr = expr.replace(/\+0/g, '');
        expr = expr.replace(/0\+/g, '');
        expr = expr.replace(/^-0$/, '0');
        
        // Si la expresión está vacía o solo tiene 0, retornar '0'
        if (!expr || expr === '0') return '0';
        
        return expr;
    } catch (error) {
        console.warn('Error al calcular derivada automática:', error);
        return expression; // Retornar la expresión original si hay error
    }
}

// Función para detectar si se puede calcular la derivada automáticamente
function canCalculateDerivative(expression) {
    const supportedPatterns = [
        /\d*\*?x\^\d+/, // x^n o k*x^n
        /x(?!\^)/,       // x (sin exponente)
        /sin\(x\)/,       // sin(x)
        /cos\(x\)/,       // cos(x)
        /tan\(x\)/,       // tan(x)
        /sqrt\(x\)/,      // sqrt(x)
        /log\(x\)/,       // log(x)
        /e\^x/,          // e^x
        /pi\*x/,         // π*x
        /pi\*x\^\d+/     // π*x^n
    ];
    
    return supportedPatterns.some(pattern => pattern.test(expression.toLowerCase()));
}

function formatNumber(num) {
    if (Math.abs(num) < 1e-10) return '0.0000000000';
    return num.toFixed(10);
}

// Algoritmo de Newton-Raphson
function newtonRaphson(f, df, x0, tolerance, maxIterations) {
    const iterations = [];
    let xk = x0;
    
    for (let k = 0; k < maxIterations; k++) {
        try {
            const fxk = f(xk);
            const dfxk = df(xk);
            
            // Verificar si la derivada es cero
            if (Math.abs(dfxk) < 1e-15) {
                throw new Error('Derivada cero detectada. El método no puede continuar.');
            }
            
            const xk_prev = xk;
            xk = xk - fxk / dfxk;
            
            const difference = Math.abs(xk - xk_prev);
            const relativeError = Math.abs((xk - xk_prev) / xk);
            
            iterations.push({
                k: k,
                xk: xk_prev,
                fxk: fxk,
                dfxk: dfxk,
                xk_next: xk,
                difference: difference,
                relativeError: relativeError
            });
            
            // Verificar convergencia
            if (difference < tolerance) {
                return { iterations, converged: true, root: xk };
            }
            
        } catch (error) {
            throw new Error(`Error en iteración ${k}: ${error.message}`);
        }
    }
    
    return { iterations, converged: false, root: xk };
}

// Renderizar tabla de iteraciones
function renderTable(iterations) {
    const tbody = document.querySelector('#table tbody');
    tbody.innerHTML = '';
    
    const frag = document.createDocumentFragment();
    for (let i = 0; i < iterations.length; i++) {
        const iter = iterations[i];
        const tr = document.createElement('tr');
        
        // Alternar colores de filas para mejor legibilidad
        if (i % 2 === 0) {
            tr.className = 'bg-gray-700 hover:bg-gray-600 transition-colors duration-200';
        } else {
            tr.className = 'bg-gray-800 hover:bg-gray-700 transition-colors duration-200';
        }
        
        // Determinar si esta es la iteración final (convergencia)
        const isFinal = i === iterations.length - 1;
        const finalClass = isFinal ? 'border-2 border-green-500' : '';
        
        tr.innerHTML = `
            <td class="px-4 py-3 text-center font-bold ${finalClass}">
                <span class="bg-indigo-600 text-white px-2 py-1 rounded-full text-xs">${iter.k}</span>
            </td>
            <td class="px-4 py-3 text-right font-mono text-blue-300 ${finalClass}">
                ${formatNumber(iter.xk)}
            </td>
            <td class="px-4 py-3 text-right font-mono text-indigo-300 ${finalClass}">
                ${formatNumber(iter.fxk)}
            </td>
            <td class="px-4 py-3 text-right font-mono text-green-300 ${finalClass}">
                ${formatNumber(iter.dfxk)}
            </td>
            <td class="px-4 py-3 text-right font-mono text-yellow-300 ${finalClass}">
                ${formatNumber(iter.xk_next)}
            </td>
            <td class="px-4 py-3 text-right font-mono text-purple-300 ${finalClass}">
                ${formatNumber(iter.relativeError)}
            </td>
        `;
        frag.appendChild(tr);
    }
    tbody.appendChild(frag);
}

// Renderizar resumen
function renderSummary(result, f, df, x0, tolerance) {
    const summaryDiv = document.getElementById('summary');
    
    const convergenceStatus = result.converged ? 
        '<span class="text-green-400 font-semibold">✓ Convergió</span>' : 
        '<span class="text-red-400 font-semibold">✗ No convergió</span>';
    
    const convergenceCriterion = result.converged ? 
        '<span class="text-green-400">|x<sub>k+1</sub> - x<sub>k</sub>| < ε</span>' : 
        '<span class="text-red-400">Máximo de iteraciones alcanzado</span>';
    
    summaryDiv.innerHTML = `
        <h3 class="text-lg font-bold text-blue-400 mb-4">Resumen de Resultados</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-4">
                <div class="p-4 bg-gray-700 rounded-lg">
                    <h4 class="font-semibold text-indigo-400 mb-2">Estado de Convergencia</h4>
                    <p class="text-lg">${convergenceStatus}</p>
                </div>
                <div class="p-4 bg-gray-700 rounded-lg">
                    <h4 class="font-semibold text-green-400 mb-2">Raíz Encontrada</h4>
                    <p class="text-xl font-mono text-green-400">x ≈ ${formatNumber(result.root)}</p>
                </div>
                <div class="p-4 bg-gray-700 rounded-lg">
                    <h4 class="font-semibold text-yellow-400 mb-2">Verificación</h4>
                    <p class="text-sm text-gray-300">f(${formatNumber(result.root)}) = ${formatNumber(f(result.root))}</p>
                </div>
            </div>
            <div class="space-y-4">
                <div class="p-4 bg-gray-700 rounded-lg">
                    <h4 class="font-semibold text-blue-400 mb-2">Iteraciones Realizadas</h4>
                    <p class="text-xl text-blue-400">${result.iterations.length}</p>
                </div>
                <div class="p-4 bg-gray-700 rounded-lg">
                    <h4 class="font-semibold text-purple-400 mb-2">Criterio de Convergencia</h4>
                    <p class="text-sm">${convergenceCriterion}</p>
                </div>
                <div class="p-4 bg-gray-700 rounded-lg">
                    <h4 class="font-semibold text-red-400 mb-2">Parámetros Utilizados</h4>
                    <ul class="text-gray-300 space-y-1 text-xs">
                        <li>• Valor inicial: x₀ = ${x0}</li>
                        <li>• Tolerancia: ε = ${tolerance}</li>
                        <li>• Función: f(x) = ${document.getElementById('function').value}</li>
                        <li>• Derivada: f'(x) = ${document.getElementById('derivative').value}</li>
                    </ul>
                </div>
            </div>
        </div>
    `;
}

// Dibujar gráfico
function drawPlot(f, df, iterations, x0) {
    const canvas = document.getElementById('plot');
    const ctx = canvas.getContext('2d');
    
    // Configurar canvas
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    
    const width = canvas.width;
    const height = canvas.height;
    const padding = 40;
    
    // Limpiar canvas
    ctx.fillStyle = '#374151';
    ctx.fillRect(0, 0, width, height);
    
    // Encontrar rango de x
    const xValues = iterations.map(iter => iter.xk).concat(iterations.map(iter => iter.xk_next));
    const minX = Math.min(...xValues, x0) - 1;
    const maxX = Math.max(...xValues, x0) + 1;
    
    // Función para convertir coordenadas
    const xToPixel = (x) => padding + (x - minX) * (width - 2 * padding) / (maxX - minX);
    const yToPixel = (y) => height - padding - (y + 2) * (height - 2 * padding) / 4;
    
    // Dibujar ejes
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, 0);
    ctx.lineTo(padding, height);
    ctx.moveTo(0, height - padding);
    ctx.lineTo(width, height - padding);
    ctx.stroke();
    
    // Dibujar función f(x)
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < width - 2 * padding; i++) {
        const x = minX + i * (maxX - minX) / (width - 2 * padding);
        const y = f(x);
        if (i === 0) {
            ctx.moveTo(xToPixel(x), yToPixel(y));
        } else {
            ctx.lineTo(xToPixel(x), yToPixel(y));
        }
    }
    ctx.stroke();
    
    // Dibujar línea y = 0
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding, yToPixel(0));
    ctx.lineTo(width - padding, yToPixel(0));
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Dibujar puntos de iteración
    iterations.forEach((iter, index) => {
        // Punto actual
        ctx.fillStyle = index === iterations.length - 1 ? '#10b981' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(xToPixel(iter.xk), yToPixel(iter.fxk), 4, 0, 2 * Math.PI);
        ctx.fill();
        
        // Línea a la tangente
        if (index < iterations.length - 1) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xToPixel(iter.xk), yToPixel(iter.fxk));
            
            // Calcular punto en la tangente
            const slope = iter.dfxk;
            const tangentX = iter.xk_next;
            const tangentY = iter.fxk + slope * (tangentX - iter.xk);
            ctx.lineTo(xToPixel(tangentX), yToPixel(tangentY));
            ctx.stroke();
        }
    });
    
    // Dibujar valor inicial
    ctx.fillStyle = '#8b5cf6';
    ctx.beginPath();
    ctx.arc(xToPixel(x0), yToPixel(f(x0)), 6, 0, 2 * Math.PI);
    ctx.fill();
    
    // Leyenda
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px Arial';
    ctx.fillText('f(x)', width - 80, 30);
    ctx.fillText('y = 0', width - 80, 50);
    ctx.fillText('Puntos de iteración', width - 80, 70);
    ctx.fillText('Valor inicial', width - 80, 90);
}

// Manejar envío del formulario
function onSubmit(event) {
    event.preventDefault();
    
    try {
        const functionStr = document.getElementById('function').value;
        let derivativeStr = document.getElementById('derivative').value;
        const x0 = parseFloat(document.getElementById('initialValue').value);
        const tolerance = parseFloat(document.getElementById('tolerance').value);
        const maxIterations = parseInt(document.getElementById('maxIterations').value);
        
        // Validaciones
        if (!functionStr) {
            throw new Error('Por favor, ingresa la función.');
        }
        
        if (isNaN(x0)) {
            throw new Error('El valor inicial debe ser un número válido.');
        }
        
        if (tolerance <= 0) {
            throw new Error('La tolerancia debe ser mayor que cero.');
        }
        
        if (maxIterations <= 0) {
            throw new Error('El número máximo de iteraciones debe ser mayor que cero.');
        }
        
        // Si no se ingresó derivada, intentar calcular automáticamente
        if (!derivativeStr && canCalculateDerivative(functionStr)) {
            derivativeStr = calculateDerivative(functionStr);
            document.getElementById('derivative').value = derivativeStr;
            console.log('Derivada calculada automáticamente:', derivativeStr);
        }
        
        // Si aún no hay derivada, mostrar error
        if (!derivativeStr) {
            throw new Error('No se pudo calcular la derivada automáticamente. Por favor, ingresa la derivada manualmente.');
        }
        
        // Construir funciones
        const f = buildUserFunction(functionStr);
        const df = buildUserFunction(derivativeStr);
        
        // Ejecutar método
        const result = newtonRaphson(f, df, x0, tolerance, maxIterations);
        
        // Mostrar resultados
        renderTable(result.iterations);
        renderSummary(result, f, df, x0, tolerance);
        drawPlot(f, df, result.iterations, x0);
        
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
}

// Manejar reset del formulario
function onReset() {
    document.getElementById('results').classList.add('hidden');
}

// Modal de código
const modal = document.getElementById('codeModal');
const codeContent = document.getElementById('codeContent');
const closeBtn = document.querySelector('.close');

// Códigos para mostrar en el modal
const newtonRaphsonCode = `function newtonRaphson(f, df, x0, tolerance, maxIterations) {
    const iterations = [];
    let xk = x0;
    
    for (let k = 0; k < maxIterations; k++) {
        const fxk = f(xk);
        const dfxk = df(xk);
        
        if (Math.abs(dfxk) < 1e-15) {
            throw new Error('Derivada cero detectada.');
        }
        
        const xk_prev = xk;
        xk = xk - fxk / dfxk;
        
        const difference = Math.abs(xk - xk_prev);
        const relativeError = Math.abs((xk - xk_prev) / xk) * 100;
        
        iterations.push({
            k: k, xk: xk_prev, fxk: fxk, dfxk: dfxk,
            xk_next: xk, difference: difference,
            relativeError: relativeError
        });
        
        if (difference < tolerance) {
            return { iterations, converged: true, root: xk };
        }
    }
    
    return { iterations, converged: false, root: xk };
}`;

const tableCode = `function renderTable(iterations) {
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = '';
    
    iterations.forEach((iter, index) => {
        const row = document.createElement('tr');
        const isLast = index === iterations.length - 1;
        const bgColor = isLast ? 'bg-green-900' : 
                       (index % 2 === 0 ? 'bg-gray-700' : 'bg-gray-600');
        
        row.className = \`\${bgColor} hover:bg-gray-500\`;
        row.innerHTML = \`
            <td>\${iter.k}</td>
            <td>\${formatNumber(iter.xk)}</td>
            <td>\${formatNumber(iter.fxk)}</td>
            <td>\${formatNumber(iter.dfxk)}</td>
            <td>\${formatNumber(iter.xk_next)}</td>
            <td>\${formatNumber(iter.relativeError)}</td>
        \`;
        tbody.appendChild(row);
    });
}`;

const summaryCode = `function renderSummary(result, f, df, x0, tolerance) {
    const convergenceStatus = result.converged ? 
        '✓ Convergió' : '✗ No convergió';
    
    const convergenceCriterion = result.converged ? 
        '|x_{k+1} - x_k| < ε' : 'Máximo de iteraciones alcanzado';
    
    // Generar HTML del resumen con Tailwind CSS
    // Mostrar raíz encontrada, iteraciones, criterio de convergencia
}`;

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('newton-form');
    const resetBtn = document.getElementById('reset');
    const autoDerivativeBtn = document.getElementById('autoDerivative');
    
    if (form) {
        form.addEventListener('submit', onSubmit);
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            // Limpiar tabla
            const tbody = document.querySelector('#table tbody');
            if (tbody) tbody.innerHTML = '';
            
            // Limpiar resumen
            const summary = document.getElementById('summary');
            if (summary) summary.innerHTML = '';
            
            // Limpiar gráfico
            const canvas = document.getElementById('plot');
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
        });
    }
    
    if (autoDerivativeBtn) {
        autoDerivativeBtn.addEventListener('click', function() {
            const functionStr = document.getElementById('function').value.trim();
            const derivativeInput = document.getElementById('derivative');
            
            if (!functionStr) {
                alert('Por favor, ingresa primero la función f(x)');
                return;
            }
            
            if (canCalculateDerivative(functionStr)) {
                const derivative = calculateDerivative(functionStr);
                derivativeInput.value = derivative;
                
                // Mostrar notificación de éxito
                const notification = document.createElement('div');
                notification.className = 'fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
                notification.textContent = `✅ Derivada calculada: ${derivative}`;
                document.body.appendChild(notification);
                
                // Remover notificación después de 3 segundos
                setTimeout(() => {
                    notification.remove();
                }, 3000);
            } else {
                alert('No se puede calcular automáticamente la derivada para esta función. Por favor, ingrésala manualmente.');
            }
        });
    }
});
