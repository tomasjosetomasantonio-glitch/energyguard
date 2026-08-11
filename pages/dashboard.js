import { requireSession } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { cartaoIndicador, badgeNivel } from "../components/badges.js";
import { listarPts } from "../services/ptService.js";
import { listarLeituras, ultimaLeitura } from "../services/dataService.js";
import { listarAlertas } from "../services/alertService.js";
import { listarHistorico } from "../services/historyService.js";
import { agruparPorPeriodo, construirConfigLinha, construirConfigDonut } from "../utils/chartHelpers.js";
import { formatKwh, formatPercent, formatDateTime } from "../utils/formatters.js";

let chartPrincipal, chartDonut;
let periodoAtual = "diario";

requireSession(async (session) => {
  montarLayout(session, "dashboard.html");
  definirTituloPagina("Dashboard");
  await carregarTudo();

  document.getElementById("eg-periodo-group").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-periodo]");
    if (!btn) return;
    document.querySelectorAll("#eg-periodo-group button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    periodoAtual = btn.dataset.periodo;
    carregarTudo();
  });

  window.addEventListener("eg:theme-changed", carregarTudo);
});

async function carregarTudo() {
  const [pts, leituras, alertas, historico] = await Promise.all([
    listarPts(),
    listarLeituras(),
    listarAlertas(),
    listarHistorico(8),
  ]);

  renderKpis(pts, leituras, alertas);
  renderGraficoPrincipal(leituras);
  renderDonut(leituras);
  await renderTabelaPts(pts);
  renderAtividades(historico);

  document.getElementById("eg-last-update").textContent = formatDateTime(new Date());
}

function renderKpis(pts, leituras, alertas) {
  const totais = leituras.reduce(
    (acc, l) => {
      acc.distribuida += Number(l.energiaDistribuida) || 0;
      acc.contabilizada += Number(l.energiaContabilizada) || 0;
      return acc;
    },
    { distribuida: 0, contabilizada: 0 }
  );
  const diferenca = totais.distribuida - totais.contabilizada;
  const perda = totais.distribuida > 0 ? (diferenca / totais.distribuida) * 100 : 0;
  const pendentes = alertas.filter((a) => a.estado !== "resolvido").length;

  document.getElementById("eg-kpi-grid").innerHTML = [
    cartaoIndicador({ icone: "bi-diagram-3", valor: pts.length, rotulo: "PT registados" }),
    cartaoIndicador({ icone: "bi-lightning-charge", valor: formatKwh(totais.distribuida), rotulo: "Energia distribuída", corClasse: "eg-icon-green" }),
    cartaoIndicador({ icone: "bi-speedometer", valor: formatKwh(totais.contabilizada), rotulo: "Energia contabilizada" }),
    cartaoIndicador({ icone: "bi-graph-down-arrow", valor: formatPercent(perda), rotulo: "Percentagem de perdas", corClasse: perda > 12 ? "eg-icon-red" : "eg-icon-amber" }),
    cartaoIndicador({ icone: "bi-bell", valor: pendentes, rotulo: "Alertas ativos", corClasse: "eg-icon-red" }),
    cartaoIndicador({ icone: "bi-tools", valor: alertas.filter((a) => a.nivel === "critica" || a.nivel === "irregularidade").length, rotulo: "Inspeções recomendadas", corClasse: "eg-icon-amber" }),
    cartaoIndicador({ icone: "bi-check-circle", valor: pts.filter((p) => p.estado === "ativo").length, rotulo: "PT em estado normal", corClasse: "eg-icon-green" }),
    cartaoIndicador({ icone: "bi-cpu", valor: leituras.length, rotulo: "Leituras registadas" }),
  ].join("");
}

function renderGraficoPrincipal(leituras) {
  const grupos = agruparPorPeriodo(leituras, periodoAtual);
  const config = construirConfigLinha(grupos);
  const ctx = document.getElementById("eg-chart-principal");
  if (chartPrincipal) chartPrincipal.destroy();
  chartPrincipal = new Chart(ctx, config);
}

function renderDonut(leituras) {
  const contagens = { normal: 0, atencao: 0, irregularidade: 0, critica: 0 };
  leituras.forEach((l) => {
    if (contagens[l.situacao] !== undefined) contagens[l.situacao]++;
  });
  const config = construirConfigDonut(contagens.normal, contagens.atencao, contagens.irregularidade, contagens.critica);
  const ctx = document.getElementById("eg-chart-donut");
  if (chartDonut) chartDonut.destroy();
  chartDonut = new Chart(ctx, config);

  const total = leituras.length || 1;
  const percNormal = ((contagens.normal / total) * 100).toFixed(0);
  document.getElementById("eg-estado-sistema").innerHTML =
    percNormal >= 80
      ? `<i class="bi bi-shield-check text-success"></i> Sistema estável — ${percNormal}% das leituras normais`
      : `<i class="bi bi-shield-exclamation text-warning"></i> Atenção — apenas ${percNormal}% das leituras normais`;
}

async function renderTabelaPts(pts) {
  const tbody = document.querySelector("#eg-tabela-pts tbody");
  if (pts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="eg-empty-state"><i class="bi bi-diagram-3"></i>Nenhum PT registado ainda.</td></tr>`;
    return;
  }

  const linhas = await Promise.all(
    pts.map(async (pt) => {
      const leitura = await ultimaLeitura(pt.id);
      return `
        <tr>
          <td class="mono">${pt.codigo}<div class="text-secondary" style="font-size:.72rem;">${pt.nome}</div></td>
          <td>${pt.localizacao}</td>
          <td class="mono">${leitura ? formatDateTime(leitura.timestamp) : "—"}</td>
          <td class="mono">${leitura ? formatPercent(leitura.percentagemPerda) : "—"}</td>
          <td>${leitura ? badgeNivel(leitura.situacao) : badgeNivel("normal")}</td>
        </tr>`;
    })
  );
  tbody.innerHTML = linhas.join("");
}

function renderAtividades(historico) {
  const el = document.getElementById("eg-atividades-lista");
  if (historico.length === 0) {
    el.innerHTML = `<div class="eg-empty-state"><i class="bi bi-clock-history"></i>Sem atividades registadas.</div>`;
    return;
  }
  el.innerHTML = historico
    .map(
      (h) => `
      <div class="d-flex justify-content-between align-items-start py-2" style="border-bottom:1px solid var(--border-soft);">
        <div>
          <div class="fw-semibold" style="font-size:.86rem;">${h.tipo}</div>
          <div class="text-secondary" style="font-size:.78rem;">${h.descricao}</div>
        </div>
        <div class="text-faint mono" style="font-size:.72rem; white-space:nowrap;">${formatDateTime(h.timestamp)}</div>
      </div>`
    )
    .join("");
}
