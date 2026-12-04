import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import {
  canRemoveAdmin,
  formatISTDateTime,
  newAdminSchema,
  normalizeEmail,
  SUPER_ADMIN_EMAIL,
} from '../lib/domain';
import { provisionAdminAuthAccount } from '../lib/firebase';
import {
  AdminAccessRecord,
  deleteAdminRecord,
  recordAuditLog,
  upsertAdminRecord,
} from '../lib/firestoreRepo';
import { ConfirmationDialog } from './ConfirmationDialog';

interface AdminManagersPanelProps {
  admins: AdminAccessRecord[];
  currentUser: {
    uid: string;
    email: string;
    role: string;
  };
  onBanner: (banner: { type: 'ok' | 'err'; text: string }) => void;
}

export function AdminManagersPanel({
  admins,
  currentUser,
  onBanner,
}: AdminManagersPanelProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'SUPER_ADMIN'>('ADMIN');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<AdminAccessRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sortedAdmins = useMemo(() => {
    const primaryEmail = normalizeEmail(SUPER_ADMIN_EMAIL);
    return [...admins].sort((a, b) => {
      const aPrimary = normalizeEmail(a.email) === primaryEmail ? 0 : 1;
      const bPrimary = normalizeEmail(b.email) === primaryEmail ? 0 : 1;
      if (aPrimary !== bPrimary) return aPrimary - bPrimary;
      const aSuper = a.role === 'SUPER_ADMIN' ? 0 : 1;
      const bSuper = b.role === 'SUPER_ADMIN' ? 0 : 1;
      if (aSuper !== bSuper) return aSuper - bSuper;
      return a.email.localeCompare(b.email);
    });
  }, [admins]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = newAdminSchema.safeParse({ email, password, role });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please check the email and password.');
      return;
    }

    const cleanEmail = normalizeEmail(parsed.data.email);
    const alreadyAuthorized = admins.some(
      (a) => normalizeEmail(a.email) === cleanEmail && a.status === 'active'
    );
    if (alreadyAuthorized) {
      setFormError('This email is already in the authorized admins list.');
      return;
    }

    setSaving(true);
    try {
      const provisioned = await provisionAdminAuthAccount(cleanEmail, parsed.data.password);
      await upsertAdminRecord({
        uid: provisioned.uid,
        email: provisioned.email,
        role: parsed.data.role,
      });

      await recordAuditLog({
        actorUid: currentUser.uid,
        actorEmail: currentUser.email,
        action: 'ADD_ADMIN',
        entity: 'admin',
        entityId: provisioned.uid,
        outcome: 'success',
        details: `Authorized ${provisioned.email} as ${parsed.data.role}`,
      });

      setEmail('');
      setPassword('');
      setRole('ADMIN');
      onBanner({
        type: 'ok',
        text: `Added ${provisioned.email} as an authorized admin. They can sign in immediately from any device.`,
      });
    } catch (err: any) {
      setFormError(err?.message || 'Unable to add admin right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    if (!canRemoveAdmin(pendingDelete, currentUser, SUPER_ADMIN_EMAIL)) {
      setPendingDelete(null);
      onBanner({
        type: 'err',
        text: 'You cannot remove the currently logged-in super admin or primary admin account.',
      });
      return;
    }

    setDeleting(true);
    try {
      await deleteAdminRecord(pendingDelete.uid || pendingDelete.id);
      await recordAuditLog({
        actorUid: currentUser.uid,
        actorEmail: currentUser.email,
        action: 'REMOVE_ADMIN',
        entity: 'admin',
        entityId: pendingDelete.uid || pendingDelete.id,
        outcome: 'success',
        details: `Removed admin access for ${pendingDelete.email}`,
      });
      onBanner({
        type: 'ok',
        text: `Removed ${pendingDelete.email} from authorized admins.`,
      });
      setPendingDelete(null);
    } catch (err: any) {
      onBanner({
        type: 'err',
        text: err?.message || 'Could not remove admin.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Admin Form */}
        <form
          onSubmit={handleAddAdmin}
          noValidate
          className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg gm-accent-soft gm-accent-text">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Add New Admin</h2>
              <p className="text-xs text-[#777F89]">
                Create cloud-synced email and password login access.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-admin-email"
              className="block text-xs font-semibold text-[#101214] dark:text-neutral-200 mb-1.5"
            >
              Admin Email (Gmail)
            </label>
            <input
              id="new-admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="newadmin@gmail.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
            />
          </div>

          <div>
            <label
              htmlFor="new-admin-password"
              className="block text-xs font-semibold text-[#101214] dark:text-neutral-200 mb-1.5"
            >
              Assign Password
            </label>
            <div className="relative">
              <input
                id="new-admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="Minimum 6 characters"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide assigned password' : 'Show assigned password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#777F89] hover:text-[#101214] dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-admin-role"
              className="block text-xs font-semibold text-[#101214] dark:text-neutral-200 mb-1.5"
            >
              Admin Role
            </label>
            <select
              id="new-admin-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'ADMIN' | 'SUPER_ADMIN')}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
            >
              <option value="ADMIN">Admin (Full CMS & Operations Access)</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            data-testid="add-admin-submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl gm-btn-primary text-sm font-semibold disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            {saving ? 'Adding Admin...' : 'Add Admin'}
          </button>
        </form>

        {/* Authorized Admins List */}
        <div className="lg:col-span-7 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#16191D] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg gm-accent-soft gm-accent-text">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold">Authorized Admins</h2>
                <p className="text-xs text-[#777F89]">
                  Synced via cloud database across all browsers and devices.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold tabular-nums">
              {sortedAdmins.length} Active
            </span>
          </div>

          {sortedAdmins.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 p-6 text-center text-xs text-[#777F89]">
              No admin records loaded yet. Your current session ({currentUser.email}) remains active.
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {sortedAdmins.map((admin) => {
                const isSelf =
                  admin.uid === currentUser.uid ||
                  normalizeEmail(admin.email) === normalizeEmail(currentUser.email);
                const isPrimarySuper =
                  normalizeEmail(admin.email) === normalizeEmail(SUPER_ADMIN_EMAIL);
                const removable = canRemoveAdmin(admin, currentUser, SUPER_ADMIN_EMAIL);

                const createdLabel = admin.createdAt?.toDate
                  ? formatISTDateTime(admin.createdAt.toDate())
                  : 'Active';

                return (
                  <div
                    key={admin.uid || admin.id}
                    data-testid={`admin-row-${normalizeEmail(admin.email)}`}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#101214] dark:text-white truncate">
                          {admin.email}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold gm-accent-soft gm-accent-text">
                          {admin.role}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-[#101214] dark:text-neutral-200">
                            You
                          </span>
                        )}
                        {isPrimarySuper && !isSelf && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-[#777F89]">
                            Primary Super Admin
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#777F89]">
                        Status: {admin.status} · Added {createdLabel}
                      </p>
                    </div>

                    {removable ? (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(admin)}
                        aria-label={`Remove admin ${admin.email}`}
                        data-testid={`remove-admin-${normalizeEmail(admin.email)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    ) : (
                      <span
                        title="Current logged-in or primary super admin cannot be removed"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-[#777F89] shrink-0"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Protected
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Remove Authorized Admin?"
        description="Removing this admin will immediately revoke their access to the GrowMore CMS Admin Panel across all devices and browsers."
        details={
          pendingDelete
            ? [`Email: ${pendingDelete.email}`, `Role: ${pendingDelete.role}`]
            : undefined
        }
        confirmLabel="Remove Admin"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
    </div>
  );
}
