# Metodologia dos Indicadores

Este documento registra as regras usadas no dashboard para que a entrega seja auditável e fácil de defender em uma apresentação técnica.

## Etapas do Processo

O fluxo monitorado considera quatro marcos:

1. Emissão da nota fiscal.
2. Entrada ou escrituração da nota no ERP.
3. Geração do título financeiro no contas a pagar.
4. Autorização do pagamento.

A etapa atual da nota é definida pela última data disponível:

- Sem escrituração ERP: nota emitida, mas sem data de entrada no ERP.
- Sem título financeiro: nota escriturada, mas sem título no contas a pagar.
- Aguardando autorização: título gerado, mas pagamento ainda não autorizado.
- Autorizado: todas as datas do ciclo estão preenchidas.

## KPIs

### Passivo mapeado

Soma do valor de todas as notas dentro do filtro selecionado.

Uso gerencial: dimensionar a exposição financeira conhecida, incluindo valores já autorizados e valores ainda em processo.

### Saída prevista em 30 dias

Soma dos valores com vencimento entre a data de referência do painel e os próximos 30 dias.

Uso gerencial: apoiar o planejamento do fluxo de caixa futuro.

### Sem escrituração ERP

Quantidade de notas emitidas sem entrada no ERP.

Uso gerencial: identificar passivos que já existem operacionalmente, mas ainda não aparecem no contas a pagar.

### Risco crítico

Quantidade de notas classificadas como risco alto.

Critérios usados:

- Nota vencida e ainda não autorizada.
- Nota com vencimento próximo e etapa pendente.
- Permanência na etapa atual acima do SLA definido.
- Nota sem ERP com atraso relevante.
- Valor elevado em etapa pendente.

### Ciclo médio total

Média de dias entre emissão e autorização, considerando apenas notas com ciclo completo.

Uso gerencial: medir a eficiência ponta a ponta do processo.

### SLA de lançamento

Percentual de notas escrituradas no ERP em até 5 dias após a emissão.

Uso gerencial: acompanhar a disciplina operacional de lançamento e reduzir surpresas no fluxo de caixa.

## SLAs de Referência

Os SLAs utilizados no dashboard são premissas de gestão para o case:

- Emissão até ERP: até 5 dias.
- ERP até título financeiro: até 2 dias.
- Título até autorização: até 3 dias.
- Ciclo completo recomendado: até 10 dias.

Em uma operação real, esses parâmetros podem ser ajustados por tipo de nota, empresa, fornecedor, contrato, centro de custo ou política interna.

## Priorização de Risco

A priorização combina urgência financeira e atraso operacional.

Notas com vencimento vencido, vencimento em até 7 dias, etapa acima do SLA ou ausência de escrituração no ERP recebem maior pontuação. A tabela de notas críticas ordena os registros por essa pontuação e, em seguida, pelo vencimento mais próximo.

## Leitura Executiva

A seção de síntese executiva transforma os cálculos em mensagens de decisão:

- principal gargalo do ciclo;
- exposição financeira dos próximos 30 dias;
- empresa com maior concentração de risco alto.

O objetivo é reduzir o tempo entre análise e ação, principalmente para controladoria e contas a pagar.
