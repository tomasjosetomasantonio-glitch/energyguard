/**
 * validators.js — validação de formulários usada em todas as páginas.
 */

export function isRequired(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

export function isPositiveNumber(value) {
  const n = Number(value);
  return !Number.isNaN(n) && n >= 0;
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

/**
 * Valida os campos de um formulário de Posto de Transformação.
 * @returns {{valid: boolean, errors: Object<string,string>}}
 */
export function validatePt(pt) {
  const errors = {};
  if (!isRequired(pt.nome)) errors.nome = "O nome do PT é obrigatório.";
  if (!isRequired(pt.localizacao)) errors.localizacao = "A localização é obrigatória.";
  if (!isPositiveNumber(pt.capacidade)) errors.capacidade = "Indique uma capacidade válida (kVA).";
  if (!isRequired(pt.estado)) errors.estado = "Selecione o estado do PT.";
  if (!isRequired(pt.dataInstalacao)) errors.dataInstalacao = "Indique a data de instalação.";
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Aplica mensagens de erro de validação a um formulário Bootstrap. */
export function applyFormErrors(formEl, errors) {
  formEl.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
  Object.entries(errors).forEach(([field, message]) => {
    const input = formEl.querySelector(`[name="${field}"]`);
    if (!input) return;
    input.classList.add("is-invalid");
    const feedback = input.parentElement.querySelector(".invalid-feedback");
    if (feedback) feedback.textContent = message;
  });
}
