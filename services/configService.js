/**
 * configService.js — configurações globais do sistema (nome, logótipo,
 * empresa, idioma, tema por defeito e limites de alerta configuráveis).
 * Guardado como um único documento na coleção "configuracoes".
 */
import { getOne, setOne } from "./storageAdapter.js";
import { registarHistorico } from "./historyService.js";
import { DEFAULT_THRESHOLDS } from "./analysisEngine.js";

const COL = "configuracoes";
const DOC_ID = "geral";

export const CONFIG_DEFAULT = {
  nomeSistema: "EnergyGuard",
  empresa: "Thomaz Tech",
  logotipoUrl: "",
  idioma: "pt",
  tema: "dark",
  thresholds: { ...DEFAULT_THRESHOLDS },
};

export async function obterConfiguracao() {
  const config = await getOne(COL, DOC_ID);
  return config ? { ...CONFIG_DEFAULT, ...config } : CONFIG_DEFAULT;
}

export async function guardarConfiguracao(novaConfig, autor) {
  const atual = await obterConfiguracao();
  const merged = { ...atual, ...novaConfig };
  await setOne(COL, DOC_ID, merged);
  await registarHistorico("Configuração alterada", "Definições do sistema atualizadas", autor);
  return merged;
}
