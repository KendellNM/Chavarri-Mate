// Función para formatear números con notación científica si es necesario
function formatNumber(x) {
  if (Math.abs(x) >= 1e6 || (Math.abs(x) < 1e-3 && x !== 0)) {
    return x.toExponential(6);
  }
  return x.toLocaleString('es-ES', { maximumFractionDigits: 12 });
}

// Función para truncar a 11 decimales o notación científica
function truncar11(x) {
  if (Math.abs(x) >= 1e6 || (Math.abs(x) < 1e-3 && x !== 0)) {
    return x.toExponential(6);
  }
  return x.toFixed(11);
}

// Función para calcular error de truncamiento
function calcularErrorTruncamiento(base, precision) {
  // ERTRUNC ≤ 10^(-k+1) donde k es el número de dígitos
  // En base b: ERTRUNC ≤ b^(-k+1)
  return Math.pow(base, -precision + 1);
}

// Función para calcular error de redondeo
function calcularErrorRedondeo(base, precision) {
  // ERARRED ≤ 0.5 × 10^(-k+1) donde k es el número de dígitos
  // En base b: ERARRED ≤ 0.5 × b^(-k+1)
  return 0.5 * Math.pow(base, -precision + 1);
}

// Función para convertir un número a punto flotante en el sistema F(b,t,m,M)
function convertirAPuntoFlotante(numero, base, precision, minExp, maxExp) {
  if (numero === 0) return '0';
  
  const signo = numero < 0 ? '-' : '';
  numero = Math.abs(numero);
  
  // Encontrar el exponente inicial
  let exponente = Math.floor(Math.log(numero) / Math.log(base));
  
  // Si el número es menor que 1, el exponente será negativo
  if (numero < 1) {
    exponente = Math.floor(Math.log(numero) / Math.log(base));
  }
  
  // Ajustar el exponente al rango permitido
  if (exponente < minExp) {
    exponente = minExp;
  } else if (exponente > maxExp) {
    exponente = maxExp;
  }
  
  // Calcular la mantisa inicial
  let mantisa = numero / Math.pow(base, exponente);
  
  // Normalizar la mantisa (debe estar entre 1/base y 1)
  while (mantisa >= 1) {
    mantisa = mantisa / base;
    exponente++;
    if (exponente > maxExp) {
      exponente = maxExp;
      mantisa = mantisa * base;
      break;
    }
  }
  
  // Asegurar que la mantisa esté en el rango correcto (≥ 1/base)
  while (mantisa < 1/base && mantisa > 0) {
    mantisa = mantisa * base;
    exponente--;
    if (exponente < minExp) {
      exponente = minExp;
      mantisa = mantisa / base;
      break;
    }
  }
  
  // Ajustar el exponente al rango permitido
  if (exponente < minExp) {
    // Si el exponente es muy pequeño, usar el mínimo y ajustar la mantisa
    const factor = Math.pow(base, minExp - exponente);
    mantisa = mantisa / factor;
    exponente = minExp;
  } else if (exponente > maxExp) {
    // Si el exponente es muy grande, usar el máximo y ajustar la mantisa
    const factor = Math.pow(base, exponente - maxExp);
    mantisa = mantisa * factor;
    exponente = maxExp;
  }
  
  // Convertir la mantisa a la base especificada
  let mantisaStr = '';
  let temp = mantisa;
  
  for (let i = 0; i < precision; i++) {
    temp = temp * base;
    const digito = Math.floor(temp);
    mantisaStr += digito.toString(base).toUpperCase();
    temp = temp - digito;
  }
  
  // Eliminar ceros innecesarios al final
  while (mantisaStr.endsWith('0') && mantisaStr.length > 1) {
    mantisaStr = mantisaStr.slice(0, -1);
  }
  
  return `${signo}0.${mantisaStr} × ${base}^${exponente}`;
}

// Calcular propiedades del sistema de punto flotante
function calcularPuntoFlotante() {
  const base = parseInt(document.getElementById('base').value);
  const precision = parseInt(document.getElementById('precision').value);
  const minExp = parseInt(document.getElementById('minExp').value);
  const maxExp = parseInt(document.getElementById('maxExp').value);
  const number = parseFloat(document.getElementById('number').value);
  
  // Validaciones
  if (base < 2) {
    showError('La base debe ser mayor o igual a 2');
    return;
  }
  
  if (precision < 1) {
    showError('El número de dígitos de la mantisa debe ser mayor o igual a 1');
    return;
  }
  
  if (minExp >= maxExp) {
    showError('El exponente mínimo debe ser menor que el máximo');
    return;
  }
  
  try {
    // Calcular cantidad de elementos
    // Para cada exponente e (de minExp a maxExp), hay 2 * (base-1) * base^(precision-1) números positivos
    // Multiplicamos por 2 para incluir negativos, y sumamos 1 para el cero
    let totalElementos = 1; // Incluye el cero
    
    for (let e = minExp; e <= maxExp; e++) {
      const numerosPorExponente = 2 * (base - 1) * Math.pow(base, precision - 1);
      totalElementos += numerosPorExponente;
    }
    
    // Calcular número más grande (overflow)
    const maximo = (1 - Math.pow(base, -precision)) * Math.pow(base, maxExp);
    
    // Calcular número más pequeño normalizado (underflow)
    const minimoNormalizado = Math.pow(base, minExp - 1);
    
    // Calcular número más pequeño representable (β^(m-1))
    const minimoRepresentable = Math.pow(base, minExp - 1);
    
    // Calcular precisión de la máquina (epsilon)
    const epsilon = Math.pow(base, 1 - precision);
    
    // Calcular errores de truncamiento y redondeo
    const errorTruncamiento = calcularErrorTruncamiento(base, precision);
    const errorRedondeo = calcularErrorRedondeo(base, precision);
    
    // Convertir el número a punto flotante en el sistema
    const numeroConvertido = convertirAPuntoFlotante(number, base, precision, minExp, maxExp);
    
    // Verificar si hay overflow o underflow
    let estadoNumero = '';
    let explicacionEstado = '';
    
    if (Math.abs(number) > maximo) {
      estadoNumero = '<span class="text-red-500 font-bold">OVERFLOW</span>';
      explicacionEstado = `El número ${number} es mayor que el máximo representable (${truncar11(maximo)})`;
    } else if (Math.abs(number) > 0 && Math.abs(number) < minimoRepresentable) {
      estadoNumero = '<span class="text-orange-500 font-bold">UNDERFLOW</span>';
      explicacionEstado = `El número ${number} es menor que el mínimo representable (${truncar11(minimoRepresentable)})`;
    } else if (Math.abs(number) < minimoRepresentable) {
      estadoNumero = '<span class="text-yellow-500 font-bold">Considerado como 0</span>';
      explicacionEstado = `El número ${number} es tan pequeño que se considera 0 en este sistema`;
    } else if (Math.abs(number) <= maximo && Math.abs(number) >= minimoRepresentable) {
      estadoNumero = '<span class="text-green-500 font-bold">Representable</span>';
      explicacionEstado = `El número ${number} está dentro del rango representable del sistema`;
    } else if (number === 0) {
      estadoNumero = '<span class="text-blue-500 font-bold">Cero</span>';
      explicacionEstado = `El número 0 siempre es representable en cualquier sistema`;
    }
    
    // Actualizar la interfaz
    const summaryDiv = document.getElementById('summary');
    summaryDiv.innerHTML = `
      <div class="space-y-4">
        <!-- Información básica del sistema -->
        <div class="bg-gray-600 rounded-lg p-4">
          <h3 class="text-lg font-bold text-gray-200 mb-3">Sistema F(${base},${precision},${minExp},${maxExp})</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-300">Cantidad de elementos:</span>
              <span class="text-green-400 font-mono">${formatNumber(totalElementos)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-300">Precisión de máquina (ε):</span>
              <span class="text-blue-400 font-mono">${truncar11(epsilon)}</span>
            </div>
          </div>
        </div>
        
        <!-- Límites del sistema -->
        <div class="bg-gray-600 rounded-lg p-4">
          <h3 class="text-lg font-bold text-gray-200 mb-3">Límites del Sistema</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-300">Número más grande (+∞):</span>
              <span class="text-red-400 font-mono">${truncar11(maximo)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-300">Número más pequeño normalizado:</span>
              <span class="text-purple-400 font-mono">${truncar11(minimoNormalizado)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-300">Número más pequeño representable (β^(m-1)):</span>
              <span class="text-orange-400 font-mono">${truncar11(minimoRepresentable)}</span>
            </div>
          </div>
        </div>
        
        <!-- Errores de aproximación -->
        <div class="bg-gray-600 rounded-lg p-4">
          <h3 class="text-lg font-bold text-gray-200 mb-3">Errores de Aproximación</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-300">Error de Truncamiento (≤):</span>
              <span class="text-red-400 font-mono">${truncar11(errorTruncamiento)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-300">Error de Redondeo (≤):</span>
              <span class="text-green-400 font-mono">${truncar11(errorRedondeo)}</span>
            </div>
            <div class="mt-2 p-2 bg-gray-500 rounded text-xs">
              <div><strong>Truncamiento:</strong> ERTRUNC ≤ ${base}^(-${precision}+1) = ${base}^(-${precision-1})</div>
              <div><strong>Redondeo:</strong> ERARRED ≤ 0.5 × ${base}^(-${precision}+1) = 0.5 × ${base}^(-${precision-1})</div>
            </div>
          </div>
        </div>
        
        <!-- Conversión del número -->
        <div class="bg-gray-600 rounded-lg p-4">
          <h3 class="text-lg font-bold text-gray-200 mb-3">Conversión del Número</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-300">Número ingresado:</span>
              <span class="text-white font-mono">${number}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-300">Estado:</span>
              <span>${estadoNumero}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-300">Representación:</span>
              <span class="text-yellow-400 font-mono">${numeroConvertido}</span>
            </div>
            <div class="mt-3 p-2 bg-gray-500 rounded text-xs">
              <div class="text-gray-200"><strong>Explicación:</strong></div>
              <div class="text-gray-300">${explicacionEstado}</div>
            </div>
          </div>
        </div>
        
        <!-- Conceptos importantes -->
        <div class="bg-gray-600 rounded-lg p-4">
          <h3 class="text-lg font-bold text-gray-200 mb-3">Conceptos Importantes</h3>
          <div class="text-xs text-gray-300 space-y-1">
            <div><strong>Overflow:</strong> Números > ${truncar11(maximo)} se consideran +∞</div>
            <div><strong>Underflow:</strong> Números entre 0 y ${truncar11(minimoRepresentable)} no se representan</div>
            <div><strong>Error por Redondeo:</strong> Diferencia entre valor exacto y representación</div>
            <div><strong>Error de Truncamiento:</strong> Pérdida de dígitos significativos</div>
          </div>
        </div>
        
        <!-- Ejemplos de Overflow y Underflow -->
        <div class="bg-gray-600 rounded-lg p-4">
          <h3 class="text-lg font-bold text-gray-200 mb-3">Ejemplos de Overflow y Underflow</h3>
          <div class="text-xs text-gray-300 space-y-2">
            <div class="p-2 bg-red-900 rounded">
              <strong>OVERFLOW:</strong> Prueba con números > ${truncar11(maximo)} (ej: ${truncar11(maximo * 1.1)})
            </div>
            <div class="p-2 bg-orange-900 rounded">
              <strong>UNDERFLOW:</strong> Prueba con números entre 0 y ${truncar11(minimoRepresentable)} (ej: ${truncar11(minimoRepresentable * 0.5)})
            </div>
            <div class="p-2 bg-green-900 rounded">
              <strong>REPRESENTABLE:</strong> Prueba con números entre ${truncar11(minimoRepresentable)} y ${truncar11(maximo)}
            </div>
          </div>
        </div>
      </div>
    `;
    
    // Limpiar errores
    clearError();
    
    // Auto-completar el campo de conversión con el número ingresado
    setNumberAsNumberToConvert(number);
    
  } catch (error) {
    showError('Error en el cálculo: ' + error.message);
  }
}

// Mostrar error
function showError(message) {
  const summaryDiv = document.getElementById('summary');
  summaryDiv.innerHTML = `<div class="text-red-400 font-semibold">${message}</div>`;
}

// Limpiar error
function clearError() {
  // Los errores se muestran en el mismo div que los resultados
  // No necesitamos limpiar nada específico aquí
}

// Resetear formulario
function resetearPuntoFlotante() {
  document.getElementById('floating-point-form').reset();
  document.getElementById('summary').innerHTML = '';
  clearError();
}

// Manejador del formulario
function onSubmit(ev) {
  ev.preventDefault();
  calcularPuntoFlotante();
}

// Funciones de conversión de base
function convertBase(num, fromBase, toBase) {
  // Convertir de base origen a decimal
  const decimal = parseInt(num.toString(), fromBase);
  
  // Convertir de decimal a base destino
  if (toBase === 10) {
    return decimal.toString();
  } else if (toBase === 2) {
    return decimal.toString(2);
  } else if (toBase === 8) {
    return decimal.toString(8);
  } else if (toBase === 16) {
    return decimal.toString(16).toUpperCase();
  } else {
    return decimal.toString(toBase).toUpperCase();
  }
}

function convertDecimalToBase(decimal, base) {
  if (base === 10) return decimal.toString();
  if (base === 2) return decimal.toString(2);
  if (base === 8) return decimal.toString(8);
  if (base === 16) return decimal.toString(16).toUpperCase();
  return decimal.toString(base).toUpperCase();
}

function convertBaseToDecimal(num, base) {
  return parseInt(num.toString(), base);
}

// Función para convertir números decimales a diferentes bases
function convertDecimalToBaseWithFraction(decimal, base, maxFractionDigits = 8) {
  if (base === 10) return decimal.toString();
  
  const integerPart = Math.floor(decimal);
  const fractionPart = decimal - integerPart;
  
  // Convertir parte entera
  let result = convertDecimalToBase(integerPart, base);
  
  // Convertir parte fraccionaria si existe
  if (fractionPart > 0) {
    result += '.';
    let fraction = fractionPart;
    let digits = 0;
    
    while (fraction > 0 && digits < maxFractionDigits) {
      fraction *= base;
      const digit = Math.floor(fraction);
      result += convertDecimalToBase(digit, base);
      fraction -= digit;
      digits++;
    }
  }
  
  return result;
}

// Función para manejar la conversión de base
function handleBaseConversion() {
  const baseFrom = parseInt(document.getElementById('baseFrom').value);
  const baseTo = parseInt(document.getElementById('baseTo').value);
  const numberToConvert = document.getElementById('numberToConvert').value.trim();
  const resultDiv = document.getElementById('conversionResult');
  const convertedNumberSpan = document.getElementById('convertedNumber');
  
  if (!numberToConvert) {
    alert('Por favor ingresa un número para convertir');
    return;
  }
  
  try {
    let result;
    
    if (baseFrom === 10) {
      // Si la base de origen es 10, podemos manejar números decimales
      const decimal = parseFloat(numberToConvert);
      if (isNaN(decimal)) {
        throw new Error(`El número "${numberToConvert}" no es válido en base ${baseFrom}`);
      }
      result = convertDecimalToBaseWithFraction(decimal, baseTo);
    } else {
      // Para otras bases, solo manejamos enteros por simplicidad
      const decimal = convertBaseToDecimal(numberToConvert, baseFrom);
      if (isNaN(decimal)) {
        throw new Error(`El número "${numberToConvert}" no es válido en base ${baseFrom}`);
      }
      result = convertDecimalToBase(decimal, baseTo);
    }
    
    // Mostrar resultado
    convertedNumberSpan.textContent = result;
    resultDiv.classList.remove('hidden');
    
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
}

// Función para auto-completar el número a convertir con el número del sistema de punto flotante
function setNumberAsNumberToConvert(number) {
  document.getElementById('numberToConvert').value = number.toString();
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('floating-point-form');
  const resetBtn = document.getElementById('reset');
  const convertBtn = document.getElementById('convertBase');
  const numberToConvertInput = document.getElementById('numberToConvert');
  
  form.addEventListener('submit', onSubmit);
  resetBtn.addEventListener('click', resetearPuntoFlotante);
  convertBtn.addEventListener('click', handleBaseConversion);
  
  // Permitir conversión con Enter
  numberToConvertInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleBaseConversion();
    }
  });
  
  // Ejecutar con valores por defecto
  calcularPuntoFlotante();
  
  // Calcular automáticamente cuando cambien los valores
  ['base', 'precision', 'minExp', 'maxExp', 'number'].forEach(id => {
    document.getElementById(id).addEventListener('input', calcularPuntoFlotante);
  });
});
