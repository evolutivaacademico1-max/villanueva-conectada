import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  collection,
  doc,
  Firestore,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  memoryLocalCache,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  CitizenUser,
  CivicReport,
  CommentTargetType,
  CommunityComment,
  CommunityStore,
  DatabaseMode,
  EcoPoint,
  LocalBusiness,
  PetPost,
  PointTransaction,
  RewardCoupon,
  SolidarityItem,
  TrafficAlert,
} from '../types';
import { INITIAL_COMMUNITY_STORE } from '../data/villaNuevaSeed';

const STORE_KEY = 'villanueva_conectada_cloud_mirror_v2';
const SESSION_KEY = 'villanueva_conectada_session_v2';
const SESSION_USER_KEY = 'villanueva_conectada_session_user_v2';
const THEME_KEY = 'villanueva_conectada_theme_v2';
const SYNC_CHANNEL_NAME = 'villanueva_conectada_sync';
const FIREBASE_READ_TIMEOUT_MS = 3500;
const FIREBASE_WRITE_TIMEOUT_MS = 10000;

export interface CloudSyncError {
  code: string;
  message: string;
}

class AuthValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthValidationError';
  }
}

function withTimeout<T>(promise: Promise<T>, ms = FIREBASE_WRITE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject({
        code: 'firestore/timeout',
        message: 'Tiempo de espera agotado al conectar con Firebase Firestore.',
      });
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractFirebaseError(err: unknown): CloudSyncError {
  if (err && typeof err === 'object') {
    const rec = err as { code?: unknown; message?: unknown };
    const code = typeof rec.code === 'string' && rec.code ? rec.code : 'firestore/error';
    const message =
      typeof rec.message === 'string' && rec.message
        ? rec.message
        : 'No se pudo completar la operación en Firebase Firestore.';
    return { code, message };
  }
  return { code: 'firestore/unknown', message: String(err) };
}

/**
 * Recursively removes undefined values from objects and arrays before sending to Firestore,
 * because Firestore rejects any document payload containing undefined properties.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Firebase Initialization (Forced Long-Polling for iframes + Clean databaseId)
// ---------------------------------------------------------------------------
function isPlaceholderEnvValue(value?: string): boolean {
  if (!value) return true;
  return /^(MY_|YOUR_|TU_|REPLACE_|EXAMPLE|<)/i.test(value.trim());
}

function getFirebaseEnvConfig() {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim();
  if (isPlaceholderEnvValue(apiKey) || isPlaceholderEnvValue(projectId)) {
    return null;
  }

  const rawDatabaseId = (import.meta.env.VITE_FIREBASE_DATABASE_ID as string | undefined)?.trim();
  const authDomain = (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim();
  const storageBucket = (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim();
  const messagingSenderId = (
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined
  )?.trim();
  const appId = (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim();

  return {
    apiKey: apiKey!,
    authDomain: !isPlaceholderEnvValue(authDomain)
      ? authDomain!
      : `${projectId}.firebaseapp.com`,
    projectId: projectId!,
    storageBucket: !isPlaceholderEnvValue(storageBucket)
      ? storageBucket!
      : `${projectId}.appspot.com`,
    messagingSenderId: !isPlaceholderEnvValue(messagingSenderId) ? messagingSenderId! : undefined,
    appId: !isPlaceholderEnvValue(appId) ? appId! : undefined,
    databaseId:
      rawDatabaseId && rawDatabaseId !== '(default)' && !isPlaceholderEnvValue(rawDatabaseId)
        ? rawDatabaseId
        : undefined,
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

export function isCloudConfigured(): boolean {
  return getFirebaseEnvConfig() !== null;
}

export function getDatabaseMode(): DatabaseMode {
  return isCloudConfigured() ? 'firebase' : 'local';
}

function getFirestoreClient(): Firestore | null {
  const cfg = getFirebaseEnvConfig();
  if (!cfg) return null;

  try {
    if (!cachedApp) {
      const firebaseConfig: Record<string, string> = {
        apiKey: cfg.apiKey,
        authDomain: cfg.authDomain,
        projectId: cfg.projectId,
        storageBucket: cfg.storageBucket,
      };
      if (cfg.messagingSenderId) firebaseConfig.messagingSenderId = cfg.messagingSenderId;
      if (cfg.appId) firebaseConfig.appId = cfg.appId;

      cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    }
    if (!cachedDb) {
      const settings = {
        experimentalForceLongPolling: true,
        localCache: memoryLocalCache(),
        ignoreUndefinedProperties: true,
      };
      try {
        cachedDb = cfg.databaseId
          ? initializeFirestore(cachedApp, settings, cfg.databaseId)
          : initializeFirestore(cachedApp, settings);
      } catch {
        cachedDb = cfg.databaseId
          ? getFirestore(cachedApp, cfg.databaseId)
          : getFirestore(cachedApp);
      }
    }
    return cachedDb;
  } catch (err) {
    console.warn('[Villanueva Conectada][Firebase Init]:', err);
    return null;
  }
}

function logCloudIssue(context: string, info: CloudSyncError, rawErr: unknown): void {
  if (info.code === 'firestore/timeout' || info.code === 'unavailable') {
    console.warn(`[Villanueva Conectada][Firestore] ${context}:`, {
      code: info.code,
      message: info.message,
    });
  } else {
    console.error(`[Villanueva Conectada][Firestore] ${context}:`, {
      code: info.code,
      message: info.message,
      error: rawErr,
    });
  }
}

async function syncDocToFirestore(
  collectionName: string,
  docId: string,
  data: object
): Promise<CloudSyncError | undefined> {
  const db = getFirestoreClient();
  if (!db) return undefined;

  try {
    const cleanData = stripUndefined(data as Record<string, unknown>);
    await withTimeout(
      setDoc(doc(db, collectionName, docId), cleanData),
      FIREBASE_WRITE_TIMEOUT_MS
    );
    return undefined;
  } catch (err) {
    const info = extractFirebaseError(err);
    logCloudIssue(`Error al escribir en ${collectionName}/${docId}`, info, err);
    return info;
  }
}

// ---------------------------------------------------------------------------
// Phone Formatting, Input Validation & PIN Hashing (Web Crypto SHA-256 + Salt)
// ---------------------------------------------------------------------------
export function normalizeGuatemalanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('502')) {
    return digits.slice(3);
  }
  return digits.slice(0, 8);
}

export function formatGuatemalanPhone(digits: string): string {
  const clean = normalizeGuatemalanPhone(digits);
  if (clean.length <= 4) return clean ? `+502 ${clean}` : '';
  return `+502 ${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string | null {
  const digits = normalizeGuatemalanPhone(rawPhone);
  if (!/^\d{8}$/.test(digits)) return null;
  return `https://wa.me/502${digits}?text=${encodeURIComponent(message)}`;
}

async function hashPin(pin: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && window.isSecureContext) {
    try {
      const data = new TextEncoder().encode(`${salt}:${pin}`);
      const digest = await withTimeout(crypto.subtle.digest('SHA-256', data), 1200);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fall back to deterministic hash if WebCrypto is restricted inside iframe
    }
  }
  let acc = 2166136261;
  const input = `${salt}:${pin}`;
  for (let i = 0; i < input.length; i++) {
    acc ^= input.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return (acc >>> 0).toString(16);
}

function createSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(36).slice(2, 14);
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Local Store, Optimistic Persistence & Merge Helpers
// ---------------------------------------------------------------------------
function readLocalStore(): CommunityStore {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(INITIAL_COMMUNITY_STORE));
      return INITIAL_COMMUNITY_STORE;
    }
    const parsed = JSON.parse(raw) as Partial<CommunityStore>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : INITIAL_COMMUNITY_STORE.reports,
      trafficAlerts: Array.isArray(parsed.trafficAlerts)
        ? parsed.trafficAlerts
        : INITIAL_COMMUNITY_STORE.trafficAlerts,
      businesses: Array.isArray(parsed.businesses)
        ? parsed.businesses
        : INITIAL_COMMUNITY_STORE.businesses,
      pets: Array.isArray(parsed.pets) ? parsed.pets : INITIAL_COMMUNITY_STORE.pets,
      solidarity: Array.isArray(parsed.solidarity)
        ? parsed.solidarity
        : INITIAL_COMMUNITY_STORE.solidarity,
      ecoPoints: Array.isArray(parsed.ecoPoints)
        ? parsed.ecoPoints
        : INITIAL_COMMUNITY_STORE.ecoPoints,
      comments: Array.isArray(parsed.comments) ? parsed.comments : INITIAL_COMMUNITY_STORE.comments,
    };
  } catch {
    return INITIAL_COMMUNITY_STORE;
  }
}

const localListeners = new Set<(store: CommunityStore) => void>();

function saveLocalStoreQuietly(next: CommunityStore): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function writeLocalStore(next: CommunityStore): void {
  saveLocalStoreQuietly(next);
  localListeners.forEach((cb) => cb(next));
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage({ type: 'store-updated' });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

export function getInitialStoreSnapshot(): CommunityStore {
  return readLocalStore();
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadActiveUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveUserId(userId: string | null): void {
  try {
    if (userId) {
      window.localStorage.setItem(SESSION_KEY, userId);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadSessionUser(): CitizenUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CitizenUser;
  } catch {
    return null;
  }
}

export function saveSessionUser(user: CitizenUser | null): void {
  try {
    if (user) {
      window.localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(SESSION_USER_KEY);
    }
  } catch {
    // Ignore
  }
}

function ensureUserInLocalStore(user: CitizenUser): void {
  const store = readLocalStore();
  if (!store.users.some((u) => u.id === user.id || u.phone === user.phone)) {
    writeLocalStore({
      ...store,
      users: [user, ...store.users],
    });
  }
}

function mergeById<T extends { id: string }>(
  remoteItems: T[],
  localItems: T[],
  sortFn?: (a: T, b: T) => number
): T[] {
  const merged = new Map<string, T>();
  for (const item of localItems) {
    merged.set(item.id, item);
  }
  for (const item of remoteItems) {
    merged.set(item.id, item);
  }
  const result = Array.from(merged.values());
  if (sortFn) {
    result.sort(sortFn);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Real-time Subscription: Merges Firestore onSnapshot with LocalStorage by ID
// ---------------------------------------------------------------------------
export function subscribeCommunityStore(
  onUpdate: (store: CommunityStore) => void,
  onCloudError?: (err: CloudSyncError) => void
): () => void {
  // Emit local store immediately so UI never waits on network
  onUpdate(readLocalStore());

  const localCb = (store: CommunityStore) => onUpdate(store);
  localListeners.add(localCb);

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORE_KEY) {
      onUpdate(readLocalStore());
    }
  };
  window.addEventListener('storage', onStorage);

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(SYNC_CHANNEL_NAME);
    bc.onmessage = () => onUpdate(readLocalStore());
  }

  const db = getFirestoreClient();
  if (!db) {
    return () => {
      localListeners.delete(localCb);
      window.removeEventListener('storage', onStorage);
      bc?.close();
    };
  }

  let reportedSnapshotError = false;
  const handleSnapshotError = (err: unknown) => {
    const info = extractFirebaseError(err);
    logCloudIssue('Error en listener onSnapshot', info, err);
    if (!reportedSnapshotError) {
      reportedSnapshotError = true;
      onCloudError?.(info);
    }
  };

  const sortDesc = <T extends { createdAtMs?: number }>(a: T, b: T) =>
    (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
  const sortAsc = <T extends { createdAtMs?: number }>(a: T, b: T) =>
    (a.createdAtMs ?? 0) - (b.createdAtMs ?? 0);

  const applyMergedUpdate = (updater: (local: CommunityStore) => CommunityStore) => {
    const next = updater(readLocalStore());
    saveLocalStoreQuietly(next);
    onUpdate(next);
  };

  const unsubs = [
    onSnapshot(
      query(collection(db, 'users'), limit(150)),
      (snap) => {
        const remote = snap.docs.map((d) => ({ ...(d.data() as CitizenUser), id: d.id }));
        applyMergedUpdate((local) => ({
          ...local,
          users: mergeById(remote, local.users),
        }));
      },
      handleSnapshotError
    ),
    onSnapshot(
      query(collection(db, 'reports'), limit(120)),
      (snap) => {
        const remote = snap.docs.map((d) => ({ ...(d.data() as CivicReport), id: d.id }));
        applyMergedUpdate((local) => ({
          ...local,
          reports: mergeById(remote, local.reports, sortDesc),
        }));
      },
      handleSnapshotError
    ),
    onSnapshot(
      query(collection(db, 'trafficAlerts'), limit(50)),
      (snap) => {
        const remote = snap.docs.map((d) => ({ ...(d.data() as TrafficAlert), id: d.id }));
        applyMergedUpdate((local) => ({
          ...local,
          trafficAlerts: mergeById(remote, local.trafficAlerts, sortDesc),
        }));
      },
      handleSnapshotError
    ),
    onSnapshot(
      query(collection(db, 'businesses'), limit(120)),
      (snap) => {
        const remote = snap.docs.map((d) => ({ ...(d.data() as LocalBusiness), id: d.id }));
        applyMergedUpdate((local) => ({
          ...local,
          businesses: mergeById(remote, local.businesses, sortDesc),
        }));
      },
      handleSnapshotError
    ),
    onSnapshot(
      query(collection(db, 'mutual_aid'), limit(120)),
      (snap) => {
        const remotePets: PetPost[] = [];
        const remoteSolidarity: SolidarityItem[] = [];
        snap.docs.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          if (data.aidKind === 'pet' || 'petName' in data) {
            remotePets.push({ ...(data as unknown as PetPost), id: d.id });
          } else {
            remoteSolidarity.push({ ...(data as unknown as SolidarityItem), id: d.id });
          }
        });
        applyMergedUpdate((local) => ({
          ...local,
          pets: mergeById(remotePets, local.pets, sortDesc),
          solidarity: mergeById(remoteSolidarity, local.solidarity, sortDesc),
        }));
      },
      handleSnapshotError
    ),
    onSnapshot(
      query(collection(db, 'ecoPoints'), limit(30)),
      (snap) => {
        const remote = snap.docs.map((d) => ({ ...(d.data() as EcoPoint), id: d.id }));
        applyMergedUpdate((local) => ({
          ...local,
          ecoPoints: mergeById(remote, local.ecoPoints),
        }));
      },
      handleSnapshotError
    ),
    onSnapshot(
      query(collection(db, 'comments'), limit(250)),
      (snap) => {
        const remote = snap.docs.map((d) => ({ ...(d.data() as CommunityComment), id: d.id }));
        applyMergedUpdate((local) => ({
          ...local,
          comments: mergeById(remote, local.comments, sortAsc),
        }));
      },
      handleSnapshotError
    ),
  ];

  return () => {
    localListeners.delete(localCb);
    window.removeEventListener('storage', onStorage);
    bc?.close();
    unsubs.forEach((u) => u());
  };
}

// ---------------------------------------------------------------------------
// Citizen Authentication & Profile Operations
// ---------------------------------------------------------------------------
export interface AuthResult {
  user: CitizenUser;
  cloudError?: CloudSyncError;
  cloudSyncPromise?: Promise<CloudSyncError | undefined>;
}

export async function registerCitizen(input: {
  name: string;
  phone: string;
  zone: string;
  pin: string;
  allowWhatsApp: boolean;
}): Promise<AuthResult> {
  const cleanName = input.name.trim();
  const cleanPhone = normalizeGuatemalanPhone(input.phone);
  const cleanPin = input.pin.trim();

  if (cleanName.length < 2) {
    throw new AuthValidationError('Ingresa tu nombre completo (mínimo 2 caracteres).');
  }
  if (!/^\d{8}$/.test(cleanPhone)) {
    throw new AuthValidationError('El teléfono debe tener exactamente 8 dígitos de Guatemala.');
  }
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new AuthValidationError('El PIN de seguridad debe tener exactamente 4 dígitos numéricos.');
  }

  const localStoreBefore = readLocalStore();
  if (localStoreBefore.users.some((u) => u.phone === cleanPhone)) {
    throw new AuthValidationError(
      'Este número de teléfono ya está registrado. Inicia sesión con tu PIN.'
    );
  }

  const db = getFirestoreClient();
  let cloudCheckError: CloudSyncError | undefined;
  if (db) {
    try {
      const existing = await withTimeout(
        getDocs(query(collection(db, 'users'), where('phone', '==', cleanPhone), limit(1))),
        FIREBASE_READ_TIMEOUT_MS
      );
      if (!existing.empty) {
        throw new AuthValidationError(
          'Este número de teléfono ya está registrado en la nube. Inicia sesión con tu PIN.'
        );
      }
    } catch (err) {
      if (err instanceof AuthValidationError) throw err;
      cloudCheckError = extractFirebaseError(err);
      logCloudIssue('Error al verificar teléfono', cloudCheckError, err);
    }
  }

  const salt = createSalt();
  const pinHash = await hashPin(cleanPin, salt);
  const welcomeTx: PointTransaction = {
    id: createId('tx'),
    label: 'Bono de bienvenida por registro vecinal',
    amount: 50,
    date: 'Hoy',
  };

  const created: CitizenUser = stripUndefined({
    id: createId('usr'),
    name: cleanName,
    phone: cleanPhone,
    zone: input.zone,
    pinHash,
    pinSalt: salt,
    allowWhatsApp: input.allowWhatsApp,
    points: 50,
    lifetimePoints: 50,
    redeemedCoupons: [],
    pointHistory: [welcomeTx],
    createdAt: new Date().toLocaleDateString('es-GT'),
  });

  // Optimistic local persistence
  const latestStore = readLocalStore();
  writeLocalStore({
    ...latestStore,
    users: [created, ...latestStore.users],
  });
  saveActiveUserId(created.id);
  saveSessionUser(created);

  // Sync to Firestore `users` with setDoc in background so UI transitions immediately
  const cloudSyncPromise = syncDocToFirestore('users', created.id, created).then(
    (cloudWriteError) =>
      cloudWriteError ??
      (cloudCheckError?.code !== 'firestore/timeout' ? cloudCheckError : undefined)
  );
  return { user: created, cloudSyncPromise };
}

export async function loginCitizen(phone: string, pin: string): Promise<AuthResult> {
  const cleanPhone = normalizeGuatemalanPhone(phone);
  const cleanPin = pin.trim();

  if (!/^\d{8}$/.test(cleanPhone)) {
    throw new AuthValidationError('Ingresa los 8 dígitos de tu teléfono registrado.');
  }
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new AuthValidationError('Ingresa tu PIN de 4 dígitos.');
  }

  let matched: CitizenUser | undefined = readLocalStore().users.find(
    (u) => u.phone === cleanPhone
  );
  let cloudError: CloudSyncError | undefined;

  const db = getFirestoreClient();
  if (db) {
    try {
      const snap = await withTimeout(
        getDocs(query(collection(db, 'users'), where('phone', '==', cleanPhone), limit(1))),
        FIREBASE_READ_TIMEOUT_MS
      );
      if (!snap.empty) {
        matched = { ...(snap.docs[0].data() as CitizenUser), id: snap.docs[0].id };
      }
    } catch (err) {
      cloudError = extractFirebaseError(err);
      logCloudIssue('Error al buscar usuario', cloudError, err);
    }
  }

  if (!matched) {
    throw new AuthValidationError(
      'No encontramos una cuenta con ese número. Regístrate como vecino nuevo.'
    );
  }

  const attemptHash = await hashPin(cleanPin, matched.pinSalt);
  if (attemptHash !== matched.pinHash) {
    throw new AuthValidationError('PIN incorrecto. Verifica tus 4 dígitos e intenta de nuevo.');
  }

  ensureUserInLocalStore(matched);
  saveActiveUserId(matched.id);
  saveSessionUser(matched);
  return { user: matched, cloudError };
}

export async function updateCitizenProfile(
  userId: string,
  updates: { name: string; phone: string; zone: string; allowWhatsApp: boolean }
): Promise<{ updatedUser: CitizenUser | null; cloudError?: CloudSyncError }> {
  const cleanName = updates.name.trim();
  const cleanPhone = normalizeGuatemalanPhone(updates.phone);
  if (cleanName.length < 2) throw new AuthValidationError('Nombre inválido.');
  if (!/^\d{8}$/.test(cleanPhone)) throw new AuthValidationError('Teléfono debe tener 8 dígitos.');

  const store = readLocalStore();
  if (store.users.some((u) => u.id !== userId && u.phone === cleanPhone)) {
    throw new AuthValidationError('Otro vecino ya utiliza ese número telefónico.');
  }

  let updatedUser: CitizenUser | null = null;
  writeLocalStore({
    ...store,
    users: store.users.map((u) => {
      if (u.id !== userId) return u;
      updatedUser = {
        ...u,
        name: cleanName,
        phone: cleanPhone,
        zone: updates.zone,
        allowWhatsApp: updates.allowWhatsApp,
      };
      return updatedUser;
    }),
  });

  if (!updatedUser) {
    const currentSession = loadSessionUser();
    if (currentSession && currentSession.id === userId) {
      updatedUser = {
        ...currentSession,
        name: cleanName,
        phone: cleanPhone,
        zone: updates.zone,
        allowWhatsApp: updates.allowWhatsApp,
      };
    }
  }

  if (updatedUser) {
    saveSessionUser(updatedUser);
  }

  const payload = updatedUser ?? {
    id: userId,
    name: cleanName,
    phone: cleanPhone,
    zone: updates.zone,
    allowWhatsApp: updates.allowWhatsApp,
  };
  const db = getFirestoreClient();
  let cloudError: CloudSyncError | undefined;
  if (db) {
    try {
      await withTimeout(
        setDoc(doc(db, 'users', userId), stripUndefined(payload), { merge: true }),
        FIREBASE_WRITE_TIMEOUT_MS
      );
    } catch (err) {
      cloudError = extractFirebaseError(err);
      logCloudIssue('Error al actualizar perfil', cloudError, err);
    }
  }

  return { updatedUser, cloudError };
}

export function logoutCitizen(): void {
  saveActiveUserId(null);
  saveSessionUser(null);
}

// ---------------------------------------------------------------------------
// Helper to apply Puntos Resuelve locally (immediate) & in Firestore
// ---------------------------------------------------------------------------
function applyUserPointsLocally(user: CitizenUser, delta: number, label: string): CitizenUser {
  const tx: PointTransaction = {
    id: createId('tx'),
    label,
    amount: delta,
    date: 'Ahora',
  };

  ensureUserInLocalStore(user);
  const store = readLocalStore();
  let updatedUser: CitizenUser = {
    ...user,
    points: Math.max(0, user.points + delta),
    lifetimePoints: user.lifetimePoints + Math.max(0, delta),
    pointHistory: [tx, ...user.pointHistory].slice(0, 25),
  };

  writeLocalStore({
    ...store,
    users: store.users.map((u) => {
      if (u.id !== user.id) return u;
      updatedUser = {
        ...u,
        points: Math.max(0, u.points + delta),
        lifetimePoints: u.lifetimePoints + Math.max(0, delta),
        pointHistory: [tx, ...u.pointHistory].slice(0, 25),
      };
      return updatedUser;
    }),
  });
  saveSessionUser(updatedUser);
  return updatedUser;
}

// ---------------------------------------------------------------------------
// Community Publications, Comments & Gamification (Optimistic + setDoc)
// ---------------------------------------------------------------------------
export function createReport(
  user: CitizenUser,
  draft: {
    category: CivicReport['category'];
    zone: string;
    description: string;
    coords: string;
  }
): {
  report: CivicReport;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const report = stripUndefined<CivicReport>({
    id: createId('rep'),
    category: draft.category,
    zone: draft.zone,
    description: draft.description.trim(),
    coords: draft.coords,
    status: 'Recibido',
    createdAt: 'Justo ahora',
    createdAtMs: Date.now(),
    author: user.name,
    authorId: user.id,
    authorZone: user.zone,
    authorPhone: user.allowWhatsApp ? user.phone : undefined,
    allowWhatsApp: user.allowWhatsApp,
    supports: 1,
    supportedByUserIds: [user.id],
  });

  // 1. Millisecond-0 localStorage + localListeners update
  const store = readLocalStore();
  writeLocalStore({
    ...store,
    reports: [report, ...store.reports],
  });
  const updatedUser = applyUserPointsLocally(
    user,
    20,
    `Reporte ciudadano: ${draft.category} (${draft.zone})`
  );

  // 2. Real Firestore persistence (`reports` and `users`)
  const syncPromise = Promise.all([
    syncDocToFirestore('reports', report.id, report),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([reportErr, userErr]) => reportErr ?? userErr);

  return { report, updatedUser, syncPromise };
}

export function supportReport(
  user: CitizenUser,
  reportId: string
): {
  supported: boolean;
  updatedUser?: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const store = readLocalStore();
  const target = store.reports.find((r) => r.id === reportId);
  if (!target || target.supportedByUserIds?.includes(user.id)) {
    return { supported: false, syncPromise: Promise.resolve(undefined) };
  }

  const updatedReport: CivicReport = stripUndefined({
    ...target,
    supports: target.supports + 1,
    supportedByUserIds: [...(target.supportedByUserIds ?? []), user.id],
  });

  writeLocalStore({
    ...store,
    reports: store.reports.map((r) => (r.id === reportId ? updatedReport : r)),
  });
  const updatedUser = applyUserPointsLocally(user, 5, `Apoyo vecinal a reporte en ${target.zone}`);

  const syncPromise = Promise.all([
    syncDocToFirestore('reports', updatedReport.id, updatedReport),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([repErr, userErr]) => repErr ?? userErr);

  return { supported: true, updatedUser, syncPromise };
}

export function cycleReportStatus(reportId: string): {
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const nextOf = (s: CivicReport['status']): CivicReport['status'] =>
    s === 'Recibido' ? 'En proceso' : s === 'En proceso' ? 'Resuelto' : 'Recibido';

  const store = readLocalStore();
  const target = store.reports.find((r) => r.id === reportId);
  if (!target) {
    return { syncPromise: Promise.resolve(undefined) };
  }

  const updatedReport: CivicReport = { ...target, status: nextOf(target.status) };
  writeLocalStore({
    ...store,
    reports: store.reports.map((r) => (r.id === reportId ? updatedReport : r)),
  });

  const syncPromise = syncDocToFirestore('reports', reportId, updatedReport);
  return { syncPromise };
}

export function createTrafficAlert(
  user: CitizenUser,
  draft: Omit<TrafficAlert, 'id' | 'updatedAt' | 'createdAtMs' | 'authorName'>
): {
  alert: TrafficAlert;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const alert = stripUndefined<TrafficAlert>({
    ...draft,
    id: createId('traf'),
    updatedAt: 'Actualizado ahora',
    createdAtMs: Date.now(),
    authorName: user.name,
  });

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    trafficAlerts: [alert, ...store.trafficAlerts],
  });
  const updatedUser = applyUserPointsLocally(user, 15, `Alerta vial en ${draft.corridor}`);

  const syncPromise = Promise.all([
    syncDocToFirestore('trafficAlerts', alert.id, alert),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([aErr, uErr]) => aErr ?? uErr);

  return { alert, updatedUser, syncPromise };
}

export function createBusiness(
  user: CitizenUser,
  draft: Omit<
    LocalBusiness,
    'id' | 'verified' | 'rating' | 'createdAtMs' | 'authorId' | 'allowWhatsApp'
  >
): {
  business: LocalBusiness;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const business = stripUndefined<LocalBusiness>({
    ...draft,
    id: createId('biz'),
    phone: normalizeGuatemalanPhone(draft.phone) || user.phone,
    verified: true,
    rating: 5.0,
    authorId: user.id,
    allowWhatsApp: user.allowWhatsApp,
    createdAtMs: Date.now(),
  });

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    businesses: [business, ...store.businesses],
  });
  const updatedUser = applyUserPointsLocally(user, 20, `Registro de comercio local: ${draft.name}`);

  const syncPromise = Promise.all([
    syncDocToFirestore('businesses', business.id, business),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([bErr, uErr]) => bErr ?? uErr);

  return { business, updatedUser, syncPromise };
}

export function createPetPost(
  user: CitizenUser,
  draft: {
    type: PetPost['type'];
    petName: string;
    species: PetPost['species'];
    zone: string;
    description: string;
    contactPhone: string;
  }
): {
  pet: PetPost;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const accentColor =
    draft.type === 'Perdida' ? '#F59E0B' : draft.type === 'Adopción' ? '#10B981' : '#0055FF';
  const pet = stripUndefined<PetPost>({
    ...draft,
    id: createId('pet'),
    contactPhone: normalizeGuatemalanPhone(draft.contactPhone) || user.phone,
    postedAt: 'Justo ahora',
    createdAtMs: Date.now(),
    accentColor,
    authorId: user.id,
    authorName: user.name,
    authorZone: user.zone,
    allowWhatsApp: user.allowWhatsApp,
  });

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    pets: [pet, ...store.pets],
  });
  const updatedUser = applyUserPointsLocally(
    user,
    30,
    `Alerta solidaria Huellitas: ${draft.petName}`
  );

  const syncPromise = Promise.all([
    syncDocToFirestore('mutual_aid', pet.id, { ...pet, aidKind: 'pet' }),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([pErr, uErr]) => pErr ?? uErr);

  return { pet, updatedUser, syncPromise };
}

export function createSolidarityItem(
  user: CitizenUser,
  draft: {
    mode: SolidarityItem['mode'];
    title: string;
    category: SolidarityItem['category'];
    zone: string;
    description: string;
    contactPhone: string;
  }
): {
  item: SolidarityItem;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const item = stripUndefined<SolidarityItem>({
    ...draft,
    id: createId('sol'),
    contactPhone: normalizeGuatemalanPhone(draft.contactPhone) || user.phone,
    postedAt: 'Justo ahora',
    createdAtMs: Date.now(),
    claimed: false,
    authorId: user.id,
    authorName: user.name,
    authorZone: user.zone,
    allowWhatsApp: user.allowWhatsApp,
  });

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    solidarity: [item, ...store.solidarity],
  });
  const updatedUser = applyUserPointsLocally(user, 30, `Banco Solidario: ${draft.title}`);

  const syncPromise = Promise.all([
    syncDocToFirestore('mutual_aid', item.id, { ...item, aidKind: 'solidarity' }),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([sErr, uErr]) => sErr ?? uErr);

  return { item, updatedUser, syncPromise };
}

export function toggleSolidarityClaim(itemId: string): {
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const store = readLocalStore();
  const target = store.solidarity.find((item) => item.id === itemId);
  if (!target) {
    return { syncPromise: Promise.resolve(undefined) };
  }

  const updatedItem: SolidarityItem = { ...target, claimed: !target.claimed };
  writeLocalStore({
    ...store,
    solidarity: store.solidarity.map((item) => (item.id === itemId ? updatedItem : item)),
  });

  const syncPromise = syncDocToFirestore('mutual_aid', itemId, {
    ...updatedItem,
    aidKind: 'solidarity',
  });
  return { syncPromise };
}

export function addComment(
  user: CitizenUser,
  targetType: CommentTargetType,
  targetId: string,
  text: string
): {
  comment: CommunityComment | null;
  updatedUser?: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const cleanText = text.trim();
  if (!cleanText) {
    return { comment: null, syncPromise: Promise.resolve(undefined) };
  }

  const comment = stripUndefined<CommunityComment>({
    id: createId('cmt'),
    targetType,
    targetId,
    authorId: user.id,
    authorName: user.name,
    authorZone: user.zone,
    text: cleanText.slice(0, 400),
    createdAt: 'Justo ahora',
    createdAtMs: Date.now(),
  });

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    comments: [...store.comments, comment],
  });
  const updatedUser = applyUserPointsLocally(user, 5, 'Comentario vecinal de apoyo');

  const syncPromise = Promise.all([
    syncDocToFirestore('comments', comment.id, comment),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([cErr, uErr]) => cErr ?? uErr);

  return { comment, updatedUser, syncPromise };
}

export function logRecycling(
  user: CitizenUser,
  ecoPointId: string,
  material: string,
  kg: number
): {
  earned: number;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  const earned = 30;
  const store = readLocalStore();
  let updatedEcoPoint: EcoPoint | undefined;

  writeLocalStore({
    ...store,
    ecoPoints: store.ecoPoints.map((e) => {
      if (e.id !== ecoPointId) return e;
      updatedEcoPoint = { ...e, totalKgCollected: e.totalKgCollected + kg };
      return updatedEcoPoint;
    }),
  });

  const updatedUser = applyUserPointsLocally(
    user,
    earned,
    `Reciclaje ${kg} kg de ${material} (${updatedEcoPoint?.name ?? 'Ecopunto'})`
  );

  const ecoLogId = createId('eco');
  const ecoLogPayload = {
    id: ecoLogId,
    userId: user.id,
    userName: user.name,
    userZone: user.zone,
    ecoPointId,
    ecoPointName: updatedEcoPoint?.name ?? 'Ecopunto Villa Nueva',
    material,
    kg,
    pointsEarned: earned,
    createdAt: new Date().toLocaleDateString('es-GT'),
    createdAtMs: Date.now(),
  };

  const syncPromise = Promise.all([
    syncDocToFirestore('eco_logs', ecoLogId, ecoLogPayload),
    updatedEcoPoint
      ? syncDocToFirestore('ecoPoints', ecoPointId, updatedEcoPoint)
      : Promise.resolve(undefined),
    syncDocToFirestore('users', updatedUser.id, updatedUser),
  ]).then(([logErr, epErr, uErr]) => logErr ?? epErr ?? uErr);

  return { earned, updatedUser, syncPromise };
}

export function redeemReward(
  user: CitizenUser,
  reward: RewardCoupon
): {
  code: string;
  updatedUser: CitizenUser;
  syncPromise: Promise<CloudSyncError | undefined>;
} {
  if (user.points < reward.cost) {
    throw new Error('No tienes suficientes Puntos Resuelve para este cupón.');
  }
  const uniqueCode = `VN-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
  const coupon = {
    id: createId('cpn'),
    couponId: reward.id,
    title: reward.title,
    partner: reward.partner,
    code: uniqueCode,
    redeemedAt: 'Hoy',
  };
  const tx: PointTransaction = {
    id: createId('tx'),
    label: `Canje de cupón: ${reward.title}`,
    amount: -reward.cost,
    date: 'Hoy',
  };

  ensureUserInLocalStore(user);
  const store = readLocalStore();
  let updatedUser: CitizenUser = {
    ...user,
    points: user.points - reward.cost,
    redeemedCoupons: [coupon, ...user.redeemedCoupons],
    pointHistory: [tx, ...user.pointHistory].slice(0, 25),
  };

  writeLocalStore({
    ...store,
    users: store.users.map((u) => {
      if (u.id !== user.id) return u;
      updatedUser = {
        ...u,
        points: u.points - reward.cost,
        redeemedCoupons: [coupon, ...u.redeemedCoupons],
        pointHistory: [tx, ...u.pointHistory].slice(0, 25),
      };
      return updatedUser;
    }),
  });
  saveSessionUser(updatedUser);

  const syncPromise = syncDocToFirestore('users', updatedUser.id, updatedUser);
  return { code: uniqueCode, updatedUser, syncPromise };
}

export function resetLocalDemoStore(): void {
  saveActiveUserId(null);
  saveSessionUser(null);
  writeLocalStore(INITIAL_COMMUNITY_STORE);
}
