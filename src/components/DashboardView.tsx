import { ArrowRight, Database, FilePlus2, FolderArchive } from 'lucide-react';
import type { AppView, AuditLog, IsoDocument, IsoRecord } from '../types/iso';
import {
  AUDIT_ACTION_LABELS,
  classifyReviewUrgency,
  computeDashboardMetrics,
  daysUntilDate,
  formatRevision,
  formatVietnameseDate,
  formatVietnameseDateTime,
} from '../utils/isoRules';
import { DocStatusText, ReviewUrgencyText } from './StatusIndicator';

interface DashboardViewProps {
  documents: IsoDocument[];
  records: IsoRecord[];
  auditLogs: AuditLog[];
  onNavigate: (view: AppView) => void;
  onSelectDocument: (doc: IsoDocument) => void;
  onOpenNewDoc: () => void;
  onSeedWorkspace?: () => void;
  seeding?: boolean;
  isEmptyFreshWorkspace?: boolean;
}

export function DashboardView({
  documents,
  records,
  auditLogs,
  onNavigate,
  onSelectDocument,
  onOpenNewDoc,
  onSeedWorkspace,
  seeding,
  isEmptyFreshWorkspace,
}: DashboardViewProps) {
  const metrics = computeDashboardMetrics(documents, records);

  const pendingDocs = documents.filter((d) => d.status === 'pending_review').slice(0, 5);
  const dueDocs = documents
    .filter((d) => {
      const u = classifyReviewUrgency(d.nextReviewDate, d.status);
      return u === 'overdue' || u === 'due_30' || u === 'due_90';
    })
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate))
    .slice(0, 5);
  const recentLogs = auditLogs.slice(0, 6);

  if (isEmptyFreshWorkspace && documents.length === 0 && records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 max-w-2xl mx-auto mt-8 text-center">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-4">
          <FolderArchive className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-slate-900 mb-2">
          Không gian ISO mới đã sẵn sàng
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed mb-7 max-w-md mx-auto">
          Bạn có thể bắt đầu tạo tài liệu kiểm soát đầu tiên ngay bây giờ, hoặc nạp nhanh bộ dữ liệu mẫu gồm 8 tài liệu và 5 hồ sơ theo tiêu chuẩn ISO 9001, 14001 và ISO/IEC 17025.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {onSeedWorkspace && (
            <button
              type="button"
              onClick={onSeedWorkspace}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Đang khởi tạo...' : 'Khởi tạo dữ liệu mẫu ISO'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewDoc}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            Tạo tài liệu đầu tiên
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip: single flat surface divided by hairline borders */}
      <section
        aria-label="Chỉ số tổng quan hệ thống ISO"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">Tổng tài liệu kiểm soát</p>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {metrics.totalDocs}
            </span>
            <span className="text-xs text-emerald-700 font-medium tabular-nums">
              {metrics.effectiveDocs} hiệu lực
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.draftDocs} bản nháp · {metrics.obsoleteDocs} hết hiệu lực
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('approvals')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Chờ phê duyệt ban hành</p>
          <div className="flex items-baseline gap-2.5">
            <span className={`font-display text-3xl font-bold tabular-nums ${metrics.pendingApprovalDocs > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
              {metrics.pendingApprovalDocs}
            </span>
            <span className="text-xs text-slate-500">tài liệu</span>
          </div>
          <p className="text-xs text-blue-700 font-medium mt-1.5 inline-flex items-center gap-1">
            Mở hàng đợi duyệt <ArrowRight className="w-3 h-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reviews')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Sắp đến hạn rà soát (90 ngày)</p>
          <div className="flex items-baseline gap-2.5">
            <span className={`font-display text-3xl font-bold tabular-nums ${metrics.overdueReviewDocs > 0 ? 'text-red-700' : 'text-slate-900'}`}>
              {metrics.reviewDueSoonDocs}
            </span>
            {metrics.overdueReviewDocs > 0 && (
              <span className="text-xs font-medium text-red-700 tabular-nums">
                {metrics.overdueReviewDocs} quá hạn
              </span>
            )}
          </div>
          <p className="text-xs text-blue-700 font-medium mt-1.5 inline-flex items-center gap-1">
            Xem lịch rà soát <ArrowRight className="w-3 h-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('records')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Hồ sơ lưu trữ (HS-LT)</p>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {metrics.totalRecords}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {metrics.activeRecords} đang lưu
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.disposalDueRecords > 0
              ? `${metrics.disposalDueRecords} hồ sơ sắp đến hạn xử lý`
              : 'Chưa có hồ sơ đến hạn hủy'}
          </p>
        </button>
      </section>

      {/* Main analytical breakdown row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Phân bổ theo tiêu chuẩn ISO
            </h2>
            <span className="text-xs text-slate-500">Không tính hết hiệu lực</span>
          </div>
          <div className="space-y-4">
            {metrics.byStandard.map((item) => (
              <div key={item.standard}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-800">{item.standard}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.count} TL ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full transition-all duration-300"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Cấu trúc tháp tài liệu ISO
            </h2>
            <span className="text-xs text-slate-500">Cấp 1 → Cấp 4</span>
          </div>
          <div className="space-y-4">
            {metrics.byType.map((item, idx) => (
              <div key={item.docType}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-800">
                    Cấp {idx + 1} · {item.label}
                  </span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.count} TL ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-700 rounded-full transition-all duration-300"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Action queues + audit activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Tài liệu cần xử lý ngay
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem tất cả
            </button>
          </div>
          {pendingDocs.length === 0 && dueDocs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tất cả tài liệu đã được kiểm soát và còn trong hạn rà soát an toàn.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingDocs.map((doc) => (
                <li key={doc.id}>
                  <button
                    type="button"
                    onClick={() => onSelectDocument(doc)}
                    className="w-full px-6 py-3.5 text-left hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                        <span className="font-mono font-medium text-slate-800 tabular-nums">{doc.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatRevision(doc.revision)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.standard}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                    </div>
                    <DocStatusText status={doc.status} />
                  </button>
                </li>
              ))}
              {dueDocs.map((doc) => {
                const urgency = classifyReviewUrgency(doc.nextReviewDate, doc.status);
                const days = daysUntilDate(doc.nextReviewDate);
                return (
                  <li key={`due-${doc.id}`}>
                    <button
                      type="button"
                      onClick={() => onSelectDocument(doc)}
                      className="w-full px-6 py-3.5 text-left hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                          <span className="font-mono font-medium text-slate-800 tabular-nums">{doc.code}</span>
                          <span aria-hidden="true">·</span>
                          <span>Hạn rà soát: {formatVietnameseDate(doc.nextReviewDate)}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                      </div>
                      <ReviewUrgencyText urgency={urgency} days={days} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Nhật ký gần đây
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem nhật ký
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Chưa có hoạt động kiểm soát nào được ghi nhận.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <li key={log.id} className="px-6 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-medium text-slate-800">{AUDIT_ACTION_LABELS[log.action]}</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {formatVietnameseDateTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-[13px] text-slate-700 leading-snug">
                    <span className="font-mono text-xs text-slate-900 font-medium">{log.targetCode}</span>
                    <span className="mx-1.5 text-slate-400">·</span>
                    {log.actorName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{log.details}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
