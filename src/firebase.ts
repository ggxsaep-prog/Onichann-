import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  CustomStreamEntry,
  WatchHistoryEntry,
  WatchlistEntry,
  WatchlistStatus,
} from './types/anime';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase bağlantısı çevrimdışı görünüyor. Yapılandırmayı kontrol edin.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await upsertUserProfile(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item';
}

export async function upsertUserProfile(user: User): Promise<void> {
  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        uid,
        displayName: (user.displayName || 'Onichann İzleyicisi').slice(0, 80),
        ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
        preferredLanguage: 'tr',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserWatchlist(uid: string): Promise<WatchlistEntry[]> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/watchlist`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'watchlist'),
      where('userId', '==', safeUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        animeId: String(data.animeId),
        title: String(data.title),
        coverImage: String(data.coverImage),
        genre: String(data.genre),
        totalEpisodes: Number(data.totalEpisodes || 12),
        status: (data.status as WatchlistStatus) || 'planned',
        addedAtMs: data.addedAt?.toMillis?.() ?? Date.now(),
        updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWatchlistEntry(
  uid: string,
  entry: WatchlistEntry,
  isNew: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeAnimeId = sanitizeId(entry.animeId);
  const path = `users/${safeUid}/watchlist/${safeAnimeId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', safeUid, 'watchlist', safeAnimeId), {
        userId: safeUid,
        animeId: safeAnimeId,
        title: entry.title.slice(0, 200),
        coverImage: entry.coverImage.slice(0, 500),
        genre: entry.genre.slice(0, 60),
        totalEpisodes: Math.max(1, Math.min(5000, Math.round(entry.totalEpisodes))),
        status: entry.status,
        addedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        doc(db, 'users', safeUid, 'watchlist', safeAnimeId),
        {
          status: entry.status,
          title: entry.title.slice(0, 200),
          coverImage: entry.coverImage.slice(0, 500),
          genre: entry.genre.slice(0, 60),
          totalEpisodes: Math.max(1, Math.min(5000, Math.round(entry.totalEpisodes))),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeWatchlistEntry(uid: string, animeId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeAnimeId = sanitizeId(animeId);
  const path = `users/${safeUid}/watchlist/${safeAnimeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'watchlist', safeAnimeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserHistory(uid: string): Promise<WatchHistoryEntry[]> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/history`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'history'),
      where('userId', '==', safeUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          animeId: String(data.animeId),
          title: String(data.title),
          coverImage: String(data.coverImage),
          episodeNumber: Number(data.episodeNumber || 1),
          episodeTitle: String(data.episodeTitle || '1. Bölüm'),
          progressSeconds: Number(data.progressSeconds || 0),
          durationSeconds: Number(data.durationSeconds || 1440),
          updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHistoryEntry(
  uid: string,
  entry: WatchHistoryEntry
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeAnimeId = sanitizeId(entry.animeId);
  const path = `users/${safeUid}/history/${safeAnimeId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'history', safeAnimeId), {
      userId: safeUid,
      animeId: safeAnimeId,
      title: entry.title.slice(0, 200),
      coverImage: entry.coverImage.slice(0, 500),
      episodeNumber: Math.max(1, Math.min(5000, Math.round(entry.episodeNumber))),
      episodeTitle: entry.episodeTitle.slice(0, 200),
      progressSeconds: Math.max(0, Math.min(36000, Math.round(entry.progressSeconds))),
      durationSeconds: Math.max(1, Math.min(36000, Math.round(entry.durationSeconds))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserCustomStreams(uid: string): Promise<CustomStreamEntry[]> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/customStreams`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'customStreams'),
      where('userId', '==', safeUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        animeId: String(data.animeId),
        streamUrl: String(data.streamUrl),
        updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomStreamEntry(
  uid: string,
  animeId: string,
  streamUrl: string
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeAnimeId = sanitizeId(animeId);
  const path = `users/${safeUid}/customStreams/${safeAnimeId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'customStreams', safeAnimeId), {
      userId: safeUid,
      animeId: safeAnimeId,
      streamUrl: streamUrl.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCustomStreamEntry(uid: string, animeId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeAnimeId = sanitizeId(animeId);
  const path = `users/${safeUid}/customStreams/${safeAnimeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'customStreams', safeAnimeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
