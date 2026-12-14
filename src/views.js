import { DIAMETERS, FITTINGS, SOURCE } from './data/catalog.js';
import { formatMeters } from './lib/calculator.js';

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );
const icons = {
  calculator:
    '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h1m3 0h1m3 0h.01M8 15h1m3 0h1m3 0h.01M8 18h1m3 0h1m3 0h.01"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 10v10M3 15h18"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M8 12h8M8 16h8"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  flask: '<path d="M9 3h6m-5 0v6L3.5 19.1Q2.5 21 5 21h14q2.5 0 1.5-1.9L14 9V3M7 14h10"/>',
  ruler: '<path d="m3 15 12-12a1.4 1.4 0 0 1 2 0l4 4a1.4 1.4 0 0 1 0 2L9 21a1.4 1.4 0 0 1-2 0l-4-4a1.4 1.4 0 0 1 0-2ZM6 12l2 2m1-5 3 3m0-6 2 2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  sliders: '<path d="M3 5h8m6 0h4M3 12h3m6 0h9M3 19h10m6 0h2"/><circle cx="14" cy="5" r="2.6"/><circle cx="9" cy="12" r="2.6"/><circle cx="16" cy="19" r="2.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  pipe: '<path d="M4 17v-3A10 10 0 0 1 14 4h3v6h-3a4 4 0 0 0-4 4v3Z" fill="currentColor" fill-opacity=".09"/><rect x="3" y="17" width="8" height="4" rx=".8"/><rect x="17" y="3" width="4" height="8" rx=".8"/>',
};
const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.pipe}</svg>`;
$$('[data-icon]').forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

export const fmt = (value) => formatMeters(value);
const mmFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
export const diameterLabel = (diameter, unit) =>
  unit === 'mm' ? `${mmFormat.format(diameter.mm)} mm (${diameter.label})` : diameter.label;
export const accessories = FITTINGS.filter((fitting) => !fitting.straight);
export function renderItems(state, result) {
  if (!state.rows.length) {
    $('#items-list').innerHTML = /* HTML */ ` <div class="empty-state">
      <div class="empty-illustration">${icon('pipe')}</div>
      <strong>Nenhum componente adicionado</strong>
      <p>Configure um componente acima ou carregue um exemplo.</p>
    </div>`;
    return;
  }
  $('#items-list').innerHTML = /* HTML */ ` <table class="item-table">
    <thead>
      <tr>
        <th scope="col">Componente</th>
        <th scope="col">Qtd.</th>
        <th scope="col">L<sub>eq</sub> unit.</th>
        <th scope="col">Subtotal</th>
        <th scope="col"><span class="sr-only">Remover</span></th>
      </tr>
    </thead>
    <tbody>
      ${result.items
        .map(
          (item) =>
            /* HTML */ ` <tr>
              <td>
                <div class="item-name">
                  <img width="36" height="36" src="${item.fitting.image}" alt="" />
                  <div>
                    <strong>${escape(item.fitting.name)}</strong>
                    <small
                      >${escape(item.fitting.material)} ·
                      ${escape(diameterLabel(item.diameter, state.unit))}</small
                    >
                  </div>
                </div>
              </td>
              <td>
                <input
                  class="row-qty"
                  type="number"
                  min="1"
                  max="9999"
                  step="1"
                  inputmode="numeric"
                  value="${item.quantity}"
                  data-quantity-id="${escape(item.id)}"
                  aria-label="Quantidade de ${escape(item.fitting.label)} ${escape(item.diameter.label)}"
                />
              </td>
              <td class="item-unit">${fmt(item.unitLength)} m</td>
              <td class="row-total">${fmt(item.subtotal)} m</td>
              <td>
                <button
                  class="remove-button"
                  data-remove-id="${escape(item.id)}"
                  aria-label="Remover ${escape(item.fitting.label)} ${escape(item.diameter.label)}"
                >
                  ${icon('trash')}
                </button>
              </td>
            </tr>`,
        )
        .join('')}
    </tbody>
  </table>`;
}
export function renderReference(state) {
  const normalize = (text) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const query = normalize($('#table-search').value.trim());
  const material = $('#table-material').value;
  const filtered = accessories.filter(
    (fitting) =>
      (material === 'all' || fitting.material === material) && normalize(fitting.name).includes(query),
  );
  $('#reference-table').innerHTML = filtered.length
    ? /* HTML */ ` <table class="reference-table">
        <caption class="sr-only">
          Comprimentos equivalentes em metros da planilha fornecida
        </caption>
        <thead>
          <tr>
            <th scope="col">Componente</th>
            <th scope="col">Material</th>
            ${DIAMETERS.map(
              (diameter) => `
<th scope="col" class="${diameter.id === state.diameterId ? 'active-diameter' : ''}">${escape(diameter.label)}</th>`,
            ).join('')}
          </tr>
        </thead>
        <tbody>
          ${filtered
            .map(
              (fitting) =>
                /* HTML */ ` <tr>
                  <td>${escape(fitting.name)}<span class="mobile-material">${escape(fitting.material)}</span></td>
                  <td>${escape(fitting.material)}</td>
                  ${DIAMETERS.map(
                    (diameter) => `
<td class="${diameter.id === state.diameterId ? 'active-diameter' : ''}">${typeof fitting.values[diameter.id] === 'number' ? fmt(fitting.values[diameter.id]) : '—'}</td>`,
                  ).join('')}
                </tr>`,
            )
            .join('')}
        </tbody>
      </table>`
    : '<div class="empty-state">Nenhum componente encontrado para esta busca.</div>';
}
export function renderReport(state, result) {
  if (!result || !state.rows.length) {
    $('#report-document').innerHTML = `<div class="report-empty">
      <h2>Nenhum cálculo para imprimir.</h2>
      <p>Adicione componentes e confira as quantidades e o comprimento real.</p>
      <a href="#calculadora">Ir para a calculadora →</a>
    </div>`;
    return;
  }

  const mixed = new Set(state.rows.map((row) => row.diameterId)).size > 1;
  const realText = result.realLength.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 20,
  });
  const rounded = result.totalLength !== Number(result.totalLength.toFixed(2));
  const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date());
  $('#report-document').innerHTML = /* HTML */ ` <div class="report-header">
      <div class="report-logo"><img width="32" height="32" src="/favicon.svg" alt="" />Hidra</div>
      <div>
        <strong>Memorial de cálculo</strong>
        <p>Fenômenos de Transporte · ${escape(date)}</p>
      </div>
    </div>
    <h2 id="report-name"></h2>
    <p class="report-meta">
      <span id="report-author"></span>Método dos comprimentos equivalentes · Comprimentos em
      metros${state.example ? '<br>Exemplo didático baseado no material da atividade.' : ''}
    </p>
    <div class="report-scroll" tabindex="0" role="region" aria-label="Detalhamento dos componentes">
      <table class="report-table">
        <thead>
          <tr>
            <th>Componente</th>
            <th>Material</th>
            <th>Diâmetro*</th>
            <th>Qtd.</th>
            <th>L<sub>eq</sub> unit.</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${result.items
            .map(
              (item) =>
                /* HTML */ ` <tr>
                  <td>${escape(item.fitting.name)}</td>
                  <td>${escape(item.fitting.material)}</td>
                  <td>${escape(diameterLabel(item.diameter, state.unit))}</td>
                  <td>${item.quantity}</td>
                  <td>${fmt(item.unitLength)} m</td>
                  <td>${fmt(item.subtotal)} m</td>
                </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>
    <div class="report-summary">
      <div><span>Quantidade total de acessórios</span><strong>${result.totalQuantity.toLocaleString('pt-BR')}</strong></div>
      <div>
        <span>Comprimento equivalente dos acessórios</span><strong>${fmt(result.totalEquivalent)} m</strong>
      </div>
      <div><span>Comprimento real da tubulação</span><strong>${realText} m</strong></div>
      <div class="final"><span>Comprimento total</span><strong>${fmt(result.totalLength)} m</strong></div>
    </div>
    <h3>Memória de cálculo</h3>
    <p>
      L<sub>eq</sub> = Σ (n<sub>i</sub> × L<sub>eq,i</sub>) = ${fmt(result.totalEquivalent)} m<br />
      L<sub>total</sub> = ${realText} + ${fmt(result.totalEquivalent)} ${rounded ? '≈' : '='}
      <strong>${fmt(result.totalLength)} m</strong>
    </p>
    <h3>Fonte e observações</h3>
    <p class="report-source">
      ${escape(SOURCE.filename)}, aba ${escape(SOURCE.sheet)}. Valores
      originais preservados. Consulta por componente, material e diâmetro, sem interpolação. A fonte não
      identifica norma ou edição específica.
    </p>
    <p class="report-source">
      * Referência da tabela em polegadas. Quando exibidos, milímetros são a conversão por 25,4, não o DN
      comercial nem o diâmetro interno. O resultado é comprimento de tubo equivalente e não perda de carga em
      m.c.a.
    </p>
    ${mixed
      ? '<p class="report-source"><strong>Diâmetros diferentes:</strong> o total representa um inventário. Para análise hidráulica, calcule separadamente cada trecho de mesmo diâmetro.</p>'
      : ''}`;
  $('#report-name').textContent = state.projectName.trim() || 'Comprimento equivalente de tubulações';
  if (state.projectAuthor.trim()) {
    $('#report-author').textContent = 'Responsável / equipe: ' + state.projectAuthor.trim();
    $('#report-author').append(document.createElement('br'));
  }
}
