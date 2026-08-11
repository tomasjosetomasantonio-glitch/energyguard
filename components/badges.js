/**
 * badges.js — geradores de pequenos elementos de UI reutilizados em
 * várias páginas (badges de nível/estado, ponto de estado do PT).
 */
import { STATUS_LABELS } from "../utils/formatters.js";

const NIVEL_CLASSE = {
  normal: "eg-badge-normal",
  atencao: "eg-badge-atencao",
  irregularidade: "eg-badge-irregularidade",
  critica: "eg-badge-critica",
};

export function badgeNivel(nivel) {
  const classe = NIVEL_CLASSE[nivel] || NIVEL_CLASSE.normal;
  return `<span class="eg-badge ${classe}">${STATUS_LABELS[nivel] || nivel}</span>`;
}

const ESTADO_ALERTA_LABEL = { pendente: "Pendente", em_analise: "Em análise", resolvido: "Resolvido" };
const ESTADO_ALERTA_CLASSE = {
  pendente: "eg-badge-irregularidade",
  em_analise: "eg-badge-atencao",
  resolvido: "eg-badge-normal",
};

export function badgeEstadoAlerta(estado) {
  return `<span class="eg-badge ${ESTADO_ALERTA_CLASSE[estado] || ""}">${ESTADO_ALERTA_LABEL[estado] || estado}</span>`;
}

const PT_ESTADO_LABEL = { ativo: "Ativo", manutencao: "Em manutenção", inativo: "Inativo" };
const PT_ESTADO_CLASSE = { ativo: "eg-badge-normal", manutencao: "eg-badge-atencao", inativo: "eg-badge-critica" };

export function badgeEstadoPt(estado) {
  return `<span class="eg-badge ${PT_ESTADO_CLASSE[estado] || ""}">${PT_ESTADO_LABEL[estado] || estado}</span>`;
}

/** Pequeno cartão de indicador para o dashboard. */
export function cartaoIndicador({ icone, valor, rotulo, corClasse = "" }) {
  return `
    <div class="eg-kpi-card">
      <div class="eg-kpi-icon ${corClasse}"><i class="bi ${icone}"></i></div>
      <div>
        <div class="eg-kpi-value">${valor}</div>
        <div class="eg-kpi-label">${rotulo}</div>
      </div>
    </div>`;
}
