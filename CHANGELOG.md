# Histórico de alterações

## Revisão local sem publicação — 12 de dezembro de 2026

- Configurados servidor local em 127.0.0.1:8738, início pelo VS Code e abertura dos índices em disco pelo HTML portátil. O desenvolvimento lê os fontes diretamente.
- Separada a apresentação de tabelas e memorial em `src/views.js`. Mantidos os dados de origem, a navegação por fragmentos, os temas e os formatos de armazenamento.
- Corrigidos o arredondamento em limites de meio centímetro, a validação de quantidades e a restauração de comprimentos pequenos. Rascunhos inválidos permanecem bloqueados ao trocar unidades ou remover outra linha.
- Melhorada a leitura de totais e tabelas em telas estreitas e preservada a impressão em fundo claro.
- Compartilhadas imagens idênticas entre registros. O build limpa a saída estática e incorpora cada PNG uma única vez no portátil.
- Ampliadas as verificações de catálogo, servidor, cálculo, persistência, compilação e interação com Playwright. Atualizadas as orientações para reprodução e publicação futura.

## Versão 1.3.0 — 15 de novembro de 2026

- Restaurado o layout do ZIP fornecido como referência, conservando as correções funcionais da revisão.
- Ajustado o modo escuro para fundos em preto puro (#000000), mantendo a folha de impressão clara.
- Atualizados cálculo e validação imediatamente ao editar quantidades. Entradas inválidas bloqueiam a geração do memorial até a correção.
- Preservadas as linhas existentes da lista durante a digitação: a atualização deixa de reconstruir os elementos, evitando perder o foco ou um clique de remoção.
- Corrigida a validação das páginas do endereço com Object.hasOwn, impedindo que nomes herdados do protótipo sejam aceitos como páginas.
- Mantida a página atual ao usar o link de acessibilidade “Pular para o conteúdo”.
- Protegidos os cálculos que contêm somente comprimento real ao carregar o exemplo, evitando substituí-los sem limpeza prévia.
- Preparado pacote limpo, sem metadados nem histórico Git, e publicada a revisão no projeto hidra da Vercel: https://hidra-flax.vercel.app.

## Versão 1.2.0

- Renovado o visual com paleta azul e violeta, navegação em azul-marinho, melhor contraste, tipografia e espaçamento.
- Adicionado modo claro e escuro com botão acessível, preferência inicial do sistema e escolha salva separadamente do cálculo.
- Adaptados campos, tabelas, diálogo, memorial, alertas e navegação móvel aos dois temas.
- Mantida a folha de impressão em fundo claro, independentemente do tema escolhido.
- Incluído o comportamento de tema no HTML portátil e adicionados seis testes de preferência, persistência e armazenamento indisponível.
- Atualizados o ícone da aplicação, as prévias, a documentação e o pacote de entrega.

## Versão 1.1.0

- Corrigido o servidor no Windows: o separador final do caminho fazia as requisições dos módulos JavaScript retornarem 404.
- Restringidas as consultas de código-fonte à pasta src e corrigida a exibição da porta efetivamente aberta pelo servidor.
- Corrigido o salvamento durante um comprimento real inválido. As demais alterações persistem com o último comprimento válido.
- Normalizadas as quantidades recuperadas do armazenamento, evitando concatenação de texto ao adicionar componentes repetidos.
- Corrigido o cancelamento da limpeza por Esc após uma limpeza confirmada anteriormente.
- Adicionado o arquivo portátil ABRIR-CALCULADORA.html, gerado a partir dos mesmos módulos, com estilos e imagens incorporados.
- Adicionada a conferência dos 1.088 valores da planilha e testes de persistência, servidor e empacotamento.
- Atualizadas as instruções de uso, desenvolvimento, cálculo e entrega.

## Versão 1.0.0

Versão inicial do projeto recebido. Esta entrega inclui o histórico textual acima, sem a pasta .git ou histórico de commits.
