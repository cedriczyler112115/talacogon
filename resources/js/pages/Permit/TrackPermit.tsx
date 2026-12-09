import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Compass,
    MapPin,
    Search,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import type { PermitApplicationRow } from '@/pages/Permit/FilingPermit';
import type { PermitClientRecord } from '@/pages/Permit/RegisterClient';

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedApplications = {
    data: PermitApplicationRow[];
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
    applications: PaginatedApplications;
    statusColors?: Record<string, string | null>;
    filters: {
        search: string;
        per_page: number;
    };
};

const controlClass =
    'h-10 rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

const statusBadgeStyles: Record<string, string> = {
    'On-Process': 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    Pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    'For Review': 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    'For Inspection': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    Approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Released: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
    Rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
};

function formatFullName(client?: PermitClientRecord | null): string {
    if (!client) {
        return '—';
    }

    return `${client.last_name}, ${client.first_name}${client.middle_initial ? ` ${client.middle_initial}` : ''}`;
}

export default function TrackPermit({ applications, statusColors = {}, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const navigateWithFilters = (nextSearch: string, nextPerPage: number) => {
        router.get(
            '/permit/track',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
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
        navigateWithFilters(search, filters.per_page);
    };

    const handleClear = () => {
        setSearch('');
        navigateWithFilters('', filters.per_page);
    };

    return (
        <AppShell title="Track Permit Application" breadcrumbs={['Home', 'Permit', 'Track']}>
            <Head title="Track Permit Application" />

            <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                            <Compass className="h-5 w-5 text-brand-200" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                Permit Tracking
                            </p>
                            <h2 className="text-lg font-semibold text-white">Track Permit Application</h2>
                            <p className="text-xs text-slate-300">
                                Search by Application No. or Applicant Name to inspect processing progress and requirements.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Search Box */}
                <div className="border-b border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                    <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-[260px] flex-1 items-center gap-2">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by Application No. (e.g. BP2612-1) or Applicant Name..."
                                    className={`${controlClass} w-full pl-10 pr-3`}
                                    autoFocus
                                />
                            </div>

                            <button
                                type="submit"
                                className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-forest-700 px-4 text-xs font-semibold text-white transition hover:bg-forest-600 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                            >
                                <Search className="h-3.5 w-3.5" />
                                Search
                            </button>

                            {filters.search && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="inline-flex h-10 items-center gap-1 rounded-2xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    Clear
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <span>Show</span>
                            <select
                                value={filters.per_page}
                                onChange={(e) => navigateWithFilters(search, Number(e.target.value))}
                                className={`${controlClass} h-9 px-2.5 text-xs`}
                                aria-label="Rows per page"
                            >
                                {[10, 15, 25, 50].map((size) => (
                                    <option key={size} value={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                            <span>entries</span>
                        </div>
                    </form>
                </div>

                {/* Results */}
                <div className="overflow-x-auto">
                    {!filters.search ? (
                        <div className="px-6 py-14 text-center">
                            <Compass className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
                            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Enter an Application No. or Applicant Name to track
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                All matching permit applications will appear here with a Track button.
                            </p>
                        </div>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                                    <th className="px-4 py-3">Application No.</th>
                                    <th className="px-3 py-3">Applicant</th>
                                    <th className="px-3 py-3">Project &amp; Permit Type</th>
                                    <th className="px-3 py-3">Construction Location</th>
                                    <th className="px-3 py-3">Status &amp; Step</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {applications.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                                            No permit applications matched &ldquo;{filters.search}&rdquo;.
                                        </td>
                                    </tr>
                                ) : (
                                    applications.data.map((application) => {
                                        const badgeClass =
                                            statusBadgeStyles[application.status] ??
                                            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

                                        const location = [
                                            application.construction_street,
                                            `Brgy. ${application.construction_barangay}`,
                                            application.construction_city_municipality,
                                        ]
                                            .filter(Boolean)
                                            .join(', ');

                                        return (
                                            <tr key={application.id} className="transition hover:bg-forest-50/40 dark:hover:bg-slate-800/40">
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex rounded-xl border border-forest-200 bg-forest-50 px-2.5 py-1 font-mono text-xs font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                        {application.application_number}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3 font-semibold text-slate-900 dark:text-slate-100">
                                                    {formatFullName(application.client)}
                                                </td>
                                                <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    <div className="font-medium text-slate-900 dark:text-slate-100">
                                                        {application.project_title || 'Permit Application'}
                                                    </div>
                                                    {(application.permit_type || application.scope_of_work) && (
                                                        <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                                            {[application.permit_type, application.scope_of_work, application.occupancy_type]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="max-w-xs px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    <div>{location}</div>
                                                    {application.construction_latitude !== null &&
                                                        application.construction_latitude !== undefined &&
                                                        application.construction_longitude !== null &&
                                                        application.construction_longitude !== undefined && (
                                                            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                                <MapPin className="h-2.5 w-2.5" />
                                                                {Number(application.construction_latitude).toFixed(5)},{' '}
                                                                {Number(application.construction_longitude).toFixed(5)}
                                                            </div>
                                                        )}
                                                </td>
                                                <td className="px-3 py-3">
                                                    <div className="flex flex-col items-start gap-1">
                                                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
                                                            {statusColors[application.status] && (
                                                                <span
                                                                    className="h-2 w-2 rounded-full"
                                                                    style={{ backgroundColor: statusColors[application.status] ?? undefined }}
                                                                />
                                                            )}
                                                            {application.status}
                                                        </span>
                                                        {application.current_step_name && (
                                                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                                {application.current_step_completed
                                                                    ? `Completed: ${application.current_step_name}`
                                                                    : `Step ${application.current_step_number}: ${application.current_step_name}`}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Link
                                                        href={`/permit/track/${application.id}`}
                                                        className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-forest-700 px-3 text-xs font-semibold text-white transition hover:bg-forest-600 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                                                    >
                                                        <Compass className="h-3.5 w-3.5" />
                                                        Track
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Pagination */}
                {filters.search && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                            Showing <span className="font-semibold text-slate-900 dark:text-slate-100">{applications.from ?? 0}</span> to{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{applications.to ?? 0}</span> of{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{applications.total}</span> results
                        </p>

                        {applications.last_page > 1 && (
                            <div className="flex items-center gap-1">
                                <PaginationLinkButton href={applications.first_page_url} disabled={applications.current_page === 1} label="First">
                                    <ChevronsLeft className="h-3.5 w-3.5" />
                                </PaginationLinkButton>
                                <PaginationLinkButton href={applications.prev_page_url} disabled={!applications.prev_page_url} label="Previous">
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                </PaginationLinkButton>
                                <span className="px-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                                    Page {applications.current_page} of {applications.last_page}
                                </span>
                                <PaginationLinkButton href={applications.next_page_url} disabled={!applications.next_page_url} label="Next">
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </PaginationLinkButton>
                                <PaginationLinkButton
                                    href={applications.last_page_url}
                                    disabled={applications.current_page === applications.last_page}
                                    label="Last"
                                >
                                    <ChevronsRight className="h-3.5 w-3.5" />
                                </PaginationLinkButton>
                            </div>
                        )}
                    </div>
                )}
            </section>
        </AppShell>
    );
}

function PaginationLinkButton({
    href,
    disabled,
    label,
    children,
}: {
    href: string | null;
    disabled: boolean;
    label: string;
    children: React.ReactNode;
}) {
    if (disabled || !href) {
        return (
            <span
                aria-disabled="true"
                aria-label={label}
                className="inline-flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-xl border border-slate-200 text-slate-300 dark:border-slate-800 dark:text-slate-600"
            >
                {children}
            </span>
        );
    }

    return (
        <Link
            href={href}
            preserveScroll
            preserveState
            aria-label={label}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
            {children}
        </Link>
    );
}

