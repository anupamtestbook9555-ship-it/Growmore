import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

/**
 * Verifies that all "Dirty Dozen" security invariants from security_spec.md
 * are explicitly enforced in the deployed firestore.rules file.
 */
test('Dirty Dozen Invariants are enforced in firestore.rules', () => {
  // 1. Global safety net default-deny
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  // 2. Email verification required for privileged roles
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);

  // 3. Self-registration strictly assigns CLIENT role only
  assert.match(rulesContent, /incoming\(\)\.role == 'CLIENT'/);

  // 4. Users cannot self-modify role or status
  assert.match(rulesContent, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rulesContent, /incoming\(\)\.status == existing\(\)\.status/);

  // 5. PII isolation subcollection exists and blocks cross-user reads
  assert.match(rulesContent, /match \/private\/info/);

  // 6. Path variable ID poisoning guard applied
  assert.match(rulesContent, /function isValidId\(id\)/);

  // 7. Temporal integrity checks against request.time
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);

  // 8. Approval terminal state locking prevents overriding Approved deliverables
  assert.match(rulesContent, /existing\(\)\.status != 'Approved'/);

  // 9. Internal project messages cannot be listed by clients
  assert.match(rulesContent, /resource\.data\.visibility == 'client'/);

  // 10. Audit logs are strictly immutable
  assert.match(rulesContent, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);

  // 11. No blanket isSignedIn() allow list rules
  assert.equal(/allow list:\s*if\s*isSignedIn\(\)\s*;/.test(rulesContent), false);

  // 12. Invoices and payments restrict writes to admins only
  assert.match(rulesContent, /match \/invoices\/\{invoiceId\}[\s\S]*allow create: if isValidId\(invoiceId\)[\s\S]*isAdmin\(\)/);

  // 13. Catalog collections restrict public reads/lists to published items and require Admin for writes/deletes
  for (const col of [
    'serviceDivisions',
    'serviceItems',
    'siteSettings',
    'portfolioItems',
    'pricingPackages',
    'catalogFaqs',
    'catalogIndustries',
    'insightsPosts',
  ]) {
    assert.match(
      rulesContent,
      new RegExp(`match \\/${col}\\/\\{[^}]+\\}[\\s\\S]*resource\\.data\\.published == true`)
    );
    assert.match(
      rulesContent,
      new RegExp(`match \\/${col}\\/\\{[^}]+\\}[\\s\\S]*allow delete: if isValidId\\([^)]+\\) && isAdmin\\(\\);`)
    );
  }

  // 14. Private adminPreferences are strictly Admin-only (never public)
  assert.match(
    rulesContent,
    /match \/adminPreferences\/\{prefId\}[\s\S]*allow get: if isValidId\(prefId\) && isAdmin\(\);[\s\S]*allow list: if isAdmin\(\);/
  );

  // 15. Bootstrapped super-admin email match is case-insensitive
  assert.match(rulesContent, /request\.auth\.token\.email\.lower\(\) == 'anupamtestbook9555@gmail\.com'/);

  // 16. Public quotation creation enforces status == 'new', consentAccepted == true, and keeps list/delete Admin-scoped
  assert.match(rulesContent, /isValidPublicQuotationRequest\(incoming\(\)\)/);
  assert.match(rulesContent, /incoming\(\)\.status == 'new'/);
  assert.match(rulesContent, /match \/quotations\/\{quotationId\}[\s\S]*allow delete: if isValidId\(quotationId\) && isAdmin\(\);/);

  // 17. Admins operations strictly restrict access to verified anupamtestbook9555@gmail.com
  assert.match(rulesContent, /function isBootstrappedSuperAdmin\(\)\s*\{\s*return request\.auth != null[\s\S]*anupamtestbook9555@gmail\.com/);
  assert.match(rulesContent, /function isAdmin\(\)\s*\{\s*return isBootstrappedSuperAdmin\(\);/);
  assert.match(rulesContent, /match \/admins\/\{userId\}[\s\S]*userId != request\.auth\.uid/);
  assert.match(rulesContent, /match \/admins\/\{userId\}[\s\S]*existing\(\)\.email\.lower\(\) != 'anupamtestbook9555@gmail\.com'/);
});

