# Security Specification — HồSơ ISO

## 1. Data Invariants
1. **User PII Isolation**: `/users/{userId}` stores `email` and is readable/writable strictly by `request.auth.uid == userId`.
2. **Workspace Ownership**: `/workspaces/{workspaceId}` is owned by `ownerId == request.auth.uid`. `ownerId` is immutable after create.
3. **Master Gate Sync**: Every subcollection (`documents`, `revisions`, `records`, `auditLogs`) verifies `ownerId == request.auth.uid` on both the resource and the parent workspace.
4. **Immutable Audit & Revisions**: `revisions` and `auditLogs` are append-only (`allow update, delete: if false;`).
5. **ISO Lifecycle State Machine**:
   - `draft` -> `pending_review` or stays `draft` on metadata edit.
   - `pending_review` -> `effective` or `draft` (reject).
   - `effective` -> `obsolete` (withdraw) or bumped revision to `draft`/`pending_review`.
   - `obsolete` is a terminal state — updates are blocked.
6. **Record Disposal Terminal Lock**: Once an `IsoRecord` has `status == 'disposed'`, updates are blocked.
7. **Temporal & Key Integrity**: `createdAt == request.time` on create, `updatedAt == request.time` on update, exact `hasAll` / `hasOnly` key checks, bounded string lengths, and ID regex `^[a-zA-Z0-9_\-]+$`.
8. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. Dirty Dozen Malicious Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Identity Spoofing on User Create**: `{ uid: "other-uid", ... }` when signed in as `alice`.
2. **Email Spoofing / Unverified Token**: Write with `email_verified: false`.
3. **PII Read Leak**: `bob` reads `/users/alice`.
4. **Shadow Field Injection on Document Create**: Valid `IsoDocument` plus `{ isAdminApproved: true }`.
5. **Cross-Tenant Document Create**: `bob` writes under `/workspaces/alice_ws/documents/doc1`.
6. **ID Poisoning**: Creating document with ID `"doc$" + "a".repeat(200)`.
7. **Value Poisoning on Document Update**: Updating `title` with a 500-char string (`maxLength: 180`).
8. **State Shortcutting**: Updating `IsoDocument` directly from `status: 'draft'` to `status: 'effective'`.
9. **Terminal State Violation**: Updating an `obsolete` document back to `effective`.
10. **Immutable Audit Log Tampering**: Updating or deleting `/workspaces/{ws}/auditLogs/{logId}`.
11. **Client Timestamp Forgery**: Setting `createdAt` to a past timestamp instead of `request.time`.
12. **Blanket List Scraping**: Listing `/workspaces/{ws}/documents` without `where('ownerId', '==', uid)`.
