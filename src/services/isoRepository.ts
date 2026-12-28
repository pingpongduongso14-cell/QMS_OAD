import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { buildSeedBundle } from '../data/seedData';
import type {
  AuditAction,
  AuditLog,
  DocumentRevision,
  IsoDocument,
  IsoRecord,
  UserProfile,
  Workspace,
} from '../types/iso';
import { generateSafeId } from '../utils/isoRules';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export interface WorkspaceSnapshotData {
  workspace: Workspace;
  documents: IsoDocument[];
  records: IsoRecord[];
  auditLogs: AuditLog[];
}

export async function ensureFirebaseWorkspace(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<{ profile: UserProfile; workspace: Workspace }> {
  const userPath = `users/${user.uid}`;
  const defaultWsId = `ws_${user.uid.slice(0, 20)}`;
  const wsPath = `workspaces/${defaultWsId}`;

  let profile: UserProfile | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      const d = snap.data();
      profile = {
        uid: d.uid,
        displayName: d.displayName,
        email: d.email,
        department: d.department,
        defaultWorkspaceId: d.defaultWorkspaceId,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!profile) {
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Quản trị viên ISO').slice(0, 120);
    const email = (user.email || 'user@example.com').slice(0, 160);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        displayName,
        email,
        department: 'Phòng Chất lượng (QA/QC)',
        defaultWorkspaceId: defaultWsId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profile = {
        uid: user.uid,
        displayName,
        email,
        department: 'Phòng Chất lượng (QA/QC)',
        defaultWorkspaceId: defaultWsId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  }

  const wsId = profile.defaultWorkspaceId || defaultWsId;
  let workspace: Workspace | null = null;
  try {
    const wsSnap = await getDoc(doc(db, 'workspaces', wsId));
    if (wsSnap.exists()) {
      const d = wsSnap.data();
      workspace = {
        id: d.id,
        name: d.name,
        organizationName: d.organizationName,
        ownerId: d.ownerId,
        seeded: Boolean(d.seeded),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `workspaces/${wsId}`);
  }

  if (!workspace) {
    try {
      await setDoc(doc(db, 'workspaces', wsId), {
        id: wsId,
        name: 'Hệ thống QMS ISO',
        organizationName: profile.displayName,
        ownerId: user.uid,
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      workspace = {
        id: wsId,
        name: 'Hệ thống QMS ISO',
        organizationName: profile.displayName,
        ownerId: user.uid,
        seeded: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, wsPath);
    }
  }

  return { profile, workspace };
}

export async function loadFirebaseWorkspaceData(
  workspace: Workspace,
  ownerId: string,
): Promise<WorkspaceSnapshotData> {
  const docsPath = `workspaces/${workspace.id}/documents`;
  const recsPath = `workspaces/${workspace.id}/records`;
  const logsPath = `workspaces/${workspace.id}/auditLogs`;

  let documents: IsoDocument[] = [];
  let records: IsoRecord[] = [];
  let auditLogs: AuditLog[] = [];

  try {
    const q = query(
      collection(db, docsPath),
      where('ownerId', '==', ownerId),
      orderBy('updatedAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    documents = snap.docs.map((item) => {
      const d = item.data();
      return {
        id: d.id,
        ownerId: d.ownerId,
        workspaceId: d.workspaceId,
        code: d.code,
        title: d.title,
        standard: d.standard,
        docType: d.docType,
        clause: d.clause,
        department: d.department,
        revision: d.revision,
        status: d.status,
        authorName: d.authorName,
        approverName: d.approverName,
        effectiveDate: d.effectiveDate,
        reviewCycleMonths: d.reviewCycleMonths,
        nextReviewDate: d.nextReviewDate,
        summary: d.summary,
        scope: d.scope,
        changeNote: d.changeNote,
        storageLocation: d.storageLocation,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, docsPath);
  }

  try {
    const q = query(
      collection(db, recsPath),
      where('ownerId', '==', ownerId),
      orderBy('updatedAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    records = snap.docs.map((item) => {
      const d = item.data();
      return {
        id: d.id,
        ownerId: d.ownerId,
        workspaceId: d.workspaceId,
        recordCode: d.recordCode,
        title: d.title,
        linkedDocCode: d.linkedDocCode,
        standard: d.standard,
        department: d.department,
        storageLocation: d.storageLocation,
        retentionYears: d.retentionYears,
        recordDate: d.recordDate,
        disposalDueDate: d.disposalDueDate,
        disposalMethod: d.disposalMethod,
        status: d.status,
        custodian: d.custodian,
        notes: d.notes,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, recsPath);
  }

  try {
    const q = query(
      collection(db, logsPath),
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc'),
      limit(80),
    );
    const snap = await getDocs(q);
    auditLogs = snap.docs.map((item) => {
      const d = item.data();
      return {
        id: d.id,
        ownerId: d.ownerId,
        workspaceId: d.workspaceId,
        action: d.action,
        targetCode: d.targetCode,
        targetTitle: d.targetTitle,
        actorName: d.actorName,
        details: d.details,
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, logsPath);
  }

  return { workspace, documents, records, auditLogs };
}

export async function loadFirebaseRevisions(
  workspaceId: string,
  docId: string,
  ownerId: string,
): Promise<DocumentRevision[]> {
  const path = `workspaces/${workspaceId}/documents/${docId}/revisions`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      orderBy('revision', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((item) => {
      const d = item.data();
      return {
        id: d.id,
        ownerId: d.ownerId,
        docId: d.docId,
        revision: d.revision,
        changeNote: d.changeNote,
        authorName: d.authorName,
        approverName: d.approverName,
        effectiveDate: d.effectiveDate,
        statusSnapshot: d.statusSnapshot,
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function seedFirebaseWorkspace(
  workspace: Workspace,
  ownerId: string,
): Promise<void> {
  const bundle = buildSeedBundle(ownerId, workspace.id);
  const batch = writeBatch(db);

  try {
    for (const d of bundle.documents) {
      batch.set(doc(db, `workspaces/${workspace.id}/documents`, d.id), {
        ...d,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const rev of bundle.revisions) {
      batch.set(
        doc(db, `workspaces/${workspace.id}/documents/${rev.docId}/revisions`, rev.id),
        {
          ...rev,
          createdAt: serverTimestamp(),
        },
      );
    }
    for (const rec of bundle.records) {
      batch.set(doc(db, `workspaces/${workspace.id}/records`, rec.id), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const seedLog = bundle.auditLogs[bundle.auditLogs.length - 1];
    batch.set(doc(db, `workspaces/${workspace.id}/auditLogs`, seedLog.id), {
      ...seedLog,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workspaces', workspace.id), {
      seeded: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${workspace.id}`);
  }
}

export async function fbCreateDocument(
  isoDoc: IsoDocument,
  audit: { action: AuditAction; actorName: string; details: string },
): Promise<void> {
  const path = `workspaces/${isoDoc.workspaceId}/documents/${isoDoc.id}`;
  const revId = generateSafeId('rev');
  const logId = generateSafeId('log');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, path), {
      ...isoDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, `${path}/revisions/${revId}`), {
      id: revId,
      ownerId: isoDoc.ownerId,
      docId: isoDoc.id,
      revision: isoDoc.revision,
      changeNote: (isoDoc.changeNote || 'Khởi tạo bản nháp ban đầu.').slice(0, 500),
      authorName: isoDoc.authorName,
      approverName: '',
      effectiveDate: '',
      statusSnapshot: isoDoc.status,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, `workspaces/${isoDoc.workspaceId}/auditLogs/${logId}`), {
      id: logId,
      ownerId: isoDoc.ownerId,
      workspaceId: isoDoc.workspaceId,
      action: audit.action,
      targetCode: isoDoc.code,
      targetTitle: isoDoc.title,
      actorName: audit.actorName,
      details: audit.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fbUpdateDocument(
  workspaceId: string,
  docId: string,
  ownerId: string,
  code: string,
  title: string,
  patch: Record<string, unknown>,
  audit: { action: AuditAction; actorName: string; details: string },
  newRevision?: DocumentRevision,
): Promise<void> {
  const path = `workspaces/${workspaceId}/documents/${docId}`;
  const logId = generateSafeId('log');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    if (newRevision) {
      batch.set(doc(db, `${path}/revisions/${newRevision.id}`), {
        ...newRevision,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, `workspaces/${workspaceId}/auditLogs/${logId}`), {
      id: logId,
      ownerId,
      workspaceId,
      action: audit.action,
      targetCode: code,
      targetTitle: title,
      actorName: audit.actorName,
      details: audit.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fbDeleteDraftDocument(
  workspaceId: string,
  docId: string,
  ownerId: string,
  code: string,
  title: string,
  actorName: string,
): Promise<void> {
  const path = `workspaces/${workspaceId}/documents/${docId}`;
  const logId = generateSafeId('log');
  try {
    await deleteDoc(doc(db, path));
    await setDoc(doc(db, `workspaces/${workspaceId}/auditLogs/${logId}`), {
      id: logId,
      ownerId,
      workspaceId,
      action: 'doc_deleted',
      targetCode: code,
      targetTitle: title,
      actorName,
      details: 'Đã xóa bản nháp tài liệu khỏi danh mục.',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fbCreateRecord(
  record: IsoRecord,
  actorName: string,
): Promise<void> {
  const path = `workspaces/${record.workspaceId}/records/${record.id}`;
  const logId = generateSafeId('log');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, path), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, `workspaces/${record.workspaceId}/auditLogs/${logId}`), {
      id: logId,
      ownerId: record.ownerId,
      workspaceId: record.workspaceId,
      action: 'record_created',
      targetCode: record.recordCode,
      targetTitle: record.title,
      actorName,
      details: `Ghi nhận hồ sơ lưu trữ ${record.retentionYears} năm tại ${record.storageLocation}.`.slice(0, 500),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fbUpdateRecord(
  workspaceId: string,
  recordId: string,
  ownerId: string,
  recordCode: string,
  title: string,
  patch: Record<string, unknown>,
  audit: { action: AuditAction; actorName: string; details: string },
): Promise<void> {
  const path = `workspaces/${workspaceId}/records/${recordId}`;
  const logId = generateSafeId('log');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, path), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, `workspaces/${workspaceId}/auditLogs/${logId}`), {
      id: logId,
      ownerId,
      workspaceId,
      action: audit.action,
      targetCode: recordCode,
      targetTitle: title,
      actorName: audit.actorName,
      details: audit.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fbUpdateWorkspaceOrg(
  workspaceId: string,
  name: string,
  organizationName: string,
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, path), {
      name: name.slice(0, 120),
      organizationName: organizationName.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Local preview persistence (used when user chooses "Dùng thử không cần đăng nhập" or ?autostart=1)
const LOCAL_STORAGE_KEY = 'hoso_iso_local_state_v2';

export interface LocalWorkspaceState {
  workspace: Workspace;
  documents: IsoDocument[];
  revisions: DocumentRevision[];
  records: IsoRecord[];
  auditLogs: AuditLog[];
}

export function loadOrInitLocalState(): LocalWorkspaceState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalWorkspaceState;
      if (parsed && parsed.workspace && Array.isArray(parsed.documents)) {
        return parsed;
      }
    }
  } catch {
    // Fall through to seed
  }
  const ownerId = 'local_preview_user';
  const workspaceId = 'ws_local_demo';
  const seed = buildSeedBundle(ownerId, workspaceId);
  const initial: LocalWorkspaceState = {
    workspace: {
      id: workspaceId,
      name: 'Hệ thống Quản lý Tích hợp ISO',
      organizationName: 'Công ty TNHH Sản xuất Minh Việt (Bản dùng thử)',
      ownerId,
      seeded: true,
      createdAt: '2026-12-28T08:00:00.000Z',
      updatedAt: '2026-12-28T08:00:00.000Z',
    },
    ...seed,
  };
  saveLocalState(initial);
  return initial;
}

export function saveLocalState(state: LocalWorkspaceState): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
