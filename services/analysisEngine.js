/**
 * analysisEngine.js
 * ---------------------------------------------------------------------------
 * Módulo puro (sem efeitos secundários) responsável por comparar a energia
 * distribuída com a energia contabilizada, calcular diferenças/percentagens
 * e classificar a situação de cada Posto de Transformação.
 *
 * Esta camada NUNCA afirma "roubo de energia" — apenas classifica o nível
 * de discrepância e sugere ação técnica. É o único módulo que decide o
 * nível de um alerta, para que a regra de negócio exista num único lugar.
 * ---------------------------------------------------------------------------
 */

/** Limites por defeito (percentagem de perdas) usados se a configuração não definir outros. */
export const DEFAULT_THRESHOLDS = {
  atencao: 6, // >= 6%  de perdas -> Atenção
  irregularidade: 12, // >= 12% de perdas -> Irregularidade
  critica: 20, // >= 20% de perdas -> Crítica
};

/**
 * @param {number} energiaDistribuida  kWh injetados pelo PT
 * @param {number} energiaContabilizada kWh registados pelos contadores dos consumidores
 * @returns {{diferenca:number, percentagemPerda:number}}
 */
export function calcularDiferenca(energiaDistribuida, energiaContabilizada) {
  const distribuida = Number(energiaDistribuida) || 0;
  const contabilizada = Number(energiaContabilizada) || 0;
  const diferenca = distribuida - contabilizada;
  const percentagemPerda = distribuida > 0 ? (diferenca / distribuida) * 100 : 0;
  return { diferenca, percentagemPerda };
}

/**
 * Classifica a situação com base na percentagem de perda e em eventos
 * reportados (falha de contador, avaria de rede, sobrecarga, interrupção).
 * @returns {"normal"|"atencao"|"irregularidade"|"critica"}
 */
export function classificarSituacao(percentagemPerda, eventos = {}, thresholds = DEFAULT_THRESHOLDS) {
  const eventoCritico = eventos.avariaRede || eventos.interrupcao;
  const eventoAtencao = eventos.falhaContador || eventos.sobrecarga;

  if (eventoCritico || percentagemPerda >= thresholds.critica) return "critica";
  if (percentagemPerda >= thresholds.irregularidade) return "irregularidade";
  if (eventoAtencao || percentagemPerda >= thresholds.atencao) return "atencao";
  return "normal";
}

/** Mensagem institucional (nunca afirma roubo — apenas recomenda inspeção). */
export function mensagemParaSituacao(situacao) {
  switch (situacao) {
    case "critica":
      return "Diferença crítica detectada. Recomenda-se inspeção técnica imediata.";
    case "irregularidade":
      return "Possível irregularidade detectada. Recomenda-se inspeção técnica.";
    case "atencao":
      return "Diferença acima do esperado. Recomenda-se monitorização contínua.";
    default:
      return "Situação dentro dos parâmetros normais.";
  }
}

/**
 * Executa a análise completa para uma leitura de um PT.
 * @param {object} leitura { energiaDistribuida, energiaContabilizada, eventos, perdasTecnicas, perdasNaoTecnicas }
 * @param {object} thresholds limites configuráveis (ver services/configService.js)
 */
export function analisarLeitura(leitura, thresholds = DEFAULT_THRESHOLDS) {
  const { diferenca, percentagemPerda } = calcularDiferenca(
    leitura.energiaDistribuida,
    leitura.energiaContabilizada
  );
  const situacao = classificarSituacao(percentagemPerda, leitura.eventos || {}, thresholds);
  return {
    diferenca,
    percentagemPerda,
    situacao,
    recomendacao: mensagemParaSituacao(situacao),
  };
}

/** Agrega um conjunto de leituras (usado nos gráficos e relatórios). */
export function agregarTotais(leituras) {
  const totais = leituras.reduce(
    (acc, l) => {
      acc.energiaDistribuida += Number(l.energiaDistribuida) || 0;
      acc.energiaContabilizada += Number(l.energiaContabilizada) || 0;
      return acc;
    },
    { energiaDistribuida: 0, energiaContabilizada: 0 }
  );
  const { diferenca, percentagemPerda } = calcularDiferenca(
    totais.energiaDistribuida,
    totais.energiaContabilizada
  );
  return { ...totais, diferenca, percentagemPerda };
}
