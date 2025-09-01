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

// ===== NUEVA FUNCIÓN DE DERIVACIÓN MODULAR =====

// Función principal para calcular automáticamente la derivada
function calculateDerivative(expression) {
    try {
        let expr = expression.trim().toLowerCase();
        
        // PASO 1: Normalizar constantes (π → pi, e → e)
        expr = expr.replace(/π/g, 'pi');
        
        // PASO 2: Expandir paréntesis paso a paso
        expr = expandParentheses(expr);
        
        // PASO 3: Separar en términos por suma/resta
        const terms = splitIntoTerms(expr);
        
        // PASO 4: Derivar cada término individualmente
        const derivatives = [];
        for (let term of terms) {
            const derivative = deriveTerm(term);
            if (derivative !== '0') {
                derivatives.push(derivative);
            }
        }
        
        // PASO 5: Unir y simplificar
        let result = derivatives.join('+');
        result = simplifyExpression(result);
        
        return result || '0';
        
    } catch (error) {
        console.warn('Error al calcular derivada automática:', error);
        return expression;
    }
}

// FUNCIÓN 1: Expandir paréntesis
function expandParentheses(expr) {
    // Caso especial: (pi*x^n)*(a-x) = a*Math.PI*x^n - Math.PI*x^(n+1)
    expr = expr.replace(/\(pi\*x\^(\d+)\)\*\((\d+)-x\)/g, (match, power, a) => {
        const powerNum = parseInt(power);
        const aNum = parseInt(a);
        return `${aNum}*Math.PI*x^${powerNum}-Math.PI*x^${powerNum+1}`;
    });
    
    // Caso especial: (pi*x^2)*(9-x) = 9*Math.PI*x^2 - Math.PI*x^3
    expr = expr.replace(/\(pi\*x\^2\)\*\(9-x\)/g, '9*Math.PI*x^2-Math.PI*x^3');
    
    return expr;
}

// FUNCIÓN 2: Separar en términos
function splitIntoTerms(expr) {
    // Dividir por + y - (pero no por e en e^x)
    const terms = expr.split(/(?<=[^e])[+-]/);
    return terms.map(term => term.trim()).filter(term => term.length > 0);
}

// FUNCIÓN 3: Derivar un término individual
function deriveTerm(term) {
    // MÓDULO 1: Constantes
    if (isConstant(term)) return '0';
    
    // MÓDULO 2: Variable x
    if (term === 'x') return '1';
    
    // MÓDULO 3: Potencias de x
    if (isPowerOfX(term)) return derivePowerOfX(term);
    
    // MÓDULO 4: Coeficiente por potencia de x
    if (isCoefficientTimesPower(term)) return deriveCoefficientTimesPower(term);
    
    // MÓDULO 5: Coeficiente por x
    if (isCoefficientTimesX(term)) return deriveCoefficientTimesX(term);
    
    // MÓDULO 6: Constante matemática por x
    if (isMathConstantTimesX(term)) return deriveMathConstantTimesX(term);
    
    // MÓDULO 7: Constante matemática por potencia de x
    if (isMathConstantTimesPower(term)) return deriveMathConstantTimesPower(term);
    
    // MÓDULO 8: Fracciones
    if (term.includes('/')) return deriveFraction(term);
    
    // MÓDULO 9: Productos
    if (term.includes('*')) return deriveProduct(term);
    
    // Si no reconocemos el término, mantenerlo como está
    return term;
}

// MÓDULO 1: Verificar si es constante
function isConstant(term) {
    return /^[\d.]+$/.test(term);
}

// MÓDULO 2: Verificar si es potencia de x
function isPowerOfX(term) {
    return /^x\^\d+$/.test(term);
}

// MÓDULO 2: Derivar potencia de x
function derivePowerOfX(term) {
    const power = parseInt(term.match(/^x\^(\d+)$/)[1]);
    if (power === 1) return '1';
    if (power === 2) return '2*x';
    return `${power}*x^${power-1}`;
}

// MÓDULO 3: Verificar si es coeficiente por potencia de x
function isCoefficientTimesPower(term) {
    return /^\d+\*x\^\d+$/.test(term);
}

// MÓDULO 3: Derivar coeficiente por potencia de x
function deriveCoefficientTimesPower(term) {
    const match = term.match(/^(\d+)\*x\^(\d+)$/);
    const coef = parseInt(match[1]);
    const power = parseInt(match[2]);
    if (power === 1) return coef.toString();
    if (power === 2) return `${coef*power}*x`;
    return `${coef*power}*x^${power-1}`;
}

// MÓDULO 4: Verificar si es coeficiente por x
function isCoefficientTimesX(term) {
    return /^\d+\*x$/.test(term);
}

// MÓDULO 4: Derivar coeficiente por x
function deriveCoefficientTimesX(term) {
    return term.match(/^(\d+)\*x$/)[1];
}

// MÓDULO 5: Verificar si es constante matemática por x
function isMathConstantTimesX(term) {
    return /^(pi|e)\*x$/.test(term);
}

// MÓDULO 5: Derivar constante matemática por x
function deriveMathConstantTimesX(term) {
    if (term === 'pi*x') return 'Math.PI';
    if (term === 'e*x') return 'Math.E';
    return term;
}

// MÓDULO 6: Verificar si es constante matemática por potencia de x
function isMathConstantTimesPower(term) {
    return /^(pi|e)\*x\^\d+$/.test(term);
}

// MÓDULO 6: Derivar constante matemática por potencia de x
function deriveMathConstantTimesPower(term) {
    if (term.startsWith('pi*x^')) {
        const power = parseInt(term.match(/^pi\*x\^(\d+)$/)[1]);
        if (power === 1) return 'Math.PI';
        if (power === 2) return '2*Math.PI*x';
        return `${power}*Math.PI*x^${power-1}`;
    }
    if (term.startsWith('e*x^')) {
        const power = parseInt(term.match(/^e\*x\^(\d+)$/)[1]);
        if (power === 1) return 'Math.E';
        if (power === 2) return '2*Math.E*x';
        return `${power}*Math.E*x^${power-1}`;
    }
    return term;
}

// MÓDULO 7: Derivar fracciones
function deriveFraction(term) {
    const parts = term.split('/');
    if (parts.length !== 2) return term;
    
    const numerator = parts[0];
    const denominator = parts[1];
    
    // Caso: x^n / constante
    if (isPowerOfX(numerator) && isConstant(denominator)) {
        const power = parseInt(numerator.match(/^x\^(\d+)$/)[1]);
        const den = parseInt(denominator);
        if (power === 1) return `1/${den}`;
        if (power === 2) return `(2*x)/${den}`;
        return `(${power}*x^${power-1})/${den}`;
    }
    
    // Caso: k*x^n / constante
    if (isCoefficientTimesPower(numerator) && isConstant(denominator)) {
        const match = numerator.match(/^(\d+)\*x\^(\d+)$/);
        const coef = parseInt(match[1]);
        const power = parseInt(match[2]);
        const den = parseInt(denominator);
        if (power === 1) return `${coef}/${den}`;
        if (power === 2) return `(${coef*power}*x)/${den}`;
        return `(${coef*power}*x^${power-1})/${den}`;
    }
    
    // Caso: pi*x^n / constante
    if (isMathConstantTimesPower(numerator) && isConstant(denominator)) {
        if (numerator.startsWith('pi*x^')) {
            const power = parseInt(numerator.match(/^pi\*x\^(\d+)$/)[1]);
            const den = parseInt(denominator);
            if (power === 1) return `Math.PI/${den}`;
            if (power === 2) return `(2*Math.PI*x)/${den}`;
            return `(${power}*Math.PI*x^${power-1})/${den}`;
        }
    }
    
    return term;
}

// MÓDULO 8: Derivar productos
function deriveProduct(term) {
    const parts = term.split('*');
    if (parts.length !== 2) return term;
    
    const part1 = parts[0];
    const part2 = parts[1];
    
    // Caso: constante * potencia de x
    if (isConstant(part1) && isPowerOfX(part2)) {
        const coef = parseInt(part1);
        const power = parseInt(part2.match(/^x\^(\d+)$/)[1]);
        if (power === 1) return coef.toString();
        if (power === 2) return `${coef*power}*x`;
        return `${coef*power}*x^${power-1}`;
    }
    
    // Caso: potencia de x * constante
    if (isPowerOfX(part1) && isConstant(part2)) {
        const power = parseInt(part1.match(/^x\^(\d+)$/)[1]);
        const coef = parseInt(part2);
        if (power === 1) return coef.toString();
        if (power === 2) return `${coef*power}*x`;
        return `${coef*power}*x^${power-1}`;
    }
    
    return term;
}

// FUNCIÓN 4: Simplificar expresión final
function simplifyExpression(expr) {
    // Limpiar signos duplicados
    expr = expr.replace(/\+\+/g, '+');
    expr = expr.replace(/^\+/, '');
    expr = expr.replace(/\+$/, '');
    
    // Simplificar multiplicaciones por 1
    expr = expr.replace(/1\*x/g, 'x');
    expr = expr.replace(/x\*1/g, 'x');
    
    // Eliminar términos cero
    expr = expr.replace(/\+0/g, '');
    expr = expr.replace(/0\+/g, '');
    expr = expr.replace(/^0$/, '0');
    
    return expr;
}

// ===== FIN DE NUEVA FUNCIÓN DE DERIVACIÓN =====

// Función para detectar si se puede calcular la derivada automáticamente
function canCalculateDerivative(expression) {
    const supportedPatterns = [
        // Expresiones básicas
        /\d*\*?x\^\d+/,           // x^n o k*x^n
        /x(?!\^)/,                 // x (sin exponente)
        /\d*\*x/,                  // k*x
        /^\d+$/,                   // constantes
        
        // Constantes matemáticas
        /pi\*x/,                   // pi*x
        /pi\*x\^\d+/,             // pi*x^n
        /e\*x/,                    // e*x
        /e\*x\^\d+/,              // e*x^n
        
        // Fracciones simples
        /x\^\d+\/\d+/,            // x^n/k
        /\d+\*x\^\d+\/\d+/,       // k*x^n/k
        /pi\*x\^\d+\/\d+/,        // pi*x^n/k
        
        // Productos simples
        /\d+\*x\^\d+/,            // k*x^n
        /x\^\d+\*\d+/,            // x^n*k
        
        // Casos especiales con paréntesis
        /\(pi\*x\^\d+\)\*\([^)]+\)\/\d+/, // (pi*x^n)*(a-x)/b
        /\(pi\*x\^2\)\*\(9-x\)/,          // (pi*x^2)*(9-x)
        
        // Expresiones con π (se convierten a pi)
        /π\*x\^\d+/,              // π*x^n
        /π\*x/,                   // π*x
        /\(π\*x\^\d+\)\*\([^)]+\)\/\d+/   // (π*x^n)*(a-x)/b
    ];
    
    return supportedPatterns.some(pattern => pattern.test(expression.toLowerCase()));
}

// Función para probar el cálculo de derivadas (para debugging)
function testDerivatives() {
    const testCases = [
        // Casos básicos
        { f: 'x^2', expected: '2*x' },
        { f: 'x^3', expected: '3*x^2' },
        { f: 'x', expected: '1' },
        { f: '5', expected: '0' },
        
        // Coeficientes
        { f: '2*x^2', expected: '4*x' },
        { f: '3*x', expected: '3' },
        { f: '4*x^3', expected: '12*x^2' },
        
        // Constantes matemáticas
        { f: 'pi*x', expected: 'Math.PI' },
        { f: 'pi*x^2', expected: '2*Math.PI*x' },
        { f: 'e*x', expected: 'Math.E' },
        { f: 'e*x^3', expected: '3*Math.E*x^2' },
        
        // Fracciones
        { f: 'x^2/3', expected: '(2*x)/3' },
        { f: '2*x^3/5', expected: '(6*x^2)/5' },
        { f: 'pi*x^2/2', expected: '(2*Math.PI*x)/2' },
        
        // Casos especiales con paréntesis
        { f: '(pi*x^2)*(9-x)/3-30', expected: 'Math.PI*(6*x-x^2)' },
        { f: '(π*x^2)*(9-x)/3-30', expected: 'Math.PI*(6*x-x^2)' },
        
        // Expresiones simples
        { f: 'x^2-4', expected: '2*x' },
        { f: 'x^3+x', expected: '3*x^2+1' },
        { f: '2*x^2+3*x+1', expected: '4*x+3' },
        
        // Productos
        { f: '3*x^2', expected: '6*x' },
        { f: 'x^2*5', expected: '10*x' }
    ];
    
    console.log('🧪 Probando cálculo de derivadas:');
    testCases.forEach(test => {
        const result = calculateDerivative(test.f);
        const status = result === test.expected ? '✅' : '❌';
        console.log(`${status} f(x) = ${test.f} → f'(x) = ${result} (esperado: ${test.expected})`);
    });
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
    
    // Botón de prueba de derivadas
    const testDerivativesBtn = document.getElementById('testDerivatives');
    if (testDerivativesBtn) {
        testDerivativesBtn.addEventListener('click', function() {
            testDerivatives();
            
            // Mostrar notificación de prueba completada
            const notification = document.createElement('div');
            notification.className = 'fixed top-4 right-4 bg-purple-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
            notification.textContent = '🧪 Prueba de derivadas completada. Revisa la consola del navegador.';
            document.body.appendChild(notification);
            
            // Remover notificación después de 5 segundos
            setTimeout(() => {
                notification.remove();
            }, 5000);
        });
    }
});
