import { login, watchSession } from "../firebase/auth.js";
import { registarHistorico } from "../services/historyService.js";

// Se já existir sessão ativa, avança diretamente para o dashboard.
watchSession((session) => {
  if (session) window.location.href = "dashboard.html";
});

// Pequeno detalhe visual: uma "perda média simulada" no painel lateral.
document.getElementById("eg-visual-loss").textContent = `${(4 + Math.random() * 5).toFixed(1)}%`;

const form = document.getElementById("eg-login-form");
const errorBox = document.getElementById("eg-login-error");
const errorText = document.getElementById("eg-login-error-text");
const btn = document.getElementById("eg-login-btn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.style.display = "none";
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> A validar...`;

  const data = new FormData(form);
  try {
    const session = await login(data.get("email").trim(), data.get("password"));
    await registarHistorico("Login", `Sessão iniciada por ${session.nome || session.email}`, session);
    window.location.href = "dashboard.html";
  } catch (err) {
    errorText.textContent = err.message || "Não foi possível iniciar sessão.";
    errorBox.style.display = "block";
    btn.disabled = false;
    btn.innerHTML = `<i class="bi bi-box-arrow-in-right"></i> Entrar`;
  }
});
