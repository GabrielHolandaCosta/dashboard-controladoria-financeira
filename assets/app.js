const TODAY = new Date("2026-05-29T12:00:00");

const SLA = {
  emissaoParaErp: 5,
  erpParaTitulo: 2,
  tituloParaAutorizacao: 3,
};

const STAGES = {
  unposted: "Sem escrituração ERP",
  pendingTitle: "Sem título financeiro",
  pendingApproval: "Aguardando autorização",
  authorized: "Autorizado",
};

const STAGE_ORDER = [
  STAGES.unposted,
  STAGES.pendingTitle,
  STAGES.pendingApproval,
  STAGES.authorized,
];

const PALETTE = {
  teal: "#087f7a",
  blue: "#246b9f",
  amber: "#b7791f",
  red: "#b43b42",
  violet: "#6d5aa7",
  green: "#2f7d4f",
  ink: "#1f2a2e",
  muted: "#657174",
  line: "#dbe3e0",
  surface: "#ffffff",
};

const invoices = buildInvoices();
const state = {
  startDate: toInputDate(addDays(TODAY, -75)),
  endDate: toInputDate(TODAY),
  company: "all",
  type: "all",
  sector: "all",
  costCenter: "all",
  owner: "all",
};

const elements = {
  startDate: document.querySelector("#startDate"),
  endDate: document.querySelector("#endDate"),
  companyFilter: document.querySelector("#companyFilter"),
  typeFilter: document.querySelector("#typeFilter"),
  sectorFilter: document.querySelector("#sectorFilter"),
  costCenterFilter: document.querySelector("#costCenterFilter"),
  ownerFilter: document.querySelector("#ownerFilter"),
  resetFilters: document.querySelector("#resetFilters"),
  exportCsv: document.querySelector("#exportCsv"),
};

init();

function init() {
  populateFilters();
  bindFilters();
  render();
  window.addEventListener("resize", debounce(renderChartsOnly, 140));
}

function populateFilters() {
  elements.startDate.value = state.startDate;
  elements.endDate.value = state.endDate;

  fillSelect(elements.companyFilter, unique(invoices.map((item) => item.empresa)));
  fillSelect(elements.typeFilter, unique(invoices.map((item) => item.tipoNota)));
  fillSelect(elements.sectorFilter, unique(invoices.map((item) => item.setor)));
  fillSelect(elements.costCenterFilter, unique(invoices.map((item) => item.centroCusto)));
  fillSelect(elements.ownerFilter, unique(invoices.map((item) => item.responsavel)));
}

function fillSelect(select, values) {
  select.innerHTML = "";
  select.append(new Option("Todos", "all"));
  values.forEach((value) => select.append(new Option(value, value)));
}

function bindFilters() {
  const watched = [
    ["startDate", elements.startDate],
    ["endDate", elements.endDate],
    ["company", elements.companyFilter],
    ["type", elements.typeFilter],
    ["sector", elements.sectorFilter],
    ["costCenter", elements.costCenterFilter],
    ["owner", elements.ownerFilter],
  ];

  watched.forEach(([key, element]) => {
    element.addEventListener("change", () => {
      state[key] = element.value;
      render();
    });
  });

  elements.resetFilters.addEventListener("click", () => {
    state.startDate = toInputDate(addDays(TODAY, -75));
    state.endDate = toInputDate(TODAY);
    state.company = "all";
    state.type = "all";
    state.sector = "all";
    state.costCenter = "all";
    state.owner = "all";

    elements.startDate.value = state.startDate;
    elements.endDate.value = state.endDate;
    elements.companyFilter.value = "all";
    elements.typeFilter.value = "all";
    elements.sectorFilter.value = "all";
    elements.costCenterFilter.value = "all";
    elements.ownerFilter.value = "all";

    render();
  });

  elements.exportCsv.addEventListener("click", () => exportFilteredCsv(getFilteredInvoices()));
}

function render() {
  const filtered = getFilteredInvoices();
  renderKpis(filtered);
  renderCharts(filtered);
  renderSuppliers(filtered);
  renderInsights(filtered);
  renderRiskMatrix(filtered);
  renderUnposted(filtered);
  renderCriticalTable(filtered);
}

function renderChartsOnly() {
  renderCharts(getFilteredInvoices());
}

function getFilteredInvoices() {
  const start = startOfDay(parseDate(state.startDate));
  const end = endOfDay(parseDate(state.endDate));

  return invoices.filter((invoice) => {
    const issued = parseDate(invoice.emissao);
    return (
      issued >= start &&
      issued <= end &&
      matches(invoice.empresa, state.company) &&
      matches(invoice.tipoNota, state.type) &&
      matches(invoice.setor, state.sector) &&
      matches(invoice.centroCusto, state.costCenter) &&
      matches(invoice.responsavel, state.owner)
    );
  });
}

function matches(value, selected) {
  return selected === "all" || value === selected;
}

function renderKpis(data) {
  const totalLiability = sum(data, (item) => item.valor);
  const forecast30 = sum(
    data.filter((item) => isBetween(parseDate(item.vencimento), TODAY, addDays(TODAY, 30))),
    (item) => item.valor,
  );
  const notPosted = data.filter((item) => !item.entradaERP);
  const critical = data.filter((item) => getRisk(item).level === "Alto");
  const authorizedCycles = data.map(getCycleMetrics).filter((item) => item.totalCycle !== null);
  const averageCycle = avg(authorizedCycles.map((item) => item.totalCycle));
  const posted = data.map(getCycleMetrics).filter((item) => item.emissaoParaErp !== null);
  const slaOk = posted.filter((item) => item.emissaoParaErp <= SLA.emissaoParaErp).length;
  const slaRate = posted.length ? (slaOk / posted.length) * 100 : 0;

  setText("#kpiTotalLiability", formatCurrency(totalLiability));
  setText("#kpiTotalLiabilityHint", `${data.length} notas no filtro`);
  setText("#kpiForecast30", formatCurrency(forecast30));
  setText("#kpiForecast30Hint", `${countUpcoming(data, 30)} vencimentos em até 30 dias`);
  setText("#kpiNotPosted", notPosted.length.toString());
  setText("#kpiNotPostedHint", `${formatCurrency(sum(notPosted, (item) => item.valor))} ainda fora do ERP`);
  setText("#kpiCritical", critical.length.toString());
  setText("#kpiCriticalHint", `${formatCurrency(sum(critical, (item) => item.valor))} em atenção imediata`);
  setText("#kpiCycle", `${formatNumber(averageCycle || 0, 1)} dias`);
  setText("#kpiCycleHint", `${authorizedCycles.length} notas com ciclo completo`);
  setText("#kpiSla", `${formatNumber(slaRate, 0)}%`);
  setText("#kpiSlaHint", `${slaOk} de ${posted.length} entradas dentro do prazo`);
}

function renderCharts(data) {
  renderCycleChart(data);
  renderForecastChart(data);
  renderStageChart(data);
  renderOwnerChart(data);
}

function renderCycleChart(data) {
  const metrics = data.map(getCycleMetrics);
  const stages = [
    {
      label: "Emissão → ERP",
      value: avg(metrics.map((item) => item.emissaoParaErp).filter(isNumber)),
      target: SLA.emissaoParaErp,
      color: PALETTE.teal,
    },
    {
      label: "ERP → Título",
      value: avg(metrics.map((item) => item.erpParaTitulo).filter(isNumber)),
      target: SLA.erpParaTitulo,
      color: PALETTE.blue,
    },
    {
      label: "Título → Autorização",
      value: avg(metrics.map((item) => item.tituloParaAutorizacao).filter(isNumber)),
      target: SLA.tituloParaAutorizacao,
      color: PALETTE.amber,
    },
    {
      label: "Ciclo completo",
      value: avg(metrics.map((item) => item.totalCycle).filter(isNumber)),
      target: 10,
      color: PALETTE.violet,
    },
  ];

  const usable = stages.map((item) => ({
    ...item,
    value: Number.isFinite(item.value) ? item.value : 0,
  }));

  setText("#cycleSample", `${metrics.filter((item) => item.totalCycle !== null).length} notas completas`);
  drawVerticalBars(document.querySelector("#cycleChart"), usable, {
    unit: "dias",
    maxHint: Math.max(...usable.map((item) => item.value), 10),
  });
}

function renderForecastChart(data) {
  const upcoming = data.filter((item) => isBetween(parseDate(item.vencimento), TODAY, addDays(TODAY, 30)));
  const buckets = buildWeekBuckets(TODAY, 30);

  buckets.forEach((bucket) => {
    upcoming.forEach((item) => {
      const due = parseDate(item.vencimento);
      if (due >= bucket.start && due <= bucket.end) {
        bucket.previsto += item.valor;
        if (!item.autorizacao) bucket.pendente += item.valor;
      }
    });
  });

  drawLineArea(document.querySelector("#forecastChart"), {
    labels: buckets.map((bucket) => bucket.label),
    series: [
      {
        name: "Previsto",
        values: buckets.map((bucket) => bucket.previsto),
        color: PALETTE.teal,
      },
      {
        name: "Sem autorização",
        values: buckets.map((bucket) => bucket.pendente),
        color: PALETTE.red,
      },
    ],
    format: compactCurrency,
  });
}

function renderStageChart(data) {
  const counts = STAGE_ORDER.map((stage) => ({
    label: stage,
    value: data.filter((item) => item.etapaAtual === stage).length,
    color: stageColor(stage),
  }));

  drawHorizontalBars(document.querySelector("#stageChart"), counts, { unit: "notas" });
}

function renderOwnerChart(data) {
  const pending = data.filter((item) => item.etapaAtual !== STAGES.authorized);
  const grouped = groupBy(pending, (item) => item.responsavel);
  const owners = Object.entries(grouped)
    .map(([owner, items]) => ({
      label: owner,
      value: items.length,
      amount: sum(items, (item) => item.valor),
      color: PALETTE.blue,
    }))
    .sort((a, b) => b.value - a.value || b.amount - a.amount)
    .slice(0, 6);

  drawHorizontalBars(document.querySelector("#ownerChart"), owners, { unit: "pendências" });
}

function renderSuppliers(data) {
  const container = document.querySelector("#supplierList");
  const grouped = groupBy(data, (item) => item.fornecedor);
  const suppliers = Object.entries(grouped)
    .map(([supplier, items]) => ({
      supplier,
      count: items.length,
      amount: sum(items, (item) => item.valor),
    }))
    .sort((a, b) => b.count - a.count || b.amount - a.amount)
    .slice(0, 5);

  if (!suppliers.length) {
    container.innerHTML = `<div class="empty-state">Sem dados para o filtro selecionado</div>`;
    return;
  }

  const maxAmount = Math.max(...suppliers.map((item) => item.amount), 1);
  container.innerHTML = suppliers
    .map(
      (item) => `
        <div class="rank-item">
          <div>
            <div class="rank-name">${escapeHtml(item.supplier)}</div>
            <div class="rank-meta">${item.count} notas recorrentes</div>
          </div>
          <div class="rank-value">${formatCurrency(item.amount)}</div>
          <div class="bar-track"><div class="bar-fill" style="width: ${(item.amount / maxAmount) * 100}%"></div></div>
        </div>
      `,
    )
    .join("");
}

function renderInsights(data) {
  const container = document.querySelector("#insights");

  if (!data.length) {
    container.innerHTML = `<div class="empty-state">Sem dados para gerar leitura executiva</div>`;
    return;
  }

  const metrics = data.map(getCycleMetrics);
  const stageAverages = [
    {
      stage: "emissão até ERP",
      average: avg(metrics.map((item) => item.emissaoParaErp).filter(isNumber)),
      target: SLA.emissaoParaErp,
    },
    {
      stage: "ERP até título financeiro",
      average: avg(metrics.map((item) => item.erpParaTitulo).filter(isNumber)),
      target: SLA.erpParaTitulo,
    },
    {
      stage: "título até autorização",
      average: avg(metrics.map((item) => item.tituloParaAutorizacao).filter(isNumber)),
      target: SLA.tituloParaAutorizacao,
    },
  ].sort((a, b) => b.average - b.target - (a.average - a.target));

  const criticalByCompany = Object.entries(groupBy(data.filter((item) => getRisk(item).level === "Alto"), (item) => item.empresa))
    .map(([company, items]) => ({ company, count: items.length, amount: sum(items, (item) => item.valor) }))
    .sort((a, b) => b.amount - a.amount)[0];

  const unposted = data.filter((item) => !item.entradaERP);
  const forecast30 = sum(
    data.filter((item) => isBetween(parseDate(item.vencimento), TODAY, addDays(TODAY, 30))),
    (item) => item.valor,
  );

  const bottleneck = stageAverages[0];
  const insightCards = [
    {
      title: "Principal gargalo",
      body: `${capitalize(bottleneck.stage)} está em ${formatNumber(bottleneck.average || 0, 1)} dias, contra meta de ${bottleneck.target} dias.`,
    },
    {
      title: "Exposição financeira",
      body: `${formatCurrency(forecast30)} vencem nos próximos 30 dias; ${formatCurrency(sum(unposted, (item) => item.valor))} ainda não passou pelo ERP.`,
    },
    {
      title: "Foco de atuação",
      body: criticalByCompany
        ? `${criticalByCompany.company} concentra ${criticalByCompany.count} riscos altos, somando ${formatCurrency(criticalByCompany.amount)}.`
        : "Não há riscos altos no recorte atual; manter rotina de acompanhamento preventivo.",
    },
  ];

  container.innerHTML = insightCards
    .map(
      (item) => `
        <article class="insight">
          <strong>${item.title}</strong>
          <p>${item.body}</p>
        </article>
      `,
    )
    .join("");
}

function renderRiskMatrix(data) {
  const container = document.querySelector("#riskMatrix");
  const grouped = groupBy(data, (item) => `${item.empresa}|||${item.setor}`);
  const rows = Object.entries(grouped)
    .map(([key, items]) => {
      const [company, sector] = key.split("|||");
      return {
        company,
        sector,
        unposted: items.filter((item) => item.etapaAtual === STAGES.unposted).length,
        pendingTitle: items.filter((item) => item.etapaAtual === STAGES.pendingTitle).length,
        pendingApproval: items.filter((item) => item.etapaAtual === STAGES.pendingApproval).length,
        dueSoon: items.filter((item) => !item.autorizacao && daysBetween(TODAY, parseDate(item.vencimento)) <= 15).length,
        amount: sum(items, (item) => item.valor),
      };
    })
    .sort((a, b) => b.dueSoon - a.dueSoon || b.unposted - a.unposted || b.amount - a.amount)
    .slice(0, 8);

  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">Sem riscos no recorte selecionado</div>`;
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Empresa / setor</th>
          <th>Sem ERP</th>
          <th>Sem título</th>
          <th>Aguard. aut.</th>
          <th>Venc. 15d</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (row) => `
              <tr>
                <td>
                  <strong>${escapeHtml(row.company)}</strong><br />
                  <span class="rank-meta">${escapeHtml(row.sector)}</span>
                </td>
                ${matrixCell(row.unposted)}
                ${matrixCell(row.pendingTitle)}
                ${matrixCell(row.pendingApproval)}
                ${matrixCell(row.dueSoon)}
              </tr>
            `,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function matrixCell(value) {
  const riskClass = value >= 4 ? "risk-high" : value >= 2 ? "risk-medium" : "risk-low";
  return `<td><div class="risk-cell ${riskClass}">${value}</div></td>`;
}

function renderUnposted(data) {
  const container = document.querySelector("#unpostedList");
  const unposted = data
    .filter((item) => !item.entradaERP)
    .sort((a, b) => getRisk(b).score - getRisk(a).score || parseDate(a.vencimento) - parseDate(b.vencimento))
    .slice(0, 6);

  setText("#unpostedTotal", formatCurrency(sum(data.filter((item) => !item.entradaERP), (item) => item.valor)));

  if (!unposted.length) {
    container.innerHTML = `<div class="empty-state">Nenhuma nota sem escrituração no ERP</div>`;
    return;
  }

  container.innerHTML = unposted
    .map(
      (item) => `
        <div class="compact-row">
          <div>
            <div class="compact-title">${escapeHtml(item.id)} · ${escapeHtml(item.fornecedor)}</div>
            <div class="compact-subtitle">${escapeHtml(item.empresa)} · emitida em ${formatDate(item.emissao)} · ${daysBetween(parseDate(item.emissao), TODAY)} dias em aberto</div>
          </div>
          <div class="compact-value">${formatCurrency(item.valor)}</div>
        </div>
      `,
    )
    .join("");
}

function renderCriticalTable(data) {
  const tbody = document.querySelector("#criticalTable");
  const criticalRows = data
    .filter((item) => item.etapaAtual !== STAGES.authorized || getRisk(item).level !== "Baixo")
    .sort((a, b) => getRisk(b).score - getRisk(a).score || parseDate(a.vencimento) - parseDate(b.vencimento))
    .slice(0, 14);

  setText("#tableCount", `${criticalRows.length} registros`);

  if (!criticalRows.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11">
          <div class="empty-state">Nenhum registro crítico para o filtro selecionado</div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = criticalRows
    .map((item) => {
      const risk = getRisk(item);
      return `
        <tr>
          <td><strong>${escapeHtml(item.id)}</strong></td>
          <td>${escapeHtml(item.empresa)}</td>
          <td>${escapeHtml(item.fornecedor)}</td>
          <td>${escapeHtml(item.contrato)}</td>
          <td>${escapeHtml(item.centroCusto)}</td>
          <td>${escapeHtml(item.tipoNota)}</td>
          <td>${escapeHtml(item.etapaAtual)}</td>
          <td>${escapeHtml(item.responsavel)}</td>
          <td>${formatDate(item.vencimento)}</td>
          <td>${formatCurrency(item.valor)}</td>
          <td><span class="status ${risk.slug}">${risk.level}</span></td>
        </tr>
      `;
    })
    .join("");
}

function getCycleMetrics(invoice) {
  const issued = parseDate(invoice.emissao);
  const erp = invoice.entradaERP ? parseDate(invoice.entradaERP) : null;
  const title = invoice.tituloAP ? parseDate(invoice.tituloAP) : null;
  const approval = invoice.autorizacao ? parseDate(invoice.autorizacao) : null;

  return {
    emissaoParaErp: erp ? daysBetween(issued, erp) : null,
    erpParaTitulo: erp && title ? daysBetween(erp, title) : null,
    tituloParaAutorizacao: title && approval ? daysBetween(title, approval) : null,
    totalCycle: approval ? daysBetween(issued, approval) : null,
  };
}

function getRisk(invoice) {
  const dueIn = daysBetween(TODAY, parseDate(invoice.vencimento));
  const currentElapsed = getCurrentStageElapsed(invoice);
  const stageLimit = getCurrentStageLimit(invoice);
  const isBlocked = invoice.etapaAtual !== STAGES.authorized;
  const isOverdue = dueIn < 0 && isBlocked;
  const isNearDue = dueIn <= 7 && isBlocked;
  const isStageLate = currentElapsed > stageLimit && isBlocked;
  const isHighValue = invoice.valor >= 38000;

  let score = 0;
  if (isOverdue) score += 5;
  if (isNearDue) score += 3;
  if (isStageLate) score += 3;
  if (!invoice.entradaERP && currentElapsed > SLA.emissaoParaErp) score += 2;
  if (isHighValue && isBlocked) score += 1;

  if (score >= 6) return { level: "Alto", slug: "alto", score };
  if (score >= 3) return { level: "Médio", slug: "medio", score };
  return { level: "Baixo", slug: "baixo", score };
}

function getCurrentStageElapsed(invoice) {
  if (!invoice.entradaERP) return daysBetween(parseDate(invoice.emissao), TODAY);
  if (!invoice.tituloAP) return daysBetween(parseDate(invoice.entradaERP), TODAY);
  if (!invoice.autorizacao) return daysBetween(parseDate(invoice.tituloAP), TODAY);
  return 0;
}

function getCurrentStageLimit(invoice) {
  if (!invoice.entradaERP) return SLA.emissaoParaErp;
  if (!invoice.tituloAP) return SLA.erpParaTitulo;
  if (!invoice.autorizacao) return SLA.tituloParaAutorizacao;
  return 0;
}

function drawVerticalBars(canvas, items, options = {}) {
  const chart = prepareCanvas(canvas);
  const { ctx, width, height } = chart;
  const padding = { top: 16, right: 14, bottom: 54, left: 48 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(options.maxHint || 0, ...items.map((item) => item.value), 1);
  const roundedMax = niceMax(maxValue);

  drawGrid(ctx, padding, chartWidth, chartHeight, roundedMax, options.unit);

  const gap = 18;
  const barWidth = Math.max(28, (chartWidth - gap * (items.length - 1)) / items.length);

  items.forEach((item, index) => {
    const x = padding.left + index * (barWidth + gap);
    const barHeight = (item.value / roundedMax) * chartHeight;
    const y = padding.top + chartHeight - barHeight;
    roundedRect(ctx, x, y, barWidth, barHeight, 7, item.color);

    if (item.target) {
      const targetY = padding.top + chartHeight - (item.target / roundedMax) * chartHeight;
      ctx.strokeStyle = "rgba(31,42,46,0.45)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, targetY);
      ctx.lineTo(x + barWidth, targetY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = PALETTE.ink;
    ctx.font = "700 12px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(`${formatNumber(item.value, 1)}`, x + barWidth / 2, y - 8);
    wrapCanvasText(ctx, item.label, x + barWidth / 2, height - 35, barWidth + 14, 13);
  });
}

function drawHorizontalBars(canvas, items, options = {}) {
  const chart = prepareCanvas(canvas);
  const { ctx, width, height } = chart;
  const padding = { top: 12, right: 24, bottom: 18, left: 142 };
  const chartWidth = width - padding.left - padding.right;
  const rowHeight = Math.min(34, (height - padding.top - padding.bottom) / Math.max(items.length, 1));
  const maxValue = Math.max(...items.map((item) => item.value), 1);

  if (!items.length) {
    drawEmptyChart(ctx, width, height);
    return;
  }

  items.forEach((item, index) => {
    const y = padding.top + index * rowHeight + 5;
    const barWidth = (item.value / maxValue) * chartWidth;

    ctx.fillStyle = PALETTE.muted;
    ctx.font = "700 12px Segoe UI, Arial";
    ctx.textAlign = "left";
    ctx.fillText(truncateText(ctx, item.label, padding.left - 18), 0, y + 16);

    roundedRect(ctx, padding.left, y, chartWidth, 18, 8, "#eef3f1");
    roundedRect(ctx, padding.left, y, Math.max(barWidth, 3), 18, 8, item.color || PALETTE.teal);

    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = "right";
    ctx.fillText(`${item.value} ${options.unit || ""}`.trim(), width - 2, y + 16);
  });
}

function drawLineArea(canvas, config) {
  const chart = prepareCanvas(canvas);
  const { ctx, width, height } = chart;
  const padding = { top: 18, right: 18, bottom: 44, left: 56 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const allValues = config.series.flatMap((serie) => serie.values);
  const maxValue = niceMax(Math.max(...allValues, 1));

  drawGrid(ctx, padding, chartWidth, chartHeight, maxValue, "", config.format);

  config.series.forEach((serie, serieIndex) => {
    const points = serie.values.map((value, index) => {
      const x = padding.left + (chartWidth / Math.max(config.labels.length - 1, 1)) * index;
      const y = padding.top + chartHeight - (value / maxValue) * chartHeight;
      return { x, y, value };
    });

    if (serieIndex === 0) {
      const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartHeight);
      gradient.addColorStop(0, "rgba(8,127,122,0.18)");
      gradient.addColorStop(1, "rgba(8,127,122,0)");

      ctx.beginPath();
      points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.lineTo(points[points.length - 1].x, padding.top + chartHeight);
      ctx.lineTo(points[0].x, padding.top + chartHeight);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.strokeStyle = serie.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    points.forEach((point) => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.surface;
      ctx.fill();
      ctx.strokeStyle = serie.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  });

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "700 12px Segoe UI, Arial";
  ctx.textAlign = "center";
  config.labels.forEach((label, index) => {
    const x = padding.left + (chartWidth / Math.max(config.labels.length - 1, 1)) * index;
    ctx.fillText(label, x, height - 18);
  });

  const legendX = padding.left;
  config.series.forEach((serie, index) => {
    const x = legendX + index * 142;
    roundedRect(ctx, x, 0, 12, 12, 3, serie.color);
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = "left";
    ctx.fillText(serie.name, x + 18, 11);
  });
}

function drawGrid(ctx, padding, chartWidth, chartHeight, maxValue, unit, formatter) {
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "11px Segoe UI, Arial";
  ctx.textAlign = "right";

  const steps = 4;
  for (let index = 0; index <= steps; index += 1) {
    const value = (maxValue / steps) * index;
    const y = padding.top + chartHeight - (chartHeight / steps) * index;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartWidth, y);
    ctx.stroke();
    const label = formatter ? formatter(value) : `${formatNumber(value, 0)}${unit ? ` ${unit}` : ""}`;
    ctx.fillText(label, padding.left - 8, y + 4);
  }
}

function prepareCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 640;
  const height = canvas.clientHeight || Number(canvas.getAttribute("height")) || 260;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function drawEmptyChart(ctx, width, height) {
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "700 13px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText("Sem dados para o filtro selecionado", width / 2, height / 2);
}

function roundedRect(ctx, x, y, width, height, radius, color) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let lineIndex = 0;

  words.forEach((word, index) => {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineIndex * lineHeight);
      line = word;
      lineIndex += 1;
    } else {
      line = testLine;
    }

    if (index === words.length - 1) {
      ctx.fillText(line, x, y + lineIndex * lineHeight);
    }
  });
}

function truncateText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 3 && ctx.measureText(`${truncated}...`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}...`;
}

function buildInvoices() {
  const companies = [
    "Alvorada Energia",
    "Atlântico Logística",
    "Horizonte Alimentos",
    "Vereda Mineração",
  ];
  const sectors = ["Operações", "Manutenção", "Administrativo", "TI", "Obras", "Suprimentos"];
  const costCenters = ["CC-110 Operações", "CC-220 Manutenção", "CC-310 Backoffice", "CC-410 Tecnologia", "CC-520 Obras"];
  const owners = ["Ana Paula", "Bruno Lima", "Camila Rocha", "Diego Torres", "Elisa Martins", "Felipe Andrade"];
  const approvers = ["Mariana Costa", "Rafael Nunes", "Patrícia Melo", "Henrique Alves"];
  const suppliers = [
    ["Atlas Manutenção", "CTR-2026-018"],
    ["Nova Engenharia", "CTR-2026-041"],
    ["Prisma Tecnologia", "CTR-2026-009"],
    ["Viva Segurança", "CTR-2026-027"],
    ["Orion Insumos", "CTR-2026-033"],
    ["Logis Transportes", "CTR-2026-014"],
    ["Delta Consultoria", "CTR-2026-052"],
    ["Omega Energia", "CTR-2026-021"],
    ["Matriz Facilities", "CTR-2026-046"],
    ["Tecno Parts", "CTR-2026-037"],
  ];
  const erpDays = [2, 3, 4, 6, 9, 12, 1, 5, 8, 14];
  const titleDays = [1, 2, 2, 3, 4, 5, 1, 2, 6, 3];
  const approvalDays = [1, 2, 3, 4, 7, 9, 2, 5, 11, 3];
  const dueTerms = [15, 21, 30, 30, 45, 60];

  return Array.from({ length: 72 }, (_, index) => {
    const i = index + 1;
    const company = companies[index % companies.length];
    const sector = sectors[(index * 5 + 1) % sectors.length];
    const [supplier, contract] = suppliers[(index * 3 + 2) % suppliers.length];
    const issueDate = addDays(TODAY, -8 - ((index * 5) % 82));
    const value = 6800 + ((index * 7913) % 54000) + (index % 9 === 0 ? 36000 : 0);
    const type = index % 3 === 0 || index % 7 === 0 ? "Serviço" : "Insumo";
    const dueDate = addDays(issueDate, dueTerms[index % dueTerms.length] + (index % 5 === 0 ? 10 : 0));
    const erpDate = addDays(issueDate, erpDays[index % erpDays.length]);
    const titleDate = addDays(erpDate, titleDays[(index + 2) % titleDays.length]);
    const approvalDate = addDays(titleDate, approvalDays[(index + 4) % approvalDays.length]);

    let entradaERP = erpDate <= TODAY ? erpDate : null;
    let tituloAP = titleDate <= TODAY ? titleDate : null;
    let autorizacao = approvalDate <= TODAY ? approvalDate : null;

    // Cenários sem data simulam gargalos reais: nota recebida fora do ERP, título não gerado ou aprovação parada.
    if ([2, 11, 20, 29, 38, 47, 56, 65].includes(index)) {
      entradaERP = null;
      tituloAP = null;
      autorizacao = null;
    } else if ([6, 15, 24, 33, 42, 51, 60, 69].includes(index)) {
      tituloAP = null;
      autorizacao = null;
    } else if ([4, 9, 18, 27, 36, 45, 54, 63].includes(index)) {
      autorizacao = null;
    }

    if (!entradaERP) {
      tituloAP = null;
      autorizacao = null;
    }

    if (!tituloAP) {
      autorizacao = null;
    }

    const etapaAtual = resolveStage({ entradaERP, tituloAP, autorizacao });

    return {
      id: `NF-${String(2600 + i).padStart(5, "0")}`,
      empresa: company,
      centroCusto: costCenters[(index + 1) % costCenters.length],
      setor: sector,
      fornecedor: supplier,
      contrato: contract,
      tipoNota: type,
      emissao: toInputDate(issueDate),
      entradaERP: entradaERP ? toInputDate(entradaERP) : "",
      tituloAP: tituloAP ? toInputDate(tituloAP) : "",
      autorizacao: autorizacao ? toInputDate(autorizacao) : "",
      vencimento: toInputDate(dueDate),
      valor: value,
      responsavel: owners[(index * 5 + 1) % owners.length],
      aprovador: approvers[(index * 3) % approvers.length],
      etapaAtual,
    };
  });
}

function resolveStage(invoice) {
  if (!invoice.entradaERP) return STAGES.unposted;
  if (!invoice.tituloAP) return STAGES.pendingTitle;
  if (!invoice.autorizacao) return STAGES.pendingApproval;
  return STAGES.authorized;
}

function buildWeekBuckets(startDate, days) {
  const buckets = [];
  let current = startOfDay(startDate);
  const end = addDays(startDate, days);

  while (current <= end) {
    const bucketStart = current;
    const bucketEnd = addDays(bucketStart, 6);
    buckets.push({
      start: bucketStart,
      end: bucketEnd,
      label: `${String(bucketStart.getDate()).padStart(2, "0")}/${String(bucketStart.getMonth() + 1).padStart(2, "0")}`,
      previsto: 0,
      pendente: 0,
    });
    current = addDays(current, 7);
  }

  return buckets;
}

function exportFilteredCsv(data) {
  const headers = [
    "NF",
    "Empresa",
    "Centro de custo",
    "Setor",
    "Fornecedor",
    "Contrato",
    "Tipo",
    "Emissão",
    "Entrada ERP",
    "Título AP",
    "Autorização",
    "Vencimento",
    "Valor",
    "Responsável",
    "Aprovador",
    "Etapa atual",
    "Risco",
  ];

  const rows = data.map((item) => [
    item.id,
    item.empresa,
    item.centroCusto,
    item.setor,
    item.fornecedor,
    item.contrato,
    item.tipoNota,
    item.emissao,
    item.entradaERP,
    item.tituloAP,
    item.autorizacao,
    item.vencimento,
    item.valor.toFixed(2),
    item.responsavel,
    item.aprovador,
    item.etapaAtual,
    getRisk(item).level,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";"))
    .join("\n");

  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `dashboard-controladoria-ap-${toInputDate(TODAY)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function countUpcoming(data, days) {
  return data.filter((item) => isBetween(parseDate(item.vencimento), TODAY, addDays(TODAY, days))).length;
}

function stageColor(stage) {
  if (stage === STAGES.unposted) return PALETTE.red;
  if (stage === STAGES.pendingTitle) return PALETTE.amber;
  if (stage === STAGES.pendingApproval) return PALETTE.blue;
  return PALETTE.green;
}

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function parseDate(value) {
  if (value instanceof Date) return new Date(value);
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

function toInputDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "-";
  return parseDate(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatCurrency(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

function compactCurrency(value) {
  if (value >= 1000000) return `R$ ${formatNumber(value / 1000000, 1)} mi`;
  if (value >= 1000) return `R$ ${formatNumber(value / 1000, 0)} mil`;
  return formatCurrency(value);
}

function formatNumber(value, decimals = 0) {
  return Number(value || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function daysBetween(start, end) {
  const startDay = startOfDay(start);
  const endDay = startOfDay(end);
  return Math.round((endDay - startDay) / 86400000);
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(date) {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function isBetween(date, start, end) {
  return date >= startOfDay(start) && date <= endOfDay(end);
}

function unique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function sum(items, selector) {
  return items.reduce((total, item) => total + selector(item), 0);
}

function avg(values) {
  const numeric = values.filter(isNumber);
  if (!numeric.length) return 0;
  return sum(numeric, (item) => item) / numeric.length;
}

function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function groupBy(items, selector) {
  return items.reduce((groups, item) => {
    const key = selector(item);
    groups[key] ||= [];
    groups[key].push(item);
    return groups;
  }, {});
}

function niceMax(value) {
  if (value <= 10) return 10;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  return Math.ceil(value / power) * power;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function debounce(callback, wait) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => callback(...args), wait);
  };
}
