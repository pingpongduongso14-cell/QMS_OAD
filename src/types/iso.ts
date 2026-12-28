export type IsoStandard =
  | 'ISO 9001:2015'
  | 'ISO 14001:2015'
  | 'ISO/IEC 17025:2017';

export type DocType =
  | 'level_1_manual'
  | 'level_2_procedure'
  | 'level_3_instruction'
  | 'level_4_form';

export type DocStatus = 'draft' | 'pending_review' | 'effective' | 'obsolete';

export type RecordStatus =
  | 'active'
  | 'pending_disposal'
  | 'archived'
  | 'disposed';

export type DisposalMethod = 'shred' | 'secure_delete' | 'archive_permanent';

export type AuditAction =
  | 'doc_created'
  | 'doc_updated'
  | 'doc_submitted'
  | 'doc_approved'
  | 'doc_rejected'
  | 'doc_revised'
  | 'doc_reviewed'
  | 'doc_obsoleted'
  | 'doc_deleted'
  | 'record_created'
  | 'record_updated'
  | 'record_disposed'
  | 'workspace_seeded';

export type AppView =
  | 'dashboard'
  | 'documents'
  | 'records'
  | 'approvals'
  | 'reviews'
  | 'audit';

export type StorageMode = 'firebase' | 'local';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  department: string;
  defaultWorkspaceId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  organizationName: string;
  ownerId: string;
  seeded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IsoDocument {
  id: string;
  ownerId: string;
  workspaceId: string;
  code: string;
  title: string;
  standard: IsoStandard;
  docType: DocType;
  clause: string;
  department: string;
  revision: number;
  status: DocStatus;
  authorName: string;
  approverName: string;
  effectiveDate: string; // YYYY-MM-DD or '' when not yet effective
  reviewCycleMonths: number;
  nextReviewDate: string; // YYYY-MM-DD or '' when not yet effective
  summary: string;
  scope: string;
  changeNote: string;
  storageLocation: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRevision {
  id: string;
  ownerId: string;
  docId: string;
  revision: number;
  changeNote: string;
  authorName: string;
  approverName: string;
  effectiveDate: string;
  statusSnapshot: DocStatus;
  createdAt: string;
}

export interface IsoRecord {
  id: string;
  ownerId: string;
  workspaceId: string;
  recordCode: string;
  title: string;
  linkedDocCode: string;
  standard: IsoStandard;
  department: string;
  storageLocation: string;
  retentionYears: number;
  recordDate: string; // YYYY-MM-DD
  disposalDueDate: string; // YYYY-MM-DD
  disposalMethod: DisposalMethod;
  status: RecordStatus;
  custodian: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  ownerId: string;
  workspaceId: string;
  action: AuditAction;
  targetCode: string;
  targetTitle: string;
  actorName: string;
  details: string;
  createdAt: string;
}

export interface IsoDocumentFormInput {
  code: string;
  title: string;
  standard: IsoStandard;
  docType: DocType;
  clause: string;
  department: string;
  authorName: string;
  reviewCycleMonths: number;
  summary: string;
  scope: string;
  changeNote: string;
  storageLocation: string;
}

export interface IsoRecordFormInput {
  recordCode: string;
  title: string;
  linkedDocCode: string;
  standard: IsoStandard;
  department: string;
  storageLocation: string;
  retentionYears: number;
  recordDate: string;
  disposalMethod: DisposalMethod;
  custodian: string;
  notes: string;
}
