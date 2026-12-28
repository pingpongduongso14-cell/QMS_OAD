import { RefreshCw } from 'lucide-react';
import type { IsoDocument, IsoRecord } from '../types/iso';
import {
  classifyReviewUrgency,
  daysUntilDate,
  formatRevision,
  formatVietnameseDate,
  isRecordDueForDisposal,
} from '../utils/isoRules';
import { RecordStatusText, ReviewUrgencyText } from './StatusIndicator';

interface ReviewsViewProps {
  documents: IsoDocument[];
  records: IsoRecord[];
  busy: boolean;
  onSelectDocument: (doc: IsoDocument) => void;
  onConfirmReview: (doc: IsoDocument, note: string) => Promise<void>;
}

export function ReviewsView({
  documents,
  records,
  busy,
  onSelectDocument,
  onConfirmReview,
}: ReviewsViewProps) {
  const effectiveDocs = documents
    .filter((d) => d.status === 'effective')
    .sort((a, b) => (a.nextReviewDate || '9999-12-31').localeCompare(b.nextReviewDate || '9999-12-31'));

  const dueRecords = records
    .filter((r) => isRecordDueForDisposal(r))
    .sort((a, b) => a.disposalDueDate.localeCompare(b.disposalDueDate));

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Lịch rà soát định kỳ tài liệu hiệu lực
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sắp xếp theo hạn rà soát gần nhất để đảm bảo tài liệu luôn phù hợp thực tế vận hành.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
            {effectiveDocs.length} tài liệu
          </span>
        </div>

        {effectiveDocs.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Chưa có tài liệu nào đang ở trạng thái hiệu lực.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3 whitespace-nowrap">Mã TL</th>
                  <th className="py-3 px-3 min-w-[240px]">Tên tài liệu</th>
                  <th className="py-3 px-3 whitespace-nowrap">Chu kỳ</th>
                  <th className="py-3 px-3 whitespace-nowrap">Hạn rà soát</th>
                  <th className="py-3 px-3 whitespace-nowrap">Mức độ</th>
                  <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {effectiveDocs.map((doc) => {
                  const urgency = classifyReviewUrgency(doc.nextReviewDate, doc.status);
                  const days = daysUntilDate(doc.nextReviewDate);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectDocument(doc)}
                          className="font-mono text-xs font-semibold text-blue-700 hover:underline tabular-nums cursor-pointer"
                        >
                          {doc.code}
                        </button>
                        <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {formatRevision(doc.revision)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="text-sm font-medium text-slate-900">{doc.title}</div>
                        <div className="text-xs text-slate-500">
                          {doc.standard} · {doc.department}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {doc.reviewCycleMonths} tháng
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                        {formatVietnameseDate(doc.nextReviewDate)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <ReviewUrgencyText urgency={urgency} days={days} />
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onConfirmReview(
                              doc,
                              'Xác nhận rà soát định kỳ: tài liệu vẫn phù hợp, gia hạn chu kỳ tiếp theo.',
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Xác nhận rà soát
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Hồ sơ sắp hết hạn lưu trữ (90 ngày tới)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cần lập biên bản hủy hồ sơ hoặc chuyển sang kho lưu trữ lịch sử.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
            {dueRecords.length} hồ sơ
          </span>
        </div>

        {dueRecords.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Không có hồ sơ nào sắp hết hạn lưu trữ trong 90 ngày tới.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {dueRecords.map((rec) => (
              <li
                key={rec.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {rec.recordCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.storageLocation}</span>
                  </div>
                  <div className="text-sm font-medium text-slate-900">{rec.title}</div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-xs font-medium text-amber-700 tabular-nums">
                    Hạn: {formatVietnameseDate(rec.disposalDueDate)}
                  </span>
                  <RecordStatusText status={rec.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
