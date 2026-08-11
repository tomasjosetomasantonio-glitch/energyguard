/**
 * alertService.js — criação e gestão do ciclo de vida dos alertas gerados
 * pelo motor de análise (services/analysisEngine.js).
 */
import { listAll, updateOne, addOne, subscribe } from "./storageAdapter.js";
import { registarHistorico } from "./historyService.js";
import { formatDate, formatTime } from "../utils/formatters.js";

const COL = "alertas";

export const ESTADOS_ALERTA = ["pendente", "em_analise", "resolvido"];

/**
 * Cria um alerta a partir do resultado do motor de análise, apenas quando
 * a situação não é "normal". Evita duplicar um alerta pendente para o
 * mesmo PT no mesmo dia.
 */
export async function criarAlertaSeNecessario(pt, resultadoAnalise, autor) {
  if (resultadoAnalise.situacao === "normal") return null;

  const existentes = await listAll(COL);
  const hoje = formatDate(new Date());
  const duplicado = existentes.find(
    (a) => a.ptId === pt.id && a.data === hoje && a.estado !== "resolvido"
  );
  if (duplicado) return duplicado;

  const agora = new Date();
  const alerta = await addOne(COL, {
    ptId: pt.id,
    ptCodigo: pt.codigo,
    ptNome: pt.nome,
    data: formatDate(agora),
    hora: formatTime(agora),
    descricao: `Diferença de ${resultadoAnalise.percentagemPerda.toFixed(1)}% entre energia distribuída e contabilizada no ${pt.codigo}.`,
    nivel: resultadoAnalise.situacao,
    estado: "pendente",
    recomendacao: resultadoAnalise.recomendacao,
    criadoEm: agora.toISOString(),
  });

  await registarHistorico("Alerta emitido", `${alerta.nivel.toUpperCase()} em ${pt.codigo}`, autor);
  return alerta;
}

export async function listarAlertas() {
  return listAll(COL, { orderByField: "criadoEm", order: "desc" });
}

export function subscreverAlertas(callback) {
  return subscribe(COL, callback, { orderByField: "criadoEm", order: "desc" });
}

export async function atualizarEstadoAlerta(id, novoEstado, autor) {
  const alerta = await updateOne(COL, id, { estado: novoEstado });
  await registarHistorico("Alerta atualizado", `Alerta ${id} -> ${novoEstado}`, autor);
  return alerta;
}
