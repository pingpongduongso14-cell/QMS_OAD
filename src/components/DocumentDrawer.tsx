import { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  GitBranch,
  Printer,
  RefreshCw,
  Send,
  Trash2,
  Undo2,
  X,
  XCircle,
} from 'lucide-react';
import type { DocumentRevision, IsoDocument } from '../types/iso';
import {
  DOC_TYPE_LABELS,
  classifyReviewUrgency,
  daysUntilDate,
  formatRevision,
  formatVietnameseDate,
  formatVietnameseDateTime,
  nextRevisionNumber,
} from '../utils/isoRules';
import { DocStatusText, ReviewUrgencyText } from './StatusIndicator';

interface DocumentDrawerProps {
  document: IsoDocument | null;
  revisions: DocumentRevision[];
  loadingRevisions: boolean;
  busy: boolean;
  onClose: () => void;
  onEdit: (doc: IsoDocument) => void;
  onPrint: (doc: IsoDocument) => void;
  onSubmitForReview: (doc: IsoDocument, note: string) => Promise<void>;
  onApprove: (doc: IsoDocument, note: string) => Promise<void>;
  onReject: (doc: IsoDocument, reason: string) => Promise<void>;
  onCreateRevision: (doc: IsoDocument, note: string) => Promise<void>;
  onConfirmReview: (doc: IsoDocument, note: string) => Promise<void>;
  onObsolete: (doc: IsoDocument, reason: string) => Promise<void>;
  onDeleteDraft: (doc: IsoDocument) => Promise<void>;
}

type DrawerTab = 'info' | 'revisions' | 'workflow';

export function DocumentDrawer({
  document: isoDoc,
  revisions,
  loadingRevisions,
  busy,
  onClose,
  onEdit,
  onPrint,
  onSubmitForReview,
  onApprove,
  onReject,
  onCreateRevision,
  onConfirmReview,
  onObsolete,
  onDeleteDraft,
}: DocumentDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('info');
  const [actionNote, setActionNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [confirmMode, setConfirmMode] = useState<
    null | 'submit' | 'approve' | 'reject' | 'revise' | 'review' | 'obsolete' | 'delete'
  >(null);

  if (!isoDoc) return null;

  const urgency = classifyReviewUrgency(isoDoc.nextReviewDate, isoDoc.status);
  const days = daysUntilDate(isoDoc.nextReviewDate);

  const resetAction = () => {
    setConfirmMode(null);
    setActionNote('');
    setActionError('');
  };

  const handleConfirmAction = async () => {
    if (!confirmMode) return;
    if (
      (confirmMode === 'reject' || confirmMode === 'revise' || confirmMode === 'obsolete') &&
      actionNote.trim().length < 5
    ) {
      setActionError('Vui lòng nhập lý do/nội dung thay đổi tối thiểu 5 ký tự.');
      return;
    }
    setActionError('');
    if (confirmMode === 'submit') {
      await onSubmitForReview(isoDoc, actionNote.trim() || isoDoc.changeNote || 'Gửi phê duyệt ban hành.');
    } else if (confirmMode === 'approve') {
      await onApprove(isoDoc, actionNote.trim() || 'Đã rà soát và phê duyệt ban hành.');
    } else if (confirmMode === 'reject') {
      await onReject(isoDoc, actionNote.trim());
    } else if (confirmMode === 'revise') {
      await onCreateRevision(isoDoc, actionNote.trim());
    } else if (confirmMode === 'review') {
      await onConfirmReview(isoDoc, actionNote.trim() || 'Rà soát định kỳ: nội dung vẫn phù hợp, giữ nguyên hiệu lực.');
    } else if (confirmMode === 'obsolete') {
      await onObsolete(isoDoc, actionNote.trim());
    } else if (confirmMode === 'delete') {
      await onDeleteDraft(isoDoc);
    }
    resetAction();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-doc-title"
    >
      <div className="bg-white border-l border-slate-200 w-full max-w-xl h-full flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">{isoDoc.code}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatRevision(isoDoc.revision)}</span>
                <span aria-hidden="true">·</span>
                <DocStatusText status={isoDoc.status} />
              </div>
              <h2 id="drawer-doc-title" className="font-display text-lg font-semibold text-slate-900 leading-snug">
                {isoDoc.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                resetAction();
                onClose();
              }}
              aria-label="Đóng chi tiết tài liệu"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onPrint(isoDoc)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              In biểu mẫu
            </button>
            {isoDoc.status === 'draft' && (
              <button
                type="button"
                onClick={() => onEdit(isoDoc)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Chỉnh sửa
              </button>
            )}
            {isoDoc.status === 'draft' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('workflow');
                  setConfirmMode('submit');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Gửi phê duyệt
              </button>
            )}
            {isoDoc.status === 'pending_review' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('workflow');
                  setConfirmMode('approve');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Phê duyệt ban hành
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-slate-200 flex items-center gap-6 text-sm" role="tablist">
          {(
            [
              { id: 'info', label: 'Thông tin chung' },
              { id: 'workflow', label: 'Kiểm soát & Duyệt' },
              { id: 'revisions', label: `Lịch sử sửa đổi (${revisions.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`py-3 border-b-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {activeTab === 'info' && (
            <>
              <dl className="grid grid-cols-2 gap-x-5 gap-y-4 text-xs pb-5 border-b border-slate-200">
                <div>
                  <dt className="text-slate-500 mb-0.5">Tiêu chuẩn ISO</dt>
                  <dd className="font-medium text-slate-900">{isoDoc.standard}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Điều khoản áp dụng</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">{isoDoc.clause}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500 mb-0.5">Cấp tài liệu</dt>
                  <dd className="font-medium text-slate-900">{DOC_TYPE_LABELS[isoDoc.docType]}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Bộ phận chủ quản</dt>
                  <dd className="font-medium text-slate-900">{isoDoc.department}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Vị trí lưu trữ</dt>
                  <dd className="font-medium text-slate-900">{isoDoc.storageLocation || '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Người biên soạn</dt>
                  <dd className="font-medium text-slate-900">{isoDoc.authorName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Người phê duyệt</dt>
                  <dd className="font-medium text-slate-900">{isoDoc.approverName || 'Chưa phê duyệt'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Ngày hiệu lực</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatVietnameseDate(isoDoc.effectiveDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 mb-0.5">Rà soát tiếp theo ({isoDoc.reviewCycleMonths} tháng)</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {formatVietnameseDate(isoDoc.nextReviewDate)}
                    </span>
                    {isoDoc.status === 'effective' && <ReviewUrgencyText urgency={urgency} days={days} />}
                  </dd>
                </div>
              </dl>

              <div className="space-y-4 text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1.5">Phạm vi áp dụng</h3>
                  <p className="text-slate-700 leading-relaxed text-[13px]">
                    {isoDoc.scope || 'Chưa cập nhật phạm vi áp dụng.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1.5">Tóm tắt nội dung</h3>
                  <p className="text-slate-700 leading-relaxed text-[13px] whitespace-pre-line">
                    {isoDoc.summary || 'Chưa cập nhật tóm tắt nội dung.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1.5">Ghi chú thay đổi gần nhất</h3>
                  <p className="text-slate-600 leading-relaxed text-[13px]">
                    {isoDoc.changeNote || '—'}
                  </p>
                </div>
              </div>
            </>
          )}

          {activeTab === 'workflow' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-200">
                <h3 className="text-xs font-semibold text-slate-900 mb-2">Trạng thái vòng đời</h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className={isoDoc.status === 'draft' ? 'font-semibold text-slate-900' : ''}>
                    1. Bản nháp
                  </span>
                  <span aria-hidden="true">→</span>
                  <span className={isoDoc.status === 'pending_review' ? 'font-semibold text-amber-700' : ''}>
                    2. Chờ phê duyệt
                  </span>
                  <span aria-hidden="true">→</span>
                  <span className={isoDoc.status === 'effective' ? 'font-semibold text-emerald-700' : ''}>
                    3. Hiệu lực
                  </span>
                  <span aria-hidden="true">→</span>
                  <span className={isoDoc.status === 'obsolete' ? 'font-semibold text-red-700' : ''}>
                    4. Hết hiệu lực
                  </span>
                </div>
              </div>

              {isoDoc.status === 'obsolete' && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 leading-relaxed">
                  Tài liệu này đã bị thu hồi và đóng dấu <strong>Hết hiệu lực</strong>. Theo yêu cầu kiểm soát ISO 7.5, trạng thái này được khóa vĩnh viễn và chỉ phục vụ tra cứu lịch sử.
                </div>
              )}

              {confirmMode ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <h4 className="text-sm font-semibold text-slate-900">
                    {confirmMode === 'submit' && 'Gửi tài liệu vào hàng đợi phê duyệt'}
                    {confirmMode === 'approve' && 'Phê duyệt ban hành tài liệu hiệu lực'}
                    {confirmMode === 'reject' && 'Từ chối và trả tài liệu về Bản nháp'}
                    {confirmMode === 'revise' &&
                      `Tạo phiên bản sửa đổi mới (${formatRevision(nextRevisionNumber(isoDoc.revision))})`}
                    {confirmMode === 'review' && 'Xác nhận rà soát định kỳ'}
                    {confirmMode === 'obsolete' && 'Thu hồi và đánh dấu Hết hiệu lực'}
                    {confirmMode === 'delete' && 'Xóa vĩnh viễn bản nháp này'}
                  </h4>
                  {confirmMode !== 'delete' ? (
                    <div>
                      <label htmlFor="workflow-note" className="block text-xs text-slate-600 mb-1.5">
                        {confirmMode === 'reject'
                          ? 'Lý do yêu cầu chỉnh sửa (bắt buộc):'
                          : confirmMode === 'revise'
                            ? 'Mô tả nội dung sửa đổi mới (bắt buộc):'
                            : confirmMode === 'obsolete'
                              ? 'Lý do thu hồi lỗi thời (bắt buộc):'
                              : 'Ghi chú kiểm soát:'}
                      </label>
                      <textarea
                        id="workflow-note"
                        rows={3}
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        placeholder="Nhập nội dung ghi chú để lưu vào nhật ký kiểm soát..."
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                      />
                      {actionError && <p className="text-xs text-red-600 mt-1">{actionError}</p>}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Thao tác này sẽ xóa bản nháp <strong>{isoDoc.code}</strong> khỏi danh mục tài liệu. Thao tác vẫn được ghi nhận trong nhật ký kiểm soát.
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={resetAction}
                      disabled={busy}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmAction}
                      disabled={busy}
                      className={`px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:opacity-60 ${
                        confirmMode === 'obsolete' || confirmMode === 'delete' || confirmMode === 'reject'
                          ? 'bg-red-700 hover:bg-red-800'
                          : confirmMode === 'approve'
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-blue-700 hover:bg-blue-800'
                      }`}
                    >
                      {busy ? 'Đang xử lý...' : 'Xác nhận thực hiện'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {isoDoc.status === 'draft' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('submit')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <Send className="w-4 h-4 text-blue-700 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-slate-900">Gửi phê duyệt</div>
                          <div className="text-xs text-slate-500">Chuyển tài liệu vào hàng đợi xem xét ban hành.</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('delete')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-red-300 hover:bg-red-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 text-red-700 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-red-700">Xóa bản nháp</div>
                          <div className="text-xs text-slate-500">Chỉ áp dụng cho tài liệu chưa ban hành.</div>
                        </div>
                      </button>
                    </>
                  )}

                  {isoDoc.status === 'pending_review' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('approve')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-slate-900">Phê duyệt ban hành</div>
                          <div className="text-xs text-slate-500">
                            Cấp hiệu lực từ hôm nay và tự động đặt hạn rà soát sau {isoDoc.reviewCycleMonths} tháng.
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('reject')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-red-300 hover:bg-red-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <Undo2 className="w-4 h-4 text-red-700 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-slate-900">Trả về chỉnh sửa</div>
                          <div className="text-xs text-slate-500">Đưa tài liệu về Bản nháp kèm lý do yêu cầu sửa đổi.</div>
                        </div>
                      </button>
                    </>
                  )}

                  {isoDoc.status === 'effective' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('review')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4 text-blue-700 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-slate-900">Xác nhận rà soát định kỳ</div>
                          <div className="text-xs text-slate-500">
                            Giữ nguyên phiên bản hiện hành và gia hạn rà soát thêm {isoDoc.reviewCycleMonths} tháng.
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('revise')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <GitBranch className="w-4 h-4 text-slate-800 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            Tạo phiên bản sửa đổi ({formatRevision(nextRevisionNumber(isoDoc.revision))})
                          </div>
                          <div className="text-xs text-slate-500">
                            Tăng số phiên bản và mở lại ở trạng thái Bản nháp để cập nhật.
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('obsolete')}
                        className="w-full px-4 py-3 text-left bg-white border border-slate-200 rounded-lg hover:border-red-300 hover:bg-red-50/40 transition-colors flex items-center gap-3 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                        <div>
                          <div className="text-sm font-medium text-red-700">Thu hồi lỗi thời</div>
                          <div className="text-xs text-slate-500">
                            Đánh dấu Hết hiệu lực và khóa chỉnh sửa vĩnh viễn.
                          </div>
                        </div>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'revisions' && (
            <div className="space-y-4">
              {loadingRevisions ? (
                <p className="text-xs text-slate-500">Đang tải lịch sử phiên bản...</p>
              ) : revisions.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có bản ghi sửa đổi nào cho tài liệu này.</p>
              ) : (
                <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                  {revisions.map((rev) => (
                    <li key={rev.id} className="p-4 bg-white">
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {formatRevision(rev.revision)}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <DocStatusText status={rev.statusSnapshot} />
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {formatVietnameseDateTime(rev.createdAt)}
                        </span>
                      </div>
                      <p className="text-[13px] text-slate-700 leading-snug mb-1.5">
                        {rev.changeNote}
                      </p>
                      <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
                        <span>Soạn: {rev.authorName}</span>
                        {rev.approverName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Duyệt: {rev.approverName}</span>
                          </>
                        )}
                        {rev.effectiveDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>HL: {formatVietnameseDate(rev.effectiveDate)}</span>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
