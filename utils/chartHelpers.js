/**
 * chartHelpers.js — agregação de leituras por período e construção de
 * configurações Chart.js reutilizáveis, respeitando o tema atual.
 */

function chaveDia(date) {
  return date.toISOString().slice(0, 10);
}
function chaveSemana(date) {
  const d = new Date(date);
  const primeiraSegunda = new Date(d);
  primeiraSegunda.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return chaveDia(primeiraSegunda);
}
function chaveMes(date) {
  return date.toISOString().slice(0, 7);
}
function chaveAno(date) {
  return String(date.getFullYear());
}

const CHAVES = { diario: chaveDia, semanal: chaveSemana, mensal: chaveMes, anual: chaveAno };

/**
 * Agrupa leituras por período ("diario" | "semanal" | "mensal" | "anual")
 * somando energia distribuída/contabilizada.
 */
export function agruparPorPeriodo(leituras, periodo = "diario") {
  const chaveFn = CHAVES[periodo] || chaveDia;
  const grupos = new Map();

  leituras.forEach((l) => {
    const data = new Date(l.timestamp);
    const chave = chaveFn(data);
    if (!grupos.has(chave)) {
      grupos.set(chave, { chave, energiaDistribuida: 0, energiaContabilizada: 0 });
    }
    const grupo = grupos.get(chave);
    grupo.energiaDistribuida += Number(l.energiaDistribuida) || 0;
    grupo.energiaContabilizada += Number(l.energiaContabilizada) || 0;
  });

  return Array.from(grupos.values()).sort((a, b) => (a.chave > b.chave ? 1 : -1));
}

function corTema() {
  const escuro = document.documentElement.getAttribute("data-theme") !== "light";
  return {
    grid: escuro ? "rgba(148,163,196,0.12)" : "rgba(30,41,59,0.08)",
    texto: escuro ? "#8A97B0" : "#5B6478",
    distribuida: "#22D3EE",
    contabilizada: "#34D399",
  };
}

export function construirConfigLinha(grupos) {
  const cores = corTema();
  return {
    type: "line",
    data: {
      labels: grupos.map((g) => g.chave),
      datasets: [
        {
          label: "Energia distribuída (kWh)",
          data: grupos.map((g) => g.energiaDistribuida.toFixed(1)),
          borderColor: cores.distribuida,
          backgroundColor: "rgba(34,211,238,0.12)",
          tension: 0.35,
          fill: true,
          pointRadius: 2,
        },
        {
          label: "Energia contabilizada (kWh)",
          data: grupos.map((g) => g.energiaContabilizada.toFixed(1)),
          borderColor: cores.contabilizada,
          backgroundColor: "rgba(52,211,153,0.08)",
          tension: 0.35,
          fill: true,
          pointRadius: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { labels: { color: cores.texto } } },
      scales: {
        x: { grid: { color: cores.grid }, ticks: { color: cores.texto } },
        y: { grid: { color: cores.grid }, ticks: { color: cores.texto } },
      },
    },
  };
}

export function construirConfigDonut(normal, atencao, irregularidade, critica) {
  const cores = corTema();
  return {
    type: "doughnut",
    data: {
      labels: ["Normal", "Atenção", "Irregularidade", "Crítica"],
      datasets: [
        {
          data: [normal, atencao, irregularidade, critica],
          backgroundColor: ["#34D399", "#F5A623", "#FB923C", "#EF4444"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom", labels: { color: cores.texto } } },
    },
  };
}
