import { requireSession, requireRole, ROLES, registerUser } from "../firebase/auth.js";
import { montarLayout, definirTituloPagina } from "../components/layout.js";
import { obterConfiguracao, guardarConfiguracao } from "../services/configService.js";

let sessaoAtual;

requireSession(async (session) => {
  montarLayout(session, "configuracoes.html");
  definirTituloPagina("Configurações");
  if (!requireRole(session, [ROLES.ADMIN])) return;
  sessaoAtual = session;

  const config = await obterConfiguracao();
  const form = document.getElementById("eg-config-form");
  form.elements.nomeSistema.value = config.nomeSistema;
  form.elements.empresa.value = config.empresa;
  form.elements.logotipoUrl.value = config.logotipoUrl || "";
  form.elements.idioma.value = config.idioma;
  form.elements.tema.value = config.tema;
  form.elements.thresholdAtencao.value = config.thresholds.atencao;
  form.elements.thresholdIrregularidade.value = config.thresholds.irregularidade;
  form.elements.thresholdCritica.value = config.thresholds.critica;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    await guardarConfiguracao(
      {
        nomeSistema: data.get("nomeSistema"),
        empresa: data.get("empresa"),
        logotipoUrl: data.get("logotipoUrl"),
        idioma: data.get("idioma"),
        tema: data.get("tema"),
        thresholds: {
          atencao: Number(data.get("thresholdAtencao")),
          irregularidade: Number(data.get("thresholdIrregularidade")),
          critica: Number(data.get("thresholdCritica")),
        },
      },
      sessaoAtual
    );
    const badge = document.getElementById("eg-config-saved");
    badge.style.display = "inline";
    setTimeout(() => (badge.style.display = "none"), 2500);
  });

  const userForm = document.getElementById("eg-user-form");
  userForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(userForm);
    const msg = document.getElementById("eg-user-msg");
    try {
      await registerUser(data.get("email").trim(), data.get("password"), data.get("role"), data.get("nome").trim());
      msg.innerHTML = `<span class="text-success small"><i class="bi bi-check-circle"></i> Utilizador criado com sucesso.</span>`;
      userForm.reset();
    } catch (err) {
      msg.innerHTML = `<span class="text-danger small">${err.message}</span>`;
    }
  });
});
