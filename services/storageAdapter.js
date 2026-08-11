/**
 * storageAdapter.js
 * ---------------------------------------------------------------------------
 * Pequena camada de persistência genérica por "coleção" (à semelhança do
 * Firestore) que funciona tanto com Firestore real como em EG_OFFLINE_MODE
 * (localStorage). Todos os serviços de domínio (ptService, alertService,
 * historyService, dataService) usam esta camada em vez de falarem
 * diretamente com o Firebase — isto é o que permite trocar apenas esta
 * camada no futuro sem tocar no resto do sistema.
 * ---------------------------------------------------------------------------
 */

import { db, EG_OFFLINE_MODE } from "../firebase/firebase-config.js";
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  limit as fsLimit,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { uid } from "../utils/formatters.js";

const OFFLINE_PREFIX = "eg_col_";

function offlineRead(colName) {
  return JSON.parse(localStorage.getItem(OFFLINE_PREFIX + colName) || "[]");
}

function offlineWrite(colName, items) {
  localStorage.setItem(OFFLINE_PREFIX + colName, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("eg:collection-changed", { detail: { colName } }));
}

export async function listAll(colName, { orderByField, order = "desc", max } = {}) {
  if (EG_OFFLINE_MODE) {
    let items = offlineRead(colName);
    if (orderByField) {
      items = [...items].sort((a, b) => {
        const av = a[orderByField] ?? "";
        const bv = b[orderByField] ?? "";
        return order === "desc" ? (av < bv ? 1 : -1) : av > bv ? 1 : -1;
      });
    }
    if (max) items = items.slice(0, max);
    return items;
  }

  const constraints = [];
  if (orderByField) constraints.push(orderBy(orderByField, order));
  if (max) constraints.push(fsLimit(max));
  const snap = await getDocs(query(collection(db, colName), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getOne(colName, id) {
  if (EG_OFFLINE_MODE) {
    return offlineRead(colName).find((item) => item.id === id) || null;
  }
  const snap = await getDoc(doc(db, colName, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function addOne(colName, data) {
  if (EG_OFFLINE_MODE) {
    const items = offlineRead(colName);
    const record = { id: uid(colName), ...data };
    items.push(record);
    offlineWrite(colName, items);
    return record;
  }
  const ref = await addDoc(collection(db, colName), data);
  return { id: ref.id, ...data };
}

export async function setOne(colName, id, data) {
  if (EG_OFFLINE_MODE) {
    const items = offlineRead(colName);
    const idx = items.findIndex((item) => item.id === id);
    const record = { id, ...data };
    if (idx >= 0) items[idx] = record;
    else items.push(record);
    offlineWrite(colName, items);
    return record;
  }
  await setDoc(doc(db, colName, id), data);
  return { id, ...data };
}

export async function updateOne(colName, id, data) {
  if (EG_OFFLINE_MODE) {
    const items = offlineRead(colName);
    const idx = items.findIndex((item) => item.id === id);
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...data };
      offlineWrite(colName, items);
      return items[idx];
    }
    return null;
  }
  await updateDoc(doc(db, colName, id), data);
  return getOne(colName, id);
}

export async function removeOne(colName, id) {
  if (EG_OFFLINE_MODE) {
    const items = offlineRead(colName).filter((item) => item.id !== id);
    offlineWrite(colName, items);
    return;
  }
  await deleteDoc(doc(db, colName, id));
}

/**
 * Subscreve alterações numa coleção. Devolve uma função de cancelamento.
 * Em modo offline, ouve o CustomEvent disparado por offlineWrite e faz
 * uma leitura inicial imediata.
 */
export function subscribe(colName, callback, { orderByField, order = "desc", max } = {}) {
  if (EG_OFFLINE_MODE) {
    const handler = async () => callback(await listAll(colName, { orderByField, order, max }));
    handler();
    window.addEventListener("eg:collection-changed", handler);
    return () => window.removeEventListener("eg:collection-changed", handler);
  }

  const constraints = [];
  if (orderByField) constraints.push(orderBy(orderByField, order));
  if (max) constraints.push(fsLimit(max));
  return onSnapshot(query(collection(db, colName), ...constraints), (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}
