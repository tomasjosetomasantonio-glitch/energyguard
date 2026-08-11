/**
 * historyService.js — regista todas as operações relevantes do sistema
 * (criação/edição de PT, alterações de energia, alertas emitidos,
 * alterações de configuração, login/logout) numa coleção imutável.
 */
import { listAll, addOne, subscribe } from "./storageAdapter.js";

const COL = "historico";

export async function registarHistorico(tipo, descricao, autor) {
  return addOne(COL, {
    tipo,
    descricao,
    utilizador: autor?.nome || autor?.email || "Sistema",
    timestamp: new Date().toISOString(),
  });
}

export async function listarHistorico(max = 200) {
  return listAll(COL, { orderByField: "timestamp", order: "desc", max });
}

export function subscreverHistorico(callback, max = 50) {
  return subscribe(COL, callback, { orderByField: "timestamp", order: "desc", max });
}
