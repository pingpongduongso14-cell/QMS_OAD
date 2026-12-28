import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { AuditAction, AuditLog } from '../types/iso';
import { AUDIT_ACTION_LABELS, formatVietnameseDateTime } from '../utils/isoRules';

interface AuditTrailViewProps {
  auditLogs: AuditLog[];
}

export function AuditTrailView({ auditLogs }: AuditTrailViewProps) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | AuditAction>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (q) {
        const hay = `${l.targetCode} ${l.targetTitle} ${l.actorName} ${l.details}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [auditLogs, search, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative">
          <label htmlFor="audit-search" className="sr-only">
            Tìm kiếm nhật ký kiểm soát
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="audit-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã tài liệu, người thực hiện hoặc nội dung ghi nhận..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="audit-action-filter" className="sr-only">
            Lọc theo loại thao tác
          </label>
          <select
            id="audit-action-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | AuditAction)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Tất cả thao tác</option>
            {(Object.keys(AUDIT_ACTION_LABELS) as AuditAction[]).map((a) => (
              <option key={a} value={a}>
                {AUDIT_ACTION_LABELS[a]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-700">
            Nhật ký kiểm soát truy vết (Chỉ ghi thêm · Không thể sửa/xóa)
          </span>
          <span className="font-mono tabular-nums">{filtered.length} bản ghi</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            Không có bản ghi nhật ký phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                  <th className="py-3 pl-6 pr-3 whitespace-nowrap">Thời gian</th>
                  <th className="py-3 px-3 whitespace-nowrap">Hành động</th>
                  <th className="py-3 px-3 whitespace-nowrap">Mã đối tượng</th>
                  <th className="py-3 px-3 whitespace-nowrap">Người thực hiện</th>
                  <th className="py-3 pl-3 pr-6 min-w-[240px]">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3.5 pl-6 pr-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatVietnameseDateTime(log.createdAt)}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {AUDIT_ACTION_LABELS[log.action]}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-800 whitespace-nowrap tabular-nums">
                      {log.targetCode}
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                      {log.actorName}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-slate-600 leading-relaxed">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
