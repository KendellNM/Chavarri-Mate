// Función para formatear números
function formatNumber(x) {
  return Number(x).toLocaleString('es-ES', { maximumFractionDigits: 11 });
}

// Calcular errores
function calculateErrors() {
  const valorVerdadero = parseFloat(document.getElementById('trueValue').value);
  const valorAproximado = parseFloat(document.getElementById('approxValue').value);

  // Validaciones
  if (isNaN(valorVerdadero)) {
    showError('Por favor ingrese un valor verdadero válido');
    return;
  }

  if (isNaN(valorAproximado)) {
    showError('Por favor ingrese un valor aproximado válido');
    return;
  }

  if (valorVerdadero === 0) {
    showError('El valor verdadero no puede ser cero para calcular el error relativo');
    return;
  }

  try {
    // Calcular errores
    const errorAbsoluto = Math.abs(valorVerdadero - valorAproximado);
    const errorRelativo = errorAbsoluto / Math.abs(valorVerdadero);
    const errorPorcentual = errorRelativo * 100;

    // Actualizar la interfaz
    const summaryDiv = document.getElementById('summary');
    summaryDiv.innerHTML = `
      <div class="space-y-3">
        <div class="flex justify-between items-center">
          <span class="font-semibold text-gray-300">Error Absoluto:</span>
          <span class="text-red-400 font-mono">${formatNumber(errorAbsoluto)}</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="font-semibold text-gray-300">Error Relativo:</span>
          <span class="text-orange-400 font-mono">${formatNumber(errorRelativo)}</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="font-semibold text-gray-300">Error Porcentual:</span>
          <span class="text-yellow-400 font-mono">${formatNumber(errorPorcentual)}%</span>
        </div>
        <div class="mt-4 p-3 bg-gray-600 rounded-lg">
          <div class="text-sm text-gray-300">
            <strong>Fórmulas utilizadas:</strong><br>
            • Error Absoluto = |Vr - Va|<br>
            • Error Relativo = |Ea / Vr|<br>
            • Error Porcentual = Er × 100%
          </div>
        </div>
      </div>
    `;

    clearError();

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
function resetErrors() {
  document.getElementById('errors-form').reset();
  document.getElementById('summary').innerHTML = '';
  clearError();
}

// Manejador del formulario
function onSubmit(ev) {
  ev.preventDefault();
  calculateErrors();
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('errors-form');
  const resetBtn = document.getElementById('reset');
  
  form.addEventListener('submit', onSubmit);
  resetBtn.addEventListener('click', resetErrors);

  // Calcular automáticamente cuando cambien los valores
  ['trueValue', 'approxValue'].forEach(id => {
    document.getElementById(id).addEventListener('input', calculateErrors);
  });
});
