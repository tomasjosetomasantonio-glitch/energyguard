import { requireSession } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { listarHistorico } from "../services/historyService.js";
import { formatDateTime } from "../utils/formatters.js";

let cache = [];

requireSession(async (session) => {
  montarLayout(session, "historico.html");
  definirTituloPagina("Histórico");

  cache = await listarHistorico(300);
  render(cache);

  document.getElementById("eg-hist-search").addEventListener("input", (e) => {
    const termo = e.target.value.trim().toLowerCase();
    render(
      cache.filter(
        (h) => h.tipo.toLowerCase().includes(termo) || h.descricao.toLowerCase().includes(termo) || (h.utilizador || "").toLowerCase().includes(termo)
      )
    );
  });
});

function render(lista) {
  const tbody = document.querySelector("#eg-tabela-historico tbody");
  tbody.innerHTML = lista.length
    ? lista
        .map(
          (h) => `<tr>
            <td class="mono">${formatDateTime(h.timestamp)}</td>
            <td>${h.tipo}</td>
            <td>${h.descricao}</td>
            <td>${h.utilizador}</td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="eg-empty-state"><i class="bi bi-clock-history"></i>Sem registos.</td></tr>`;
}
