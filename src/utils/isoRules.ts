import type {
  AuditAction,
  DocStatus,
  DocType,
  DisposalMethod,
  IsoDocument,
  IsoDocumentFormInput,
  IsoRecord,
  IsoRecordFormInput,
  IsoStandard,
  RecordStatus,
} from '../types/iso';

// Blueprint validation constants — kept strictly synchronized with firebase-blueprint.json
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DOC_CODE_PATTERN = /^[A-Z0-9]+-[A-Z0-9]+-[0-9]{2,4}$/;
export const RECORD_CODE_PATTERN = /^[A-Z0-9-]+$/;

export const ISO_STANDARDS: readonly IsoStandard[] = [
  'ISO 9001:2015',
  'ISO 14001:2015',
  'ISO/IEC 17025:2017',
] as const;

export const DOC_TYPES: readonly DocType[] = [
  'level_1_manual',
  'level_2_procedure',
  'level_3_instruction',
  'level_4_form',
] as const;

export const DOC_STATUS_LABELS: Record<DocStatus, string> = {
  draft: 'Bản nháp',
  pending_review: 'Chờ phê duyệt',
  effective: 'Hiệu lực',
  obsolete: 'Hết hiệu lực',
};

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  level_1_manual: 'Cấp 1 · Sổ tay / Chính sách',
  level_2_procedure: 'Cấp 2 · Quy trình (QT)',
  level_3_instruction: 'Cấp 3 · Hướng dẫn CV (HD)',
  level_4_form: 'Cấp 4 · Biểu mẫu (BM)',
};

export const DOC_TYPE_SHORT: Record<DocType, string> = {
  level_1_manual: 'Sổ tay',
  level_2_procedure: 'Quy trình',
  level_3_instruction: 'Hướng dẫn',
  level_4_form: 'Biểu mẫu',
};

export const DOC_TYPE_PREFIX: Record<DocType, string> = {
  level_1_manual: 'ST',
  level_2_procedure: 'QT',
  level_3_instruction: 'HD',
  level_4_form: 'BM',
};

export const RECORD_STATUS_LABELS: Record<RecordStatus, string> = {
  active: 'Đang lưu trữ',
  pending_disposal: 'Chờ hủy',
  archived: 'Lưu kho lịch sử',
  disposed: 'Đã hủy',
};

export const DISPOSAL_METHOD_LABELS: Record<DisposalMethod, string> = {
  shred: 'Hủy giấy (Cắt vụn)',
  secure_delete: 'Xóa vĩnh viễn dữ liệu số',
  archive_permanent: 'Lưu trữ vĩnh viễn',
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  doc_created: 'Tạo tài liệu mới',
  doc_updated: 'Cập nhật nội dung',
  doc_submitted: 'Gửi phê duyệt',
  doc_approved: 'Phê duyệt ban hành',
  doc_rejected: 'Trả về chỉnh sửa',
  doc_revised: 'Tạo phiên bản mới',
  doc_reviewed: 'Xác nhận rà soát định kỳ',
  doc_obsoleted: 'Thu hồi lỗi thời',
  doc_deleted: 'Xóa bản nháp',
  record_created: 'Ghi nhận hồ sơ',
  record_updated: 'Cập nhật hồ sơ',
  record_disposed: 'Hủy hồ sơ hết hạn',
  workspace_seeded: 'Khởi tạo dữ liệu mẫu',
};

export const DEPARTMENTS: readonly string[] = [
  'Ban Giám đốc',
  'Phòng Chất lượng (QA/QC)',
  'Phòng Sản xuất',
  'Phòng Kỹ thuật',
  'Phòng Hành chính - Nhân sự',
  'Phòng Mua hàng - Kho vận',
  'Phòng Công nghệ thông tin',
  'Phòng Môi trường & An toàn (HSE)',
  'Phòng Thử nghiệm & Hiệu chuẩn (Lab)',
  'Lab Hoá',
  'Lab Sinh',
] as const;

export const ALLOWED_DOC_TRANSITIONS: Record<DocStatus, readonly DocStatus[]> = {
  draft: ['pending_review'],
  pending_review: ['effective', 'draft'],
  effective: ['draft', 'obsolete'],
  obsolete: [],
};

export function canTransitionStatus(from: DocStatus, to: DocStatus): boolean {
  return ALLOWED_DOC_TRANSITIONS[from].includes(to);
}

export function formatRevision(revision: number): string {
  const safe = Math.max(0, Math.floor(revision));
  return `Rev.${String(safe).padStart(2, '0')}`;
}

export function nextRevisionNumber(currentRevision: number): number {
  return Math.max(0, Math.floor(currentRevision)) + 1;
}

export function todayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsToDate(isoDate: string, months: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return '';
  const [y, m, d] = parts;
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d, lastDayOfTargetMonth));
  const ry = target.getUTCFullYear();
  const rm = String(target.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(target.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function addYearsToDate(isoDate: string, years: number): string {
  return addMonthsToDate(isoDate, years * 12);
}

export function formatVietnameseDate(isoDate: string): string {
  if (!isoDate) return '—';
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatVietnameseDateTime(isoString: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function daysUntilDate(targetIsoDate: string, fromDate: string = todayIsoDate()): number | null {
  if (!targetIsoDate) return null;
  const t = Date.parse(`${targetIsoDate.slice(0, 10)}T00:00:00Z`);
  const f = Date.parse(`${fromDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t) || Number.isNaN(f)) return null;
  return Math.round((t - f) / (1000 * 60 * 60 * 24));
}

export type ReviewUrgency = 'overdue' | 'due_30' | 'due_90' | 'ok' | 'none';

export function classifyReviewUrgency(
  nextReviewDate: string,
  status: DocStatus,
  fromDate: string = todayIsoDate(),
): ReviewUrgency {
  if (status !== 'effective' || !nextReviewDate) return 'none';
  const days = daysUntilDate(nextReviewDate, fromDate);
  if (days === null) return 'none';
  if (days < 0) return 'overdue';
  if (days <= 30) return 'due_30';
  if (days <= 90) return 'due_90';
  return 'ok';
}

export function isRecordDueForDisposal(
  record: Pick<IsoRecord, 'status' | 'disposalDueDate' | 'disposalMethod'>,
  fromDate: string = todayIsoDate(),
): boolean {
  if (record.status === 'disposed' || record.disposalMethod === 'archive_permanent') {
    return false;
  }
  const days = daysUntilDate(record.disposalDueDate, fromDate);
  return days !== null && days <= 90;
}

export function validateDocumentInput(
  input: IsoDocumentFormInput,
  existingCodes: string[] = [],
  currentCode?: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const normalizedCode = input.code.trim().toUpperCase();

  if (!normalizedCode) {
    errors.code = 'Vui lòng nhập mã tài liệu.';
  } else if (normalizedCode.length < 1 || normalizedCode.length > 32) {
    errors.code = 'Mã tài liệu phải dài từ 1 đến 32 ký tự.';
  } else {
    const duplicate = existingCodes.some(
      (c) => c.toUpperCase() === normalizedCode && c.toUpperCase() !== (currentCode || '').toUpperCase(),
    );
    if (duplicate) {
      errors.code = 'Mã tài liệu này đã tồn tại trong danh mục.';
    }
  }

  const title = input.title.trim();
  if (!title) {
    errors.title = 'Vui lòng nhập tên tài liệu.';
  } else if (title.length < 3 || title.length > 180) {
    errors.title = 'Tên tài liệu phải từ 3 đến 180 ký tự.';
  }

  if (!ISO_STANDARDS.includes(input.standard)) {
    errors.standard = 'Tiêu chuẩn ISO không hợp lệ.';
  }

  if (!DOC_TYPES.includes(input.docType)) {
    errors.docType = 'Cấp tài liệu không hợp lệ.';
  }

  const clause = input.clause.trim();
  if (!clause || clause.length > 32) {
    errors.clause = 'Vui lòng nhập điều khoản ISO áp dụng (tối đa 32 ký tự).';
  }

  const department = input.department.trim();
  if (!department || department.length > 80) {
    errors.department = 'Vui lòng chọn bộ phận chủ quản.';
  }

  const authorName = input.authorName.trim();
  if (!authorName || authorName.length > 100) {
    errors.authorName = 'Vui lòng nhập người phê duyệt (tối đa 100 ký tự).';
  }

  if (
    !Number.isInteger(input.reviewCycleMonths) ||
    input.reviewCycleMonths < 1 ||
    input.reviewCycleMonths > 120
  ) {
    errors.reviewCycleMonths = 'Chu kỳ rà soát phải từ 1 đến 120 tháng.';
  }

  if (input.summary.length > 1200) {
    errors.summary = 'Tóm tắt nội dung tối đa 1.200 ký tự.';
  }
  if (input.scope.length > 400) {
    errors.scope = 'Phạm vi áp dụng tối đa 400 ký tự.';
  }
  if (input.changeNote.length > 500) {
    errors.changeNote = 'Ghi chú thay đổi tối đa 500 ký tự.';
  }
  if (input.storageLocation.length > 200) {
    errors.storageLocation = 'Vị trí lưu trữ tối đa 200 ký tự.';
  }

  return errors;
}

export function validateRecordInput(
  input: IsoRecordFormInput,
  existingCodes: string[] = [],
  currentCode?: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const code = input.recordCode.trim().toUpperCase();

  if (!code) {
    errors.recordCode = 'Vui lòng nhập mã hồ sơ.';
  } else if (code.length < 1 || code.length > 40) {
    errors.recordCode = 'Mã hồ sơ phải dài từ 1 đến 40 ký tự.';
  } else {
    const duplicate = existingCodes.some(
      (c) => c.toUpperCase() === code && c.toUpperCase() !== (currentCode || '').toUpperCase(),
    );
    if (duplicate) {
      errors.recordCode = 'Mã hồ sơ này đã tồn tại.';
    }
  }

  const title = input.title.trim();
  if (!title || title.length < 3 || title.length > 180) {
    errors.title = 'Tên hồ sơ phải từ 3 đến 180 ký tự.';
  }

  if (!ISO_STANDARDS.includes(input.standard)) {
    errors.standard = 'Tiêu chuẩn ISO không hợp lệ.';
  }

  if (!input.department.trim() || input.department.trim().length > 80) {
    errors.department = 'Vui lòng chọn phòng ban lưu giữ.';
  }

  if (!input.storageLocation.trim() || input.storageLocation.trim().length > 160) {
    errors.storageLocation = 'Vui lòng nhập nơi lưu trữ hồ sơ (VD: Tủ A-02 / Kho số).';
  }

  if (
    !Number.isInteger(input.retentionYears) ||
    input.retentionYears < 1 ||
    input.retentionYears > 100
  ) {
    errors.retentionYears = 'Thời hạn lưu trữ phải từ 1 đến 100 năm.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.recordDate)) {
    errors.recordDate = 'Ngày lập hồ sơ không hợp lệ.';
  }

  if (!input.custodian.trim() || input.custodian.trim().length > 100) {
    errors.custodian = 'Vui lòng nhập người phụ trách lưu trữ.';
  }

  if (input.linkedDocCode.length > 32) {
    errors.linkedDocCode = 'Mã tài liệu liên kết tối đa 32 ký tự.';
  }
  if (input.notes.length > 600) {
    errors.notes = 'Ghi chú tối đa 600 ký tự.';
  }

  return errors;
}

export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildDocumentsCsv(docs: IsoDocument[]): string {
  const headers = [
    'Mã tài liệu',
    'Tên tài liệu',
    'Tiêu chuẩn ISO',
    'Cấp tài liệu',
    'Điều khoản',
    'Phòng ban',
    'Phiên bản',
    'Trạng thái',
    'Người biên soạn',
    'Người phê duyệt',
    'Ngày hiệu lực',
    'Ngày rà soát tiếp theo',
    'Vị trí lưu trữ',
  ];
  const rows = docs.map((d) =>
    [
      d.code,
      d.title,
      d.standard,
      DOC_TYPE_SHORT[d.docType],
      d.clause,
      d.department,
      formatRevision(d.revision),
      DOC_STATUS_LABELS[d.status],
      d.authorName,
      d.approverName || '—',
      formatVietnameseDate(d.effectiveDate),
      formatVietnameseDate(d.nextReviewDate),
      d.storageLocation,
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );
  return `\uFEFF${[headers.map(sanitizeCsvCell).join(','), ...rows].join('\n')}`;
}

export function buildRecordsCsv(records: IsoRecord[]): string {
  const headers = [
    'Mã hồ sơ',
    'Tên hồ sơ',
    'Tài liệu liên kết',
    'Tiêu chuẩn ISO',
    'Phòng ban',
    'Nơi lưu trữ',
    'Thời hạn (năm)',
    'Ngày lập',
    'Hạn xử lý / hủy',
    'Phương thức xử lý',
    'Trạng thái',
    'Người phụ trách',
  ];
  const rows = records.map((r) =>
    [
      r.recordCode,
      r.title,
      r.linkedDocCode || '—',
      r.standard,
      r.department,
      r.storageLocation,
      r.retentionYears,
      formatVietnameseDate(r.recordDate),
      formatVietnameseDate(r.disposalDueDate),
      DISPOSAL_METHOD_LABELS[r.disposalMethod],
      RECORD_STATUS_LABELS[r.status],
      r.custodian,
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );
  return `\uFEFF${[headers.map(sanitizeCsvCell).join(','), ...rows].join('\n')}`;
}

export interface DashboardMetrics {
  totalDocs: number;
  effectiveDocs: number;
  pendingApprovalDocs: number;
  draftDocs: number;
  obsoleteDocs: number;
  reviewDueSoonDocs: number;
  overdueReviewDocs: number;
  totalRecords: number;
  activeRecords: number;
  disposalDueRecords: number;
  byStandard: Array<{ standard: IsoStandard; count: number; pct: number }>;
  byType: Array<{ docType: DocType; label: string; count: number; pct: number }>;
}

export function computeDashboardMetrics(
  docs: IsoDocument[],
  records: IsoRecord[],
  fromDate: string = todayIsoDate(),
): DashboardMetrics {
  const activeCatalogDocs = docs.filter((d) => d.status !== 'obsolete');
  const totalDocs = docs.length;
  const effectiveDocs = docs.filter((d) => d.status === 'effective').length;
  const pendingApprovalDocs = docs.filter((d) => d.status === 'pending_review').length;
  const draftDocs = docs.filter((d) => d.status === 'draft').length;
  const obsoleteDocs = docs.filter((d) => d.status === 'obsolete').length;

  let reviewDueSoonDocs = 0;
  let overdueReviewDocs = 0;
  for (const d of docs) {
    const urgency = classifyReviewUrgency(d.nextReviewDate, d.status, fromDate);
    if (urgency === 'overdue') {
      overdueReviewDocs += 1;
      reviewDueSoonDocs += 1;
    } else if (urgency === 'due_30' || urgency === 'due_90') {
      reviewDueSoonDocs += 1;
    }
  }

  const totalRecords = records.length;
  const activeRecords = records.filter((r) => r.status === 'active').length;
  const disposalDueRecords = records.filter((r) => isRecordDueForDisposal(r, fromDate)).length;

  const denom = Math.max(1, activeCatalogDocs.length);
  const byStandard = ISO_STANDARDS.map((standard) => {
    const count = activeCatalogDocs.filter((d) => d.standard === standard).length;
    return { standard, count, pct: Math.round((count / denom) * 100) };
  });

  const byType = DOC_TYPES.map((docType) => {
    const count = activeCatalogDocs.filter((d) => d.docType === docType).length;
    return { docType, label: DOC_TYPE_SHORT[docType], count, pct: Math.round((count / denom) * 100) };
  });

  return {
    totalDocs,
    effectiveDocs,
    pendingApprovalDocs,
    draftDocs,
    obsoleteDocs,
    reviewDueSoonDocs,
    overdueReviewDocs,
    totalRecords,
    activeRecords,
    disposalDueRecords,
    byStandard,
    byType,
  };
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}_${ts}_${rand}`;
}
