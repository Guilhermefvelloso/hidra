# Hidra · Calculadora de comprimento equivalente

Aplicação estática em português para consultar comprimentos equivalentes de acessórios hidráulicos, montar um sistema e emitir um memorial de cálculo em metros. Projeto de Fenômenos de Transporte, semestre 2026.2.

[Versão publicada](https://hidra-flax.vercel.app/) · [Validação técnica](VALIDACAO.md) · [Histórico](CHANGELOG.md) · [Licença](LICENSE)

![Calculadora com o exemplo de 17,80 m](docs/previa-calculadora.jpg)

## Executar localmente

Use Node.js 22 ou superior e npm. A aplicação, o servidor HTTP local, o build e os testes de Node não exigem instalação de pacotes. Na pasta que contém `package.json`, execute

```sh
npm run dev
```

Acesse [http://127.0.0.1:8738/](http://127.0.0.1:8738/). Mantenha o terminal aberto e pressione Ctrl+C para parar. `npm start` é equivalente. O servidor aceita apenas conexões locais. Para escolher outra porta em PowerShell, defina `$env:PORT = '8739'` antes de iniciar.

**No VS Code**, abra a pasta inteira do Hidra e escolha **Hidra local** em Executar e Depurar. Ctrl+F5 aciona o servidor e a abertura da URL no navegador padrão. Se essa porta já estiver servindo o mesmo HTML do Hidra, a configuração pode reutilizá-la.

**Sem servidor**, abra `ABRIR-CALCULADORA.html`. Para gerar o arquivo depois de obter apenas os fontes, execute `npm run build`. O HTML portátil inclui estilos, scripts, ícones, imagens e catálogo. Pode ser copiado sozinho para uso offline.

### Qual arquivo editar

- `public/index.html` é a entrada do servidor. Ele carrega o módulo `/src/app.js` por HTTP. O servidor monta `public/` na raiz e `src/` em `/src/`. Atualize o navegador após editar os fontes.
- A abertura de `public/index.html` ou `dist/index.html` por `file://` encaminha para o portátil da pasta superior, preservando a página escolhida. Mantenha essa estrutura ou abra o portátil diretamente.
- `npm run dev` atualiza o portátil ao iniciar. Depois de alterar os fontes, gere novamente o portátil e `dist/` com `npm run build`. Não edite nem guarde outros arquivos nessas saídas. O build recria a pasta `dist/`.

## Usar a calculadora

1. Escolha PVC ou metal e um dos 17 diâmetros da tabela. A unidade **mm** exibe a conversão da referência em polegadas por 25,4. Por exemplo, ¾″ corresponde a 19,05 mm nessa escala. A conversão não determina DN comercial, diâmetro interno ou externo.
2. Selecione um acessório e informe de 1 a 9.999 unidades. A inclusão repetida do mesmo acessório, material e diâmetro acumula a quantidade na linha, respeitando o limite.
3. Edite as quantidades na lista ou remova uma linha pela lixeira. Para incluir o trecho reto, informe o comprimento real em metros. O campo vazio vale zero. Use vírgula ou ponto decimal, sem separadores de milhar.
4. Confira os subtotais. **Gerar memorial de cálculo** exige ao menos um acessório e entradas válidas. Preencha projeto e equipe, se desejar. Use **Salvar em PDF / imprimir** e escolha o destino na janela do navegador.
5. **Carregar exemplo** usa o exercício de ¾″. Para substituir um sistema, primeiro confirme **Limpar**. A limpeza remove componentes e comprimento real e conserva os dados de identificação do memorial. Cancelar ou pressionar Esc conserva o cálculo.

O tema acompanha a preferência do sistema até a primeira escolha manual. [Veja a prévia escura](docs/previa-modo-escuro.jpg). O memorial usa fundo claro na impressão.

Os itens, o último comprimento válido, o nome do projeto e os integrantes são gravados no armazenamento local quando disponível. O tema tem sua própria chave. Origens diferentes, como arquivo, servidor local e publicação, podem manter cálculos separados. Sem armazenamento a aplicação funciona durante a sessão. Em computador compartilhado, apague os campos pessoais e limpe o cálculo ao terminar.

## Método e origem dos dados

```text
Subtotal da linha = quantidade × equivalente unitário
L_acessórios      = soma dos subtotais
L_total           = L_real + L_acessórios
```

| Exemplo a ¾″ | Material | Quantidade | Unitário | Subtotal |
| --- | --- | ---: | ---: | ---: |
| Saída/entrada de canalização | PVC | 1 | 0,90 m | 0,90 m |
| Joelho 90° | PVC | 5 | 1,20 m | 6,00 m |
| Registro de gaveta aberto | Metal | 2 | 0,10 m | 0,20 m |

**Resultado do exemplo** · 7,10 m de acessórios + 10,70 m de trecho reto = **17,80 m**.

A fonte declarada é a aba Plan1 de `1 Perda de Carga Localizada.xlsx`. A extração em `tests/fixtures/planilha-referencia.json` registra a faixa D2:T65 e o hash original informado. A planilha original não acompanha esta pasta. O catálogo associa 64 linhas a 17 diâmetros, de ¼″ a 14″. As duas linhas de trecho reto ficam fora dos seletores. Há 29 combinações de acessórios em PVC e 33 em metal.

O motor consulta diretamente cada célula, sem interpolar ou preencher combinações ausentes. Todos os coeficientes atuais representam centésimos inteiros de metro. O motor soma essas contribuições em centímetros e conserva as casas adicionais do comprimento real na adição decimal. A exibição normal usa duas casas. O memorial mostra o comprimento informado com precisão adicional quando necessário.

O resultado é uma extensão equivalente de tubo. Uma rede com diâmetros diferentes fornece apenas um inventário somado. Para analisar perdas, separe os trechos de mesmo diâmetro. A calculadora não determina perda de carga em m.c.a., vazão ou fator de atrito. Consulte as [limitações e pendências da fonte](VALIDACAO.md) antes de empregar os resultados fora da atividade.

## Estrutura

| Caminho | Responsabilidade |
| --- | --- |
| `public/` | HTML, CSS com temas e impressão, favicon e imagens locais |
| `src/app.js` | Eventos, navegação, formulários e estado da tela |
| `src/views.js` | Ícones, lista de componentes, tabela e memorial |
| `src/data/catalog.js` | Diâmetros, coeficientes, metadados e referências de imagem |
| `src/lib/calculator.js` | Validação, consulta, aritmética e formatação |
| `src/lib/project.js` e `theme.js` | Estado salvo, exemplo e preferências de aparência |
| `scripts/dev.mjs` | Servidor local nativo do Node.js |
| `scripts/build.mjs` e `standalone.mjs` | Saídas estática e portátil |
| `tests/` | Suíte Node, extração de referência e roteiro opcional do Playwright |
| `docs/` | Prévias da interface |

O portátil usa uma lista ordenada de módulos em `scripts/standalone.mjs`. Ao criar módulos, atualize essa lista e mantenha imports nomeados e declarações exportadas sem colisões de nomes. Teste a abertura offline após mudar o HTML ou os módulos.

## Verificação e build

```sh
npm test
npm run build
```

Os testes usam `node:test`, uma porta temporária e uma cópia isolada dos fontes para o build. O roteiro opcional de navegador está documentado em [VALIDACAO.md](VALIDACAO.md). O build produz `dist/index.html` com todos os arquivos estáticos e regenera o HTML portátil na raiz.

## Versionamento e hospedagem

- Versionar os fontes em `public/`, `src/` e `scripts/`, testes e referência em `tests/`, prévias em `docs/`, `.vscode/launch.json`, `.gitignore`, `package.json`, `vercel.json`, documentação e licença, observando as permissões de uso abaixo.
- Excluir do histórico `dist/`, `ABRIR-CALCULADORA.html`, configurações privadas, credenciais, arquivos de ambiente, logs, artefatos do Playwright e arquivos de execução da extensão Modernize. As regras estão em `.gitignore`.
- A configuração existente da Vercel usa a raiz deste projeto, sem framework, com `npm run build` e saída `dist`. Nenhuma variável de ambiente é necessária. Alterações locais e builds não atualizam o site publicado.

## Licença

A [licença MIT](LICENSE) cobre o código e a documentação originais. Os coeficientes, as imagens e suas reproduções conservam os direitos dos respectivos titulares. Antes de publicar um repositório aberto, confirme a permissão de distribuição desses materiais, inclusive na extração de testes e nas prévias.
