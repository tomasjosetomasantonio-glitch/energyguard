import { requireSession } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { badgeNivel } from "../components/badges.js";
import { listarPts } from "../services/ptService.js";
import { submeterLeitura, gerarLeituraSimulada, listarLeituras } from "../services/dataService.js";
import { analisarLeitura } from "../services/analysisEngine.js";
import { obterConfiguracao } from "../services/configService.js";
import { formatKwh, formatPercent, formatTime } from "../utils/formatters.js";

let sessaoAtual;
let pts = [];
let thresholds;

const campos = {
  distribuida: () => document.getElementById("eg-sim-distribuida"),
  contabilizada: () => document.getElementById("eg-sim-contabilizada"),
  perdasTecnicas: () => document.getElementById("eg-sim-perdas-tecnicas"),
  perdasNaoTecnicas: () => document.getElementById("eg-sim-perdas-nao-tecnicas"),
};

requireSession(async (session) => {
  sessaoAtual = session;
  montarLayout(session, "simulacao.html");
  definirTituloPagina("Simulação");

  const config = await obterConfiguracao();
  thresholds = config.thresholds;

  pts = await listarPts();
  const select = document.getElementById("eg-sim-pt");
  select.innerHTML = pts.length
    ? pts.map((pt) => `<option value="${pt.id}">${pt.codigo} — ${pt.nome}</option>`).join("")
    : `<option value="">Nenhum PT registado — crie um em "Gestão de PT"</option>`;

  select.addEventListener("change", carregarHistoricoPt);
  ["distribuida", "contabilizada", "perdasTecnicas", "perdasNaoTecnicas"].forEach((k) =>
    campos[k]().addEventListener("input", atualizarPreview)
  );
  ["eg-ev-falha-contador", "eg-ev-avaria-rede", "eg-ev-sobrecarga", "eg-ev-interrupcao"].forEach((id) =>
    document.getElementById(id).addEventListener("change", atualizarPreview)
  );

  document.getElementById("eg-sim-submeter").addEventListener("click", submeter);
  document.getElementById("eg-sim-gerar").addEventListener("click", () => gerarAutomatico(false));
  document.getElementById("eg-sim-gerar-irregular").addEventListener("click", () => gerarAutomatico(true));

  atualizarPreview();
  await carregarHistoricoPt();
});

function lerEventos() {
  return {
    falhaContador: document.getElementById("eg-ev-falha-contador").checked,
    avariaRede: document.getElementById("eg-ev-avaria-rede").checked,
    sobrecarga: document.getElementById("eg-ev-sobrecarga").checked,
    interrupcao: document.getElementById("eg-ev-interrupcao").checked,
  };
}

function lerLeitura() {
  return {
    energiaDistribuida: Number(campos.distribuida().value) || 0,
    energiaContabilizada: Number(campos.contabilizada().value) || 0,
    perdasTecnicas: Number(campos.perdasTecnicas().value) || 0,
    perdasNaoTecnicas: Number(campos.perdasNaoTecnicas().value) || 0,
    eventos: lerEventos(),
  };
}

function atualizarPreview() {
  const leitura = lerLeitura();
  const resultado = analisarLeitura(leitura, thresholds);

  document.getElementById("eg-res-diferenca").textContent = formatKwh(resultado.diferenca);
  document.getElementById("eg-res-percentagem").textContent = formatPercent(resultado.percentagemPerda);
  document.getElementById("eg-res-situacao").innerHTML = badgeNivel(resultado.situacao);

  const caixa = document.getElementById("eg-res-recomendacao");
  caixa.textContent = resultado.recomendacao;
  caixa.style.borderColor = resultado.situacao === "normal" ? "var(--border-soft)" : "var(--accent-amber)";
}

async function submeter() {
  const ptId = document.getElementById("eg-sim-pt").value;
  if (!ptId) return alert("Selecione ou crie primeiro um Posto de Transformação.");
  const pt = pts.find((p) => p.id === ptId);

  const btn = document.getElementById("eg-sim-submeter");
  btn.disabled = true;
  await submeterLeitura(pt, lerLeitura(), sessaoAtual);
  btn.disabled = false;

  await carregarHistoricoPt();
}

function gerarAutomatico(forcarIrregularidade) {
  const ptId = document.getElementById("eg-sim-pt").value;
  const pt = pts.find((p) => p.id === ptId);
  if (!pt) return alert("Selecione ou crie primeiro um Posto de Transformação.");

  const leitura = gerarLeituraSimulada(pt, { forcarIrregularidade });
  campos.distribuida().value = leitura.energiaDistribuida;
  campos.contabilizada().value = leitura.energiaContabilizada;
  campos.perdasTecnicas().value = leitura.perdasTecnicas;
  campos.perdasNaoTecnicas().value = leitura.perdasNaoTecnicas;
  atualizarPreview();
}

async function carregarHistoricoPt() {
  const ptId = document.getElementById("eg-sim-pt").value;
  const tbody = document.querySelector("#eg-sim-historico tbody");
  if (!ptId) {
    tbody.innerHTML = `<tr><td colspan="5" class="eg-empty-state"><i class="bi bi-cpu"></i>Sem PT selecionado.</td></tr>`;
    return;
  }
  const leituras = await listarLeituras(ptId, 15);
  tbody.innerHTML = leituras.length
    ? leituras
        .map(
          (l) => `<tr>
            <td class="mono">${formatTime(l.timestamp)}</td>
            <td class="mono">${formatKwh(l.energiaDistribuida)}</td>
            <td class="mono">${formatKwh(l.energiaContabilizada)}</td>
            <td class="mono">${formatPercent(l.percentagemPerda)}</td>
            <td>${badgeNivel(l.situacao)}</td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="5" class="eg-empty-state"><i class="bi bi-cpu"></i>Ainda sem leituras.</td></tr>`;
}
