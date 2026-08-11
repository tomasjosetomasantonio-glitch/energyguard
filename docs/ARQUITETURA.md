# Arquitetura do EnergyGuard

## 1. Visão geral

O EnergyGuard é uma aplicação web **estática** (HTML + CSS + JavaScript ES6+ modular),
sem processo de build, pronta para correr localmente ou publicada no GitHub Pages.
Usa Firebase (Firestore + Authentication) como backend, com um **modo offline**
automático (localStorage) para avaliação sem necessidade de configurar um
projeto Firebase.

```
energyguard/
├── index.html                 → Login
├── dashboard.html             → Painel principal
├── pt.html                    → Gestão de Postos de Transformação
├── simulacao.html             → Simulador (módulo principal)
├── alertas.html                → Gestão de alertas
├── historico.html              → Auditoria de operações
├── relatorios.html             → Relatórios e exportação
├── configuracoes.html          → Configurações do sistema
│
├── assets/css/                → style.css (tokens + layout) e themes.css
├── firebase/                    → firebase-config.js, auth.js, firestore.rules
├── components/                → layout.js (sidebar/topbar), badges.js (UI)
├── pages/                        → 1 controlador JS por página (pages/*.js)
├── services/                    → regras de negócio (ver secção 3)
├── utils/                        → funções puras (formatação, validação, gráficos)
└── docs/                         → esta documentação
```

## 2. Fluxo de dados

```
UI (pages/*.js)
   │  chama
   ▼
services/*.js  (ptService, alertService, historyService, configService, dataService)
   │  usa
   ▼
services/storageAdapter.js   ← única camada que sabe se está a falar com
   │                            Firestore ou com localStorage (EG_OFFLINE_MODE)
   ▼
Firebase Firestore  /  localStorage
```

Nenhuma página (`pages/*.js`) acede directamente ao Firestore — todas passam
pelos serviços em `/services`. Isto é o que permite trocar a fonte de dados
sem alterar a UI.

## 3. Serviços (camada de domínio)

| Serviço | Responsabilidade |
|---|---|
| `analysisEngine.js` | Função pura: compara energia distribuída/contabilizada, calcula diferença, percentagem de perda e classifica a situação (`normal`/`atencao`/`irregularidade`/`critica`). Nunca afirma haver roubo — apenas recomenda inspeção. |
| `dataService.js` | Recebe leituras de energia por PT. **Esta é a camada preparada para o dispositivo IoT real** (ver `docs/INTEGRACAO_IOT.md`). |
| `ptService.js` | CRUD de Postos de Transformação. |
| `alertService.js` | Cria alertas a partir do resultado do motor de análise; gere o ciclo de vida (pendente → em análise → resolvido). |
| `historyService.js` | Regista todas as operações relevantes (imutável). |
| `configService.js` | Configurações globais (nome do sistema, empresa, limites de alerta, idioma, tema). |
| `reportService.js` | Agregação de dados para relatórios e exportação (PDF via jsPDF, Excel via SheetJS, impressão via CSS `@media print`). |
| `storageAdapter.js` | Abstração de persistência (Firestore ↔ localStorage). |

## 4. Motor de análise — regras de classificação

```
perda% = (energiaDistribuida - energiaContabilizada) / energiaDistribuida × 100

critica         se avaria de rede OU interrupção OU perda% ≥ limite crítico
irregularidade  se perda% ≥ limite de irregularidade
atencao         se falha de contador OU sobrecarga OU perda% ≥ limite de atenção
normal          caso contrário
```

Os três limites (`thresholds.atencao`, `thresholds.irregularidade`,
`thresholds.critica`) são configuráveis em **Configurações** e usados por
`analysisEngine.classificarSituacao()`.

## 5. Autenticação e papéis

Três papéis (`administrador`, `supervisor`, `tecnico`) controlam o acesso a
cada página (ver `firebase/auth.js#requireRole` e `firestore.rules`):

| Página | Administrador | Supervisor | Técnico |
|---|---|---|---|
| Dashboard | ✔ | ✔ | ✔ |
| Gestão de PT | ✔ | ✔ | — |
| Simulação | ✔ | ✔ | ✔ |
| Alertas | ✔ | ✔ | ✔ |
| Histórico | ✔ | ✔ | ✔ |
| Relatórios | ✔ | ✔ | — |
| Configurações | ✔ | — | — |

## 6. Tema claro/escuro

Controlado por um atributo `data-theme` na raiz do documento, persistido em
`localStorage` (`eg_theme`) e alternado por `components/layout.js`. Toda a
paleta é definida em variáveis CSS (`assets/css/style.css`), pelo que novos
componentes devem sempre usar `var(--...)` em vez de cores fixas.
