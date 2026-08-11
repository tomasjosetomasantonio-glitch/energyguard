/**
 * firebase-config.js
 * ---------------------------------------------------------------------------
 * Ponto único de configuração e inicialização do Firebase.
 *
 * IMPORTANTE: substitua os valores abaixo pelas credenciais do SEU projeto
 * Firebase (Firebase Console > Configurações do projeto > SDK setup).
 * Nenhum outro ficheiro do sistema deve importar diretamente do SDK do
 * Firebase — todos passam por este módulo ou pelos serviços em /services.
 * ---------------------------------------------------------------------------
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ---------------------------------------------------------------------------
// 1. Configuração do projeto Firebase
// ---------------------------------------------------------------------------
const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:xxxxxxxxxxxxxxxxxxxx",
};

// ---------------------------------------------------------------------------
// 2. Modo de simulação (sem Firebase real configurado)
// ---------------------------------------------------------------------------
// Enquanto SUA_API_KEY não for substituída, o sistema assume automaticamente
// EG_OFFLINE_MODE = true e o DataService usa apenas armazenamento local
// (localStorage), permitindo testar o EnergyGuard sem nenhuma conta Firebase.
export const EG_OFFLINE_MODE = firebaseConfig.apiKey === "SUA_API_KEY";

let app = null;
let auth = null;
let db = null;

if (!EG_OFFLINE_MODE) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
