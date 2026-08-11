/**
 * formatters.js — funções puras de formatação de números, datas e energia.
 */

export function formatKwh(value) {
  const n = Number(value) || 0;
  return `${n.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kWh`;
}

export function formatPercent(value) {
  const n = Number(value) || 0;
  return `${n.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

export function formatDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${formatDate(d)} ${d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}`;
}

export function formatTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

/** Gera um código legível para um novo Posto de Transformação. */
export function generatePtCode(sequence) {
  return `PT-${String(sequence).padStart(4, "0")}`;
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export const STATUS_LABELS = {
  normal: "Normal",
  atencao: "Atenção",
  irregularidade: "Irregularidade",
  critica: "Crítica",
};

export const STATUS_COLORS = {
  normal: "var(--accent-green)",
  atencao: "var(--accent-amber)",
  irregularidade: "var(--accent-orange)",
  critica: "var(--accent-red)",
};
