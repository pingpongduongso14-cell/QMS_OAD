import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonthsToDate,
  addYearsToDate,
  buildDocumentsCsv,
  canTransitionStatus,
  classifyReviewUrgency,
  computeDashboardMetrics,
  daysUntilDate,
  formatRevision,
  formatVietnameseDate,
  ISO_STANDARDS,
  nextRevisionNumber,
  sanitizeCsvCell,
  validateDocumentInput,
  validateRecordInput,
} from './isoRules';
import type { IsoDocument, IsoRecord, IsoStandard } from '../types/iso';

test('revision formatting and increment work correctly', () => {
  assert.equal(formatRevision(0), 'Rev.00');
  assert.equal(formatRevision(2), 'Rev.02');
  assert.equal(formatRevision(12), 'Rev.12');
  assert.equal(nextRevisionNumber(0), 1);
  assert.equal(nextRevisionNumber(3), 4);
});

test('ISO lifecycle state machine allows valid transitions and blocks shortcuts', () => {
  assert.equal(canTransitionStatus('draft', 'pending_review'), true);
  assert.equal(canTransitionStatus('pending_review', 'effective'), true);
  assert.equal(canTransitionStatus('pending_review', 'draft'), true);
  assert.equal(canTransitionStatus('effective', 'obsolete'), true);
  assert.equal(canTransitionStatus('effective', 'draft'), true);

  // Forbidden shortcuts and terminal lock
  assert.equal(canTransitionStatus('draft', 'effective'), false);
  assert.equal(canTransitionStatus('draft', 'obsolete'), false);
  assert.equal(canTransitionStatus('obsolete', 'effective'), false);
  assert.equal(canTransitionStatus('obsolete', 'draft'), false);
});

test('date helpers handle month-end clamping and Vietnamese formatting', () => {
  assert.equal(addMonthsToDate('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonthsToDate('2026-03-15', 12), '2027-03-15');
  assert.equal(addYearsToDate('2026-06-10', 5), '2031-06-10');
  assert.equal(formatVietnameseDate('2026-12-28'), '28/12/2026');
  assert.equal(formatVietnameseDate(''), '—');
  assert.equal(daysUntilDate('2026-12-30', '2026-12-28'), 2);
  assert.equal(daysUntilDate('2026-12-20', '2026-12-28'), -8);
});

test('review urgency classifies overdue, due soon, and safe documents', () => {
  assert.equal(classifyReviewUrgency('2026-12-01', 'effective', '2026-12-28'), 'overdue');
  assert.equal(classifyReviewUrgency('2027-01-15', 'effective', '2026-12-28'), 'due_30');
  assert.equal(classifyReviewUrgency('2027-02-28', 'effective', '2026-12-28'), 'due_90');
  assert.equal(classifyReviewUrgency('2027-09-01', 'effective', '2026-12-28'), 'ok');
  assert.equal(classifyReviewUrgency('2026-12-01', 'draft', '2026-12-28'), 'none');
  assert.equal(classifyReviewUrgency('2026-12-01', 'obsolete', '2026-12-28'), 'none');
});

test('document input validation enforces ISO code format, uniqueness, and max lengths', () => {
  const valid = validateDocumentInput(
    {
      code: 'QT-SX-05',
      title: 'Quy trình kiểm soát chất lượng đóng gói',
      standard: 'ISO 9001:2015',
      docType: 'level_2_procedure',
      clause: '8.5.1',
      department: 'Phòng Sản xuất',
      authorName: 'Nguyễn Minh Quân',
      reviewCycleMonths: 12,
      summary: 'Tóm tắt quy trình.',
      scope: 'Toàn bộ xưởng đóng gói.',
      changeNote: 'Ban hành lần đầu.',
      storageLocation: 'Kho ISO / QT-SX',
    },
    ['QT-CL-01'],
  );
  assert.deepEqual(valid, {});

  const invalid = validateDocumentInput(
    {
      code: '',
      title: 'A',
      standard: 'ISO 9001:2015',
      docType: 'level_2_procedure',
      clause: '',
      department: '',
      authorName: '',
      reviewCycleMonths: 0,
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: '',
    },
    ['QT-CL-01'],
  );
  assert.ok(invalid.code);
  assert.ok(invalid.title);
  assert.ok(invalid.clause);
  assert.ok(invalid.department);
  assert.ok(invalid.authorName);
  assert.ok(invalid.reviewCycleMonths);

  const dup = validateDocumentInput(
    {
      code: 'qt-cl-01',
      title: 'Trùng mã',
      standard: 'ISO 9001:2015',
      docType: 'level_2_procedure',
      clause: '7.5',
      department: 'Phòng Chất lượng (QA/QC)',
      authorName: 'Trần Lan',
      reviewCycleMonths: 12,
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: '',
    },
    ['QT-CL-01'],
  );
  assert.ok(dup.code);

  assert.deepEqual(ISO_STANDARDS, ['ISO 9001:2015', 'ISO 14001:2015', 'ISO/IEC 17025:2017']);
  const removedStd = validateDocumentInput(
    {
      code: 'QT-AT-01',
      title: 'Kiểm tra tiêu chuẩn cũ',
      standard: 'ISO 45001:2018' as unknown as IsoStandard,
      docType: 'level_2_procedure',
      clause: '7.5',
      department: 'Phòng Chất lượng (QA/QC)',
      authorName: 'Trần Lan',
      reviewCycleMonths: 12,
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: '',
    },
    [],
  );
  assert.ok(removedStd.standard);
});

test('record input validation checks code format and retention bounds', () => {
  const valid = validateRecordInput(
    {
      recordCode: 'HS-CL-2026-09',
      title: 'Biên bản đánh giá nội bộ quý 4',
      linkedDocCode: 'QT-CL-02',
      standard: 'ISO 9001:2015',
      department: 'Phòng Chất lượng (QA/QC)',
      storageLocation: 'Tủ A-02',
      retentionYears: 5,
      recordDate: '2026-12-20',
      disposalMethod: 'shred',
      custodian: 'Phạm Thu Hà',
      notes: '',
    },
    [],
  );
  assert.deepEqual(valid, {});

  const invalid = validateRecordInput(
    {
      recordCode: '',
      title: 'AB',
      linkedDocCode: '',
      standard: 'ISO 9001:2015',
      department: 'Phòng Chất lượng (QA/QC)',
      storageLocation: '',
      retentionYears: 0,
      recordDate: '20/12/2026',
      disposalMethod: 'shred',
      custodian: '',
      notes: '',
    },
    [],
  );
  assert.ok(invalid.recordCode);
  assert.ok(invalid.title);
  assert.ok(invalid.storageLocation);
  assert.ok(invalid.retentionYears);
  assert.ok(invalid.recordDate);
  assert.ok(invalid.custodian);
});

test('CSV export neutralizes formula injection and escapes quotes', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell('A "quoted" value'), `"A ""quoted"" value"`);

  const csv = buildDocumentsCsv([
    {
      id: 'd1',
      ownerId: 'u1',
      workspaceId: 'w1',
      code: 'QT-CL-01',
      title: 'Kiểm soát tài liệu',
      standard: 'ISO 9001:2015',
      docType: 'level_2_procedure',
      clause: '7.5',
      department: 'QA/QC',
      revision: 2,
      status: 'effective',
      authorName: 'An',
      approverName: 'Bình',
      effectiveDate: '2026-01-10',
      reviewCycleMonths: 12,
      nextReviewDate: '2027-01-10',
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: 'Kho số',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-10T00:00:00Z',
    },
  ]);
  assert.ok(csv.includes('QT-CL-01'));
  assert.ok(csv.includes('Rev.02'));
  assert.ok(csv.includes('Hiệu lực'));
});

test('computeDashboardMetrics aggregates document and record KPIs accurately', () => {
  const docs: IsoDocument[] = [
    {
      id: '1',
      ownerId: 'u',
      workspaceId: 'w',
      code: 'QT-CL-01',
      title: 'A',
      standard: 'ISO 9001:2015',
      docType: 'level_2_procedure',
      clause: '7.5',
      department: 'QA',
      revision: 1,
      status: 'effective',
      authorName: 'An',
      approverName: 'Bình',
      effectiveDate: '2026-01-01',
      reviewCycleMonths: 12,
      nextReviewDate: '2026-12-20', // overdue
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: '',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      ownerId: 'u',
      workspaceId: 'w',
      code: 'QT-MT-01',
      title: 'B',
      standard: 'ISO 14001:2015',
      docType: 'level_2_procedure',
      clause: '6.1',
      department: 'HSE',
      revision: 0,
      status: 'pending_review',
      authorName: 'An',
      approverName: '',
      effectiveDate: '',
      reviewCycleMonths: 12,
      nextReviewDate: '',
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: '',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '3',
      ownerId: 'u',
      workspaceId: 'w',
      code: 'HD-HC-02',
      title: 'C',
      standard: 'ISO/IEC 17025:2017',
      docType: 'level_3_instruction',
      clause: '7.6',
      department: 'Lab',
      revision: 2,
      status: 'obsolete',
      authorName: 'An',
      approverName: 'Bình',
      effectiveDate: '2024-01-01',
      reviewCycleMonths: 12,
      nextReviewDate: '2025-01-01',
      summary: '',
      scope: '',
      changeNote: '',
      storageLocation: '',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const records: IsoRecord[] = [
    {
      id: 'r1',
      ownerId: 'u',
      workspaceId: 'w',
      recordCode: 'HS-CL-2026-01',
      title: 'R1',
      linkedDocCode: 'QT-CL-01',
      standard: 'ISO 9001:2015',
      department: 'QA',
      storageLocation: 'Tủ 1',
      retentionYears: 3,
      recordDate: '2024-01-10',
      disposalDueDate: '2027-01-10', // within 90 days of 2026-12-28
      disposalMethod: 'shred',
      status: 'active',
      custodian: 'Hà',
      notes: '',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const metrics = computeDashboardMetrics(docs, records, '2026-12-28');
  assert.equal(metrics.totalDocs, 3);
  assert.equal(metrics.effectiveDocs, 1);
  assert.equal(metrics.pendingApprovalDocs, 1);
  assert.equal(metrics.obsoleteDocs, 1);
  assert.equal(metrics.overdueReviewDocs, 1);
  assert.equal(metrics.reviewDueSoonDocs, 1);
  assert.equal(metrics.totalRecords, 1);
  assert.equal(metrics.disposalDueRecords, 1);
});
