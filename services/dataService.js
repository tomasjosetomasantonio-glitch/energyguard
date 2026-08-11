/**
 * dataService.js
 * ---------------------------------------------------------------------------
 * Camada de receção de dados de energia por Posto de Transformação (PT).
 *
 * Esta é A CAMADA a substituir no futuro. Hoje os valores são simulados
 * manualmente na página "Simulação" (pages/simulacao.js) ou gerados por
 * gerarLeituraSimulada(). No futuro, para receber dados reais de um
 * dispositivo IoT (ESP32 / Arduino / Raspberry Pi) instalado no PT, basta:
 *
 *   1. Substituir o corpo de `submeterLeitura()` para também aceitar
 *      chamadas HTTP/MQTT provenientes do dispositivo (ex.: um endpoint
 *      Cloud Function que valida o payload e chama esta mesma função).
 *   2. Manter a assinatura de `submeterLeitura(ptId, leitura)` e o formato
 *      do objeto de leitura (ver `criarLeituraVazia`) inalterados.
 *
 * Nenhuma outra parte do sistema (dashboard, gráficos, alertas, relatórios)
 * precisa de ser alterada quando essa integração ocorrer, porque todas
 * consomem apenas as funções exportadas por este módulo.
 * ---------------------------------------------------------------------------
 */
import { listAll, addOne, subscribe } from "./storageAdapter.js";
import { analisarLeitura } from "./analysisEngine.js";
import { obterConfiguracao } from "./configService.js";
import { criarAlertaSeNecessario } from "./alertService.js";
import { registarHistorico } from "./historyService.js";

const COL = "leituras";

/** Estrutura de uma leitura vazia — este é o "contrato" com o futuro dispositivo IoT. */
export function criarLeituraVazia(ptId) {
  return {
    ptId,
    timestamp: new Date().toISOString(),
    energiaDistribuida: 0,
    energiaContabilizada: 0,
    perdasTecnicas: 0,
    perdasNaoTecnicas: 0,
    eventos: {
      falhaContador: false,
      avariaRede: false,
      sobrecarga: false,
      interrupcao: false,
    },
  };
}

/**
 * Ponto de entrada único para submeter uma nova leitura de um PT — seja ela
 * introduzida manualmente no simulador, seja (no futuro) recebida de um
 * dispositivo físico. Executa o motor de análise e cria alertas se necessário.
 */
export async function submeterLeitura(pt, leituraParcial, autor) {
  const leitura = { ...criarLeituraVazia(pt.id), ...leituraParcial, ptId: pt.id, ptCodigo: pt.codigo, ptNome: pt.nome };
  const config = await obterConfiguracao();
  const resultado = analisarLeitura(leitura, config.thresholds);

  const registo = await addOne(COL, { ...leitura, ...resultado });
  await criarAlertaSeNecessario(pt, resultado, autor);
  await registarHistorico(
    "Energia alterada",
    `${pt.codigo}: distribuída ${leitura.energiaDistribuida} kWh / contabilizada ${leitura.energiaContabilizada} kWh`,
    autor
  );
  return registo;
}

export async function listarLeituras(ptId = null, max = 500) {
  // Ao filtrar por PT, aumenta-se a amostra lida antes de filtrar, para que
  // leituras de outros PT não "desloquem" as leituras do PT pretendido.
  const amostra = ptId ? Math.max(max * 5, 500) : max;
  const todas = await listAll(COL, { orderByField: "timestamp", order: "desc", max: amostra });
  const filtradas = ptId ? todas.filter((l) => l.ptId === ptId) : todas;
  return filtradas.slice(0, max);
}

export function subscreverLeituras(callback, max = 200) {
  return subscribe(COL, callback, { orderByField: "timestamp", order: "desc", max });
}

export async function ultimaLeitura(ptId) {
  const leituras = await listarLeituras(ptId, 1);
  return leituras[0] || null;
}

/**
 * Gera uma leitura simulada plausível para um PT — usada pelo botão
 * "Gerar automaticamente" no simulador e para popular dados de demonstração.
 */
export function gerarLeituraSimulada(pt, opts = {}) {
  const capacidade = Number(pt.capacidade) || 100;
  const baseDistribuida = capacidade * (0.4 + Math.random() * 0.3);
  const perdaAleatoria = opts.forcarIrregularidade
    ? 0.15 + Math.random() * 0.15
    : Math.random() * 0.08;
  const energiaContabilizada = baseDistribuida * (1 - perdaAleatoria);

  return {
    energiaDistribuida: Number(baseDistribuida.toFixed(1)),
    energiaContabilizada: Number(energiaContabilizada.toFixed(1)),
    perdasTecnicas: Number((baseDistribuida * 0.02).toFixed(1)),
    perdasNaoTecnicas: Number((baseDistribuida * perdaAleatoria * 0.8).toFixed(1)),
    eventos: {
      falhaContador: opts.falhaContador ?? false,
      avariaRede: opts.avariaRede ?? false,
      sobrecarga: opts.sobrecarga ?? false,
      interrupcao: opts.interrupcao ?? false,
    },
  };
}
