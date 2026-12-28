import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  CalendarClock,
  CheckSquare,
  FilePlus2,
  FileText,
  FolderArchive,
  FolderPlus,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ApprovalsView } from './components/ApprovalsView';
import { AuditTrailView } from './components/AuditTrailView';
import { AuthGateView } from './components/AuthGateView';
import { DashboardView } from './components/DashboardView';
import { DocumentDrawer } from './components/DocumentDrawer';
import { DocumentModal } from './components/DocumentModal';
import { DocumentsView } from './components/DocumentsView';
import { PrintDocumentModal } from './components/PrintDocumentModal';
import { RecordModal } from './components/RecordModal';
import { RecordsView } from './components/RecordsView';
import { ReviewsView } from './components/ReviewsView';
import { auth, googleProvider } from './lib/firebase';
import {
  ensureFirebaseWorkspace,
  fbCreateDocument,
  fbCreateRecord,
  fbDeleteDraftDocument,
  fbUpdateDocument,
  fbUpdateRecord,
  loadFirebaseRevisions,
  loadFirebaseWorkspaceData,
  loadOrInitLocalState,
  saveLocalState,
  seedFirebaseWorkspace,
  type LocalWorkspaceState,
} from './services/isoRepository';
import type {
  AppView,
  AuditAction,
  AuditLog,
  DocumentRevision,
  IsoDocument,
  IsoDocumentFormInput,
  IsoRecord,
  IsoRecordFormInput,
  RecordStatus,
  StorageMode,
  UserProfile,
  Workspace,
} from './types/iso';
import {
  addMonthsToDate,
  addYearsToDate,
  canTransitionStatus,
  formatRevision,
  generateSafeId,
  nextRevisionNumber,
  todayIsoDate,
} from './utils/isoRules';

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  title: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Tổng quan', title: 'Tổng quan hệ thống ISO', icon: LayoutDashboard },
  { id: 'documents', label: 'Danh mục tài liệu', title: 'Danh mục Tài liệu Tổng (DM-TL)', icon: FileText },
  { id: 'records', label: 'Hồ sơ lưu trữ', title: 'Sổ theo dõi Hồ sơ Lưu trữ (HS-LT)', icon: FolderArchive },
  { id: 'approvals', label: 'Phê duyệt', title: 'Hàng đợi phê duyệt ban hành', icon: CheckSquare },
  { id: 'reviews', label: 'Hạn rà soát', title: 'Lịch rà soát định kỳ & hạn lưu trữ', icon: CalendarClock },
  { id: 'audit', label: 'Nhật ký kiểm soát', title: 'Nhật ký kiểm soát truy vết', icon: History },
];

function shouldAutoStartDemo(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' || params.get('demo') === '1';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode | null>(() =>
    shouldAutoStartDemo() ? 'local' : null,
  );
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [documents, setDocuments] = useState<IsoDocument[]>([]);
  const [localRevisions, setLocalRevisions] = useState<DocumentRevision[]>([]);
  const [drawerRevisions, setDrawerRevisions] = useState<DocumentRevision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [records, setRecords] = useState<IsoRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [view, setView] = useState<AppView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<IsoDocument | null>(null);
  const [printDoc, setPrintDoc] = useState<IsoDocument | null>(null);
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<IsoRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    setToast({ text, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const actorName = useMemo(() => {
    if (storageMode === 'local') return 'Quản lý chất lượng (Demo)';
    return profile?.displayName || firebaseUser?.displayName || firebaseUser?.email || 'Người dùng';
  }, [storageMode, profile, firebaseUser]);

  const ownerId = useMemo(() => {
    if (storageMode === 'local') return workspace?.ownerId || 'local_preview_user';
    return firebaseUser?.uid || '';
  }, [storageMode, workspace, firebaseUser]);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) || null,
    [documents, selectedDocId],
  );

  // Sync local preview state helper
  const persistLocal = useCallback(
    (next: {
      workspace?: Workspace;
      documents?: IsoDocument[];
      revisions?: DocumentRevision[];
      records?: IsoRecord[];
      auditLogs?: AuditLog[];
    }) => {
      const ws = next.workspace ?? workspace;
      if (!ws) return;
      const state: LocalWorkspaceState = {
        workspace: ws,
        documents: next.documents ?? documents,
        revisions: next.revisions ?? localRevisions,
        records: next.records ?? records,
        auditLogs: next.auditLogs ?? auditLogs,
      };
      saveLocalState(state);
    },
    [workspace, documents, localRevisions, records, auditLogs],
  );

  const enterLocalDemo = useCallback(() => {
    const local = loadOrInitLocalState();
    setWorkspace(local.workspace);
    setDocuments(local.documents);
    setLocalRevisions(local.revisions);
    setRecords(local.records);
    setAuditLogs(local.auditLogs);
    setProfile({
      uid: local.workspace.ownerId,
      displayName: 'Quản lý chất lượng (Demo)',
      email: 'demo@hoso-iso.local',
      department: 'Phòng Chất lượng (QA/QC)',
      defaultWorkspaceId: local.workspace.id,
      createdAt: local.workspace.createdAt,
      updatedAt: local.workspace.updatedAt,
    });
    setStorageMode('local');
    setAuthError(null);
  }, []);

  // Load Firebase workspace data
  const refreshFirebaseData = useCallback(async (ws: Workspace, uid: string) => {
    const data = await loadFirebaseWorkspaceData(ws, uid);
    setWorkspace(data.workspace);
    setDocuments(data.documents);
    setRecords(data.records);
    setAuditLogs(data.auditLogs);
  }, []);

  // Initialize autostart local mode if requested via query param
  useEffect(() => {
    if (storageMode === 'local' && !workspace) {
      enterLocalDemo();
    }
  }, [storageMode, workspace, enterLocalDemo]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setStorageMode('firebase');
        setLoadingData(true);
        try {
          const { profile: p, workspace: ws } = await ensureFirebaseWorkspace({
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
          });
          setProfile(p);
          setWorkspace(ws);
          await refreshFirebaseData(ws, user.uid);
        } catch (err) {
          console.error(err);
          setAuthError('Không thể tải không gian dữ liệu Firestore. Vui lòng thử lại.');
        } finally {
          setLoadingData(false);
        }
      }
    });
    return unsub;
  }, [refreshFirebaseData]);

  // Load revisions whenever a document is opened in the drawer or print modal
  const loadRevisionsForDoc = useCallback(
    async (docId: string) => {
      if (storageMode === 'local') {
        const list = localRevisions
          .filter((r) => r.docId === docId)
          .sort((a, b) => b.revision - a.revision);
        setDrawerRevisions(list);
        return;
      }
      if (!workspace || !ownerId) return;
      setLoadingRevisions(true);
      try {
        const list = await loadFirebaseRevisions(workspace.id, docId, ownerId);
        setDrawerRevisions(list);
      } catch (err) {
        console.error(err);
        showToast('Không thể tải lịch sử sửa đổi của tài liệu.', 'error');
      } finally {
        setLoadingRevisions(false);
      }
    },
    [storageMode, localRevisions, workspace, ownerId, showToast],
  );

  useEffect(() => {
    if (selectedDocId) {
      void loadRevisionsForDoc(selectedDocId);
    } else {
      setDrawerRevisions([]);
    }
  }, [selectedDocId, loadRevisionsForDoc]);

  const handleSignInGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Đã hủy đăng nhập Google.');
      } else {
        setAuthError('Đăng nhập Google không thành công. Bạn có thể thử lại hoặc dùng chế độ cục bộ.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    if (storageMode === 'firebase') {
      await signOut(auth);
    }
    setStorageMode(null);
    setWorkspace(null);
    setDocuments([]);
    setRecords([]);
    setAuditLogs([]);
    setSelectedDocId(null);
    setView('dashboard');
  };

  const handleSeedFirebase = async () => {
    if (!workspace || !ownerId || storageMode !== 'firebase') return;
    setSeeding(true);
    try {
      await seedFirebaseWorkspace(workspace, ownerId);
      const updatedWs = { ...workspace, seeded: true };
      await refreshFirebaseData(updatedWs, ownerId);
      showToast('Đã khởi tạo bộ dữ liệu mẫu ISO thành công.');
    } catch (err) {
      console.error(err);
      showToast('Không thể nạp dữ liệu mẫu. Vui lòng thử lại.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const appendLocalAudit = (action: AuditAction, targetCode: string, targetTitle: string, details: string): AuditLog => ({
    id: generateSafeId('log'),
    ownerId,
    workspaceId: workspace?.id || 'ws_local_demo',
    action,
    targetCode,
    targetTitle,
    actorName,
    details,
    createdAt: new Date().toISOString(),
  });

  // Document CRUD & Lifecycle transitions
  const handleSaveDocument = async (input: IsoDocumentFormInput) => {
    if (!workspace || !ownerId) return;
    setBusy(true);
    const nowIso = new Date().toISOString();
    try {
      if (editingDoc) {
        if (editingDoc.status !== 'draft') {
          showToast('Chỉ được chỉnh sửa trực tiếp tài liệu ở trạng thái Bản nháp.', 'error');
          return;
        }
        const patch = {
          code: input.code,
          title: input.title,
          standard: input.standard,
          docType: input.docType,
          clause: input.clause,
          department: input.department,
          authorName: input.authorName,
          reviewCycleMonths: input.reviewCycleMonths,
          summary: input.summary,
          scope: input.scope,
          changeNote: input.changeNote,
          storageLocation: input.storageLocation,
        };
        if (storageMode === 'firebase') {
          await fbUpdateDocument(
            workspace.id,
            editingDoc.id,
            ownerId,
            input.code,
            input.title,
            patch,
            { action: 'doc_updated', actorName, details: input.changeNote || 'Cập nhật thông tin bản nháp.' },
          );
          await refreshFirebaseData(workspace, ownerId);
        } else {
          const nextDocs = documents.map((d) =>
            d.id === editingDoc.id ? { ...d, ...patch, updatedAt: nowIso } : d,
          );
          const log = appendLocalAudit(
            'doc_updated',
            input.code,
            input.title,
            input.changeNote || 'Cập nhật thông tin bản nháp.',
          );
          const nextLogs = [log, ...auditLogs];
          setDocuments(nextDocs);
          setAuditLogs(nextLogs);
          persistLocal({ documents: nextDocs, auditLogs: nextLogs });
        }
        showToast(`Đã cập nhật tài liệu ${input.code}.`);
      } else {
        const newDoc: IsoDocument = {
          id: generateSafeId('doc'),
          ownerId,
          workspaceId: workspace.id,
          code: input.code,
          title: input.title,
          standard: input.standard,
          docType: input.docType,
          clause: input.clause,
          department: input.department,
          revision: 0,
          status: 'draft',
          authorName: input.authorName,
          approverName: '',
          effectiveDate: '',
          reviewCycleMonths: input.reviewCycleMonths,
          nextReviewDate: '',
          summary: input.summary,
          scope: input.scope,
          changeNote: input.changeNote || 'Biên soạn dự thảo ban đầu.',
          storageLocation: input.storageLocation,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        if (storageMode === 'firebase') {
          await fbCreateDocument(newDoc, {
            action: 'doc_created',
            actorName,
            details: `Khởi tạo bản nháp ${newDoc.code} (Rev.00).`,
          });
          await refreshFirebaseData(workspace, ownerId);
        } else {
          const newRev: DocumentRevision = {
            id: generateSafeId('rev'),
            ownerId,
            docId: newDoc.id,
            revision: 0,
            changeNote: newDoc.changeNote,
            authorName: newDoc.authorName,
            approverName: '',
            effectiveDate: '',
            statusSnapshot: 'draft',
            createdAt: nowIso,
          };
          const log = appendLocalAudit(
            'doc_created',
            newDoc.code,
            newDoc.title,
            `Khởi tạo bản nháp ${newDoc.code} (Rev.00).`,
          );
          const nextDocs = [newDoc, ...documents];
          const nextRevs = [newRev, ...localRevisions];
          const nextLogs = [log, ...auditLogs];
          setDocuments(nextDocs);
          setLocalRevisions(nextRevs);
          setAuditLogs(nextLogs);
          persistLocal({ documents: nextDocs, revisions: nextRevs, auditLogs: nextLogs });
        }
        showToast(`Đã tạo bản nháp tài liệu ${newDoc.code}.`);
      }
      setDocModalOpen(false);
      setEditingDoc(null);
    } catch (err) {
      console.error(err);
      showToast('Không thể lưu tài liệu. Vui lòng kiểm tra lại thông tin.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const applyDocTransition = async (
    isoDoc: IsoDocument,
    opts: {
      nextStatus: IsoDocument['status'];
      patch: Partial<IsoDocument>;
      action: AuditAction;
      details: string;
      addRevision?: boolean;
      revisionNote?: string;
      toastMessage: string;
    },
  ) => {
    if (!workspace || !ownerId) return;
    if (opts.nextStatus !== isoDoc.status && !canTransitionStatus(isoDoc.status, opts.nextStatus)) {
      showToast('Chuyển đổi trạng thái không hợp lệ theo quy trình ISO.', 'error');
      return;
    }
    setBusy(true);
    const nowIso = new Date().toISOString();
    const newRev: DocumentRevision | undefined = opts.addRevision
      ? {
          id: generateSafeId('rev'),
          ownerId,
          docId: isoDoc.id,
          revision: opts.patch.revision ?? isoDoc.revision,
          changeNote: (opts.revisionNote || opts.details).slice(0, 500),
          authorName: isoDoc.authorName,
          approverName: opts.patch.approverName ?? isoDoc.approverName,
          effectiveDate: opts.patch.effectiveDate ?? isoDoc.effectiveDate,
          statusSnapshot: opts.nextStatus,
          createdAt: nowIso,
        }
      : undefined;

    try {
      if (storageMode === 'firebase') {
        await fbUpdateDocument(
          workspace.id,
          isoDoc.id,
          ownerId,
          isoDoc.code,
          isoDoc.title,
          opts.patch as Record<string, unknown>,
          { action: opts.action, actorName, details: opts.details },
          newRev,
        );
        await refreshFirebaseData(workspace, ownerId);
      } else {
        const nextDocs = documents.map((d) =>
          d.id === isoDoc.id ? { ...d, ...opts.patch, updatedAt: nowIso } : d,
        );
        const nextRevs = newRev ? [newRev, ...localRevisions] : localRevisions;
        const log = appendLocalAudit(opts.action, isoDoc.code, isoDoc.title, opts.details);
        const nextLogs = [log, ...auditLogs];
        setDocuments(nextDocs);
        setLocalRevisions(nextRevs);
        setAuditLogs(nextLogs);
        if (selectedDocId === isoDoc.id && newRev) {
          setDrawerRevisions((prev) => [newRev, ...prev]);
        }
        persistLocal({ documents: nextDocs, revisions: nextRevs, auditLogs: nextLogs });
      }
      if (selectedDocId === isoDoc.id && storageMode === 'firebase') {
        await loadRevisionsForDoc(isoDoc.id);
      }
      showToast(opts.toastMessage);
    } catch (err) {
      console.error(err);
      showToast('Không thể cập nhật trạng thái tài liệu.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitForReview = async (isoDoc: IsoDocument, note: string) => {
    await applyDocTransition(isoDoc, {
      nextStatus: 'pending_review',
      patch: { status: 'pending_review', changeNote: note },
      action: 'doc_submitted',
      details: `Gửi phê duyệt ${formatRevision(isoDoc.revision)}: ${note}`,
      addRevision: true,
      revisionNote: note,
      toastMessage: `Đã gửi ${isoDoc.code} vào hàng đợi phê duyệt.`,
    });
  };

  const handleApproveDoc = async (isoDoc: IsoDocument, note: string) => {
    const today = todayIsoDate();
    const nextReview = addMonthsToDate(today, isoDoc.reviewCycleMonths);
    await applyDocTransition(isoDoc, {
      nextStatus: 'effective',
      patch: {
        status: 'effective',
        approverName: actorName.slice(0, 100),
        effectiveDate: today,
        nextReviewDate: nextReview,
      },
      action: 'doc_approved',
      details: `Phê duyệt ban hành ${formatRevision(isoDoc.revision)}. ${note}`,
      addRevision: true,
      revisionNote: note,
      toastMessage: `Đã phê duyệt ban hành ${isoDoc.code} (${formatRevision(isoDoc.revision)}).`,
    });
  };

  const handleRejectDoc = async (isoDoc: IsoDocument, reason: string) => {
    await applyDocTransition(isoDoc, {
      nextStatus: 'draft',
      patch: { status: 'draft', changeNote: `Yêu cầu sửa: ${reason}`.slice(0, 500) },
      action: 'doc_rejected',
      details: `Trả về chỉnh sửa: ${reason}`,
      addRevision: true,
      revisionNote: `Yêu cầu sửa: ${reason}`,
      toastMessage: `Đã trả ${isoDoc.code} về Bản nháp để chỉnh sửa.`,
    });
  };

  const handleCreateRevision = async (isoDoc: IsoDocument, note: string) => {
    const nextRev = nextRevisionNumber(isoDoc.revision);
    await applyDocTransition(isoDoc, {
      nextStatus: 'draft',
      patch: {
        revision: nextRev,
        status: 'draft',
        changeNote: note,
        approverName: '',
      },
      action: 'doc_revised',
      details: `Khởi tạo phiên bản sửa đổi ${formatRevision(nextRev)}: ${note}`,
      addRevision: true,
      revisionNote: note,
      toastMessage: `Đã tạo phiên bản ${formatRevision(nextRev)} cho ${isoDoc.code}.`,
    });
  };

  const handleConfirmReview = async (isoDoc: IsoDocument, note: string) => {
    const today = todayIsoDate();
    const nextReview = addMonthsToDate(today, isoDoc.reviewCycleMonths);
    await applyDocTransition(isoDoc, {
      nextStatus: 'effective',
      patch: {
        nextReviewDate: nextReview,
        changeNote: note,
      },
      action: 'doc_reviewed',
      details: `Xác nhận rà soát định kỳ, gia hạn đến ${nextReview}. ${note}`,
      toastMessage: `Đã xác nhận rà soát định kỳ cho ${isoDoc.code}.`,
    });
  };

  const handleObsoleteDoc = async (isoDoc: IsoDocument, reason: string) => {
    await applyDocTransition(isoDoc, {
      nextStatus: 'obsolete',
      patch: {
        status: 'obsolete',
        changeNote: `Thu hồi lỗi thời: ${reason}`.slice(0, 500),
      },
      action: 'doc_obsoleted',
      details: `Thu hồi và đóng dấu hết hiệu lực: ${reason}`,
      addRevision: true,
      revisionNote: `Thu hồi lỗi thời: ${reason}`,
      toastMessage: `Đã thu hồi và đánh dấu Hết hiệu lực cho ${isoDoc.code}.`,
    });
  };

  const handleDeleteDraft = async (isoDoc: IsoDocument) => {
    if (!workspace || !ownerId || isoDoc.status !== 'draft') return;
    setBusy(true);
    try {
      if (storageMode === 'firebase') {
        await fbDeleteDraftDocument(
          workspace.id,
          isoDoc.id,
          ownerId,
          isoDoc.code,
          isoDoc.title,
          actorName,
        );
        await refreshFirebaseData(workspace, ownerId);
      } else {
        const nextDocs = documents.filter((d) => d.id !== isoDoc.id);
        const log = appendLocalAudit(
          'doc_deleted',
          isoDoc.code,
          isoDoc.title,
          'Đã xóa bản nháp tài liệu khỏi danh mục.',
        );
        const nextLogs = [log, ...auditLogs];
        setDocuments(nextDocs);
        setAuditLogs(nextLogs);
        persistLocal({ documents: nextDocs, auditLogs: nextLogs });
      }
      setSelectedDocId(null);
      showToast(`Đã xóa bản nháp ${isoDoc.code}.`);
    } catch (err) {
      console.error(err);
      showToast('Không thể xóa bản nháp.', 'error');
    } finally {
      setBusy(false);
    }
  };

  // Records CRUD
  const handleSaveRecord = async (input: IsoRecordFormInput) => {
    if (!workspace || !ownerId) return;
    setBusy(true);
    const nowIso = new Date().toISOString();
    const disposalDueDate = addYearsToDate(input.recordDate, input.retentionYears);
    try {
      if (editingRecord) {
        const patch = {
          title: input.title,
          linkedDocCode: input.linkedDocCode,
          standard: input.standard,
          department: input.department,
          storageLocation: input.storageLocation,
          retentionYears: input.retentionYears,
          recordDate: input.recordDate,
          disposalDueDate,
          disposalMethod: input.disposalMethod,
          custodian: input.custodian,
          notes: input.notes,
        };
        if (storageMode === 'firebase') {
          await fbUpdateRecord(
            workspace.id,
            editingRecord.id,
            ownerId,
            editingRecord.recordCode,
            input.title,
            patch,
            { action: 'record_updated', actorName, details: 'Cập nhật thông tin lưu trữ hồ sơ.' },
          );
          await refreshFirebaseData(workspace, ownerId);
        } else {
          const nextRecs = records.map((r) =>
            r.id === editingRecord.id ? { ...r, ...patch, updatedAt: nowIso } : r,
          );
          const log = appendLocalAudit(
            'record_updated',
            editingRecord.recordCode,
            input.title,
            'Cập nhật thông tin lưu trữ hồ sơ.',
          );
          const nextLogs = [log, ...auditLogs];
          setRecords(nextRecs);
          setAuditLogs(nextLogs);
          persistLocal({ records: nextRecs, auditLogs: nextLogs });
        }
        showToast(`Đã cập nhật hồ sơ ${editingRecord.recordCode}.`);
      } else {
        const newRec: IsoRecord = {
          id: generateSafeId('rec'),
          ownerId,
          workspaceId: workspace.id,
          recordCode: input.recordCode,
          title: input.title,
          linkedDocCode: input.linkedDocCode,
          standard: input.standard,
          department: input.department,
          storageLocation: input.storageLocation,
          retentionYears: input.retentionYears,
          recordDate: input.recordDate,
          disposalDueDate,
          disposalMethod: input.disposalMethod,
          status: 'active',
          custodian: input.custodian,
          notes: input.notes,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        if (storageMode === 'firebase') {
          await fbCreateRecord(newRec, actorName);
          await refreshFirebaseData(workspace, ownerId);
        } else {
          const nextRecs = [newRec, ...records];
          const log = appendLocalAudit(
            'record_created',
            newRec.recordCode,
            newRec.title,
            `Ghi nhận hồ sơ lưu trữ ${newRec.retentionYears} năm tại ${newRec.storageLocation}.`,
          );
          const nextLogs = [log, ...auditLogs];
          setRecords(nextRecs);
          setAuditLogs(nextLogs);
          persistLocal({ records: nextRecs, auditLogs: nextLogs });
        }
        showToast(`Đã ghi nhận hồ sơ ${newRec.recordCode}.`);
      }
      setRecModalOpen(false);
      setEditingRecord(null);
    } catch (err) {
      console.error(err);
      showToast('Không thể lưu hồ sơ lưu trữ.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordStatusChange = async (
    record: IsoRecord,
    status: RecordStatus,
    note: string,
  ) => {
    if (!workspace || !ownerId || record.status === 'disposed') return;
    setBusy(true);
    const nowIso = new Date().toISOString();
    const action: AuditAction = status === 'disposed' ? 'record_disposed' : 'record_updated';
    try {
      if (storageMode === 'firebase') {
        await fbUpdateRecord(
          workspace.id,
          record.id,
          ownerId,
          record.recordCode,
          record.title,
          { status, notes: note.slice(0, 600) },
          { action, actorName, details: note },
        );
        await refreshFirebaseData(workspace, ownerId);
      } else {
        const nextRecs = records.map((r) =>
          r.id === record.id
            ? { ...r, status, notes: note.slice(0, 600), updatedAt: nowIso }
            : r,
        );
        const log = appendLocalAudit(action, record.recordCode, record.title, note);
        const nextLogs = [log, ...auditLogs];
        setRecords(nextRecs);
        setAuditLogs(nextLogs);
        persistLocal({ records: nextRecs, auditLogs: nextLogs });
      }
      showToast(
        status === 'disposed'
          ? `Đã xác nhận hủy hồ sơ ${record.recordCode}.`
          : `Đã cập nhật trạng thái hồ sơ ${record.recordCode}.`,
      );
    } catch (err) {
      console.error(err);
      showToast('Không thể cập nhật trạng thái hồ sơ.', 'error');
    } finally {
      setBusy(false);
    }
  };

  // Show loading while auth resolves (skip if user already chose local demo mode)
  if (!authReady && storageMode !== 'local') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-600">Đang khởi động hệ thống HồSơ ISO...</div>
      </div>
    );
  }

  if (!storageMode) {
    return (
      <AuthGateView
        onSignInGoogle={handleSignInGoogle}
        onEnterLocalDemo={enterLocalDemo}
        signingIn={signingIn}
        errorMessage={authError}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === view) || NAV_ITEMS[0];
  const pendingCount = documents.filter((d) => d.status === 'pending_review').length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-800">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            HồSơ ISO
          </span>
        </div>

        <nav aria-label="Điều hướng chính" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.id === 'approvals' && pendingCount > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-blue-100' : 'text-amber-400'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <div className="text-xs font-medium text-white truncate">{actorName}</div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {storageMode === 'local' ? 'Chế độ dùng thử cục bộ' : profile?.email}
            </div>
          </div>

          {storageMode === 'local' && (
            <button
              type="button"
              onClick={handleSignInGoogle}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Đồng bộ Google
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {storageMode === 'local' ? 'Thoát chế độ dùng thử' : 'Đăng xuất'}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-slate-900 text-slate-200 flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-lg font-bold text-white">HồSơ ISO</span>
              <button
                type="button"
                aria-label="Đóng menu điều hướng"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Điều hướng di động" className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setView(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                      active ? 'bg-blue-700 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.id === 'approvals' && pendingCount > 0 && (
                      <span className="font-mono text-xs tabular-nums">{pendingCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800 space-y-2">
              <div className="text-xs font-medium text-white px-2">{actorName}</div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {storageMode === 'local' ? 'Thoát chế độ dùng thử' : 'Đăng xuất'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="hidden sm:inline truncate max-w-[460px]">
                  {workspace?.organizationName || 'Hệ thống QMS'}
                </span>
                <span className="hidden sm:inline" aria-hidden="true">/</span>
                <span className="text-slate-700 font-medium whitespace-nowrap">
                  {currentNav.label}
                </span>
              </div>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
                {currentNav.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {view === 'records' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setRecModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderPlus className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Ghi nhận hồ sơ</span>
                <span className="sm:hidden">Thêm HS</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingDoc(null);
                  setDocModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Thêm tài liệu</span>
                <span className="sm:hidden">Thêm TL</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {storageMode === 'local' && (
            <div className="mb-5 px-4 py-2.5 bg-white border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Đang xem ở <strong className="text-slate-900">chế độ cục bộ</strong> · Mọi thay đổi được lưu trên trình duyệt này.
              </span>
              <button
                type="button"
                onClick={handleSignInGoogle}
                className="font-medium text-blue-700 hover:underline self-start sm:self-auto whitespace-nowrap cursor-pointer"
              >
                Đăng nhập Google để đồng bộ đám mây
              </button>
            </div>
          )}

          {loadingData ? (
            <div className="space-y-4">
              <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {view === 'dashboard' && (
                <DashboardView
                  documents={documents}
                  records={records}
                  auditLogs={auditLogs}
                  onNavigate={setView}
                  onSelectDocument={(doc) => setSelectedDocId(doc.id)}
                  onOpenNewDoc={() => {
                    setEditingDoc(null);
                    setDocModalOpen(true);
                  }}
                  onSeedWorkspace={storageMode === 'firebase' ? handleSeedFirebase : undefined}
                  seeding={seeding}
                  isEmptyFreshWorkspace={storageMode === 'firebase' && !workspace?.seeded}
                />
              )}

              {view === 'documents' && (
                <DocumentsView
                  documents={documents}
                  onSelectDocument={(doc) => setSelectedDocId(doc.id)}
                  onOpenNewDoc={() => {
                    setEditingDoc(null);
                    setDocModalOpen(true);
                  }}
                />
              )}

              {view === 'records' && (
                <RecordsView
                  records={records}
                  busy={busy}
                  onOpenNewRecord={() => {
                    setEditingRecord(null);
                    setRecModalOpen(true);
                  }}
                  onEditRecord={(rec) => {
                    setEditingRecord(rec);
                    setRecModalOpen(true);
                  }}
                  onChangeStatus={handleRecordStatusChange}
                />
              )}

              {view === 'approvals' && (
                <ApprovalsView
                  documents={documents}
                  auditLogs={auditLogs}
                  busy={busy}
                  onSelectDocument={(doc) => setSelectedDocId(doc.id)}
                  onApprove={handleApproveDoc}
                  onReject={handleRejectDoc}
                />
              )}

              {view === 'reviews' && (
                <ReviewsView
                  documents={documents}
                  records={records}
                  busy={busy}
                  onSelectDocument={(doc) => setSelectedDocId(doc.id)}
                  onConfirmReview={handleConfirmReview}
                />
              )}

              {view === 'audit' && <AuditTrailView auditLogs={auditLogs} />}
            </>
          )}
        </main>
      </div>

      {/* Drawers & Modals */}
      <DocumentDrawer
        document={selectedDoc}
        revisions={drawerRevisions}
        loadingRevisions={loadingRevisions}
        busy={busy}
        onClose={() => setSelectedDocId(null)}
        onEdit={(doc) => {
          setEditingDoc(doc);
          setDocModalOpen(true);
        }}
        onPrint={(doc) => {
          setPrintDoc(doc);
          void loadRevisionsForDoc(doc.id);
        }}
        onSubmitForReview={handleSubmitForReview}
        onApprove={handleApproveDoc}
        onReject={handleRejectDoc}
        onCreateRevision={handleCreateRevision}
        onConfirmReview={handleConfirmReview}
        onObsolete={handleObsoleteDoc}
        onDeleteDraft={handleDeleteDraft}
      />

      <DocumentModal
        open={docModalOpen}
        editingDoc={editingDoc}
        existingCodes={documents.map((d) => d.code)}
        defaultAuthorName={actorName}
        submitting={busy}
        onClose={() => {
          setDocModalOpen(false);
          setEditingDoc(null);
        }}
        onSubmit={handleSaveDocument}
      />

      <RecordModal
        open={recModalOpen}
        editingRecord={editingRecord}
        existingCodes={records.map((r) => r.recordCode)}
        availableDocCodes={documents.map((d) => d.code)}
        defaultCustodian={actorName}
        submitting={busy}
        onClose={() => {
          setRecModalOpen(false);
          setEditingRecord(null);
        }}
        onSubmit={handleSaveRecord}
      />

      <PrintDocumentModal
        document={printDoc}
        organizationName={workspace?.organizationName || 'HồSơ ISO'}
        revisions={drawerRevisions}
        onClose={() => setPrintDoc(null)}
      />

      {/* Transient action feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg text-xs font-medium border shadow-md max-w-sm ${
            toast.kind === 'error'
              ? 'bg-red-50 text-red-800 border-red-200'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
