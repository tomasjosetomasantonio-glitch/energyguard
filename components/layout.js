/**
 * layout.js — injeta o menu lateral e o menu superior em qualquer página
 * que contenha os contentores <div id="eg-sidebar"> e <div id="eg-topbar">.
 * Também gere o tema claro/escuro e o estado ativo do menu.
 */
import { logout, ROLES } from "../firebase/auth.js";

const ITENS_MENU = [
  { href: "dashboard.html", icon: "bi-speedometer2", label: "Dashboard", roles: [ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.TECNICO] },
  { href: "pt.html", icon: "bi-diagram-3", label: "Gestão de PT", roles: [ROLES.ADMIN, ROLES.SUPERVISOR] },
  { href: "simulacao.html", icon: "bi-sliders", label: "Simulação", roles: [ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.TECNICO] },
  { href: "alertas.html", icon: "bi-bell", label: "Alertas", roles: [ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.TECNICO] },
  { href: "historico.html", icon: "bi-clock-history", label: "Histórico", roles: [ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.TECNICO] },
  { href: "relatorios.html", icon: "bi-file-earmark-bar-graph", label: "Relatórios", roles: [ROLES.ADMIN, ROLES.SUPERVISOR] },
  { href: "configuracoes.html", icon: "bi-gear", label: "Configurações", roles: [ROLES.ADMIN] },
];

const NOME_PAPEL = {
  [ROLES.ADMIN]: "Administrador",
  [ROLES.SUPERVISOR]: "Supervisor",
  [ROLES.TECNICO]: "Técnico",
};

export function montarLayout(session, paginaAtiva) {
  montarSidebar(session, paginaAtiva);
  montarTopbar(session);
  aplicarTemaGuardado();
}

function montarSidebar(session, paginaAtiva) {
  const el = document.getElementById("eg-sidebar");
  if (!el) return;

  const links = ITENS_MENU.filter((item) => item.roles.includes(session.role))
    .map(
      (item) => `
      <a href="${item.href}" class="eg-nav-link ${item.href === paginaAtiva ? "active" : ""}">
        <i class="bi ${item.icon}"></i>
        <span>${item.label}</span>
      </a>`
    )
    .join("");

  el.innerHTML = `
    <div class="eg-brand">
      <span class="eg-brand-mark"></span>
      <div>
        <div class="eg-brand-name">EnergyGuard</div>
        <div class="eg-brand-sub">Monitorização de PT</div>
      </div>
    </div>
    <nav class="eg-nav">${links}</nav>
    <div class="eg-sidebar-footer">
      <div class="eg-user-chip">
        <i class="bi bi-person-circle"></i>
        <div>
          <div class="eg-user-name">${session.nome || session.email}</div>
          <div class="eg-user-role">${NOME_PAPEL[session.role] || session.role}</div>
        </div>
      </div>
      <button class="btn btn-sm btn-outline-danger w-100 mt-2" id="eg-logout-btn">
        <i class="bi bi-box-arrow-right"></i> Sair
      </button>
    </div>`;

  document.getElementById("eg-logout-btn").addEventListener("click", async () => {
    await logout();
    window.location.href = "index.html";
  });
}

function montarTopbar(session) {
  const el = document.getElementById("eg-topbar");
  if (!el) return;

  el.innerHTML = `
    <button class="eg-icon-btn d-lg-none" id="eg-menu-toggle" aria-label="Abrir menu">
      <i class="bi bi-list"></i>
    </button>
    <div class="eg-topbar-title">
      <span class="eg-status-dot" id="eg-system-status" title="Estado do sistema"></span>
      <span id="eg-page-title"></span>
    </div>
    <div class="eg-topbar-actions">
      <button class="eg-icon-btn" id="eg-theme-toggle" aria-label="Alternar tema">
        <i class="bi bi-moon-stars" id="eg-theme-icon"></i>
      </button>
    </div>`;

  document.getElementById("eg-theme-toggle").addEventListener("click", alternarTema);
  document.getElementById("eg-menu-toggle")?.addEventListener("click", () => {
    document.body.classList.toggle("eg-sidebar-open");
  });
}

function aplicarTemaGuardado() {
  const tema = localStorage.getItem("eg_theme") || "dark";
  document.documentElement.setAttribute("data-theme", tema);
  atualizarIconeTema(tema);
}

function alternarTema() {
  const atual = document.documentElement.getAttribute("data-theme") || "dark";
  const novo = atual === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", novo);
  localStorage.setItem("eg_theme", novo);
  atualizarIconeTema(novo);
  window.dispatchEvent(new CustomEvent("eg:theme-changed", { detail: { tema: novo } }));
}

function atualizarIconeTema(tema) {
  const icon = document.getElementById("eg-theme-icon");
  if (icon) icon.className = tema === "dark" ? "bi bi-moon-stars" : "bi bi-sun";
}

export function definirTituloPagina(titulo) {
  const el = document.getElementById("eg-page-title");
  if (el) el.textContent = titulo;
}
