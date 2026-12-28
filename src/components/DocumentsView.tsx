import { useMemo, useState } from 'react';
import { Download, FilePlus2, Search, X } from 'lucide-react';
import type { DocStatus, DocType, IsoDocument, IsoStandard } from '../types/iso';
import {
  DOC_TYPES,
  DOC_TYPE_SHORT,
  ISO_STANDARDS,
  buildDocumentsCsv,
  classifyReviewUrgency,
  daysUntilDate,
  formatRevision,
  formatVietnameseDate,
} from '../utils/isoRules';
import { DocStatusText, ReviewUrgencyText } from './StatusIndicator';

interface DocumentsViewProps {
  documents: IsoDocument[];
  onSelectDocument: (doc: IsoDocument) => void;
  onOpenNewDoc: () => void;
}

const STATUS_TABS: Array<{ value: 'all' | DocStatus; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'effective', label: 'Hiệu lực' },
  { value: 'pending_review', label: 'Chờ phê duyệt' },
  { value: 'draft', label: 'Bản nháp' },
  { value: 'obsolete', label: 'Hết hiệu lực' },
];

const DEPT_FILTER_OPTIONS = ['Lab Hoá', 'Lab Sinh'] as const;

export function DocumentsView({
  documents,
  onSelectDocument,
  onOpenNewDoc,
}: DocumentsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DocStatus>('all');
  const [standardFilter, setStandardFilter] = useState<'all' | IsoStandard>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | DocType>('all');
  const [deptFilter, setDeptFilter] = useState<'all' | string>('all');

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (standardFilter !== 'all' && d.standard !== standardFilter) return false;
      if (typeFilter !== 'all' && d.docType !== typeFilter) return false;
      if (deptFilter !== 'all' && d.department !== deptFilter) return false;
      if (q) {
        const hay = `${d.code} ${d.title} ${d.clause} ${d.authorName} ${d.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, search, statusFilter, standardFilter, typeFilter, deptFilter]);

  const hasActiveFilter =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    standardFilter !== 'all' ||
    typeFilter !== 'all' ||
    deptFilter !== 'all';

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setStandardFilter('all');
    setTypeFilter('all');
    setDeptFilter('all');
  };

  const handleExportCsv = () => {
    const csv = buildDocumentsCsv(filteredDocs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh-muc-tai-lieu-iso-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Interactive status filter tabs */}
          <div
            role="tablist"
            aria-label="Lọc theo trạng thái tài liệu"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
          >
            {STATUS_TABS.map((tab) => {
              const count =
                tab.value === 'all'
                  ? documents.length
                  : documents.filter((d) => d.status === tab.value).length;
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
              disabled={filteredDocs.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất CSV
            </button>
          </div>
        </div>

        {/* Search & secondary dropdown filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <label htmlFor="doc-search" className="sr-only">
              Tìm kiếm tài liệu theo mã, tên, điều khoản
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="doc-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã tài liệu, tên, điều khoản, người soạn..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="doc-std-filter" className="sr-only">
              Lọc theo tiêu chuẩn ISO
            </label>
            <select
              id="doc-std-filter"
              value={standardFilter}
              onChange={(e) => setStandardFilter(e.target.value as 'all' | IsoStandard)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Tất cả</option>
              {ISO_STANDARDS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="doc-type-filter" className="sr-only">
              Lọc theo cấp tài liệu
            </label>
            <select
              id="doc-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | DocType)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Tất cả</option>
              {DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DOC_TYPE_SHORT[t]}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <label htmlFor="doc-dept-filter" className="sr-only">
              Lọc theo phòng ban
            </label>
            <select
              id="doc-dept-filter"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Tất cả</option>
              {DEPT_FILTER_OPTIONS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label="Xóa bộ lọc tài liệu"
                className="p-2 text-slate-500 hover:text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Register table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500 bg-slate-50/60">
          <span className="font-medium text-slate-700">Danh mục Tài liệu Tổng (DM-TL)</span>
          <span className="font-mono tabular-nums">
            Hiển thị {filteredDocs.length} / {documents.length} tài liệu
          </span>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              Không tìm thấy tài liệu phù hợp
            </p>
            <p className="text-xs text-slate-500 mb-5">
              {hasActiveFilter
                ? 'Hãy thử điều chỉnh từ khóa hoặc xóa bộ lọc hiện tại.'
                : 'Bắt đầu xây dựng danh mục ISO bằng cách thêm tài liệu đầu tiên.'}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenNewDoc}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Thêm tài liệu mới
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Mã tài liệu</th>
                  <th className="py-3 px-3 min-w-[260px]">Tên tài liệu &amp; phân loại</th>
                  <th className="py-3 px-3 whitespace-nowrap">Phòng ban</th>
                  <th className="py-3 px-3 whitespace-nowrap">Phiên bản</th>
                  <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 pl-3 pr-5 whitespace-nowrap">Hạn rà soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => {
                  const urgency = classifyReviewUrgency(doc.nextReviewDate, doc.status);
                  const days = daysUntilDate(doc.nextReviewDate);
                  return (
                    <tr
                      key={doc.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectDocument(doc)}
                          className="font-mono text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap tabular-nums cursor-pointer"
                        >
                          {doc.code}
                        </button>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          ĐK {doc.clause}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectDocument(doc)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="text-sm font-medium text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                            {doc.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
                            <span>{doc.standard}</span>
                            <span aria-hidden="true">·</span>
                            <span>{DOC_TYPE_SHORT[doc.docType]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{doc.authorName}</span>
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-3 align-top text-xs text-slate-700 whitespace-nowrap">
                        {doc.department}
                      </td>
                      <td className="py-3.5 px-3 align-top font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {formatRevision(doc.revision)}
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        <DocStatusText status={doc.status} />
                      </td>
                      <td className="py-3.5 pl-3 pr-5 align-top whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-700 tabular-nums">
                          {formatVietnameseDate(doc.nextReviewDate)}
                        </div>
                        {doc.status === 'effective' && (
                          <div className="mt-0.5">
                            <ReviewUrgencyText urgency={urgency} days={days} />
                          </div>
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
    </div>
  );
}
