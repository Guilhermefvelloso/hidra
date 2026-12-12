# Validação do Hidra

Revisão local de 12 de dezembro de 2026 em Windows, Node.js 24.18.1 e npm 11.16.0. O projeto continua identificado como 1.3.0 no pacote. As alterações desta revisão não foram publicadas.

## Diagnóstico e comparação com a publicação

Antes de editar, o servidor de teste abriu uma porta temporária e os 28 testes originais passaram. A limitação EACCES documentada em novembro não se repetiu. O portátil original já carregava por arquivo. A comparação por SHA-256 dos 72 arquivos da saída estática inicial com os respectivos recursos públicos de [hidra-flax.vercel.app](https://hidra-flax.vercel.app/) encontrou 72 correspondências. A página inicial remota foi lida em `/`. Não houve acesso administrativo nem alteração na Vercel.

| Local | Problema observado | Correção e verificação |
| --- | --- | --- |
| `public/index.html:34` | Por arquivo, referências iniciadas em barra apontavam para a raiz da unidade. O Chrome registrou ERR_FILE_NOT_FOUND e bloqueou o módulo em file:// por CORS. O seletor ficou sem opções. | CSS e favicon relativos. Em disco, os dois índices encaminham ao HTML portátil. Por HTTP o módulo carrega da raiz servida. Verificados os dois caminhos. |
| `scripts/dev.mjs` e `.vscode/launch.json` | A porta padrão era 4173 e a abertura do arquivo não iniciava o servidor. O desenvolvimento reconstruía a saída de hospedagem. | Porta 8738, servidor limitado a 127.0.0.1, fontes servidos diretamente e configuração para abrir a URL. O comando com `--reuse` reconheceu o servidor ativo. A tecla física do VS Code não foi automatizada. |
| `src/app.js` | Reconstruir a lista ao mudar de unidade ou remover outra linha descartava edições inválidas. O contador ainda exibia o último total válido. | Preservação dos campos, bloqueio do memorial e dos totais afetados e atualização da linha editada. O link de salto mantém a rota. |
| `src/lib/calculator.js` | O valor binário de 1,20 + 0,005 chegava ao formatador como 1,2049999999999998. A regra de 9.999 unidades não era aplicada pelo motor. | Soma em escala decimal, validação centralizada e regressões para 1,205 → 1,21 m e limites de entrada. |
| `src/lib/project.js` | Valores pequenos reapareciam em notação exponencial rejeitada pelo próprio formulário. A recuperação repetia a validação das linhas. | Texto decimal editável e normalização única das linhas recuperadas. |
| `public/styles.css` | Quantidades de quatro dígitos ficavam cortadas no celular. Totais longos extrapolavam os cartões em algumas larguras. | Ajustados os campos, as colunas flexíveis e o tratamento dos totais. O memorial permite rolar apenas a tabela quando necessário. |
| `scripts/build.mjs` e `scripts/standalone.mjs` | A cópia incremental conservava arquivos obsoletos. Havia sete PNGs repetidos e o empacotamento dependia de imports em uma linha. | Reconstrução de dist, suporte aos imports nomeados em várias linhas, validação de sintaxe e incorporação de cada imagem apenas uma vez. |

## Engenharia e limites da conferência

A comparação cobre a extração salva em `tests/fixtures/planilha-referencia.json`. O arquivo registra o SHA-256 `e79558fbbe60a97f96472cc0bccb45b254bb3791e5762df28d20ab696019d854` para o XLSX. O original não está presente para recalcular esse hash ou reconferir as células. Essa distinção impede tratar a regressão como uma certificação da fonte.

- Foram comparados nomes com espaços normalizados, materiais, linhas, 17 cabeçalhos, frações em polegadas, conversões por 25,4 e 1.088 números de Plan1!D2:T65. Não houve divergência.
- Há 62 linhas de acessórios e duas de trecho reto. A tabela da interface expõe 1.054 valores de acessórios. Todos foram comparados no navegador. As linhas 64 e 65 correspondem ao comprimento real e ficam fora da soma dos acessórios.
- A chave da consulta combina a linha de material/componente e o diâmetro. Por exemplo, o joelho de 90° a ¾″ vale 1,20 m em PVC e 0,70 m em metal. Trocar a unidade exibe 19,05 mm sem trocar a coluna.
- O produto da quantidade pelo valor unitário determina o subtotal. A soma dos subtotais resulta no equivalente dos acessórios. Para o exercício, 1 × 0,90 + 5 × 1,20 + 2 × 0,10 = 7,10 m. Com 10,70 m de tubo, o resultado é 17,80 m. Com seis joelhos, sobe para 19,00 m.
- A escala dos dados atuais permite acumular em centímetros inteiros. Um futuro catálogo com mais de duas casas exige rever essa escala. A adição considera a parte decimal do trecho reto antes da conversão final para Number. Os limites de precisão do tipo numérico continuam valendo para entradas extremas.
- A quantidade por linha varia de 1 a 9.999. Comprimento real vazio é zero. Negativos, texto malformado, infinitos e valores que excedem a faixa segura em centímetros são recusados. Não há interpolação, cálculo de perda de carga ou dedução de DN.

### Valores a reconferir na fonte

Há reduções entre diâmetros sucessivos em quatro linhas. São observações de consistência, sem conclusão de erro técnico. Os valores abaixo coincidem com a extração e foram preservados.

| Linha da Plan1 | Componente | Valores em metros |
| --- | --- | --- |
| 21 | Curva de transposição, metal | ½″ → 0,87 e ¾″ → 0,48 |
| 24 | Luva de redução, PVC | ¾″ → 0,30, 1″ → 0,20, 1¼″ → 0,15 e 1½″ → 0,10 |
| 25 | Luva de redução, metal | ¾″ → 0,29, 1″ → 0,16 e 1¼″ → 0,12 |
| 31 | Niple de redução, metal | ½″ → 0,05 e ¾″ → 0,01. Há também um salto de 0,03 em 6″ para 1,63 em 8″. |

A documentação anterior relatava divergência com materiais ilustrativos e adotava a planilha do enunciado. Esses materiais também não estão disponíveis para confronto. A fonte registrada não identifica norma ou edição. Antes de uso profissional, recuperar o XLSX e confirmar a origem, as condições de aplicabilidade e os valores destacados.

## Testes e reprodução

Execute `npm test` e `npm run build`. A suíte de Node tem **37 testes aprovados**, sem falhas ou casos ignorados. Inclui uma cópia temporária que recebe apenas os fontes necessários, gera as duas saídas duas vezes, verifica a retirada de um arquivo obsoleto e compara os portáteis byte a byte.

Para repetir os fluxos do Playwright, deixe `npm run dev` ativo. Em outro terminal, na mesma pasta, use os comandos abaixo. O roteiro opcional usa Chrome e obtém a CLI com npx, sem adicionar dependências ao aplicativo. O primeiro uso pode precisar de internet.

```sh
npx --yes --package @playwright/cli@0.1.26 playwright-cli -s=hidra open http://127.0.0.1:8738/ --browser chrome
npx --yes --package @playwright/cli@0.1.26 playwright-cli -s=hidra run-code --filename tests/browser.pw.js
npx --yes --package @playwright/cli@0.1.26 playwright-cli -s=hidra close
```

O roteiro abre um contexto temporário separado. A sessão de teste cobre inclusão, soma de repetidos, edição, remoção, limites, limpeza confirmada, cancelamento, Esc, proteção do cálculo ao carregar o exemplo, materiais, troca de unidade, diâmetros mistos, pesquisa sem acentos, navegação, tema, recarga, texto do memorial e impressão simulada. As quatro páginas foram verificadas em 320, 375, 601, 768, 851, 1.051, 1.280 e 1.536 px. Não houve transbordamento horizontal do documento, erros no console ou falhas de recursos nesses fluxos.

### Verificações complementares da revisão

- Chrome com a rede desativada abriu `public/index.html`, `dist/index.html` e `ABRIR-CALCULADORA.html`, calculou o exemplo e apresentou o memorial. As entradas por índice pressupõem o portátil gerado na raiz.
- O navegador decodificou os 57 PNGs distintos e o SVG. O catálogo compartilha as imagens de 16 com 18, 17 com 19, 34 com 36 e 38, 35 com 37 e 39, e 44 com 45. A igualdade binária foi verificada antes de remover as cópias. As linhas e seus coeficientes permanecem separados.
- A captura da tela inicial clara em 1.280 × 720 coincidiu byte a byte com a captura da publicação após as transições. Foram conferidos textos, navegação, ícones, tipografia, espaçamento, cores, gradiente e fotografia do componente. As prévias anteriores em `docs/` continuam como referências visuais.
- No tema escuro, o navegador gerou em memória um PDF A4 de uma página para o exemplo. A mídia de impressão exibiu os três subtotais, a fonte, o fundo branco e 17,80 m. A caixa de impressão nativa e impressoras físicas não foram automatizadas.
- Com armazenamento bloqueado, o exemplo e a alternância de tema continuaram funcionando. Não foram testados Safari, Firefox ou dispositivos físicos.

## Segurança, organização e publicação futura

A inspeção local de arquivos e padrões usuais não encontrou credenciais no material a versionar. A verificação não cobre histórico Git ou configurações remotas. O código não depende de APIs externas, banco de dados ou segredo de servidor.

| Prioridade | Evidência e ação |
| --- | --- |
| Antes de publicar | `LICENSE` exclui dados e imagens de terceiros da concessão MIT. Confirmar a autorização para catálogo, extração, imagens e prévias. |
| Privacidade local | `src/app.js:56` persiste dados do memorial no navegador. `src/lib/project.js:37` normaliza o estado e `src/views.js:237` usa texto literal para projeto e equipe. Evitar dados sensíveis em computadores compartilhados. |
| Higiene de repositório | `.github/modernize/.runtime/agent-hooks/telemetrySender.path` contém um caminho pessoal. Trata-se de uma pasta da extensão, sem uso pela aplicação. Foi mantida localmente e excluída do versionamento em `.gitignore:7`. |
| Servidor local | `scripts/dev.mjs:27` restringe caminhos, verifica a localização real do recurso e permite apenas tipos conhecidos. A linha 41 restringe os métodos a GET e HEAD. A escuta permanece na interface local. |
| Hospedagem | `vercel.json` foi preservado. O build estático usa somente public e src. Os cabeçalhos existentes são X-Content-Type-Options e Referrer-Policy. Uma futura política de conteúdo deve considerar o script inicial de tema e a entrada modular. |

A revisão manteve o custo adicional em R$ 0. Não foram inicializados repositórios, criados commits ou realizados envios e deployments. Para uma próxima etapa, priorizar a verificação da fonte e o teste em outros navegadores antes de ampliar a interface.
