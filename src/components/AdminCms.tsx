import React, { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Plus,
  Edit3,
  Trash2,
  Database,
  Download,
  Lock,
  LogOut,
  Search,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  History,
  Users,
} from 'lucide-react';
import type { CategoryMeta } from '../data/charterServices';
import { ServiceEditorModal, type EditableService } from './ServiceEditorModal';
import { auth, signInWithGoogle, logOut, authFetch } from '../lib/firebase';

interface AdminCmsProps {
  lang: 'en' | 'ne';
  onBackToPortal: () => void;
  onDataMutated: () => void;
}

interface AdminProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  isAdmin: boolean;
}

interface AuditLogRow {
  id: number;
  actor: string;
  action: string;
  targetSn: number | null;
  details: string;
  createdAt: string;
}

interface CmsUserRow {
  id: number;
  email: string;
  displayName: string | null;
  role: string;
  createdAt: string;
}

interface DashboardPayload {
  stats: {
    categories: number;
    services: number;
    published: number;
    documents: number;
    feeOptions: number;
  };
  categories: CategoryMeta[];
  services: EditableService[];
  auditLogs: AuditLogRow[];
  users: CmsUserRow[];
}

export const AdminCms: React.FC<AdminCmsProps> = ({
  lang,
  onBackToPortal,
  onDataMutated,
}) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'services' | 'seeders' | 'team' | 'audit'>('services');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingService, setEditingService] = useState<EditableService | null>(null);
  const [confirmDeleteSn, setConfirmDeleteSn] = useState<number | null>(null);
  const [confirmSeedReset, setConfirmSeedReset] = useState(false);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [runningSeed, setRunningSeed] = useState(false);

  const loadProfileAndDashboard = useCallback(async () => {
    setCheckingRole(true);
    setAuthError(null);
    try {
      const meRes = await authFetch('/api/admin/me');
      const meData = await meRes.json();
      if (!meRes.ok) {
        throw new Error(meData?.error || 'Unable to verify account.');
      }
      setProfile(meData as AdminProfile);

      if (meData.isAdmin) {
        setLoadingDash(true);
        setDashError(null);
        const dashRes = await authFetch('/api/admin/dashboard');
        const dashData = await dashRes.json();
        if (!dashRes.ok) {
          throw new Error(dashData?.error || 'Failed to load CMS data.');
        }
        setDashboard(dashData);
      } else {
        setDashboard(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load Ward Admin CMS.';
      setDashError(msg);
    } finally {
      setCheckingRole(false);
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthInitialized(true);
      if (user) {
        loadProfileAndDashboard();
      } else {
        setProfile(null);
        setDashboard(null);
      }
    });
    return () => unsubscribe();
  }, [loadProfileAndDashboard]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setDashError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google Sign-In popup. Please allow popups for this site and click "Continue with Google" again.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google Sign-In window was closed before completing login.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.');
      }
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setProfile(null);
    setDashboard(null);
    setActionBanner(null);
    setDashError(null);
  };

  const handleDeleteService = async (sn: number) => {
    try {
      const res = await authFetch(`/api/admin/services/${sn}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to delete service.');
      setConfirmDeleteSn(null);
      setActionBanner(`Deleted service S.N. ${sn}.`);
      await loadProfileAndDashboard();
      onDataMutated();
    } catch (err: unknown) {
      setDashError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleRunSeeder = async (forceReset: boolean) => {
    setRunningSeed(true);
    setDashError(null);
    try {
      const res = await authFetch('/api/admin/seed', {
        method: 'POST',
        body: JSON.stringify({ forceReset }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Seeder execution failed.');
      setConfirmSeedReset(false);
      setActionBanner(
        forceReset
          ? `Baseline re-seeded: ${data.seedResult?.servicesSeeded ?? 0} services restored.`
          : data.seedResult?.skipped
          ? 'Charter records are already populated and synced.'
          : `Seeded ${data.seedResult?.servicesSeeded ?? 0} official charter services.`
      );
      await loadProfileAndDashboard();
      onDataMutated();
    } catch (err: unknown) {
      setDashError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setRunningSeed(false);
    }
  };

  const handleToggleUserRole = async (userRow: CmsUserRow) => {
    const nextRole = userRow.role === 'admin' ? 'citizen' : 'admin';
    setDashError(null);
    try {
      const res = await authFetch(`/api/admin/users/${userRow.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to update role.');
      setActionBanner(`Updated ${userRow.email} to ${nextRole}.`);
      await loadProfileAndDashboard();
    } catch (err: unknown) {
      setDashError(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  const handleDownloadLaravelSeeder = async () => {
    try {
      const res = await authFetch('/api/admin/export/laravel');
      if (!res.ok) throw new Error('Failed to export Laravel seeder.');
      const text = await res.text();
      const blob = new Blob([text], { type: 'application/x-php;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'CitizenCharterSeeder.php';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setActionBanner('Exported live charter records to CitizenCharterSeeder.php');
    } catch (err: unknown) {
      setDashError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const filteredServices = (dashboard?.services || []).filter((svc) => {
    if (catFilter !== 'all' && svc.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      String(svc.sn),
      svc.titleNe,
      svc.titleEn,
      svc.officerEn,
      svc.officerNe,
      svc.feeEn,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const nextSN =
    dashboard && dashboard.services.length > 0
      ? Math.max(...dashboard.services.map((s) => s.sn)) + 1
      : 64;

  // Authentication & RBAC Gate
  if (!authInitialized || !firebaseUser || checkingRole || !profile?.isAdmin) {
    return (
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
        <button
          type="button"
          onClick={onBackToPortal}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-[#1C1917] mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'ne' ? 'सार्वजनिक पोर्टलमा फर्कनुहोस्' : 'Back to Citizen Portal'}</span>
        </button>

        <div className="max-w-md mx-auto bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9B1C1C]">
              <Lock className="w-4 h-4" />
              <span>Ward Charter CMS</span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#1C1917]">
              {!authInitialized || checkingRole
                ? 'Verifying Ward Access...'
                : !firebaseUser
                ? 'Sign In to Charter CMS'
                : profile && !profile.isAdmin
                ? 'Admin Access Required'
                : 'Unable to Verify Session'}
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              {!firebaseUser
                ? 'Sign in with an authorized Google account to manage Ward Citizen Charter services, document checklists, fee tiers, and Laravel MySQL exports.'
                : profile && !profile.isAdmin
                ? `Signed in as ${profile.email}, which is currently assigned the "${profile.role}" role. Ask an existing Ward Admin to grant admin access.`
                : checkingRole
                ? 'Checking your Google session and Ward Admin role...'
                : `Signed in as ${firebaseUser.email || 'Google user'}, but could not verify admin status yet.`}
            </p>
          </div>

          {(authError || dashError) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl border border-[#9B1C1C]/30 bg-[#9B1C1C]/5 text-xs text-[#9B1C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError || dashError}</span>
            </div>
          )}

          {authInitialized && !checkingRole && !firebaseUser && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-xl bg-[#9B1C1C] hover:bg-[#7F1D1D] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
          )}

          {authInitialized && !checkingRole && firebaseUser && (
            <div className="space-y-2.5">
              {!profile && (
                <button
                  type="button"
                  onClick={loadProfileAndDashboard}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#9B1C1C] hover:bg-[#7F1D1D] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Retry Verification
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-sm font-medium text-[#1C1917] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out & Switch Account</span>
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top CMS Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-[#1C1917] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Citizen Portal</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
            Citizen Charter Backend CMS
          </h1>
          <p className="text-xs text-stone-500 mt-0.5 font-mono">
            Signed in as {profile.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingService(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#9B1C1C] hover:bg-[#7F1D1D] text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {actionBanner && (
        <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-white border border-stone-300 text-sm text-[#1C1917]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{actionBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-xs text-stone-500 hover:text-[#1C1917] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {dashError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 p-3.5 rounded-xl border border-[#9B1C1C]/30 bg-[#9B1C1C]/5 text-sm text-[#9B1C1C]"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dashError}</span>
        </div>
      )}

      {/* Overview Metrics Strip */}
      {dashboard && (
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 divide-x divide-stone-200">
          <div className="p-4">
            <p className="font-mono text-xl font-semibold tabular-nums">
              {dashboard.stats.categories}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">Categories</p>
          </div>
          <div className="p-4">
            <p className="font-mono text-xl font-semibold tabular-nums">
              {dashboard.stats.services}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">Total Services</p>
          </div>
          <div className="p-4">
            <p className="font-mono text-xl font-semibold tabular-nums">
              {dashboard.stats.published}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">Published Live</p>
          </div>
          <div className="p-4">
            <p className="font-mono text-xl font-semibold tabular-nums">
              {dashboard.stats.documents}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">Document Rows</p>
          </div>
          <div className="p-4">
            <p className="font-mono text-xl font-semibold tabular-nums">
              {dashboard.stats.feeOptions}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">Fee Tier Rows</p>
          </div>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-xl border border-stone-200">
        <button
          type="button"
          onClick={() => setActiveTab('services')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'services'
              ? 'bg-white text-[#1C1917] shadow-sm'
              : 'text-stone-600 hover:text-[#1C1917]'
          }`}
        >
          Manage Services
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('seeders')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'seeders'
              ? 'bg-white text-[#1C1917] shadow-sm'
              : 'text-stone-600 hover:text-[#1C1917]'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Seeder & Laravel Export</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'team'
              ? 'bg-white text-[#1C1917] shadow-sm'
              : 'text-stone-600 hover:text-[#1C1917]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Ward Admins</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'audit'
              ? 'bg-white text-[#1C1917] shadow-sm'
              : 'text-stone-600 hover:text-[#1C1917]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Log</span>
        </button>
      </div>

      {/* Tab 1: Services CRUD Table */}
      {activeTab === 'services' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter services by S.N., Nepali/English title, fee, or officer..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#9B1C1C]"
            >
              <option value="all">All Categories</option>
              {(dashboard?.categories || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
            {loadingDash ? (
              <div className="p-8 text-center text-sm text-stone-500">Loading services...</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#FAF8F4] text-xs font-medium text-stone-500">
                    <th className="py-3 px-4 font-mono">S.N.</th>
                    <th className="py-3 px-4">Service Title</th>
                    <th className="py-3 px-4">Fee</th>
                    <th className="py-3 px-4">Timeline</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filteredServices.map((svc) => (
                    <tr key={svc.sn} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-mono tabular-nums text-stone-600">
                        {String(svc.sn).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4 min-w-[220px]">
                        <p className="font-medium text-[#1C1917]">{svc.titleEn}</p>
                        <p className="text-xs text-stone-500">{svc.titleNe}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-700 max-w-[200px] truncate tabular-nums">
                        {svc.feeEn}
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600 whitespace-nowrap">
                        {svc.timeEn}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {svc.isPublished !== false ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Published</span>
                          </span>
                        ) : (
                          <span className="text-stone-500">Draft</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteSn === svc.sn ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteService(svc.sn)}
                              className="px-2.5 py-1 text-xs font-medium bg-[#9B1C1C] text-white rounded-md cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSn(null)}
                              className="px-2.5 py-1 text-xs font-medium border border-stone-300 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingService(svc);
                                setEditorOpen(true);
                              }}
                              aria-label={`Edit S.N. ${svc.sn}`}
                              className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-[#1C1917] hover:bg-stone-100 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSn(svc.sn)}
                              aria-label={`Delete S.N. ${svc.sn}`}
                              className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:text-[#9B1C1C] hover:border-[#9B1C1C]/40 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredServices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-stone-500">
                        No services match your current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Baseline Seeder & Laravel MySQL Export */}
      {activeTab === 'seeders' && dashboard && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#1C1917]">
              Official Citizen Charter Seeder
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Restore the 62 official Kathmandu Metropolitan City Ward Citizen Charter services,
              338 document requirements, and 35 tiered fee rules from the baseline charter dataset.
            </p>

            <div className="space-y-3 pt-1">
              {!confirmSeedReset ? (
                <button
                  type="button"
                  disabled={runningSeed}
                  onClick={() => setConfirmSeedReset(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-stone-300 bg-[#FAF8F4] hover:bg-stone-100 text-[#1C1917] cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  <span>Reset & Re-Seed Baseline 62 Services</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-lg border border-[#9B1C1C]/30 bg-[#9B1C1C]/5 space-y-2.5">
                  <p className="text-xs text-[#9B1C1C] font-medium">
                    This will overwrite custom edits to services with the official baseline charter dataset.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={runningSeed}
                      onClick={() => handleRunSeeder(true)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#9B1C1C] text-white rounded-md cursor-pointer"
                    >
                      {runningSeed ? 'Seeding...' : 'Confirm Re-Seed'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSeedReset(false)}
                      className="px-3 py-1.5 text-xs font-medium bg-white border border-stone-300 rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#1C1917]">
              Laravel & MySQL Seeder Export
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Download the live charter catalog—including any edits made in this CMS—as a ready-to-run{' '}
              <span className="font-mono text-xs">CitizenCharterSeeder.php</span> file for your
              Laravel MySQL backend in <span className="font-mono text-xs">laravel-backend/</span>.
            </p>
            <button
              type="button"
              onClick={handleDownloadLaravelSeeder}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#9B1C1C] hover:bg-[#7F1D1D] text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Live Data to CitizenCharterSeeder.php</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Ward Admin Role Management */}
      {activeTab === 'team' && dashboard && (
        <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF8F4] text-stone-500 font-medium">
                <th className="py-3 px-4">Account Email</th>
                <th className="py-3 px-4">Display Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {dashboard.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium text-[#1C1917]">{u.email}</td>
                  <td className="py-3 px-4 text-stone-600">{u.displayName || '—'}</td>
                  <td className="py-3 px-4 font-mono text-[#9B1C1C]">{u.role}</td>
                  <td className="py-3 px-4 text-right">
                    {u.id === profile.id ? (
                      <span className="text-stone-400 font-mono">Current session</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(u)}
                        className="px-3 py-1 rounded-md border border-stone-300 bg-[#FAF8F4] hover:bg-stone-100 font-medium text-[#1C1917] cursor-pointer"
                      >
                        {u.role === 'admin' ? 'Revoke Admin' : 'Grant Admin'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Audit Log */}
      {activeTab === 'audit' && dashboard && (
        <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF8F4] text-stone-500 font-medium">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">S.N.</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {dashboard.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-mono text-stone-500 tabular-nums whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-[#1C1917]">{log.actor}</td>
                  <td className="py-2.5 px-4 font-mono text-[#9B1C1C]">{log.action}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums">
                    {log.targetSn ?? '—'}
                  </td>
                  <td className="py-2.5 px-4 text-stone-700">{log.details}</td>
                </tr>
              ))}
              {dashboard.auditLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-stone-500">
                    No audit entries recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Service Create / Edit Modal */}
      <ServiceEditorModal
        isOpen={editorOpen}
        service={editingService}
        categories={dashboard?.categories || []}
        nextAvailableSN={nextSN}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          setActionBanner(
            editingService
              ? `Updated service S.N. ${editingService.sn}.`
              : 'New service added to the Citizen Charter.'
          );
          loadProfileAndDashboard();
          onDataMutated();
        }}
      />
    </section>
  );
};
