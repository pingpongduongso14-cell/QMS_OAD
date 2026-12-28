import { Printer, X } from 'lucide-react';
import type { DocumentRevision, IsoDocument } from '../types/iso';
import {
  DOC_STATUS_LABELS,
  DOC_TYPE_LABELS,
  formatRevision,
  formatVietnameseDate,
} from '../utils/isoRules';

interface PrintDocumentModalProps {
  document: IsoDocument | null;
  organizationName: string;
  revisions: DocumentRevision[];
  onClose: () => void;
}

export function PrintDocumentModal({
  document: isoDoc,
  organizationName,
  revisions,
  onClose,
}: PrintDocumentModalProps) {
  if (!isoDoc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 print:hidden">
          <h2 id="print-modal-title" className="font-display text-base font-semibold text-slate-900">
            Biểu mẫu kiểm soát tài liệu ISO
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              In / Lưu PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bản xem trước in"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-100">
          <article
            id="iso-print-sheet"
            className="bg-white border border-slate-300 p-8 max-w-2xl mx-auto text-slate-900 space-y-6"
          >
            {/* Standard ISO controlled header block */}
            <table className="w-full border-collapse border border-slate-800 text-xs">
              <tbody>
                <tr>
                  <td rowSpan={3} className="border border-slate-800 p-3 w-1/4 align-middle text-center">
                    <div className="font-display text-sm font-bold text-slate-900">
                      HồSơ ISO
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">{organizationName}</div>
                  </td>
                  <td rowSpan={3} className="border border-slate-800 p-3 w-2/4 align-middle text-center">
                    <div className="text-[11px] font-medium text-slate-600 mb-1">
                      {DOC_TYPE_LABELS[isoDoc.docType]}
                    </div>
                    <div className="font-display text-base font-bold text-slate-900 leading-snug">
                      {isoDoc.title}
                    </div>
                  </td>
                  <td className="border border-slate-800 px-2.5 py-1.5">
                    <span className="text-slate-500">Mã TL:</span>{' '}
                    <span className="font-mono font-semibold">{isoDoc.code}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2.5 py-1.5">
                    <span className="text-slate-500">Phiên bản:</span>{' '}
                    <span className="font-mono font-semibold">{formatRevision(isoDoc.revision)}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2.5 py-1.5">
                    <span className="text-slate-500">Hiệu lực:</span>{' '}
                    <span className="font-mono">{formatVietnameseDate(isoDoc.effectiveDate)}</span>
                  </td>
                </tr>
              </tbody>
            </table>

            <section className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs border-b border-slate-200 pb-5">
              <div><span className="text-slate-500">Tiêu chuẩn áp dụng:</span> <strong>{isoDoc.standard}</strong></div>
              <div><span className="text-slate-500">Điều khoản:</span> <strong className="font-mono">{isoDoc.clause}</strong></div>
              <div><span className="text-slate-500">Bộ phận chủ quản:</span> <strong>{isoDoc.department}</strong></div>
              <div><span className="text-slate-500">Trạng thái:</span> <strong>{DOC_STATUS_LABELS[isoDoc.status]}</strong></div>
              <div><span className="text-slate-500">Người biên soạn:</span> <strong>{isoDoc.authorName}</strong></div>
              <div><span className="text-slate-500">Người phê duyệt:</span> <strong>{isoDoc.approverName || 'Chưa phê duyệt'}</strong></div>
              <div><span className="text-slate-500">Chu kỳ rà soát:</span> <strong>{isoDoc.reviewCycleMonths} tháng</strong></div>
              <div><span className="text-slate-500">Rà soát tiếp theo:</span> <strong className="font-mono">{formatVietnameseDate(isoDoc.nextReviewDate)}</strong></div>
            </section>

            <section className="space-y-3 text-sm leading-relaxed">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-1">1. Phạm vi áp dụng</h3>
                <p className="text-slate-700">{isoDoc.scope || 'Chưa cập nhật phạm vi áp dụng.'}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-1">2. Tóm tắt nội dung</h3>
                <p className="text-slate-700 whitespace-pre-line">{isoDoc.summary || 'Chưa cập nhật tóm tắt nội dung.'}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-1">3. Vị trí lưu trữ</h3>
                <p className="text-slate-700">{isoDoc.storageLocation || '—'}</p>
              </div>
            </section>

            <section>
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                4. Bảng theo dõi lịch sử sửa đổi
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left w-20">Phiên bản</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left w-24">Ngày HL</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Nội dung sửa đổi</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left w-28">Phê duyệt</th>
                  </tr>
                </thead>
                <tbody>
                  {revisions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-slate-300 px-2.5 py-2 text-center text-slate-500">
                        Chưa có bản ghi sửa đổi.
                      </td>
                    </tr>
                  ) : (
                    revisions.map((r) => (
                      <tr key={r.id}>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono">{formatRevision(r.revision)}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono">{formatVietnameseDate(r.effectiveDate)}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5">{r.changeNote}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5">{r.approverName || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>

            <footer className="pt-6 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
              <span>Bản kiểm soát điện tử — {isoDoc.status === 'obsolete' ? 'ĐÃ HẾT HIỆU LỰC' : 'TÀI LIỆU KIỂM SOÁT'}</span>
              <span className="font-mono">Mã: {isoDoc.code} · {formatRevision(isoDoc.revision)}</span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
