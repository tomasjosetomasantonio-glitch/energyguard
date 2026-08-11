/**
 * ptService.js — CRUD de Postos de Transformação (PT).
 */
import { listAll, getOne, addOne, updateOne, removeOne, subscribe } from "./storageAdapter.js";
import { registarHistorico } from "./historyService.js";
import { generatePtCode } from "../utils/formatters.js";

const COL = "pts";

export async function listarPts() {
  return listAll(COL, { orderByField: "codigo", order: "asc" });
}

export function subscreverPts(callback) {
  return subscribe(COL, callback, { orderByField: "codigo", order: "asc" });
}

export async function obterPt(id) {
  return getOne(COL, id);
}

export async function criarPt(pt, autor) {
  const existentes = await listarPts();
  const codigo = pt.codigo || generatePtCode(existentes.length + 1);
  const registo = await addOne(COL, {
    codigo,
    nome: pt.nome,
    localizacao: pt.localizacao,
    capacidade: Number(pt.capacidade),
    estado: pt.estado || "ativo",
    dataInstalacao: pt.dataInstalacao,
    observacoes: pt.observacoes || "",
    criadoEm: new Date().toISOString(),
  });
  await registarHistorico("Novo PT criado", `PT ${registo.codigo} — ${registo.nome}`, autor);
  return registo;
}

export async function atualizarPt(id, dados, autor) {
  const registo = await updateOne(COL, id, dados);
  await registarHistorico("PT atualizado", `PT ${registo?.codigo ?? id}`, autor);
  return registo;
}

export async function eliminarPt(id, autor) {
  const pt = await getOne(COL, id);
  await removeOne(COL, id);
  await registarHistorico("PT eliminado", `PT ${pt?.codigo ?? id} — ${pt?.nome ?? ""}`, autor);
}
