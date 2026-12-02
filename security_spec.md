# GrowMore Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Master Gate & Client Isolation**: Every project sub-collection (`milestones`, `approvals`, `messages`) derives authorization from the parent `/projects/{projectId}` document's `clientId` and `ownerUid`, or an active admin/team allowlist entry.
2. **Server-Controlled RBAC**: Self-registration in `/users/{userId}` strictly enforces `role == 'CLIENT'`. Non-admins cannot create or modify `/admins/{userId}` or elevate `users/{userId}.role`.
3. **PII Isolation**: Email, phone, billing address, and GSTIN live in `/users/{userId}/private/info`, readable and writable only by the owner (`userId == request.auth.uid`) or verified admin.
4. **Approval Integrity**: Clients may update `/projects/{projectId}/approvals/{approvalId}` only on their own project (`clientId == request.auth.uid`) and only for `status`, `clientComment`, `reviewedBy`, `updatedAt` while the approval is not yet locked (`Approved`).
5. **Internal Notes Protection**: Project messages with `visibility == 'internal'` cannot be read or listed by `CLIENT` users.
6. **Immutability**: `auditLogs` cannot be updated or deleted by anyone; `createdAt` and `clientId` on records cannot be rewritten after creation.
7. **Public Catalog Governance**: Public visitors may only read/list `published == true` documents across `serviceDivisions`, `portfolioItems`, `pricingPackages`, `catalogFaqs`, `catalogIndustries`, `insightsPosts`, and `cmsContent`; all catalog writes and deletions require verified Admin privileges, valid IDs, bounded array sizes, and `updatedBy == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Privilege Escalation on Signup**: `PUT /users/u1` with `{ uid: 'u1', displayName: 'Attacker', role: 'SUPER_ADMIN', status: 'active' }` -> `PERMISSION_DENIED`.
2. **Ghost Field Injection (Shadow Update)**: `UPDATE /users/u1` with `{ displayName: 'New', isVerifiedAdmin: true }` -> `PERMISSION_DENIED`.
3. **Cross-Client Project Read**: Client B `GET /projects/proj-client-a` -> `PERMISSION_DENIED`.
4. **Cross-Client List Scraping**: Client B `LIST /projects` without `where('clientId', '==', uid)` -> `PERMISSION_DENIED`.
5. **Internal Message Snooping**: Client A `GET /projects/proj-a/messages/internal-msg-1` where `visibility == 'internal'` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: `CREATE /projects/<1500-char-invalid-id>` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: `CREATE /supportRequests/t1` with client-backdated `createdAt != request.time` -> `PERMISSION_DENIED`.
8. **Unverified Email Spoofing**: Admin-matching email with `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
9. **Approval Terminal Override**: Client trying to change an already `Approved` deliverable back to `Rejected` -> `PERMISSION_DENIED`.
10. **Invoice Forgery by Client**: Client trying to `UPDATE /invoices/inv1` with `{ status: 'Paid', paidAmount: 999999 }` -> `PERMISSION_DENIED`.
11. **PII Cross-Read**: Client B `GET /users/client-a/private/info` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Even Admin trying to `DELETE /auditLogs/log1` -> `PERMISSION_DENIED`.
13. **Unpublished Catalog Scraping / Unbounded Array Flood**: Client `LIST /serviceDivisions` without `where('published', '==', true)` or Non-Admin `CREATE /serviceDivisions/x` with 100 services -> `PERMISSION_DENIED`.

