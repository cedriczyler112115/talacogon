import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Clock3,
    Search,
    ShieldOff,
    Trash2,
    UserCheck,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { AppShell } from '@/components/app-shell';

type UserRow = {
    id: string;
    name: string;
    email: string;
    position?: string | null;
    department?: string | null;
    office?: string | null;
    contact_number?: string | null;
    employee_id?: string | null;
    employment_type?: string | null;
    location?: string | null;
    lib_user_level_id?: string | null;
    user_level_name?: string | null;
    is_approved: boolean;
    approved_at?: string | null;
    approved_by_name?: string | null;
    created_at?: string | null;
};

type UserLevelOption = {
    id: string;
    code?: string | null;
    name: string;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedUsers = {
    data: UserRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    first_page_url: string;
    last_page_url: string;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: PaginationLink[];
};

type Props = {
    users: PaginatedUsers;
    userLevels: UserLevelOption[];
    pendingCount: number;
    filters: {
        search: string;
        status: 'all' | 'pending' | 'approved';
        per_page: number;
    };
};

type SharedPageProps = {
    auth?: {
        user?: {
            id: string;
        } | null;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const controlBaseClass =
    'rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

export default function UserApprovalsIndex({ users, userLevels, pendingCount, filters }: Props) {
    const { props } = usePage<SharedPageProps>();
    const currentUserId = props.auth?.user?.id;
    const [search, setSearch] = useState(filters.search ?? '');
    const [selectedLevels, setSelectedLevels] = useState<Record<string, string>>({});
    const [approvingId, setApprovingId] = useState<string | null>(null);
    const [revokingUser, setRevokingUser] = useState<UserRow | null>(null);
    const [isRevoking, setIsRevoking] = useState(false);
    const [deletingUser, setDeletingUser] = useState<UserRow | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const navigateWithFilters = (nextSearch: string, nextStatus: string, nextPerPage: number) => {
        router.get(
            '/settings/users',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextStatus !== 'all' ? { status: nextStatus } : {}),
                per_page: nextPerPage,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSearchSubmit: FormEventHandler = (event) => {
        event.preventDefault();
        navigateWithFilters(search, filters.status, filters.per_page);
    };

    const handleApprove = (account: UserRow) => {
        const defaultStaffId = userLevels.find((l) => l.name.toLowerCase() === 'staff')?.id ?? userLevels[0]?.id ?? '';
        const chosenLevelId = selectedLevels[account.id] ?? account.lib_user_level_id ?? defaultStaffId;

        setApprovingId(account.id);
        router.put(
            `/settings/users/${account.id}/approve`,
            { lib_user_level_id: chosenLevelId || null },
            {
                preserveScroll: true,
                onFinish: () => setApprovingId(null),
            },
        );
    };

    const confirmRevoke = () => {
        if (!revokingUser) {
            return;
        }

        setIsRevoking(true);
        router.put(
            `/settings/users/${revokingUser.id}/revoke`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsRevoking(false);
                    setRevokingUser(null);
                },
            },
        );
    };

    const confirmDelete = () => {
        if (!deletingUser) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/settings/users/${deletingUser.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingUser(null);
            },
        });
    };

    const numericLinks = users.links.filter(
        (link) => !link.label.includes('Previous') && !link.label.includes('Next'),
    );

    return (
        <AppShell title="User Approvals" breadcrumbs={['Settings', 'User Approvals']}>
            <Head title="User Approvals" />

            <div className="space-y-4">
                {props.flash?.success && (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{props.flash.success}</span>
                    </div>
                )}

                {props.flash?.error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
                        {props.flash.error}
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                                <UserCheck className="h-5 w-5 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Administrator Controls
                                </p>
                                <h2 className="text-lg font-semibold text-white">User Registration Approvals</h2>
                                <p className="text-xs text-slate-300">
                                    Review newly registered accounts, assign their user level, and approve access to the system.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/30">
                                <Clock3 className="h-3.5 w-3.5" />
                                {pendingCount} Pending {pendingCount === 1 ? 'Account' : 'Accounts'}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                        <form onSubmit={handleSearchSubmit} className="flex min-w-0 items-center gap-2">
                            <div className="relative w-56 sm:w-72">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search name, email, position..."
                                    className={`${controlBaseClass} h-9 w-full pr-8 pl-9`}
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            navigateWithFilters('', filters.status, filters.per_page);
                                        }}
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                        aria-label="Clear search"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                            <button
                                type="submit"
                                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-forest-700 px-3.5 text-xs font-semibold text-brand-50 transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                            >
                                Search
                            </button>
                        </form>

                        <div className="flex shrink-0 items-center gap-2">
                            <select
                                value={filters.status}
                                onChange={(e) => navigateWithFilters(search, e.target.value, filters.per_page)}
                                className={`${controlBaseClass} h-9 w-auto shrink-0 whitespace-nowrap px-3 text-xs`}
                                aria-label="Filter by approval status"
                            >
                                <option value="all">All accounts</option>
                                <option value="pending">Pending approval</option>
                                <option value="approved">Approved</option>
                            </select>

                            <select
                                value={filters.per_page}
                                onChange={(e) => navigateWithFilters(search, filters.status, Number(e.target.value))}
                                className={`${controlBaseClass} h-9 w-auto shrink-0 whitespace-nowrap px-2.5 text-xs`}
                                aria-label="Rows per page"
                            >
                                {[10, 15, 25, 50].map((size) => (
                                    <option key={size} value={size}>
                                        {size} / page
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-[960px] w-full border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3">User</th>
                                    <th className="px-3 py-3">Position / Office</th>
                                    <th className="px-3 py-3">Contact / ID</th>
                                    <th className="px-3 py-3">User Level</th>
                                    <th className="px-3 py-3">Status</th>
                                    <th className="px-3 py-3 text-center">Approve / Update</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {users.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                            No user accounts match the current filter.
                                        </td>
                                    </tr>
                                ) : (
                                    users.data.map((account) => {
                                        const defaultStaffId =
                                            userLevels.find((l) => l.name.toLowerCase() === 'staff')?.id ?? userLevels[0]?.id ?? '';
                                        const selectedLevelId =
                                            selectedLevels[account.id] ?? account.lib_user_level_id ?? defaultStaffId;

                                        return (
                                            <tr key={account.id} className="transition hover:bg-forest-50/40 dark:hover:bg-slate-800/40">
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-slate-900 dark:text-slate-100">{account.name}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">{account.email}</p>
                                                </td>
                                                <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                                        {account.position || '—'}
                                                    </p>
                                                    <p className="text-slate-500 dark:text-slate-400">
                                                        {[account.department, account.office].filter(Boolean).join(' • ') || '—'}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    <p>{account.contact_number || '—'}</p>
                                                    <p className="text-slate-500 dark:text-slate-400">
                                                        {[account.employee_id, account.employment_type].filter(Boolean).join(' • ') || '—'}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <select
                                                        value={selectedLevelId}
                                                        onChange={(e) =>
                                                            setSelectedLevels((prev) => ({
                                                                ...prev,
                                                                [account.id]: e.target.value,
                                                            }))
                                                        }
                                                        className={`${controlBaseClass} h-8 w-auto px-2.5 text-xs`}
                                                        aria-label={`User level for ${account.name}`}
                                                    >
                                                        {userLevels.map((level) => (
                                                            <option key={level.id} value={level.id}>
                                                                {level.code ? `[${level.code}] ` : ''}
                                                                {level.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="px-3 py-3">
                                                    {account.is_approved ? (
                                                        <div>
                                                            <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                                Approved
                                                            </span>
                                                            {account.approved_by_name && (
                                                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                                    by {account.approved_by_name}
                                                                </p>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                            Pending Approval
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-3 text-center whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        disabled={approvingId === account.id}
                                                        onClick={() => handleApprove(account)}
                                                        className="inline-flex h-8 items-center gap-1 rounded-xl bg-forest-700 px-3 text-xs font-semibold text-white transition hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                                                    >
                                                        <UserCheck className="h-3.5 w-3.5" />
                                                        {approvingId === account.id
                                                            ? 'Saving...'
                                                            : account.is_approved
                                                              ? 'Update Level'
                                                              : 'Approve'}
                                                    </button>
                                                </td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                                    {account.id !== currentUserId ? (
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            {account.is_approved && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setRevokingUser(account)}
                                                                    title={`Remove system access for ${account.name}`}
                                                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70"
                                                                >
                                                                    <ShieldOff className="h-3.5 w-3.5" />
                                                                    Remove Access
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => setDeletingUser(account)}
                                                                title={`Delete account ${account.name}`}
                                                                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {users.total > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                            <p>
                                Showing <span className="font-semibold text-slate-900 dark:text-slate-100">{users.from ?? 0}</span> to{' '}
                                <span className="font-semibold text-slate-900 dark:text-slate-100">{users.to ?? 0}</span> of{' '}
                                <span className="font-semibold text-slate-900 dark:text-slate-100">{users.total}</span> users
                            </p>

                            <nav className="flex items-center gap-1" aria-label="User approvals pagination">
                                <Link
                                    href={users.first_page_url}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        users.current_page <= 1 ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronsLeft className="h-3.5 w-3.5" />
                                </Link>
                                <Link
                                    href={users.prev_page_url ?? '#'}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        !users.prev_page_url ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                </Link>
                                {numericLinks.map((link, index) => (
                                    <Link
                                        key={`${link.label}-${index}`}
                                        href={link.url ?? '#'}
                                        preserveState
                                        preserveScroll
                                        className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-xl border px-2 text-xs font-semibold ${
                                            link.active
                                                ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                                        } ${!link.url ? 'pointer-events-none opacity-40' : ''}`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                                <Link
                                    href={users.next_page_url ?? '#'}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        !users.next_page_url ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </Link>
                                <Link
                                    href={users.last_page_url}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        users.current_page >= users.last_page ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronsRight className="h-3.5 w-3.5" />
                                </Link>
                            </nav>
                        </div>
                    )}
                </section>
            </div>

            {revokingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Remove System Access</h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to remove system access for{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{revokingUser.name}</span>?
                            They will be signed out and will not be able to log in until an administrator approves their account again.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setRevokingUser(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isRevoking}
                                onClick={confirmRevoke}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
                            >
                                <ShieldOff className="h-3.5 w-3.5" />
                                {isRevoking ? 'Removing Access...' : 'Remove Access'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {deletingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Remove User Account</h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to remove{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{deletingUser.name}</span>?
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeletingUser(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={confirmDelete}
                                className="inline-flex h-9 items-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                                {isDeleting ? 'Removing...' : 'Remove'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppShell>
    );
}

