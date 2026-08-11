import { requireSession, requireRole, ROLES } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { badgeEstadoPt } from "../components/badges.js";
import { listarPts, criarPt, atualizarPt, eliminarPt, obterPt } from "../services/ptService.js";
import { ultimaLeitura, listarLeituras } from "../services/dataService.js";
import { validatePt, applyFormErrors } from "../utils/validators.js";
import { formatDate, formatDateTime, formatKwh, formatPercent } from "../utils/formatters.js";

let sessaoAtual;
let ptsCache = [];

requireSession(async (session) => {
  montarLayout(session, "pt.html");
  definirTituloPagina("Gestão de PT");
  if (!requireRole(session, [ROLES.ADMIN, ROLES.SUPERVISOR])) return;
  sessaoAtual = session;

  await recarregar();

  document.getElementById("eg-novo-pt-btn").addEventListener("click", () => abrirModalPt());
  document.getElementById("eg-pt-form").addEventListener("submit", guardarPt);
  document.getElementById("eg-pt-search").addEventListener("input", (e) => renderTabela(filtrar(e.target.value)));
});

async function recarregar() {
  ptsCache = await listarPts();
  renderTabela(ptsCache);
}

function filtrar(termo) {
  const t = termo.trim().toLowerCase();
  if (!t) return ptsCache;
  return ptsCache.filter(
    (pt) => pt.codigo.toLowerCase().includes(t) || pt.nome.toLowerCase().includes(t) || pt.localizacao.toLowerCase().includes(t)
  );
}

function renderTabela(pts) {
  document.getElementById("eg-pt-count").textContent = `${pts.length} PT${pts.length === 1 ? "" : "s"}`;
  const tbody = document.querySelector("#eg-tabela-pt tbody");

  if (pts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="eg-empty-state"><i class="bi bi-diagram-3"></i>Nenhum Posto de Transformação encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = pts
    .map(
      (pt) => `
      <tr>
        <td class="mono">${pt.codigo}</td>
        <td>${pt.nome}</td>
        <td>${pt.localizacao}</td>
        <td class="mono">${pt.capacidade} kVA</td>
        <td>${badgeEstadoPt(pt.estado)}</td>
        <td class="mono">${formatDate(pt.dataInstalacao)}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-light-soft" data-ver="${pt.id}" title="Ver detalhes"><i class="bi bi-eye"></i></button>
          <button class="btn btn-sm btn-outline-light-soft" data-editar="${pt.id}" title="Editar"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-eliminar="${pt.id}" title="Eliminar"><i class="bi bi-trash"></i></button>
        </td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-ver]").forEach((btn) => btn.addEventListener("click", () => verDetalhes(btn.dataset.ver)));
  tbody.querySelectorAll("[data-editar]").forEach((btn) => btn.addEventListener("click", () => abrirModalPt(btn.dataset.editar)));
  tbody.querySelectorAll("[data-eliminar]").forEach((btn) => btn.addEventListener("click", () => confirmarEliminar(btn.dataset.eliminar)));
}

function abrirModalPt(id = null) {
  const form = document.getElementById("eg-pt-form");
  form.reset();
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
  const pt = id ? ptsCache.find((p) => p.id === id) : null;

  document.getElementById("eg-pt-modal-title").textContent = pt ? `Editar ${pt.codigo}` : "Novo Posto de Transformação";
  form.elements.id.value = pt?.id || "";
  form.elements.nome.value = pt?.nome || "";
  form.elements.localizacao.value = pt?.localizacao || "";
  form.elements.capacidade.value = pt?.capacidade || "";
  form.elements.estado.value = pt?.estado || "ativo";
  form.elements.dataInstalacao.value = pt?.dataInstalacao || "";
  form.elements.observacoes.value = pt?.observacoes || "";

  new bootstrap.Modal(document.getElementById("eg-pt-modal")).show();
}

async function guardarPt(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const pt = {
    nome: data.get("nome").trim(),
    localizacao: data.get("localizacao").trim(),
    capacidade: data.get("capacidade"),
    estado: data.get("estado"),
    dataInstalacao: data.get("dataInstalacao"),
    observacoes: data.get("observacoes").trim(),
  };

  const { valid, errors } = validatePt(pt);
  if (!valid) return applyFormErrors(form, errors);

  const id = data.get("id");
  if (id) await atualizarPt(id, pt, sessaoAtual);
  else await criarPt(pt, sessaoAtual);

  bootstrap.Modal.getInstance(document.getElementById("eg-pt-modal")).hide();
  await recarregar();
}

async function confirmarEliminar(id) {
  const pt = ptsCache.find((p) => p.id === id);
  if (!confirm(`Eliminar o PT ${pt?.codigo}? Esta ação não pode ser desfeita.`)) return;
  await eliminarPt(id, sessaoAtual);
  await recarregar();
}

async function verDetalhes(id) {
  const pt = await obterPt(id);
  const leitura = await ultimaLeitura(id);
  const leituras = await listarLeituras(id, 10);

  document.getElementById("eg-pt-detalhes-body").innerHTML = `
    <div class="row g-3 mb-3">
      <div class="col-md-6"><div class="text-secondary small">Código</div><div class="mono fw-semibold">${pt.codigo}</div></div>
      <div class="col-md-6"><div class="text-secondary small">Nome</div><div class="fw-semibold">${pt.nome}</div></div>
      <div class="col-md-6"><div class="text-secondary small">Localização</div><div>${pt.localizacao}</div></div>
      <div class="col-md-6"><div class="text-secondary small">Capacidade</div><div>${pt.capacidade} kVA</div></div>
      <div class="col-md-6"><div class="text-secondary small">Estado</div><div>${badgeEstadoPt(pt.estado)}</div></div>
      <div class="col-md-6"><div class="text-secondary small">Instalação</div><div>${formatDate(pt.dataInstalacao)}</div></div>
      ${pt.observacoes ? `<div class="col-12"><div class="text-secondary small">Observações</div><div>${pt.observacoes}</div></div>` : ""}
    </div>
    ${
      leitura
        ? `<div class="eg-panel mb-3"><div class="eg-panel-title"><div><span class="eg-eyebrow">Última leitura</span>${formatDateTime(leitura.timestamp)}</div></div>
           <div class="row g-2 text-center">
             <div class="col-4"><div class="mono fw-semibold">${formatKwh(leitura.energiaDistribuida)}</div><div class="small text-secondary">Distribuída</div></div>
             <div class="col-4"><div class="mono fw-semibold">${formatKwh(leitura.energiaContabilizada)}</div><div class="small text-secondary">Contabilizada</div></div>
             <div class="col-4"><div class="mono fw-semibold">${formatPercent(leitura.percentagemPerda)}</div><div class="small text-secondary">Perda</div></div>
           </div></div>`
        : `<div class="eg-empty-state"><i class="bi bi-cpu"></i>Ainda sem leituras para este PT.</div>`
    }
    <div class="text-secondary small mb-2">Histórico recente de leituras</div>
    <div class="eg-table-wrap">
      <table class="eg-table"><thead><tr><th>Data</th><th>Distribuída</th><th>Contabilizada</th><th>Perda</th></tr></thead>
      <tbody>
        ${leituras
          .map(
            (l) => `<tr><td class="mono">${formatDateTime(l.timestamp)}</td><td class="mono">${formatKwh(l.energiaDistribuida)}</td><td class="mono">${formatKwh(l.energiaContabilizada)}</td><td class="mono">${formatPercent(l.percentagemPerda)}</td></tr>`
          )
          .join("") || `<tr><td colspan="4" class="text-center text-secondary">Sem registos</td></tr>`}
      </tbody></table>
    </div>`;

  new bootstrap.Modal(document.getElementById("eg-pt-detalhes-modal")).show();
}
