/**
 * auth.js
 * ---------------------------------------------------------------------------
 * Camada de autenticação. Expõe uma API estável (login, logout, sessão
 * atual, papel do utilizador) independentemente de o sistema estar a
 * correr com Firebase Authentication real ou em EG_OFFLINE_MODE
 * (sessão simulada guardada em localStorage — útil para avaliação
 * académica sem exigir configuração de um projeto Firebase).
 * ---------------------------------------------------------------------------
 */

import { auth, db, EG_OFFLINE_MODE } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const OFFLINE_SESSION_KEY = "eg_offline_session";
const OFFLINE_USERS_KEY = "eg_offline_users";

// Utilizadores de demonstração disponíveis apenas em modo offline.
const DEMO_USERS = [
  { email: "admin@energyguard.mz", password: "admin123", role: "administrador", nome: "Administrador" },
  { email: "supervisor@energyguard.mz", password: "supervisor123", role: "supervisor", nome: "Supervisor" },
  { email: "tecnico@energyguard.mz", password: "tecnico123", role: "tecnico", nome: "Técnico" },
];

function seedOfflineUsers() {
  if (!localStorage.getItem(OFFLINE_USERS_KEY)) {
    localStorage.setItem(OFFLINE_USERS_KEY, JSON.stringify(DEMO_USERS));
  }
}

/**
 * Autentica o utilizador com email e password.
 * @returns {Promise<{uid:string, email:string, role:string, nome:string}>}
 */
export async function login(email, password) {
  if (EG_OFFLINE_MODE) {
    seedOfflineUsers();
    const users = JSON.parse(localStorage.getItem(OFFLINE_USERS_KEY) || "[]");
    const found = users.find((u) => u.email === email && u.password === password);
    if (!found) throw new Error("Credenciais inválidas.");
    const session = { uid: found.email, email: found.email, role: found.role, nome: found.nome };
    localStorage.setItem(OFFLINE_SESSION_KEY, JSON.stringify(session));
    return session;
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await getDoc(doc(db, "users", cred.user.uid));
  if (!profile.exists()) throw new Error("Perfil de utilizador não encontrado.");
  const data = profile.data();
  return { uid: cred.user.uid, email: cred.user.email, role: data.role, nome: data.nome };
}

export async function logout() {
  if (EG_OFFLINE_MODE) {
    localStorage.removeItem(OFFLINE_SESSION_KEY);
    return;
  }
  await signOut(auth);
}

/**
 * Cria um novo utilizador com papel definido. Apenas deve ser chamado
 * por um administrador autenticado (a UI de Configurações restringe isto;
 * para reforço real, aplicar também nas Regras de Segurança do Firestore).
 */
export async function registerUser(email, password, role, nome) {
  if (EG_OFFLINE_MODE) {
    seedOfflineUsers();
    const users = JSON.parse(localStorage.getItem(OFFLINE_USERS_KEY) || "[]");
    if (users.some((u) => u.email === email)) throw new Error("Este email já está registado.");
    users.push({ email, password, role, nome });
    localStorage.setItem(OFFLINE_USERS_KEY, JSON.stringify(users));
    return { uid: email, email, role, nome };
  }

  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "users", cred.user.uid), { email, role, nome, criadoEm: new Date().toISOString() });
  return { uid: cred.user.uid, email, role, nome };
}

/**
 * Devolve a sessão atual de forma síncrona (offline) ou assíncrona (Firebase).
 * Chama o callback com `null` se não existir sessão.
 */
export function watchSession(callback) {
  if (EG_OFFLINE_MODE) {
    const raw = localStorage.getItem(OFFLINE_SESSION_KEY);
    callback(raw ? JSON.parse(raw) : null);
    return () => {};
  }

  return onAuthStateChanged(auth, async (user) => {
    if (!user) return callback(null);
    const profile = await getDoc(doc(db, "users", user.uid));
    const data = profile.exists() ? profile.data() : { role: "tecnico", nome: user.email };
    callback({ uid: user.uid, email: user.email, role: data.role, nome: data.nome });
  });
}

/** Verifica sessão e redireciona para o login se não existir. Usar no topo de cada página protegida. */
export function requireSession(onReady) {
  watchSession((session) => {
    if (!session) {
      window.location.href = "index.html";
      return;
    }
    onReady(session);
  });
}

/** Restringe o acesso a um conjunto de papéis; caso contrário devolve à dashboard. */
export function requireRole(session, allowedRoles) {
  if (!allowedRoles.includes(session.role)) {
    window.location.href = "dashboard.html";
    return false;
  }
  return true;
}

export const ROLES = {
  ADMIN: "administrador",
  SUPERVISOR: "supervisor",
  TECNICO: "tecnico",
};
