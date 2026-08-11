import { requireSession } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { badgeNivel, badgeEstadoAlerta } from "../components/badges.js";
import { listarAlertas, atualizarEstadoAlerta, ESTADOS_ALERTA } from "../services/alertService.js";
import { formatDateTime } from "../utils/formatters.js";

let sessaoAtual;
let alertasCache = [];
let filtroAtual = "todos";

requireSession(async (session) => {
  sessaoAtual = session;
  montarLayout(session, "alertas.html");
  definirTituloPagina("Alertas");

  await recarregar();

  document.getElementById("eg-alerta-filtro").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-estado]");
    if (!btn) return;
    document.querySelectorAll("#eg-alerta-filtro button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    filtroAtual = btn.dataset.estado;
    render();
  });
});

async function recarregar() {
  alertasCache = await listarAlertas();
  render();
}

function render() {
  const lista = filtroAtual === "todos" ? alertasCache : alertasCache.filter((a) => a.estado === filtroAtual);
  const tbody = document.querySelector("#eg-tabela-alertas tbody");

  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="eg-empty-state"><i class="bi bi-bell-slash"></i>Nenhum alerta encontrado para este filtro.</td></tr>`;
    return;
  }

  tbody.innerHTML = lista
    .map(
      (a) => `
      <tr>
        <td class="mono">${a.data} ${a.hora}</td>
        <td class="mono">${a.ptCodigo}</td>
        <td>${a.descricao}</td>
        <td>${badgeNivel(a.nivel)}</td>
        <td>${badgeEstadoAlerta(a.estado)}</td>
        <td class="text-end"><button class="btn btn-sm btn-outline-light-soft" data-abrir="${a.id}"><i class="bi bi-arrow-up-right"></i></button></td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-abrir]").forEach((btn) => btn.addEventListener("click", () => abrirAlerta(btn.dataset.abrir)));
}

function abrirAlerta(id) {
  const alerta = alertasCache.find((a) => a.id === id);
  document.getElementById("eg-alerta-modal-body").innerHTML = `
    <p class="mb-2">${badgeNivel(alerta.nivel)} ${badgeEstadoAlerta(alerta.estado)}</p>
    <div class="mb-2"><span class="text-secondary small">PT:</span> <span class="mono">${alerta.ptCodigo}</span> — ${alerta.ptNome || ""}</div>
    <div class="mb-2"><span class="text-secondary small">Data:</span> ${alerta.data} ${alerta.hora}</div>
    <div class="mb-2"><span class="text-secondary small">Descrição:</span> ${alerta.descricao}</div>
    <div class="alert py-2" style="background:var(--bg-panel-alt); border:1px solid var(--border-soft); color:var(--text-secondary);">
      <i class="bi bi-lightbulb"></i> ${alerta.recomendacao}
    </div>`;

  document.getElementById("eg-alerta-modal-footer").innerHTML = ESTADOS_ALERTA.map(
    (estado) => `<button class="btn btn-sm ${estado === alerta.estado ? "btn-eg-primary" : "btn-outline-light-soft"}" data-estado-btn="${estado}">${
      { pendente: "Pendente", em_analise: "Em análise", resolvido: "Resolvido" }[estado]
    }</button>`
  ).join("");

  document.querySelectorAll("[data-estado-btn]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      await atualizarEstadoAlerta(alerta.id, btn.dataset.estadoBtn, sessaoAtual);
      bootstrap.Modal.getInstance(document.getElementById("eg-alerta-modal")).hide();
      await recarregar();
    })
  );

  new bootstrap.Modal(document.getElementById("eg-alerta-modal")).show();
}
