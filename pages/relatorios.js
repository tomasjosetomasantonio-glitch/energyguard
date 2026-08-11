import { requireSession, requireRole, ROLES } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { badgeNivel } from "../components/badges.js";
import { listarPts } from "../services/ptService.js";
import { listarLeituras } from "../services/dataService.js";
import { agregarTotais } from "../services/analysisEngine.js";
import { obterConfiguracao } from "../services/configService.js";
import { filtrarPorIntervalo, exportarParaExcel, exportarParaPdf, imprimirRelatorio } from "../services/reportService.js";
import { cartaoIndicador } from "../components/badges.js";
import { formatDateTime, formatKwh, formatPercent } from "../utils/formatters.js";

let leiturasFiltradas = [];
let configSistema;

requireSession(async (session) => {
  montarLayout(session, "relatorios.html");
  definirTituloPagina("Relatórios");
  if (!requireRole(session, [ROLES.ADMIN, ROLES.SUPERVISOR])) return;

  configSistema = await obterConfiguracao();

  const pts = await listarPts();
  document.getElementById("eg-rel-pt").insertAdjacentHTML(
    "beforeend",
    pts.map((pt) => `<option value="${pt.id}">${pt.codigo} — ${pt.nome}</option>`).join("")
  );

  definirIntervaloPadrao();
  document.getElementById("eg-rel-tipo").addEventListener("change", definirIntervaloPadrao);
  document.getElementById("eg-rel-gerar").addEventListener("click", gerar);
  document.getElementById("eg-rel-pdf").addEventListener("click", () =>
    exportarParaPdf(leiturasFiltradas, { nomeSistema: configSistema.nomeSistema, titulo: document.getElementById("eg-rel-tipo").value })
  );
  document.getElementById("eg-rel-excel").addEventListener("click", () => exportarParaExcel(leiturasFiltradas));
  document.getElementById("eg-rel-imprimir").addEventListener("click", imprimirRelatorio);

  await gerar();
});

function definirIntervaloPadrao() {
  const tipo = document.getElementById("eg-rel-tipo").value;
  const fim = new Date();
  const inicio = new Date();
  if (tipo === "diario") inicio.setDate(fim.getDate());
  else if (tipo === "semanal") inicio.setDate(fim.getDate() - 7);
  else if (tipo === "mensal") inicio.setMonth(fim.getMonth() - 1);
  else if (tipo === "anual") inicio.setFullYear(fim.getFullYear() - 1);

  if (tipo !== "personalizado") {
    document.getElementById("eg-rel-inicio").value = inicio.toISOString().slice(0, 10);
    document.getElementById("eg-rel-fim").value = fim.toISOString().slice(0, 10);
  }
}

async function gerar() {
  const inicio = document.getElementById("eg-rel-inicio").value;
  const fim = document.getElementById("eg-rel-fim").value + "T23:59:59";
  const ptId = document.getElementById("eg-rel-pt").value;

  const todas = await listarLeituras(ptId || null, 5000);
  leiturasFiltradas = filtrarPorIntervalo(todas, inicio, fim);

  renderKpis(leiturasFiltradas);
  renderTabela(leiturasFiltradas);
}

function renderKpis(leituras) {
  const totais = agregarTotais(leituras);
  document.getElementById("eg-rel-kpis").innerHTML = [
    cartaoIndicador({ icone: "bi-lightning-charge", valor: formatKwh(totais.energiaDistribuida), rotulo: "Total distribuído", corClasse: "eg-icon-green" }),
    cartaoIndicador({ icone: "bi-speedometer", valor: formatKwh(totais.energiaContabilizada), rotulo: "Total contabilizado" }),
    cartaoIndicador({ icone: "bi-graph-down-arrow", valor: formatKwh(totais.diferenca), rotulo: "Diferença total", corClasse: "eg-icon-amber" }),
    cartaoIndicador({ icone: "bi-percent", valor: formatPercent(totais.percentagemPerda), rotulo: "Perda média", corClasse: totais.percentagemPerda > 12 ? "eg-icon-red" : "eg-icon-amber" }),
  ].join("");
}

function renderTabela(leituras) {
  const tbody = document.querySelector("#eg-tabela-relatorio tbody");
  tbody.innerHTML = leituras.length
    ? leituras
        .map(
          (l) => `<tr>
            <td class="mono">${formatDateTime(l.timestamp)}</td>
            <td class="mono">${l.ptCodigo || l.ptId}</td>
            <td class="mono">${formatKwh(l.energiaDistribuida)}</td>
            <td class="mono">${formatKwh(l.energiaContabilizada)}</td>
            <td class="mono">${formatKwh(l.diferenca)}</td>
            <td class="mono">${formatPercent(l.percentagemPerda)}</td>
            <td>${badgeNivel(l.situacao)}</td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="7" class="eg-empty-state"><i class="bi bi-file-earmark-bar-graph"></i>Sem leituras no período selecionado.</td></tr>`;
}
