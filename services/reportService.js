/**
 * reportService.js — geração de relatórios (Diário/Semanal/Mensal/Anual)
 * e exportação para PDF, Excel e impressão.
 *
 * Usa bibliotecas carregadas via CDN em pages/relatorios.html:
 *   - jsPDF + jspdf-autotable  -> exportação PDF
 *   - SheetJS (xlsx)           -> exportação Excel
 */
import { agregarTotais } from "./analysisEngine.js";
import { formatDateTime, formatKwh, formatPercent } from "../utils/formatters.js";

/** Filtra leituras dentro de um intervalo [inicio, fim] (datas ISO). */
export function filtrarPorIntervalo(leituras, inicio, fim) {
  const t0 = new Date(inicio).getTime();
  const t1 = new Date(fim).getTime();
  return leituras.filter((l) => {
    const t = new Date(l.timestamp).getTime();
    return t >= t0 && t <= t1;
  });
}

/** Constrói as linhas de tabela usadas tanto no PDF como no Excel. */
export function construirLinhasRelatorio(leituras) {
  return leituras.map((l) => ({
    Data: formatDateTime(l.timestamp),
    PT: l.ptCodigo || l.ptId,
    "E. Distribuída (kWh)": (Number(l.energiaDistribuida) || 0).toFixed(1),
    "E. Contabilizada (kWh)": (Number(l.energiaContabilizada) || 0).toFixed(1),
    "Diferença (kWh)": (Number(l.diferenca) || 0).toFixed(1),
    "Perda (%)": (Number(l.percentagemPerda) || 0).toFixed(1),
    Situação: l.situacao || "normal",
  }));
}

export function exportarParaExcel(leituras, nomeFicheiro = "relatorio-energyguard.xlsx") {
  const linhas = construirLinhasRelatorio(leituras);
  const folha = XLSX.utils.json_to_sheet(linhas);
  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, folha, "Relatório");
  XLSX.writeFile(livro, nomeFicheiro);
}

export function exportarParaPdf(leituras, meta = {}, nomeFicheiro = "relatorio-energyguard.pdf") {
  const doc = new jspdf.jsPDF();
  const totais = agregarTotais(leituras);

  doc.setFontSize(16);
  doc.text(meta.nomeSistema || "EnergyGuard", 14, 16);
  doc.setFontSize(10);
  doc.text(`Relatório: ${meta.titulo || "Geral"}`, 14, 23);
  doc.text(`Gerado em: ${formatDateTime(new Date())}`, 14, 28);

  doc.setFontSize(11);
  doc.text(
    `Distribuída: ${formatKwh(totais.energiaDistribuida)}   Contabilizada: ${formatKwh(
      totais.energiaContabilizada
    )}   Perda: ${formatPercent(totais.percentagemPerda)}`,
    14,
    36
  );

  const linhas = construirLinhasRelatorio(leituras);
  doc.autoTable({
    startY: 42,
    head: [Object.keys(linhas[0] || { Data: "", PT: "" })],
    body: linhas.map((l) => Object.values(l)),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [23, 33, 58] },
  });

  doc.save(nomeFicheiro);
}

export function imprimirRelatorio() {
  window.print();
}
