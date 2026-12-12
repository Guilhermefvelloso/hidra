// Executar com playwright-cli run-code --filename tests/browser.pw.js.
// Use um contexto novo para manter intactos os cálculos salvos no navegador.
async (tab) => {
  const browser = tab.context().browser();
  const context = await browser.newContext({colorScheme: 'light'});
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
    page.on('requestfailed', request => errors.push(request.url()));
    const check = (ok, description) => { if (!ok) throw new Error(description); };
    const field = selector => page.locator(selector);
    const click = selector => field(selector).click();
    const text = async (selector, expected) => {
      const actual = (await field(selector).innerText()).trim();
      check(actual === expected, selector + ' — ' + actual + ' ≠ ' + expected);
    };
    const go = async name => {
      await click('[data-page=' + name + ']');
      await field('#page-' + name).waitFor();
    };
    const clear = async () => {
      await click('#clear-items');
      await click('button[value=confirm]');
      await field('.empty-state').first().waitFor();
    };
    await page.goto('http://127.0.0.1:8738/');
    await field('#fitting option').first().waitFor({state:'attached'});
    await text('#unit-length', '1,20 m');
    check(await field('#diameter option').count() === 17, 'Diâmetros');
    check(await field('#fitting option').count() === 29, 'PVC');
    check(await field('.add-button').evaluate(el => getComputedStyle(el).display.includes('flex')), 'CSS');
    check(await field('nav svg').count() === 4, 'Ícones');
    await click('#qty-plus');
    check(await field('#quantity').inputValue() === '2', '+');
    await click('#qty-minus');
    check(await field('#quantity').inputValue() === '1', '−');
    for (const value of ['', '0', '-1', '1.5', '10000']) {
      await field('#quantity').fill(value);
      await click('.add-button');
      check(await field('#add-error').isVisible(), 'Entrada ' + value);
    }
    await field('#quantity').fill('1');
    await click('.add-button');
    await field('#real-length').fill('0,005');
    await text('#overall-total', '1,21 m');
    await click('.add-button');
    await text('#item-count', '1');
    await text('.row-total', '2,40 m');
    await field('#quantity').fill('9999');
    await click('.add-button');
    check(await field('#add-error').isVisible(), 'Limite acumulado');
    await field('#quantity').fill('1');
    await field('#material').selectOption('Metal');
    await text('#unit-length','0,70 m');
    check(await field('#fitting option').count() === 33, 'Metal');
    await field('#diameter').selectOption('d2');
    await text('#unit-length','1,88 m');
    await click('.add-button');
    check(await field('#mixed-warning').isVisible(), 'Diâmetros mistos');
    await click('#open-report');
    check((await field('#report-document').innerText()).includes('inventário'), 'Aviso no memorial');
    await go('calculadora');
    await field('.row-qty').first().fill('0');
    await click('[data-unit=mm]');
    await field('.remove-button').last().click();
    await click('.add-button');
    await text('#total-quantity','—');
    check(await field('#open-report').isDisabled(), 'Rascunho inválido');
    await go('memorial');
    check(await field('#print-report').isDisabled(), 'Impressão inválida');
    await click('.report-empty a');
    await field('.row-qty').fill('3');
    await text('#overall-total','3,61 m');
    for (const length of ['-1', '12m', '1.000,50', '1e3']) {
      await field('#real-length').fill(length);
      await text('#overall-total','—');
      check(await field('#open-report').isDisabled(), 'Comprimento ' + length);
    }
    await click('#clear-items');
    await click('button[value=cancel]');
    await text('#item-count','1');
    await clear();
    await field('#real-length').fill('10.7');
    await click('#load-example');
    await text('#item-count','0');
    await clear();
    await click('#load-example');
    await click('#clear-items');
    await page.keyboard.press('Escape');
    await text('#item-count','3');
    await text('#total-equivalent','7,10');
    await text('#overall-total','17,80 m');
    await click('[data-unit=in]');
    await click('[data-unit=mm]');
    check((await field('#diameter option:checked').innerText()).includes('19,05 mm'), 'Conversão');
    await text('#overall-total','17,80 m');
    await field('.row-qty').nth(1).fill('6');
    await text('#overall-total','19,00 m');
    await field('.row-qty').nth(1).fill('5');
    await go('tabela');
    check(await field('.reference-table tbody tr').count() === 62, 'Linhas da tabela');
    check(await field('.reference-table th').count() === 19, 'Cabeçalho');
    await field('#table-search').fill('valvula');
    await field('#table-material').selectOption('PVC');
    check(await field('.reference-table tbody tr').count() === 2, 'Busca por válvula');
    await field('#table-search').fill('inexistente');
    await field('#reference-table .empty-state').waitFor();
    await field('#table-search').fill('');
    await field('#table-material').selectOption('all');
    await page.locator('.skip-link').focus();
    await page.keyboard.press('Enter');
    check(page.url().endsWith('#tabela'), 'Pular para o conteúdo');
    await go('sobre');
    await click('.method-details a');
    await click('#theme-toggle');
    await page.reload();
    await text('#overall-total','17,80 m');
    check(await field('body').evaluate(el => getComputedStyle(el).backgroundColor === 'rgb(0, 0, 0)'), 'Tema escuro');
    await click('#open-report');
    await field('#project-name').fill('Hidra <teste> & "A"');
    await field('#project-author').fill('Equipe 1');
    await text('#report-name','Hidra <teste> & "A"');
    await text('.report-summary .final strong','17,80 m');
    check(await field('.report-table tbody tr').count() === 3, 'Linhas do memorial');
    await page.evaluate(() => { window.print = () => { document.body.dataset.printed = 'yes'; }; });
    await click('#print-report');
    check(await field('body').getAttribute('data-printed') === 'yes', 'Ação imprimir');
    await page.emulateMedia({media:'print'});
    check(await field('body').evaluate(el => getComputedStyle(el).backgroundColor === 'rgb(255, 255, 255)'), 'Folha clara');
    check(!(await field('nav').isVisible()), 'Impressão sem navegação');
    await page.emulateMedia({media:'screen'});
    for (const width of [320, 375, 601, 768, 851, 1051, 1280, 1536]) {
      await page.setViewportSize({width,height:800});
      for (const name of ['calculadora','tabela','memorial','sobre']) {
        await go(name);
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + width);
      }
    }
    await click('#theme-toggle');
    check(await field('html').getAttribute('data-theme') === 'light', 'Tema claro');
    await go('calculadora');
    check(await page.evaluate(async () => {
      await Promise.all([...document.images].map(image => image.decode()));
      return [...document.images].every(image => image.naturalWidth > 0);
    }), 'Imagens');
    check(!errors.length, errors.join('\n'));
    return 'Fluxos, impressão simulada e 32 combinações de página e largura aprovados. Console sem erros.';
  } finally {
    await context.close();
  }
}
