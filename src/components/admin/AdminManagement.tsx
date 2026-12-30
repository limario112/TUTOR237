import { useState, useEffect } from 'react';
import { ShieldCheck, ShieldX, Search, Check, X, History, UserCog, Ban, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ADMIN_PERMISSIONS, type AdminPermissionKey, type AuditLog } from '@/lib/types';
import type { TranslationKey } from '@/contexts/LanguageContext';

interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  admin_role: string | null;
  status: string;
  permissions: string[];
}

interface SearchResult {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  admin_role: string | null;
  status: string;
}

const PERMISSION_LABELS: Record<AdminPermissionKey, TranslationKey> = {
  user_manage: 'permUserManage',
  tutor_approve: 'permTutorApprove',
  test_manage: 'permTestManage',
  student_manage: 'permStudentManage',
  booking_manage: 'permBookingManage',
  contract_manage: 'permContractManage',
  review_moderate: 'permReviewModerate',
  notification_send: 'permNotificationSend',
  settings_manage: 'permSettingsManage',
  admin_manage: 'permAdminManage',
};

export function AdminManagement() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<Set<AdminPermissionKey>>(new Set());
  const [actionLoading, setActionLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ success: boolean; message: string } | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState<AdminUser | null>(null);
  const [confirmPromote, setConfirmPromote] = useState<SearchResult | null>(null);
  const [confirmSuspend, setConfirmSuspend] = useState<SearchResult | null>(null);
  const [confirmReactivate, setConfirmReactivate] = useState<SearchResult | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [allUsers, setAllUsers] = useState<SearchResult[]>([]);
  const [showUserList, setShowUserList] = useState(false);
  const [userActionLoading, setUserActionLoading] = useState<string | null>(null);

  const isSuperAdmin = profile?.admin_role === 'super_admin';

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, avatar_url, role, admin_role, status')
      .not('admin_role', 'is', null)
      .order('admin_role', { ascending: false })
      .order('full_name');

    if (data) {
      const adminIds = data.map((d) => d.id);
      const { data: permsData } = await supabase
        .from('admin_permissions')
        .select('user_id, permission')
        .in('user_id', adminIds);

      const permsMap = new Map<string, string[]>();
      for (const p of permsData ?? []) {
        const arr = permsMap.get(p.user_id) ?? [];
        arr.push(p.permission);
        permsMap.set(p.user_id, arr);
      }

      setAdmins(
        data.map((d) => ({
          ...d,
          permissions: permsMap.get(d.id) ?? [],
        })) as AdminUser[]
      );
    }
    setLoading(false);
  };

  const loadAllUsers = async () => {
    setSearching(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, avatar_url, role, admin_role, status')
      .ilike('email', `%${searchQuery}%`)
      .order('created_at', { ascending: false })
      .limit(20);

    if (data) {
      setSearchResults(data as SearchResult[]);
      setShowUserList(true);
    }
    setSearching(false);
  };

  const loadAuditLogs = async () => {
    setAuditLoading(true);
    const { data } = await supabase
      .from('audit_logs')
      .select('*, admin:profiles!admin_id(full_name, avatar_url)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) setAuditLogs(data as unknown as (AuditLog & { admin: { full_name: string; avatar_url: string | null } })[]);
    setAuditLoading(false);
  };

  const handleSearch = () => {
    if (searchQuery.trim().length < 2) return;
    loadAllUsers();
  };

  const openPermissionEditor = (admin: AdminUser) => {
    setSelectedAdmin(admin);
    setSelectedPermissions(new Set(admin.permissions as AdminPermissionKey[]));
    setResultMsg(null);
  };

  const togglePermission = (perm: AdminPermissionKey) => {
    const next = new Set(selectedPermissions);
    if (next.has(perm)) next.delete(perm);
    else next.add(perm);
    setSelectedPermissions(next);
  };

  const savePermissions = async () => {
    if (!selectedAdmin) return;
    setActionLoading(true);
    setResultMsg(null);

    if (isSuperAdmin && selectedAdmin.admin_role === 'super_admin') {
      setResultMsg({ success: false, message: lang === 'en' ? 'Super Admin has all permissions' : 'Super Admin a toutes les permissions' });
      setActionLoading(false);
      return;
    }

    const { data, error } = await supabase.rpc('promote_admin', {
      p_user_id: selectedAdmin.id,
      p_permissions: Array.from(selectedPermissions),
    });

    if (error) {
      setResultMsg({ success: false, message: error.message });
    } else {
      const result = data as { success: boolean; error?: string };
      if (!result.success) {
        setResultMsg({ success: false, message: result.error ?? 'Error' });
      } else {
        setResultMsg({ success: true, message: t('adminPromoted') });
        setTimeout(() => {
          setSelectedAdmin(null);
          loadAdmins();
        }, 1200);
      }
    }
    setActionLoading(false);
  };

  const handleRevoke = async () => {
    if (!confirmRevoke) return;
    setActionLoading(true);
    const { data, error } = await supabase.rpc('revoke_admin', { p_user_id: confirmRevoke.id });
    if (error) {
      setResultMsg({ success: false, message: error.message });
    } else {
      const result = data as { success: boolean; error?: string };
      setResultMsg(
        result.success
          ? { success: true, message: t('adminRevoked') }
          : { success: false, message: result.error ?? 'Error' }
      );
    }
    setActionLoading(false);
    setConfirmRevoke(null);
    if (!error) {
      setTimeout(() => loadAdmins(), 800);
    }
  };

  const handlePromote = async () => {
    if (!confirmPromote) return;
    setActionLoading(true);
    const { data, error } = await supabase.rpc('promote_admin', {
      p_user_id: confirmPromote.id,
      p_permissions: [],
    });
    if (error) {
      setResultMsg({ success: false, message: error.message });
    } else {
      const result = data as { success: boolean; error?: string };
      setResultMsg(
        result.success
          ? { success: true, message: t('adminPromoted') }
          : { success: false, message: result.error ?? 'Error' }
      );
    }
    setActionLoading(false);
    setConfirmPromote(null);
    setSearchQuery('');
    setSearchResults([]);
    setShowUserList(false);
    if (!error) {
      setTimeout(() => loadAdmins(), 800);
    }
  };

  const handleSuspend = async () => {
    if (!confirmSuspend) return;
    setUserActionLoading(confirmSuspend.id);
    const { data, error } = await supabase.rpc('suspend_user', {
      p_user_id: confirmSuspend.id,
      p_reason: null,
    });
    if (error) {
      setResultMsg({ success: false, message: error.message });
    } else {
      const result = data as { success: boolean; error?: string };
      setResultMsg(
        result.success
          ? { success: true, message: t('userSuspended') }
          : { success: false, message: result.error ?? 'Error' }
      );
    }
    setUserActionLoading(null);
    setConfirmSuspend(null);
    if (!error) {
      setTimeout(() => loadAllUsers(), 800);
    }
  };

  const handleReactivate = async () => {
    if (!confirmReactivate) return;
    setUserActionLoading(confirmReactivate.id);
    const { data, error } = await supabase.rpc('reactivate_user', { p_user_id: confirmReactivate.id });
    if (error) {
      setResultMsg({ success: false, message: error.message });
    } else {
      const result = data as { success: boolean; error?: string };
      setResultMsg(
        result.success
          ? { success: true, message: t('userReactivated') }
          : { success: false, message: result.error ?? 'Error' }
      );
    }
    setUserActionLoading(null);
    setConfirmReactivate(null);
    if (!error) {
      setTimeout(() => loadAllUsers(), 800);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-2xl font-bold text-white">{t('adminManagement')}</h1>
          <p className="mt-1 text-sm text-navy-300">{t('adminManagementDesc')}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4 space-y-4">
        {resultMsg && (
          <div className={`rounded-xl p-4 text-sm font-semibold ${
            resultMsg.success
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
              : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
          }`}>
            {resultMsg.message}
          </div>
        )}

        {/* Current Admins */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
            <ShieldCheck size={18} className="text-gold-500" />
            {t('permissions')}
          </h2>
          {admins.length === 0 ? (
            <p className="mt-3 text-sm text-navy-400">{t('noAdmins')}</p>
          ) : (
            <div className="mt-3 space-y-3">
              {admins.map((admin) => (
                <div key={admin.id} className="rounded-xl bg-navy-50 p-4 dark:bg-navy-800/50">
                  <div className="flex items-center gap-3">
                    <Avatar src={admin.avatar_url} name={admin.full_name} size={40} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-navy-900 dark:text-white">{admin.full_name}</p>
                      <p className="text-xs text-navy-500 dark:text-navy-400">{admin.email}</p>
                    </div>
                    {admin.admin_role === 'super_admin' ? (
                      <span className="badge badge-gold text-[10px]">{t('superAdmin')}</span>
                    ) : (
                      <span className="badge badge-navy text-[10px]">Admin</span>
                    )}
                  </div>

                  {admin.admin_role !== 'super_admin' && (
                    <>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {admin.permissions.length === 0 ? (
                          <span className="text-xs text-navy-400">{lang === 'en' ? 'No permissions assigned' : 'Aucune permission'}</span>
                        ) : (
                          admin.permissions.map((p) => {
                            const labelKey = PERMISSION_LABELS[p as AdminPermissionKey];
                            return (
                              <span key={p} className="rounded-md bg-navy-200/60 px-2 py-0.5 text-[10px] font-medium text-navy-700 dark:bg-navy-700 dark:text-navy-200">
                                {t(labelKey)}
                              </span>
                            );
                          })
                        )}
                      </div>
                      <div className="mt-3 flex gap-2">
                        {isSuperAdmin && (
                          <>
                            <button
                              onClick={() => openPermissionEditor(admin)}
                              className="flex items-center gap-1 rounded-lg bg-navy-100 px-3 py-1.5 text-xs font-semibold text-navy-700 transition-colors hover:bg-navy-200 dark:bg-navy-700 dark:text-navy-200 dark:hover:bg-navy-600"
                            >
                              <UserCog size={14} /> {lang === 'en' ? 'Edit' : 'Modifier'}
                            </button>
                            <button
                              onClick={() => setConfirmRevoke(admin)}
                              className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400"
                            >
                              <ShieldX size={14} /> {t('revoke')}
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Promote new admin (super_admin only) */}
        {isSuperAdmin && (
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <ShieldCheck size={18} className="text-emerald-500" />
              {t('promoteAdmin')}
            </h2>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={t('searchUsers')}
                className="input-field flex-1 py-2.5 text-sm"
              />
              <button onClick={handleSearch} disabled={searching} className="btn-primary px-4">
                {searching ? <Spinner size={18} /> : <Search size={18} />}
              </button>
            </div>

            {showUserList && searchResults.length > 0 && (
              <div className="mt-3 space-y-2">
                {searchResults.map((user) => (
                  <div key={user.id} className="flex items-center gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                    <Avatar src={user.avatar_url} name={user.full_name} size={36} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-navy-900 dark:text-white">{user.full_name}</p>
                      <p className="text-xs text-navy-500 dark:text-navy-400">{user.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {user.status === 'suspended' ? (
                        <button
                          onClick={() => setConfirmReactivate(user)}
                          disabled={userActionLoading === user.id}
                          className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400"
                        >
                          <RotateCcw size={14} /> {t('reactivateUser')}
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmSuspend(user)}
                          disabled={userActionLoading === user.id || user.admin_role === 'super_admin'}
                          className="flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 disabled:opacity-40"
                        >
                          <Ban size={14} /> {t('suspendUser')}
                        </button>
                      )}
                      {user.admin_role === null && (
                        <button
                          onClick={() => setConfirmPromote(user)}
                          disabled={userActionLoading === user.id}
                          className="flex items-center gap-1 rounded-lg bg-navy-100 px-2.5 py-1.5 text-xs font-semibold text-navy-700 dark:bg-navy-700 dark:text-navy-200"
                        >
                          <ShieldCheck size={14} /> {t('promote')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showUserList && searchResults.length === 0 && (
              <p className="mt-3 text-sm text-navy-400">{lang === 'en' ? 'No users found' : 'Aucun utilisateur trouvé'}</p>
            )}
          </div>
        )}

        {/* Audit log */}
        <div className="card p-5">
          <button
            onClick={() => {
              if (!showAuditLog) loadAuditLogs();
              setShowAuditLog(!showAuditLog);
            }}
            className="flex w-full items-center justify-between"
          >
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <History size={18} className="text-navy-500" />
              {t('auditLog')}
            </h2>
            {showAuditLog ? <ChevronUp size={18} className="text-navy-400" /> : <ChevronDown size={18} className="text-navy-400" />}
          </button>

          {showAuditLog && (
            <div className="mt-3">
              {auditLoading ? (
                <div className="flex justify-center py-4"><Spinner size={24} /></div>
              ) : auditLogs.length === 0 ? (
                <p className="text-sm text-navy-400">{t('noAuditLogs')}</p>
              ) : (
                <div className="space-y-2">
                  {auditLogs.map((log) => {
                    const adminLog = log as unknown as AuditLog & { admin?: { full_name: string; avatar_url: string | null } };
                    return (
                      <div key={log.id} className="rounded-lg bg-navy-50 p-3 dark:bg-navy-800/50">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-navy-700 dark:text-navy-200">
                            {adminLog.admin?.full_name ?? '—'}
                          </span>
                          <span className="text-[10px] text-navy-400">
                            {new Date(log.created_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
                              day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">
                          <span className="font-medium text-navy-700 dark:text-navy-200">{log.action}</span>
                          {log.target_type && ` → ${log.target_type}`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Permission editor modal */}
      {selectedAdmin && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setSelectedAdmin(null)}>
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-navy-900 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">{t('permissions')}</h2>
              <button onClick={() => setSelectedAdmin(null)} className="btn-ghost p-1.5"><X size={20} /></button>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
              <Avatar src={selectedAdmin.avatar_url} name={selectedAdmin.full_name} size={40} />
              <div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white">{selectedAdmin.full_name}</p>
                <p className="text-xs text-navy-500 dark:text-navy-400">{selectedAdmin.email}</p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 max-h-[40vh] overflow-y-auto">
              {ADMIN_PERMISSIONS.map((perm) => {
                const labelKey = PERMISSION_LABELS[perm];
                const checked = selectedPermissions.has(perm);
                return (
                  <button
                    key={perm}
                    onClick={() => togglePermission(perm)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm transition-colors ${
                      checked
                        ? 'bg-emerald-50 dark:bg-emerald-900/20'
                        : 'bg-navy-50 hover:bg-navy-100 dark:bg-navy-800/50 dark:hover:bg-navy-800'
                    }`}
                  >
                    <span className="font-medium text-navy-700 dark:text-navy-200">{t(labelKey)}</span>
                    <div className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors ${
                      checked ? 'border-emerald-500 bg-emerald-500' : 'border-navy-300 dark:border-navy-600'
                    }`}>
                      {checked && <Check size={14} className="text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <button onClick={savePermissions} disabled={actionLoading} className="btn-primary mt-4 w-full">
              {actionLoading ? <Spinner size={20} /> : t('save')}
            </button>
          </div>
        </div>
      )}

      {/* Revoke confirm */}
      <ConfirmDialog
        open={confirmRevoke !== null}
        title={t('revokeAdmin')}
        message={lang === 'en' ? 'Are you sure you want to revoke admin access for this user?' : 'Êtes-vous sûr de vouloir révoquer l\u2019accès admin ?'}
        confirmLabel={t('revoke')}
        cancelLabel={t('cancel')}
        danger
        onConfirm={handleRevoke}
        onCancel={() => setConfirmRevoke(null)}
      />

      {/* Promote confirm */}
      <ConfirmDialog
        open={confirmPromote !== null}
        title={t('promoteAdmin')}
        message={lang === 'en' ? 'Promote this user to administrator with no permissions? You can assign permissions after.' : 'Promouvoir cet utilisateur sans permissions ? Vous pourrez en assigner après.'}
        confirmLabel={t('promote')}
        cancelLabel={t('cancel')}
        onConfirm={handlePromote}
        onCancel={() => setConfirmPromote(null)}
      />

      {/* Suspend confirm */}
      <ConfirmDialog
        open={confirmSuspend !== null}
        title={t('suspendUser')}
        message={lang === 'en' ? 'Are you sure you want to suspend this user? They will not be able to access the platform.' : 'Êtes-vous sûr de vouloir suspendre cet utilisateur ?'}
        confirmLabel={t('suspendUser')}
        cancelLabel={t('cancel')}
        danger
        onConfirm={handleSuspend}
        onCancel={() => setConfirmSuspend(null)}
      />

      {/* Reactivate confirm */}
      <ConfirmDialog
        open={confirmReactivate !== null}
        title={t('reactivateUser')}
        message={lang === 'en' ? 'Reactivate this user account?' : 'Réactiver ce compte ?'}
        confirmLabel={t('reactivateUser')}
        cancelLabel={t('cancel')}
        onConfirm={handleReactivate}
        onCancel={() => setConfirmReactivate(null)}
      />
    </div>
  );
}
