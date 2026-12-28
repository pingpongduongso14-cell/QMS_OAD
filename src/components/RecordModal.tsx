import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  DisposalMethod,
  IsoRecord,
  IsoRecordFormInput,
  IsoStandard,
} from '../types/iso';
import {
  DISPOSAL_METHOD_LABELS,
  ISO_STANDARDS,
  addYearsToDate,
  formatVietnameseDate,
  todayIsoDate,
  validateRecordInput,
} from '../utils/isoRules';

const REC_DEPARTMENTS = ['Lab Sinh', 'Lab Hoá'] as const;

interface RecordModalProps {
  open: boolean;
  editingRecord: IsoRecord | null;
  existingCodes: string[];
  availableDocCodes: string[];
  defaultCustodian: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: IsoRecordFormInput) => Promise<void>;
}

const DEFAULT_FORM: IsoRecordFormInput = {
  recordCode: '',
  title: '',
  linkedDocCode: '',
  standard: 'ISO 9001:2015',
  department: REC_DEPARTMENTS[0],
  storageLocation: '',
  retentionYears: 5,
  recordDate: todayIsoDate(),
  disposalMethod: 'shred',
  custodian: '',
  notes: '',
};

export function RecordModal({
  open,
  editingRecord,
  existingCodes,
  availableDocCodes,
  defaultCustodian,
  submitting,
  onClose,
  onSubmit,
}: RecordModalProps) {
  const [form, setForm] = useState<IsoRecordFormInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingRecord) {
      setForm({
        recordCode: editingRecord.recordCode,
        title: editingRecord.title,
        linkedDocCode: editingRecord.linkedDocCode,
        standard: editingRecord.standard,
        department: REC_DEPARTMENTS.includes(editingRecord.department as (typeof REC_DEPARTMENTS)[number])
          ? editingRecord.department
          : REC_DEPARTMENTS[0],
        storageLocation: editingRecord.storageLocation,
        retentionYears: editingRecord.retentionYears,
        recordDate: editingRecord.recordDate,
        disposalMethod: editingRecord.disposalMethod,
        custodian: editingRecord.custodian,
        notes: editingRecord.notes,
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        recordDate: todayIsoDate(),
        custodian: defaultCustodian,
      });
    }
  }, [open, editingRecord, defaultCustodian]);

  if (!open) return null;

  const computedDueDate =
    /^\d{4}-\d{2}-\d{2}$/.test(form.recordDate) && form.retentionYears >= 1
      ? addYearsToDate(form.recordDate, form.retentionYears)
      : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateRecordInput(form, existingCodes, editingRecord?.recordCode);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    await onSubmit({
      ...form,
      recordCode: form.recordCode.trim(),
      title: form.title.trim(),
      linkedDocCode: form.linkedDocCode.trim().toUpperCase(),
      storageLocation: form.storageLocation.trim(),
      custodian: form.custodian.trim(),
      notes: form.notes.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rec-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="rec-modal-title" className="font-display text-lg font-semibold text-slate-900">
              {editingRecord ? `Cập nhật hồ sơ ${editingRecord.recordCode}` : 'Ghi nhận hồ sơ lưu trữ mới'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hồ sơ là bằng chứng khách quan xác nhận sự phù hợp theo chuẩn ISO.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại hồ sơ"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rec-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                Mã hồ sơ <span className="text-red-600">*</span>
              </label>
              <input
                id="rec-code"
                type="text"
                disabled={Boolean(editingRecord)}
                value={form.recordCode}
                onChange={(e) => setForm((f) => ({ ...f, recordCode: e.target.value }))}
                placeholder="VD: HS-TN-2026-01 hoặc mã tự do"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-500 ${
                  errors.recordCode ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.recordCode ? (
                <p className="text-xs text-red-600 mt-1">{errors.recordCode}</p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1">Định dạng văn bản tự do (1–40 ký tự)</p>
              )}
            </div>

            <div>
              <label htmlFor="rec-linked" className="block text-xs font-medium text-slate-700 mb-1.5">
                Liên kết tài liệu nguồn
              </label>
              <input
                id="rec-linked"
                type="text"
                list="iso-doc-codes"
                value={form.linkedDocCode}
                onChange={(e) => setForm((f) => ({ ...f, linkedDocCode: e.target.value.toUpperCase() }))}
                placeholder="VD: QT-CL-01"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <datalist id="iso-doc-codes">
                {availableDocCodes.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="rec-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Tên hồ sơ <span className="text-red-600">*</span>
            </label>
            <input
              id="rec-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="VD: Biên bản đánh giá nội bộ quý 4/2026"
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.title ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rec-standard" className="block text-xs font-medium text-slate-700 mb-1.5">
                Tiêu chuẩn ISO <span className="text-red-600">*</span>
              </label>
              <select
                id="rec-standard"
                value={form.standard}
                onChange={(e) => setForm((f) => ({ ...f, standard: e.target.value as IsoStandard }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {ISO_STANDARDS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-dept" className="block text-xs font-medium text-slate-700 mb-1.5">
                Phòng ban lưu giữ <span className="text-red-600">*</span>
              </label>
              <select
                id="rec-dept"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {REC_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="rec-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                Ngày lập hồ sơ <span className="text-red-600">*</span>
              </label>
              <input
                id="rec-date"
                type="date"
                value={form.recordDate}
                onChange={(e) => setForm((f) => ({ ...f, recordDate: e.target.value }))}
                className={`w-full px-3 py-2 text-sm font-mono border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.recordDate ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.recordDate && <p className="text-xs text-red-600 mt-1">{errors.recordDate}</p>}
            </div>

            <div>
              <label htmlFor="rec-retention" className="block text-xs font-medium text-slate-700 mb-1.5">
                Thời hạn lưu (năm) <span className="text-red-600">*</span>
              </label>
              <input
                id="rec-retention"
                type="number"
                min={1}
                max={100}
                value={form.retentionYears}
                onChange={(e) =>
                  setForm((f) => ({ ...f, retentionYears: Number(e.target.value) || 0 }))
                }
                className={`w-full px-3 py-2 text-sm font-mono tabular-nums border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.retentionYears ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.retentionYears && (
                <p className="text-xs text-red-600 mt-1">{errors.retentionYears}</p>
              )}
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Hạn xử lý (tự tính)
              </span>
              <div className="px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 tabular-nums">
                {computedDueDate ? formatVietnameseDate(computedDueDate) : '—'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rec-location" className="block text-xs font-medium text-slate-700 mb-1.5">
                Nơi lưu trữ <span className="text-red-600">*</span>
              </label>
              <input
                id="rec-location"
                type="text"
                value={form.storageLocation}
                onChange={(e) => setForm((f) => ({ ...f, storageLocation: e.target.value }))}
                placeholder="VD: Tủ A-02 / Kho số Vault"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.storageLocation ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.storageLocation && (
                <p className="text-xs text-red-600 mt-1">{errors.storageLocation}</p>
              )}
            </div>

            <div>
              <label htmlFor="rec-method" className="block text-xs font-medium text-slate-700 mb-1.5">
                Phương thức sau hết hạn
              </label>
              <select
                id="rec-method"
                value={form.disposalMethod}
                onChange={(e) =>
                  setForm((f) => ({ ...f, disposalMethod: e.target.value as DisposalMethod }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {(Object.keys(DISPOSAL_METHOD_LABELS) as DisposalMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {DISPOSAL_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rec-custodian" className="block text-xs font-medium text-slate-700 mb-1.5">
              Người phụ trách lưu trữ <span className="text-red-600">*</span>
            </label>
            <input
              id="rec-custodian"
              type="text"
              value={form.custodian}
              onChange={(e) => setForm((f) => ({ ...f, custodian: e.target.value }))}
              placeholder="Họ và tên nhân sự quản lý hồ sơ"
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.custodian ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {errors.custodian && <p className="text-xs text-red-600 mt-1">{errors.custodian}</p>}
          </div>

          <div>
            <label htmlFor="rec-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              Ghi chú bảo quản
            </label>
            <textarea
              id="rec-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Thông tin đính kèm, số lượng liên chứng từ, phân quyền xem..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Đang lưu...' : editingRecord ? 'Lưu cập nhật' : 'Ghi nhận hồ sơ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
