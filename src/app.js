import { DIAMETERS } from './data/catalog.js';
import {
  calculateSystem,
  getUnitLength,
  parseQuantity,
  parseRealLength,
  MAX_QUANTITY,
} from './lib/calculator.js';
import {
  STORAGE_KEY,
  createDefaultState,
  restoreProject,
  createProjectSnapshot,
  createRowId,
  exampleRows,
} from './lib/project.js';
import { initializeTheme } from './lib/theme.js';
import {
  $,
  $$,
  fmt,
  accessories,
  diameterLabel,
  renderItems,
  renderReference,
  renderReport,
} from './views.js';

initializeTheme();

const sidebarToggle = $('#sidebar-toggle');
const compactScreen = window.matchMedia('(max-width: 1100px)');
function setSidebarExpanded(expanded) {
  document.body.classList.toggle('sidebar-compact', !expanded);
  sidebarToggle.setAttribute('aria-expanded', String(expanded));
  sidebarToggle.title = expanded ? 'Recolher barra lateral' : 'Expandir barra lateral';
  sidebarToggle.setAttribute('aria-label', sidebarToggle.title);
}
setSidebarExpanded(!compactScreen.matches);
compactScreen.addEventListener('change', event => setSidebarExpanded(!event.matches));
sidebarToggle.addEventListener('click', () => {
  setSidebarExpanded(sidebarToggle.getAttribute('aria-expanded') !== 'true');
});

let toastTimer;
function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3500);
}

let state;
try {
  state = restoreProject(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
} catch {
  state = createDefaultState();
  notify('Não foi possível recuperar o cálculo salvo neste navegador.');
}
let lastValidRealLength = state.realLength;
let storageWarning = false;

function save() {
  const snapshot = createProjectSnapshot(state, lastValidRealLength);
  lastValidRealLength = snapshot.realLength;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    storageWarning = false;
  } catch {
    if (!storageWarning)
      notify('O navegador não permitiu salvar. Seu cálculo continua disponível nesta página.');
    storageWarning = true;
  }
}

function setDiameterOptions() {
  $('#diameter').replaceChildren(...DIAMETERS.map((d) => new Option(diameterLabel(d, state.unit), d.id)));
  $('#diameter').value = state.diameterId;
  $$('[data-unit]').forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.unit === state.unit)),
  );
  $('#unit-help').hidden = state.unit !== 'mm';
}

function setFittingOptions() {
  const previous = accessories.find((fitting) => fitting.id === $('#fitting').value);
  const available = accessories.filter((fitting) => fitting.material === state.material);
  $('#fitting').replaceChildren(...available.map((fitting) => new Option(fitting.name, fitting.id)));
  const matching = available.find((fitting) => fitting.name === previous?.name);
  if (matching) $('#fitting').value = matching.id;
  updateFittingPreview();
}

function updateFittingPreview() {
  const fitting = accessories.find((item) => item.id === $('#fitting').value);
  const diameter = DIAMETERS.find((d) => d.id === state.diameterId);
  $('#fitting-photo').src = fitting.image;
  $('#fitting-photo').alt = fitting.name;
  $('#preview-name').textContent = fitting.name;
  $('.fitting-preview').classList.toggle('long-name', fitting.name.length > 22);
  $('#preview-material').textContent = `${fitting.material} · ${diameterLabel(diameter, state.unit)}`;
  $('#unit-length').textContent = `${fmt(getUnitLength(fitting.id, state.diameterId))} m`;
}

// Invalid drafts stay in the fields. Only validated quantities reach storage.
const invalidQuantities = new Set();
let currentResult;
function updateResults() {
  let length = 0;
  let lengthError = '';
  try {
    length = parseRealLength(state.realLength);
  } catch (error) {
    lengthError = error.message;
  }

  const result = calculateSystem(state.rows, length);
  const quantitiesValid = invalidQuantities.size === 0;
  currentResult = !lengthError && quantitiesValid ? result : null;
  const equivalent = fmt(result.totalEquivalent);
  $('#item-count').textContent = state.rows.length;
  $('#example-note').hidden = !state.example;
  $('#quantity-error').hidden = quantitiesValid;
  const equivalentDisplay = $('#total-equivalent');
  const nextValue = quantitiesValid ? equivalent : '—';
  if (equivalentDisplay.textContent !== nextValue) {
    equivalentDisplay.textContent = nextValue;
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      equivalentDisplay.animate?.(
        [{ transform: 'translateY(4px)', opacity: 0.65 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 220, easing: 'ease-out' },
      );
    }
  }
  equivalentDisplay.classList.toggle('compact', nextValue.length > 6);
  $('#table-total').textContent = quantitiesValid ? equivalent + ' m' : '—';
  $('#total-quantity').textContent = quantitiesValid ? result.totalQuantity.toLocaleString('pt-BR') : '—';
  $('#total-types').textContent = new Set(state.rows.map((row) => row.fittingId)).size;
  const overall = $('#overall-total');
  const totalText = currentResult ? fmt(result.totalLength) : '—';
  overall.style.setProperty('--characters', totalText.length);
  overall.textContent = totalText;
  if (currentResult) {
    const unit = document.createElement('small');
    unit.textContent = 'm';
    overall.append(' ', unit);
  }
  $('#length-error').hidden = !lengthError;
  $('#length-error').textContent = lengthError;
  $('#real-length').setAttribute('aria-invalid', String(Boolean(lengthError)));
  $('#mixed-warning').hidden = new Set(state.rows.map((row) => row.diameterId)).size <= 1;
  $('#open-report').disabled = $('#print-report').disabled = !currentResult || !state.rows.length;
  $('#clear-items').disabled = !state.rows.length && !lengthError && length === 0;
  return result;
}

function refreshItems() {
  invalidQuantities.clear();
  renderItems(state, updateResults());
  save();
}

$('#material').value = state.material;
$('#real-length').value = state.realLength;
$('#project-name').value = state.projectName;
$('#project-author').value = state.projectAuthor;
setDiameterOptions();
setFittingOptions();
renderItems(state, updateResults());

$('#material').addEventListener('change', (event) => {
  state.material = event.target.value;
  setFittingOptions();
  save();
});
$('#diameter').addEventListener('change', (event) => {
  state.diameterId = event.target.value;
  updateFittingPreview();
  save();
});
$('#fitting').addEventListener('change', updateFittingPreview);
$$('[data-unit]').forEach((button) =>
  button.addEventListener('click', () => {
    state.unit = button.dataset.unit;
    setDiameterOptions();
    updateFittingPreview();
    const { items } = updateResults();
    $$('.item-name small').forEach((label, index) => {
      const { fitting, diameter } = items[index];
      label.textContent = `${fitting.material} · ${diameterLabel(diameter, state.unit)}`;
    });
    save();
  }),
);

const quantityInput = $('#quantity');
function clearAddError() {
  $('#add-error').hidden = true;
  quantityInput.removeAttribute('aria-invalid');
}
$('#add-form').addEventListener('input', clearAddError);
function stepQuantity(step) {
  const current = quantityInput.valueAsNumber;
  quantityInput.value = Number.isInteger(current) ? Math.min(MAX_QUANTITY, Math.max(1, current + step)) : 1;
  clearAddError();
}
$('#qty-minus').addEventListener('click', () => stepQuantity(-1));
$('#qty-plus').addEventListener('click', () => stepQuantity(1));
$('#add-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (invalidQuantities.size) {
    $('.row-qty[aria-invalid="true"]').focus();
    return;
  }
  const fittingId = $('#fitting').value;
  const duplicate = state.rows.find(
    (row) => row.fittingId === fittingId && row.diameterId === state.diameterId,
  );
  let quantity;
  try {
    quantity = parseQuantity(quantityInput.value);
    if (duplicate && duplicate.quantity + quantity > MAX_QUANTITY) {
      throw new RangeError('A quantidade acumulada deste componente deve ser de até 9.999.');
    }
  } catch (error) {
    $('#add-error').textContent = error.message;
    $('#add-error').hidden = false;
    quantityInput.setAttribute('aria-invalid', 'true');
    quantityInput.focus();
    return;
  }
  if (duplicate) duplicate.quantity += quantity;
  else state.rows.push({ id: createRowId(), fittingId, diameterId: state.diameterId, quantity });
  state.example = false;
  clearAddError();
  refreshItems();
  notify(`Componente adicionado. Os acessórios equivalem a ${$('#table-total').textContent}.`);
});

$('#items-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-id]');
  if (!button) return;
  const index = state.rows.findIndex((row) => row.id === button.dataset.removeId);
  invalidQuantities.delete(button.dataset.removeId);
  state.rows.splice(index, 1);
  state.example = false;
  button.closest('tr').remove();
  const result = updateResults();
  if (!state.rows.length) renderItems(state, result);
  save();
  const remaining = $$('[data-remove-id]');
  (remaining[Math.min(index, remaining.length - 1)] || $('#fitting')).focus();
  notify('Componente removido.');
});

$('#items-list').addEventListener('input', (event) => {
  const input = event.target.closest('[data-quantity-id]');
  if (!input) return;
  const index = state.rows.findIndex((row) => row.id === input.dataset.quantityId);
  const row = state.rows[index];
  state.example = false;
  try {
    row.quantity = parseQuantity(input.value);
    invalidQuantities.delete(row.id);
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  } catch {
    invalidQuantities.add(row.id);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'quantity-error');
    $('#quantity-error').textContent =
      'Use quantidades inteiras de 1 a 9.999. Corrija o campo destacado para continuar.';
  }
  const { items } = updateResults();
  const valid = !invalidQuantities.has(row.id);
  input.closest('tr').querySelector('.row-total').textContent = valid
    ? fmt(items[index].subtotal) + ' m'
    : '—';
  if (valid) save();
});

$('#real-length').addEventListener('input', (event) => {
  state.realLength = event.target.value;
  state.example = false;
  updateResults();
  if ($('#length-error').hidden) save();
});
const clearDialog = $('#clear-dialog');
$('#clear-items').addEventListener('click', () => {
  clearDialog.returnValue = 'cancel';
  clearDialog.showModal();
});
clearDialog.addEventListener('close', () => {
  if (clearDialog.returnValue !== 'confirm') return;
  state.rows = [];
  state.realLength = '0';
  state.example = false;
  $('#real-length').value = '0';
  quantityInput.value = '1';
  clearAddError();
  refreshItems();
  notify('Cálculo limpo.');
  $('#fitting').focus();
});
$('#load-example').addEventListener('click', () => {
  if (!currentResult || state.rows.length || currentResult.realLength > 0) {
    notify(state.example ? 'O exemplo já está carregado.' : 'Limpe o cálculo atual para carregar o exemplo didático.');
    return;
  }
  Object.assign(state, {
    rows: exampleRows(),
    realLength: '10,7',
    material: 'PVC',
    diameterId: 'd075',
    example: true,
  });
  $('#real-length').value = state.realLength;
  $('#material').value = state.material;
  quantityInput.value = '1';
  setDiameterOptions();
  setFittingOptions();
  clearAddError();
  refreshItems();
  notify('Exemplo carregado: 7,10 m de acessórios + 10,70 m de trecho reto.');
});

$('#table-search').addEventListener('input', () => renderReference(state));
$('#table-material').addEventListener('change', () => renderReference(state));
function showReport() {
  renderReport(state, currentResult);
}
for (const [selector, key] of [
  ['#project-name', 'projectName'],
  ['#project-author', 'projectAuthor'],
]) {
  $(selector).addEventListener('input', (event) => {
    state[key] = event.target.value;
    showReport();
    save();
  });
}
$('#open-report').addEventListener('click', () => {
  location.hash = 'memorial';
});
$('#print-report').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', showReport);

const pageNames = {
  calculadora: 'Calculadora hidráulica',
  tabela: 'Tabela de referência',
  memorial: 'Memorial de cálculo',
  sobre: 'Como funciona',
};
function navigate() {
  const hash = location.hash.slice(1);
  const page = Object.hasOwn(pageNames, hash) ? hash : 'calculadora';
  $$('.page').forEach((section) => {
    section.hidden = section.id !== `page-${page}`;
  });
  $$('nav a').forEach((link) => {
    const active = link.dataset.page === page;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = `${pageNames[page]} — Hidra`;
  if (page === 'memorial') showReport();
  if (page === 'tabela') renderReference(state);
  window.scrollTo({ top: 0, behavior: 'instant' });
}
$('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  $('#main').focus();
});
window.addEventListener('hashchange', () => {
  $('#toast').hidden = true;
  navigate();
  $('#main').focus({ preventScroll: true });
});
navigate();
