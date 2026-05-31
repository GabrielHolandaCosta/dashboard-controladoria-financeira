# Controladoria AP | Dashboard de Previsibilidade Financeira

Dashboard gerencial para monitorar o ciclo entre emissão de notas fiscais, escrituração no ERP, geração do título financeiro e autorização de pagamento.

O projeto foi estruturado para apoiar a controladoria financeira na identificação de atrasos operacionais, previsão de saídas futuras, gestão de passivos ainda não lançados e priorização das aprovações do contas a pagar.

## Como Executar

Abra o arquivo `index.html` no navegador.

Também é possível rodar um servidor local:

```bash
node server.js
```

Depois acesse `http://127.0.0.1:8765`.

Não há dependência externa, instalação de pacote ou conexão com internet. Os gráficos, filtros e cálculos rodam localmente em JavaScript puro.

## Entregáveis

- `index.html`: dashboard executivo.
- `assets/styles.css`: identidade visual, responsividade e layout.
- `assets/app.js`: base simulada, regras de negócio, KPIs, filtros, gráficos e exportação Excel.
- `server.js`: servidor local opcional para apresentação.
- `data/notas_fiscais_exemplo.csv`: amostra estruturada da base operacional.
- `docs/metodologia-kpis.md`: critérios de cálculo, SLAs e premissas.
- `tests/smoke-test.js`: teste simples de inicialização do dashboard.
- `CHECKLIST_CASE.md`: validação item a item contra o enunciado do case.

## Validação Técnica

Execute:

```bash
node tests/smoke-test.js
```

O teste confirma que o dashboard inicializa e preenche os principais blocos de KPI, insights, matriz de risco e tabela crítica.

## Visões Disponíveis

- Indicadores executivos de passivo mapeado, saída prevista em 30 dias, notas sem ERP, risco crítico, ciclo médio e SLA de lançamento.
- Gráfico de lead time por etapa:
  - Emissão da nota até entrada no ERP.
  - Entrada no ERP até geração do título no contas a pagar.
  - Geração do título até autorização de pagamento.
  - Ciclo completo entre emissão e autorização.
- Previsão de desembolso nos próximos 30 dias.
- Backlog por etapa do processo.
- Gargalos por responsável.
- Fornecedores recorrentes por volume e valor.
- Mapa de risco por empresa e setor.
- Lista de passivos emitidos e ainda não escriturados.
- Tabela de notas críticas priorizadas por risco, com contrato e centro de custo.
- Exportação Excel do recorte filtrado, com colunas dimensionadas, filtro e cabeçalho fixo.

## Recortes Gerenciais

O dashboard permite analisar o cenário por:

- Período de emissão.
- Empresa.
- Tipo de nota fiscal: serviço ou insumo.
- Setor.
- Centro de custo.
- Responsável.

Esses recortes foram escolhidos para refletir o cenário do case: múltiplas empresas, centros de custo, fornecedores recorrentes e necessidade de acompanhamento por área responsável.

## Premissas da Base

A base incluída é simulada, mas foi modelada com comportamento operacional realista:

- Notas com ciclo completo.
- Notas emitidas sem escrituração no ERP.
- Notas escrituradas sem título financeiro.
- Notas com título gerado, mas sem autorização.
- Vencimentos próximos e vencimentos vencidos.
- Variação por empresa, setor, centro de custo, contrato, fornecedor e responsável.

Em uma implantação real, essa camada seria substituída por carga via ERP, banco de dados, API ou arquivo exportado periodicamente.

## Resultado Esperado

A solução entrega uma visão prática para que a controladoria consiga:

- Antecipar saídas financeiras futuras.
- Reduzir atrasos entre emissão, escrituração, título e aprovação.
- Acompanhar passivos ainda não lançados.
- Melhorar o planejamento de caixa.
- Identificar gargalos por empresa, setor, centro de custo, fornecedor e responsável.
- Priorizar ações antes que os vencimentos impactem o fluxo de caixa.
