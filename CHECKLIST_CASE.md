# Checklist de Aderência ao Case

Este checklist mapeia cada ponto solicitado no enunciado para uma entrega concreta do projeto.

## Objetivo do Projeto

| Solicitação | Onde foi atendido |
| --- | --- |
| Monitorar tempo entre emissão de notas fiscais e entrada no ERP | KPI de SLA, gráfico "Tempo médio por etapa" e campos `emissao` / `entradaERP` na base |
| Monitorar tempo entre entrada no ERP e geração do título financeiro | Gráfico "Tempo médio por etapa" e metodologia dos KPIs |
| Monitorar tempo entre geração do título e autorização de pagamento | Gráfico "Tempo médio por etapa", backlog e tabela crítica |
| Dashboard gerencial para controladoria | Interface principal em `index.html`, KPIs executivos e síntese executiva |

## Objetivo Estratégico

| Solicitação | Onde foi atendido |
| --- | --- |
| Planejamento do contas a pagar | Previsão de caixa, backlog por etapa e tabela de notas críticas |
| Fluxo de caixa futuro | KPI "Saída prevista 30 dias" e gráfico "Previsão de caixa" |
| Antecedência das aprovações | Gargalos por responsável e notas aguardando autorização |
| Gestão de passivos ainda não lançados | KPI "Sem escrituração ERP" e seção "Notas emitidas sem entrada no ERP" |

## Contexto do Cenário

| Solicitação | Onde foi atendido |
| --- | --- |
| Alto volume de notas fiscais de serviço | Campo `tipoNota`, filtro por tipo e base simulada com serviços |
| Alto volume de notas fiscais de insumos | Campo `tipoNota`, filtro por tipo e base simulada com insumos |
| Múltiplas empresas | Filtro de empresa, mapa de risco e base com quatro empresas |
| Diversos centros de custo | Filtro de centro de custo, coluna na tabela crítica, base e exportação Excel |
| Contratos e fornecedores recorrentes | Coluna de contrato na tabela crítica, campo `fornecedor` e painel "Fornecedores recorrentes" |

## Dores Atuais

| Dor informada | Resposta no dashboard |
| --- | --- |
| Identificar atrasos entre emissão e lançamento | SLA de lançamento, risco crítico e etapa "Sem escrituração ERP" |
| Prever passivos futuros ainda não escriturados | Passivos sem ERP, vencimentos e previsão de caixa |
| Antecipar impactos no fluxo de caixa | Saída prevista em 30 dias e curva semanal de desembolso |
| Monitorar gargalos operacionais nas aprovações | Gráfico "Gargalos por responsável" e tabela crítica |
| Acompanhar comportamento por empresa, setor e responsável | Filtros, matriz empresa/setor e ranking por responsável |

## Objetivo Final Esperado

| Resultado esperado | Entrega correspondente |
| --- | --- |
| Prever saídas financeiras futuras com maior antecedência | Previsão de caixa e vencimentos próximos |
| Reduzir atrasos operacionais | SLAs, lead time por etapa e identificação de gargalos |
| Melhorar o planejamento de caixa | KPI de saída prevista, passivo mapeado e exportação Excel |
| Aumentar previsibilidade financeira | Dashboard consolidado com recortes gerenciais |
| Apoiar decisões estratégicas do contas a pagar | Síntese executiva, risco crítico e priorização de notas |

## Itens Extras Incluídos

- Layout responsivo para apresentação em notebook ou tela maior.
- Exportação Excel do recorte filtrado.
- Documentação da metodologia de cálculo.
- Base exemplo para defesa da solução.
- Classificação de risco por atraso, vencimento e valor.
- Síntese executiva automática para apoiar tomada de decisão.
