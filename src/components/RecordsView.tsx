import { useMemo, useState } from 'react';
import { Archive, Download, Edit3, FolderPlus, Search, Trash2 } from 'lucide-react';
import type { IsoRecord, IsoStandard, RecordStatus } from '../types/iso';
import {
  DISPOSAL_METHOD_LABELS,
  ISO_STANDARDS,
  buildRecordsCsv,
  formatVietnameseDate,
  isRecordDueForDisposal,
} from '../utils/isoRules';
import { RecordStatusText } from './StatusIndicator';

interface RecordsViewProps {
  records: IsoRecord[];
  onOpenNewRecord: () => void;
  onEditRecord: (record: IsoRecord) => void;
  onChangeStatus: (record: IsoRecord, status: RecordStatus, note: string) => Promise<void>;
  busy: boolean;
}

const STATUS_TABS: Array<{ value: 'all' | RecordStatus; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'active', label: 'Đang lưu trữ' },
  { value: 'pending_disposal', label: 'Chờ hủy' },
  { value: 'archived', label: 'Lưu kho lịch sử' },
  { value: 'disposed', label: 'Đã hủy' },
];

export function RecordsView({
  records,
  onOpenNewRecord,
  onEditRecord,
  onChangeStatus,
  busy,
}: RecordsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all');
  const [standardFilter, setStandardFilter] = useState<'all' | IsoStandard>('all');
  const [disposeTarget, setDisposeTarget] = useState<IsoRecord | null>(null);
  const [disposeNote, setDisposeNote] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (standardFilter !== 'all' && r.standard !== standardFilter) return false;
      if (q) {
        const hay = `${r.recordCode} ${r.title} ${r.linkedDocCode} ${r.storageLocation} ${r.custodian}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, statusFilter, standardFilter]);

  const handleExportCsv = () => {
    const csv = buildRecordsCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh-muc-ho-so-iso-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmDispose = async () => {
    if (!disposeTarget) return;
    await onChangeStatus(
      disposeTarget,
      'disposed',
      disposeNote.trim() || `Hoàn tất hủy hồ sơ theo phương thức: ${DISPOSAL_METHOD_LABELS[disposeTarget.disposalMethod]}.`,
    );
    setDisposeTarget(null);
    setDisposeNote('');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Lọc theo trạng thái hồ sơ"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
          >
            {STATUS_TABS.map((tab) => {
              const count =
                tab.value === 'all'
                  ? records.length
                  : records.filter((r) => r.status === tab.value).length;
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <label htmlFor="rec-search" className="sr-only">
              Tìm kiếm hồ sơ lưu trữ
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="rec-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hồ sơ, tên, tài liệu liên kết, tủ lưu trữ..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="rec-std-filter" className="sr-only">
              Lọc hồ sơ theo tiêu chuẩn ISO
            </label>
            <select
              id="rec-std-filter"
              value={standardFilter}
              onChange={(e) => setStandardFilter(e.target.value as 'all' | IsoStandard)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Mọi tiêu chuẩn ISO</option>
              {ISO_STANDARDS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500 bg-slate-50/60">
          <span className="font-medium text-slate-700">Sổ theo dõi Hồ sơ Lưu trữ (HS-LT)</span>
          <span className="tabular-nums whitespace-nowrap">
            {filtered.length} / {records.length} hồ sơ
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">Chưa có hồ sơ phù hợp</p>
            <p className="text-xs text-slate-500 mb-5">
              Ghi nhận biên bản đánh giá, chứng từ, hồ sơ đào tạo và thời hạn bảo quản tại đây.
            </p>
            <button
              type="button"
              onClick={onOpenNewRecord}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Ghi nhận hồ sơ mới
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Mã hồ sơ</th>
                  <th className="py-3 px-3 min-w-[240px]">Tên hồ sơ &amp; nơi lưu</th>
                  <th className="py-3 px-3 whitespace-nowrap">Thời hạn</th>
                  <th className="py-3 px-3 whitespace-nowrap">Hạn xử lý</th>
                  <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => {
                  const due = isRecordDueForDisposal(rec);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 align-top whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {rec.recordCode}
                        </div>
                        {rec.linkedDocCode && (
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                            Theo {rec.linkedDocCode}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        <div className="text-sm font-medium text-slate-900 leading-snug">
                          {rec.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                          <span>{rec.storageLocation}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.department}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.custodian}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 align-top text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        <div>{rec.retentionYears} năm</div>
                        <div className="text-[11px] text-slate-500">
                          {DISPOSAL_METHOD_LABELS[rec.disposalMethod]}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 align-top font-mono text-xs whitespace-nowrap tabular-nums">
                        <div className={due ? 'text-amber-700 font-semibold' : 'text-slate-700'}>
                          {formatVietnameseDate(rec.disposalDueDate)}
                        </div>
                        {due && (
                          <div className="text-[11px] font-sans text-amber-700 mt-0.5">
                            Sắp đến hạn xử lý
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        <RecordStatusText status={rec.status} />
                      </td>
                      <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                        {rec.status !== 'disposed' ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditRecord(rec)}
                              aria-label={`Sửa hồ sơ ${rec.recordCode}`}
                              className="p-1.5 text-slate-500 hover:text-blue-700 rounded-md hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {rec.status !== 'archived' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onChangeStatus(
                                    rec,
                                    'archived',
                                    'Chuyển hồ sơ vào kho lưu trữ lịch sử.',
                                  )
                                }
                                aria-label={`Lưu kho lịch sử ${rec.recordCode}`}
                                className="p-1.5 text-slate-500 hover:text-blue-700 rounded-md hover:bg-slate-100 cursor-pointer"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setDisposeTarget(rec)}
                              aria-label={`Xác nhận hủy hồ sơ ${rec.recordCode}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Đã khóa</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation dialog for record disposal */}
      {disposeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dispose-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
            <h3 id="dispose-modal-title" className="font-display text-base font-semibold text-slate-900">
              Xác nhận hủy hồ sơ {disposeTarget.recordCode}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sau khi xác nhận <strong>Đã hủy</strong>, hồ sơ sẽ được khóa chỉnh sửa và lưu vết trong nhật ký kiểm soát ISO.
            </p>
            <div>
              <label htmlFor="dispose-note" className="block text-xs font-medium text-slate-700 mb-1.5">
                Số biên bản hủy / ghi chú
              </label>
              <input
                id="dispose-note"
                type="text"
                value={disposeNote}
                onChange={(e) => setDisposeNote(e.target.value)}
                placeholder="VD: Theo biên bản hủy BBH-04/2026"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDisposeTarget(null);
                  setDisposeNote('');
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmDispose}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                Xác nhận đã hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
