import { useState } from 'react';
import { CheckCircle2, Eye, Undo2 } from 'lucide-react';
import type { AuditLog, IsoDocument } from '../types/iso';
import {
  AUDIT_ACTION_LABELS,
  DOC_TYPE_SHORT,
  formatRevision,
  formatVietnameseDateTime,
} from '../utils/isoRules';

interface ApprovalsViewProps {
  documents: IsoDocument[];
  auditLogs: AuditLog[];
  busy: boolean;
  onSelectDocument: (doc: IsoDocument) => void;
  onApprove: (doc: IsoDocument, note: string) => Promise<void>;
  onReject: (doc: IsoDocument, reason: string) => Promise<void>;
}

export function ApprovalsView({
  documents,
  auditLogs,
  busy,
  onSelectDocument,
  onApprove,
  onReject,
}: ApprovalsViewProps) {
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const pendingDocs = documents.filter((d) => d.status === 'pending_review');
  const recentDecisions = auditLogs
    .filter((l) => l.action === 'doc_approved' || l.action === 'doc_rejected')
    .slice(0, 8);

  const handleConfirmReject = async (doc: IsoDocument) => {
    if (rejectReason.trim().length < 5) {
      setRejectError('Vui lòng nhập lý do yêu cầu chỉnh sửa tối thiểu 5 ký tự.');
      return;
    }
    setRejectError('');
    await onReject(doc, rejectReason.trim());
    setRejectingDocId(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Hàng đợi phê duyệt ban hành
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Xem xét nội dung thay đổi trước khi cấp hiệu lực chính thức cho tài liệu.
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
            {pendingDocs.length} tài liệu chờ duyệt
          </span>
        </div>

        {pendingDocs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              Không có tài liệu nào đang chờ phê duyệt
            </p>
            <p className="text-xs text-slate-500">
              Khi người soạn gửi bản nháp, yêu cầu phê duyệt sẽ xuất hiện tại đây.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {pendingDocs.map((doc) => {
              const isRejecting = rejectingDocId === doc.id;
              return (
                <li key={doc.id} className="p-6 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {doc.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatRevision(doc.revision)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.standard}</span>
                        <span aria-hidden="true">·</span>
                        <span>{DOC_TYPE_SHORT[doc.docType]}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {doc.title}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Soạn thảo: <span className="font-medium text-slate-800">{doc.authorName}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        Bộ phận: {doc.department}
                        <span className="mx-1.5 text-slate-300">·</span>
                        Điều khoản: {doc.clause}
                      </p>
                      <p className="text-[13px] text-slate-700 leading-relaxed max-w-3xl pt-1">
                        {doc.summary || 'Chưa có tóm tắt nội dung.'}
                      </p>
                      {doc.changeNote && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 max-w-3xl">
                          <span className="font-medium text-slate-800">Ghi chú thay đổi:</span> {doc.changeNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectDocument(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setRejectingDocId(isRejecting ? null : doc.id);
                          setRejectReason('');
                          setRejectError('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer whitespace-nowrap"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Yêu cầu sửa
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onApprove(doc, 'Đã kiểm tra và phê duyệt ban hành hiệu lực.')
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Phê duyệt ban hành
                      </button>
                    </div>
                  </div>

                  {isRejecting && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 max-w-2xl space-y-2.5">
                      <label
                        htmlFor={`reject-reason-${doc.id}`}
                        className="block text-xs font-medium text-slate-800"
                      >
                        Lý do trả về chỉnh sửa cho {doc.code}
                      </label>
                      <textarea
                        id={`reject-reason-${doc.id}`}
                        rows={2}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Nêu rõ mục cần bổ sung, sai lệch biểu mẫu hoặc tham chiếu điều khoản..."
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                      />
                      {rejectError && <p className="text-xs text-red-600">{rejectError}</p>}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingDocId(null);
                            setRejectError('');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleConfirmReject(doc)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 cursor-pointer"
                        >
                          Xác nhận trả về nháp
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Quyết định phê duyệt gần đây
          </h2>
        </div>
        {recentDecisions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Chưa có quyết định phê duyệt hoặc từ chối nào được ghi nhận.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recentDecisions.map((log) => (
              <li key={log.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-900">{log.targetCode}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span
                      className={
                        log.action === 'doc_approved'
                          ? 'text-emerald-700 font-medium'
                          : 'text-red-700 font-medium'
                      }
                    >
                      {AUDIT_ACTION_LABELS[log.action]}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-600">{log.actorName}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{log.details}</p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {formatVietnameseDateTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
