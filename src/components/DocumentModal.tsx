import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  DocType,
  IsoDocument,
  IsoDocumentFormInput,
  IsoStandard,
} from '../types/iso';
import {
  DOC_TYPES,
  DOC_TYPE_LABELS,
  ISO_STANDARDS,
  validateDocumentInput,
} from '../utils/isoRules';

const DOC_DEPARTMENTS = ['Lab Hoá', 'Lab Sinh'] as const;

interface DocumentModalProps {
  open: boolean;
  editingDoc: IsoDocument | null;
  existingCodes: string[];
  defaultAuthorName: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: IsoDocumentFormInput) => Promise<void>;
}

const DEFAULT_FORM: IsoDocumentFormInput = {
  code: '',
  title: '',
  standard: 'ISO 9001:2015',
  docType: 'level_2_procedure',
  clause: '7.5',
  department: DOC_DEPARTMENTS[0],
  authorName: '',
  reviewCycleMonths: 12,
  summary: '',
  scope: '',
  changeNote: '',
  storageLocation: 'Kho số ISO',
};

export function DocumentModal({
  open,
  editingDoc,
  existingCodes,
  defaultAuthorName,
  submitting,
  onClose,
  onSubmit,
}: DocumentModalProps) {
  const [form, setForm] = useState<IsoDocumentFormInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingDoc) {
      setForm({
        code: editingDoc.code,
        title: editingDoc.title,
        standard: editingDoc.standard,
        docType: editingDoc.docType,
        clause: editingDoc.clause,
        department: DOC_DEPARTMENTS.includes(editingDoc.department as (typeof DOC_DEPARTMENTS)[number])
          ? editingDoc.department
          : DOC_DEPARTMENTS[0],
        authorName: editingDoc.authorName,
        reviewCycleMonths: editingDoc.reviewCycleMonths,
        summary: editingDoc.summary,
        scope: editingDoc.scope,
        changeNote: editingDoc.changeNote,
        storageLocation: editingDoc.storageLocation,
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        authorName: defaultAuthorName,
        changeNote: 'Biên soạn dự thảo ban đầu.',
      });
    }
  }, [open, editingDoc, defaultAuthorName]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateDocumentInput(
      form,
      existingCodes,
      editingDoc?.code,
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    await onSubmit({
      ...form,
      code: form.code.trim(),
      title: form.title.trim(),
      clause: form.clause.trim(),
      authorName: form.authorName.trim(),
      summary: form.summary.trim(),
      scope: form.scope.trim(),
      changeNote: form.changeNote.trim(),
      storageLocation: form.storageLocation.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="doc-modal-title" className="font-display text-lg font-semibold text-slate-900">
              {editingDoc ? `Chỉnh sửa tài liệu ${editingDoc.code}` : 'Thêm tài liệu kiểm soát mới'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tài liệu mới được khởi tạo ở trạng thái Bản nháp (Rev.00) để gửi phê duyệt.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại tài liệu"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="doc-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                Mã tài liệu <span className="text-red-600">*</span>
              </label>
              <input
                id="doc-code"
                type="text"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="VD: QT-TN-01 hoặc mã tự do"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.code ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.code ? (
                <p className="text-xs text-red-600 mt-1">{errors.code}</p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1">Định dạng văn bản tự do (1–32 ký tự)</p>
              )}
            </div>

            <div>
              <label htmlFor="doc-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                Cấp tài liệu <span className="text-red-600">*</span>
              </label>
              <select
                id="doc-type"
                value={form.docType}
                onChange={(e) => setForm((f) => ({ ...f, docType: e.target.value as DocType }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DOC_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="doc-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Tên tài liệu <span className="text-red-600">*</span>
            </label>
            <input
              id="doc-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="VD: Quy trình kiểm soát chất lượng đóng gói"
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.title ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="doc-standard" className="block text-xs font-medium text-slate-700 mb-1.5">
                Tiêu chuẩn ISO <span className="text-red-600">*</span>
              </label>
              <select
                id="doc-standard"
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
              <label htmlFor="doc-clause" className="block text-xs font-medium text-slate-700 mb-1.5">
                Điều khoản áp dụng <span className="text-red-600">*</span>
              </label>
              <input
                id="doc-clause"
                type="text"
                value={form.clause}
                onChange={(e) => setForm((f) => ({ ...f, clause: e.target.value }))}
                placeholder="VD: 7.5 hoặc 8.5.1"
                className={`w-full px-3 py-2 text-sm font-mono border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.clause ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.clause && <p className="text-xs text-red-600 mt-1">{errors.clause}</p>}
            </div>

            <div>
              <label htmlFor="doc-cycle" className="block text-xs font-medium text-slate-700 mb-1.5">
                Chu kỳ rà soát (tháng)
              </label>
              <input
                id="doc-cycle"
                type="number"
                min={1}
                max={120}
                value={form.reviewCycleMonths}
                onChange={(e) =>
                  setForm((f) => ({ ...f, reviewCycleMonths: Number(e.target.value) || 0 }))
                }
                className={`w-full px-3 py-2 text-sm font-mono tabular-nums border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.reviewCycleMonths ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.reviewCycleMonths && (
                <p className="text-xs text-red-600 mt-1">{errors.reviewCycleMonths}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="doc-department" className="block text-xs font-medium text-slate-700 mb-1.5">
                Bộ phận chủ quản <span className="text-red-600">*</span>
              </label>
              <select
                id="doc-department"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {DOC_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doc-author" className="block text-xs font-medium text-slate-700 mb-1.5">
                Người phê duyệt <span className="text-red-600">*</span>
              </label>
              <input
                id="doc-author"
                type="text"
                value={form.authorName}
                onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))}
                placeholder="Họ và tên người phê duyệt"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.authorName ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.authorName && <p className="text-xs text-red-600 mt-1">{errors.authorName}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="doc-storage" className="block text-xs font-medium text-slate-700 mb-1.5">
              Vị trí lưu trữ bản gốc
            </label>
            <input
              id="doc-storage"
              type="text"
              value={form.storageLocation}
              onChange={(e) => setForm((f) => ({ ...f, storageLocation: e.target.value }))}
              placeholder="VD: Kho số ISO / 02-QuyTrinh / QA"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="doc-scope" className="block text-xs font-medium text-slate-700 mb-1.5">
              Phạm vi áp dụng
            </label>
            <input
              id="doc-scope"
              type="text"
              value={form.scope}
              onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))}
              placeholder="VD: Toàn bộ dây chuyền sản xuất và kho thành phẩm"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="doc-summary" className="block text-xs font-medium text-slate-700 mb-1.5">
              Tóm tắt mục đích &amp; nội dung chính
            </label>
            <textarea
              id="doc-summary"
              rows={3}
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              placeholder="Mô tả ngắn gọn quy trình, trách nhiệm chính và kết quả đầu ra..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
            />
          </div>

          <div>
            <label htmlFor="doc-changenote" className="block text-xs font-medium text-slate-700 mb-1.5">
              Ghi chú phiên bản / lý do thay đổi
            </label>
            <input
              id="doc-changenote"
              type="text"
              value={form.changeNote}
              onChange={(e) => setForm((f) => ({ ...f, changeNote: e.target.value }))}
              placeholder="VD: Ban hành lần đầu Rev.00"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
              {submitting
                ? 'Đang lưu...'
                : editingDoc
                  ? 'Lưu cập nhật'
                  : 'Lưu bản nháp'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
