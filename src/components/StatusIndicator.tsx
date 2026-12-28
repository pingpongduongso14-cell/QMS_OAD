import {
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  Trash2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import type { DocStatus, RecordStatus } from '../types/iso';
import {
  DOC_STATUS_LABELS,
  RECORD_STATUS_LABELS,
  type ReviewUrgency,
} from '../utils/isoRules';

export function DocStatusText({ status }: { status: DocStatus }) {
  if (status === 'effective') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {DOC_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === 'pending_review') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {DOC_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === 'obsolete') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {DOC_STATUS_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <FileEdit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {DOC_STATUS_LABELS[status]}
    </span>
  );
}

export function RecordStatusText({ status }: { status: RecordStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {RECORD_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === 'pending_disposal') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {RECORD_STATUS_LABELS[status]}
      </span>
    );
  }
  if (status === 'archived') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {RECORD_STATUS_LABELS[status]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {RECORD_STATUS_LABELS[status]}
    </span>
  );
}

export function ReviewUrgencyText({
  urgency,
  days,
}: {
  urgency: ReviewUrgency;
  days: number | null;
}) {
  if (urgency === 'overdue') {
    const abs = days !== null ? Math.abs(days) : 0;
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 whitespace-nowrap tabular-nums">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Quá hạn {abs} ngày
      </span>
    );
  }
  if (urgency === 'due_30') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap tabular-nums">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Còn {days} ngày
      </span>
    );
  }
  if (urgency === 'due_90') {
    return (
      <span className="text-xs font-medium text-slate-700 whitespace-nowrap tabular-nums">
        Sắp đến hạn ({days} ngày)
      </span>
    );
  }
  if (urgency === 'ok') {
    return (
      <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
        An toàn
      </span>
    );
  }
  return <span className="text-xs text-slate-400">—</span>;
}
