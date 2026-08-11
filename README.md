# EnergyGuard

Sistema web de simulação para **monitorização de irregularidades na
distribuição de energia elétrica**, desenvolvido para fins académicos.

O EnergyGuard compara a energia **distribuída** por um Posto de
Transformação (PT) com a energia **contabilizada** pelos consumidores,
calcula diferenças e percentagens de perda, classifica a situação de cada
PT e recomenda ação técnica — **sem nunca afirmar que existe roubo de
energia**. As mensagens do sistema são sempre do tipo:

> "Possível irregularidade detectada. Recomenda-se inspeção técnica."

---

## Índice

1. [Objetivos](#objetivos)
2. [Tecnologias utilizadas](#tecnologias-utilizadas)
3. [Estrutura do projeto](#estrutura-do-projeto)
4. [Como executar localmente](#como-executar-localmente)
5. [Como publicar no GitHub Pages](#como-publicar-no-github-pages)
6. [Como configurar o Firebase](#como-configurar-o-firebase)
7. [Contas de demonstração](#contas-de-demonstração)
8. [Como adicionar novos módulos](#como-adicionar-novos-módulos)
9. [Planeamento para futuras versões](#planeamento-para-futuras-versões)

---

## Objetivos

- Simular a receção de dados de energia distribuída e contabilizada por PT.
- Comparar automaticamente os dois valores e classificar a situação em
  **Normal / Atenção / Irregularidade / Crítica**.
- Gerar alertas e recomendações de inspeção técnica, nunca acusações.
- Disponibilizar um dashboard tipo **SCADA** com KPIs, gráficos (diário,
  semanal, mensal, anual) e tabela de estado em tempo real.
- Manter um histórico auditável de todas as operações.
- Produzir relatórios exportáveis em PDF, Excel e impressão.
- Deixar a arquitetura pronta para, no futuro, receber dados reais de um
  dispositivo IoT instalado no PT — ver `docs/INTEGRACAO_IOT.md`.

## Tecnologias utilizadas

| Camada | Tecnologia |
|---|---|
| Frontend | HTML5, CSS3, JavaScript ES6+ (módulos nativos, sem build) |
| Interface | Bootstrap 5, Bootstrap Icons, Chart.js |
| Base de dados | Firebase Firestore (com modo offline em localStorage) |
| Autenticação | Firebase Authentication (com modo offline simulado) |
| Relatórios | jsPDF + jspdf-autotable (PDF), SheetJS (Excel) |
| Hospedagem | GitHub Pages (site estático) |

## Estrutura do projeto

```
energyguard/
├── index.html                  # Login
├── dashboard.html              # Dashboard principal
├── pt.html                     # Gestão de Postos de Transformação
├── simulacao.html              # Simulador (módulo principal)
├── alertas.html                 # Gestão de alertas
├── historico.html               # Histórico de operações
├── relatorios.html              # Relatórios e exportação
├── configuracoes.html           # Configurações do sistema
│
├── assets/
│   └── css/
│       ├── style.css           # Tokens de design, layout, componentes
│       └── themes.css          # Ajustes finos do tema claro/escuro
│
├── firebase/
│   ├── firebase-config.js      # Inicialização do Firebase (+ modo offline)
│   ├── auth.js                 # Login, logout, sessão, papéis
│   └── firestore.rules         # Regras de segurança de referência
│
├── components/
│   ├── layout.js               # Menu lateral, menu superior, tema
│   └── badges.js                # Badges de estado/nível, cartões KPI
│
├── pages/                      # Um controlador JS por página
│   ├── login.js
│   ├── dashboard.js
│   ├── pt.js
│   ├── simulacao.js
│   ├── alertas.js
│   ├── historico.js
│   ├── relatorios.js
│   └── configuracoes.js
│
├── services/                    # Regras de negócio (ver docs/ARQUITETURA.md)
│   ├── storageAdapter.js
│   ├── dataService.js
│   ├── analysisEngine.js
│   ├── ptService.js
│   ├── alertService.js
│   ├── historyService.js
│   ├── configService.js
│   └── reportService.js
│
├── utils/
│   ├── formatters.js
│   ├── validators.js
│   └── chartHelpers.js
│
└── docs/
    ├── ARQUITETURA.md
    ├── FIREBASE_SETUP.md
    └── INTEGRACAO_IOT.md
```

## Como executar localmente

O EnergyGuard não tem passo de build — mas por usar módulos ES6
(`type="module"`), precisa de ser servido por um servidor HTTP (abrir o
`index.html` diretamente com `file://` bloqueia os módulos no browser).

```bash
# a partir da pasta energyguard/
python3 -m http.server 8080
# ou
npx serve .
```

Depois abra `http://localhost:8080` no browser.

Sem qualquer configuração adicional, o sistema arranca em **modo offline**
(dados guardados em `localStorage`), pronto a usar com as
[contas de demonstração](#contas-de-demonstração).

## Como publicar no GitHub Pages

1. Faça commit de toda a pasta `energyguard/` para um repositório GitHub.
2. Em **Settings → Pages**, selecione a branch (ex.: `main`) e a pasta raiz.
3. Aguarde a publicação — o site ficará disponível em
   `https://<utilizador>.github.io/<repositorio>/`.
4. Não é necessário nenhum passo de build: o GitHub Pages serve os
   ficheiros HTML/CSS/JS diretamente.

> Nota: todos os caminhos no projeto são relativos, pelo que o sistema
> funciona tanto na raiz de um domínio como numa subpasta de repositório do
> GitHub Pages.

## Como configurar o Firebase

Ver o guia detalhado em [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md).
Resumo:

1. Criar um projeto no [Firebase Console](https://console.firebase.google.com).
2. Ativar Authentication (Email/Password) e Firestore.
3. Copiar as credenciais para `firebase/firebase-config.js`.
4. Publicar `firebase/firestore.rules`.
5. Criar manualmente o primeiro utilizador administrador.

Enquanto `firebase/firebase-config.js` mantiver a `apiKey` de exemplo
(`"SUA_API_KEY"`), o sistema usa automaticamente o modo offline.

## Contas de demonstração

Disponíveis apenas em modo offline (sem Firebase configurado):

| Papel | Email | Palavra-passe |
|---|---|---|
| Administrador | `admin@energyguard.mz` | `admin123` |
| Supervisor | `supervisor@energyguard.mz` | `supervisor123` |
| Técnico | `tecnico@energyguard.mz` | `tecnico123` |

## Como adicionar novos módulos

1. **Nova página**: criar `nova-pagina.html` seguindo a estrutura das
   páginas existentes (`<aside id="eg-sidebar">`, `<header id="eg-topbar">`,
   `<main class="eg-content">`) e um controlador em `pages/nova-pagina.js`
   que chama `requireSession(...)` e `montarLayout(session, "nova-pagina.html")`.
2. **Novo item de menu**: adicionar uma entrada em `ITENS_MENU` em
   `components/layout.js`, indicando os papéis com acesso.
3. **Nova regra de negócio**: criar um novo ficheiro em `/services`, reaproveitando
   `storageAdapter.js` para persistência — nunca aceder ao Firestore
   diretamente de uma página.
4. **Novo campo de configuração**: adicionar em `CONFIG_DEFAULT` em
   `services/configService.js` e no formulário de `configuracoes.html`.

## Planeamento para futuras versões

- Integração real com dispositivo IoT no PT (ver `docs/INTEGRACAO_IOT.md`).
- Notificações push/email quando um alerta crítico for gerado.
- Mapa geográfico dos PT (Leaflet/Google Maps) usando a localização registada.
- Exportação de relatórios agendados (envio automático periódico).
- Multi-idioma completo (atualmente o campo "Idioma" está preparado na
  configuração, mas a tradução da interface ainda não está implementada).
- Testes automatizados para `services/analysisEngine.js` (módulo puro,
  fácil de testar isoladamente).

---

Projeto desenvolvido por **Thomaz Tech**.
