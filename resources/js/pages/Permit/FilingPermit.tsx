import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Building2,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Eye,
    FilePlus2,
    FileText,
    Hash,
    Layers,
    ListChecks,
    MapPin,
    Pencil,
    Search,
    Trash2,
    UserCheck,
    X,
} from 'lucide-react';
import { FormEventHandler, ReactNode, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { ConstructionGeotagMap } from '@/components/construction-geotag-map';
import {
    detectFileKind,
    FilePreviewModal,
    FileThumbnailCard,
    type FilePreviewPayload,
} from '@/components/file-preview-thumbnail';
import { formatBirthdate, formatClientAge, type PermitClientRecord } from '@/pages/Permit/RegisterClient';

type ClientSearchRow = PermitClientRecord & {
    applications_count: number;
};

export type PermitApplicationRow = {
    id: number;
    permit_client_id: number;
    application_number: string;
    project_title?: string | null;
    permit_type?: string | null;
    scope_of_work?: string | null;
    occupancy_type?: string | null;
    wizard_data?: Record<string, unknown> | null;
    lot_no?: string | null;
    blk_no?: string | null;
    tct_no?: string | null;
    tax_dec_no?: string | null;
    construction_street?: string | null;
    construction_barangay: string;
    construction_city_municipality: string;
    construction_province: string;
    construction_latitude?: number | null;
    construction_longitude?: number | null;
    status: string;
    current_step_index?: number;
    current_step_number?: number;
    current_step_name?: string;
    current_step_completed?: boolean;
    created_at: string;
    client?: PermitClientRecord | null;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Paginated<T> = {
    data: T[];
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
    clients: Paginated<ClientSearchRow>;
    applications: Paginated<PermitApplicationRow>;
    statusColors?: Record<string, string | null>;
    filters: {
        search: string;
        per_page: number;
        app_search: string;
        app_per_page: number;
    };
};

type SharedPageProps = {
    auth?: {
        user?: {
            is_admin?: boolean;
        } | null;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
        submitted_application_number?: string | null;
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

function formatFullName(client: PermitClientRecord): string {
    return `${client.last_name}, ${client.first_name}${client.middle_initial ? ` ${client.middle_initial}` : ''}`;
}

export default function FilingPermit({ clients, applications, statusColors = {}, filters }: Props) {
    const { props } = usePage<SharedPageProps>();
    const isAdmin = Boolean(props.auth?.user?.is_admin);
    const [clientModalOpen, setClientModalOpen] = useState(Boolean(filters.search));
    const [search, setSearch] = useState(filters.search ?? '');
    const [appSearch, setAppSearch] = useState(filters.app_search ?? '');
    const [viewingApplication, setViewingApplication] = useState<PermitApplicationRow | null>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [deletingApplication, setDeletingApplication] = useState<PermitApplicationRow | null>(null);
    const [previewFile, setPreviewFile] = useState<FilePreviewPayload | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const openViewModal = async (application: PermitApplicationRow) => {
        setViewingApplication(application);

        if (application.wizard_data !== undefined) {
            setLoadingDetails(false);

            return;
        }

        setLoadingDetails(true);
        try {
            const response = await fetch(`/permit/filing/applications/${application.id}`, {
                headers: { Accept: 'application/json' },
            });

            if (response.ok) {
                const payload = (await response.json()) as {
                    id?: number;
                    wizard_data?: Record<string, unknown> | null;
                };

                setViewingApplication((current) =>
                    current && current.id === application.id
                        ? { ...current, wizard_data: payload.wizard_data ?? {} }
                        : current,
                );
            }
        } finally {
            setLoadingDetails(false);
        }
    };

    const openClientSearchModal = () => {
        setClientModalOpen(true);
    };

    const closeClientSearchModal = () => {
        setClientModalOpen(false);
        if (filters.search) {
            setSearch('');
            navigateWithClientFilters('', filters.per_page);
        }
    };

    const navigateWithClientFilters = (nextSearch: string, nextPerPage: number) => {
        router.get(
            '/permit/filing',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                per_page: nextPerPage,
                ...(appSearch.trim() ? { app_search: appSearch.trim() } : {}),
                app_per_page: filters.app_per_page,
                ...(applications.current_page > 1 ? { app_page: applications.current_page } : {}),
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const navigateWithApplicationFilters = (nextAppSearch: string, nextAppPerPage: number) => {
        router.get(
            '/permit/filing',
            {
                ...(search.trim() ? { search: search.trim() } : {}),
                per_page: filters.per_page,
                ...(clients.current_page > 1 ? { page: clients.current_page } : {}),
                ...(nextAppSearch.trim() ? { app_search: nextAppSearch.trim() } : {}),
                app_per_page: nextAppPerPage,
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
        navigateWithClientFilters(search, filters.per_page);
    };

    const handleClearSearch = () => {
        setSearch('');
        navigateWithClientFilters('', filters.per_page);
    };

    const handlePerPageChange = (nextPerPage: number) => {
        navigateWithClientFilters(search, nextPerPage);
    };

    const handleAppSearchSubmit: FormEventHandler = (event) => {
        event.preventDefault();
        navigateWithApplicationFilters(appSearch, filters.app_per_page);
    };

    const handleClearAppSearch = () => {
        setAppSearch('');
        navigateWithApplicationFilters('', filters.app_per_page);
    };

    const handleAppPerPageChange = (nextPerPage: number) => {
        navigateWithApplicationFilters(appSearch, nextPerPage);
    };

    const handleDeleteApplicationConfirm = () => {
        if (!deletingApplication) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/permit/filing/applications/${deletingApplication.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingApplication(null);
            },
        });
    };

    const clientNumericLinks = clients.links.filter(
        (link) => !link.label.includes('Previous') && !link.label.includes('Next'),
    );
    const applicationNumericLinks = applications.links.filter(
        (link) => !link.label.includes('Previous') && !link.label.includes('Next'),
    );

    return (
        <AppShell title="Filing Permit" breadcrumbs={['Home', 'Permit', 'Filing Permit']}>
            <Head title="Filing Permit - Permit" />

            <div className="space-y-4">
                {props.flash?.success && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 shadow-xs dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                        <div className="flex items-center gap-2.5">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <div>
                                <p className="text-sm font-semibold">{props.flash.success}</p>
                                {props.flash.submitted_application_number && (
                                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                                        Please take note of the assigned Application Number below.
                                    </p>
                                )}
                            </div>
                        </div>

                        {props.flash.submitted_application_number && (
                            <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 shadow-2xs dark:border-emerald-700 dark:bg-slate-900">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                    Application No.
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono text-sm font-bold tracking-wider text-emerald-900 dark:text-emerald-200">
                                    <Hash className="h-3.5 w-3.5" />
                                    {props.flash.submitted_application_number}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Permit Applications List with CRUD and Pagination */}
                <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                                <Layers className="h-5 w-5 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Building Permit Filing
                                </p>
                                <h2 className="text-lg font-semibold text-white">Permit Applications</h2>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={openClientSearchModal}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-brand-400 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-brand-300"
                        >
                            <FilePlus2 className="h-4 w-4" />
                            Apply Permit
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                        <form onSubmit={handleAppSearchSubmit} className="flex flex-wrap items-center gap-2">
                            <div className="relative w-80 max-w-full">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={appSearch}
                                    onChange={(e) => setAppSearch(e.target.value)}
                                    placeholder="Search app no., applicant, lot, TCT..."
                                    className={`${controlClass} w-full pl-9 pr-8`}
                                />
                                {appSearch && (
                                    <button
                                        type="button"
                                        onClick={handleClearAppSearch}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                        aria-label="Clear applications search"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                            <button
                                type="submit"
                                className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-forest-700 px-4 text-xs font-semibold text-brand-50 transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                            >
                                <Search className="h-3.5 w-3.5" />
                                Search
                            </button>
                        </form>

                        <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                                <span>Rows per page</span>
                                <select
                                    value={filters.app_per_page}
                                    onChange={(e) => handleAppPerPageChange(Number(e.target.value))}
                                    className={`${controlClass} h-9 px-2.5 text-xs`}
                                >
                                    {[10, 15, 25, 50].map((size) => (
                                        <option key={size} value={size}>
                                            {size}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                                {applications.total} {applications.total === 1 ? 'application' : 'applications'}
                            </span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-[960px] w-full border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3">Application No.</th>
                                    <th className="px-3 py-3">Owner / Applicant</th>
                                    <th className="px-3 py-3">Project / Scope</th>
                                    <th className="px-3 py-3">Location of Construction</th>
                                    <th className="px-3 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {applications.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                            {filters.app_search ? (
                                                <>No permit applications match &ldquo;{filters.app_search}&rdquo;.</>
                                            ) : (
                                                <>
                                                    No permit applications filed yet. Click{' '}
                                                    <span className="font-semibold text-forest-700 dark:text-cyan-300">Apply Permit</span>{' '}
                                                    above to search a client and file a permit application.
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    applications.data.map((application) => {
                                        const constructionSite = [
                                            application.lot_no ? `Lot ${application.lot_no}` : null,
                                            application.blk_no ? `Blk ${application.blk_no}` : null,
                                            application.construction_street,
                                            `Brgy. ${application.construction_barangay}`,
                                            application.construction_city_municipality,
                                            application.construction_province,
                                        ]
                                            .filter(Boolean)
                                            .join(', ');

                                        const badgeClass =
                                            statusBadgeStyles[application.status] ??
                                            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

                                        return (
                                            <tr key={application.id} className="transition hover:bg-forest-50/50 dark:hover:bg-slate-800/40">
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex rounded-xl border border-forest-200 bg-forest-50 px-2.5 py-1 font-mono text-xs font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                        {application.application_number}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3 font-semibold text-slate-900 dark:text-slate-100">
                                                    {application.client ? formatFullName(application.client) : '—'}
                                                </td>
                                                <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    <div className="font-medium text-slate-900 dark:text-slate-100">
                                                        {application.project_title || 'Building Permit Application'}
                                                    </div>
                                                    {(application.permit_type || application.scope_of_work || application.occupancy_type) && (
                                                        <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                                            {[application.permit_type, application.scope_of_work, application.occupancy_type]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="max-w-xs px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    <div>{constructionSite}</div>
                                                    {(application.tct_no || application.tax_dec_no) && (
                                                        <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                                            {[
                                                                application.tct_no ? `TCT: ${application.tct_no}` : null,
                                                                application.tax_dec_no ? `Tax Dec: ${application.tax_dec_no}` : null,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' · ')}
                                                        </div>
                                                    )}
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
                                                            <span
                                                                className={`inline-flex rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                                                                    application.current_step_completed
                                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                                        : 'bg-forest-50 text-forest-800 dark:bg-cyan-950/50 dark:text-cyan-300'
                                                                }`}
                                                            >
                                                                {application.current_step_completed
                                                                    ? `Completed: ${application.current_step_name}`
                                                                    : `Step ${application.current_step_number}: ${application.current_step_name}`}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {(() => {
                                                        const isCompleted = application.status.trim().toLowerCase().startsWith('completed');
                                                        const canModifyRow = isAdmin || !isCompleted;

                                                        return (
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <Link
                                                                    href={`/permit/filing/applications/${application.id}/edit?mode=view`}
                                                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                                                    title="View application"
                                                                >
                                                                    <Eye className="h-3.5 w-3.5" />
                                                                    View
                                                                </Link>
                                                                {canModifyRow && (
                                                                    <>
                                                                        <Link
                                                                            href={`/permit/filing/applications/${application.id}/edit`}
                                                                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-forest-200 bg-forest-50 px-2.5 text-xs font-medium text-forest-800 transition hover:bg-forest-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                                                                            title="Edit application"
                                                                        >
                                                                            <Pencil className="h-3.5 w-3.5" />
                                                                            Edit
                                                                        </Link>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setDeletingApplication(application)}
                                                                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                                                                            title="Delete application"
                                                                        >
                                                                            <Trash2 className="h-3.5 w-3.5" />
                                                                            Delete
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        );
                                                    })()}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <PaginationBar
                        paginator={applications}
                        numericLinks={applicationNumericLinks}
                        unitLabel="applications"
                        ariaLabel="Permit applications pagination"
                    />
                </section>
            </div>

            {/* Find / Search Registered Client Popup Modal */}
            {clientModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                                    <Search className="h-4.5 w-4.5 text-brand-200" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                        Building Permit Filing
                                    </p>
                                    <h3 className="text-base font-semibold text-white">Find / Search Registered Client</h3>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Link
                                    href="/permit/register/create"
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
                                >
                                    New Client Profile
                                </Link>
                                <button
                                    type="button"
                                    onClick={closeClientSearchModal}
                                    className="rounded-xl border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-white/20"
                                    aria-label="Close client search modal"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                            <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2">
                                <div className="relative w-80 max-w-full">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        autoFocus
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Find client by name, TIN, barangay, contact..."
                                        className={`${controlClass} w-full pl-9 pr-8`}
                                    />
                                    {search && (
                                        <button
                                            type="button"
                                            onClick={handleClearSearch}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                            aria-label="Clear search"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-forest-700 px-4 text-xs font-semibold text-brand-50 transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                >
                                    <Search className="h-3.5 w-3.5" />
                                    Find Client
                                </button>
                            </form>

                            <div className="flex items-center gap-3">
                                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                                    <span>Rows</span>
                                    <select
                                        value={filters.per_page}
                                        onChange={(e) => handlePerPageChange(Number(e.target.value))}
                                        className={`${controlClass} h-9 px-2.5 text-xs`}
                                    >
                                        {[10, 15, 25, 50].map((size) => (
                                            <option key={size} value={size}>
                                                {size}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                                    {clients.total} {clients.total === 1 ? 'client' : 'clients'}
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 overflow-auto">
                            <table className="min-w-[780px] w-full border-collapse text-left text-sm">
                                <thead className="sticky top-0 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/90 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Owner / Applicant</th>
                                        <th className="px-3 py-3">TIN</th>
                                        <th className="px-3 py-3">Address</th>
                                        <th className="px-3 py-3">Contact Number</th>
                                        <th className="px-3 py-3 text-center">Permits Filed</th>
                                        <th className="px-4 py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {clients.data.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                                {filters.search ? (
                                                    <>
                                                        No matching clients found for{' '}
                                                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                            &ldquo;{filters.search}&rdquo;
                                                        </span>
                                                        . Try another search or register a client first.
                                                    </>
                                                ) : (
                                                    <>
                                                        Enter a client name, TIN, barangay, or contact number above and click{' '}
                                                        <span className="font-semibold text-forest-700 dark:text-cyan-300">Find Client</span> to search.
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ) : (
                                        clients.data.map((client) => {
                                            const address = [
                                                client.house_no,
                                                client.street,
                                                client.subdivision,
                                                `Brgy. ${client.barangay}`,
                                                client.city_municipality,
                                                client.province,
                                                client.zip_code,
                                            ]
                                                .filter(Boolean)
                                                .join(', ');
                                            const initials = `${client.first_name.charAt(0)}${client.last_name.charAt(0)}`.toUpperCase();

                                            return (
                                                <tr key={client.id} className="transition hover:bg-forest-50/50 dark:hover:bg-slate-800/40">
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            {client.profile_photo_url ? (
                                                                <img
                                                                    src={client.profile_photo_url}
                                                                    alt={formatFullName(client)}
                                                                    className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                                                                />
                                                            ) : (
                                                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest-200 bg-forest-100 text-xs font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                                                                    {initials}
                                                                </span>
                                                            )}
                                                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                                                                {formatFullName(client)}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-400">
                                                        {client.tin || '—'}
                                                    </td>
                                                    <td className="max-w-xs px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                        {address}
                                                    </td>
                                                    <td className="px-3 py-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                                                        {client.contact_number}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                            {client.applications_count}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        <Link
                                                            href={`/permit/filing/apply/${client.id}`}
                                                            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-forest-700 px-3.5 text-xs font-semibold text-brand-50 shadow-xs transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                                        >
                                                            <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
                                                            <span>Apply Permit</span>
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <PaginationBar
                            paginator={clients}
                            numericLinks={clientNumericLinks}
                            unitLabel="clients"
                            ariaLabel="Client search pagination"
                        />
                    </div>
                </div>
            )}

            {/* View Permit Application Modal */}
            {viewingApplication && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="inline-flex rounded-xl border border-forest-200 bg-forest-50 px-2.5 py-0.5 font-mono text-xs font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                        {viewingApplication.application_number}
                                    </span>
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            statusBadgeStyles[viewingApplication.status] ?? 'bg-slate-100 text-slate-700'
                                        }`}
                                    >
                                        {viewingApplication.status}
                                    </span>
                                    {viewingApplication.current_step_name && (
                                        <span className="inline-flex rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-semibold text-forest-800 dark:bg-cyan-950/50 dark:text-cyan-300">
                                            Step {viewingApplication.current_step_number}: {viewingApplication.current_step_name}
                                        </span>
                                    )}
                                </div>
                                <h3 className="mt-1.5 text-lg font-semibold text-slate-950 dark:text-slate-100">
                                    {viewingApplication.project_title || 'Building Permit Application'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingApplication(null)}
                                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-4 p-5">
                            {viewingApplication.client && (
                                <DetailGroup title="1. Owner / Applicant" icon={<UserCheck className="h-4 w-4" />}>
                                    <DetailItem label="Owner / Applicant" value={formatFullName(viewingApplication.client)} />
                                    <DetailItem label="TIN" value={viewingApplication.client.tin} />
                                    <DetailItem label="Date of Birth" value={formatBirthdate(viewingApplication.client.birthdate)} />
                                    <DetailItem
                                        label="Age"
                                        value={formatClientAge(viewingApplication.client.birthdate, viewingApplication.client.age)}
                                    />
                                    <DetailItem label="Email Address" value={viewingApplication.client.email} />
                                    <DetailItem label="Contact Number" value={viewingApplication.client.contact_number} />
                                    <DetailItem
                                        label="Barangay"
                                        value={`${viewingApplication.client.barangay}, ${viewingApplication.client.city_municipality}`}
                                    />
                                </DetailGroup>
                            )}

                            <DetailGroup title="2. Application Details" icon={<FileText className="h-4 w-4" />}>
                                <DetailItem label="Project Title" value={viewingApplication.project_title} />
                                <DetailItem label="Permit Type" value={viewingApplication.permit_type} />
                                <DetailItem label="Scope of Work" value={viewingApplication.scope_of_work} />
                                <DetailItem label="Occupancy Type" value={viewingApplication.occupancy_type} />
                                <DetailItem label="Status" value={viewingApplication.status} />
                            </DetailGroup>

                            <DetailGroup title="3. Location of Construction" icon={<Building2 className="h-4 w-4" />}>
                                <DetailItem label="Lot No." value={viewingApplication.lot_no} />
                                <DetailItem label="Blk No." value={viewingApplication.blk_no} />
                                <DetailItem label="TCT No." value={viewingApplication.tct_no} />
                                <DetailItem label="Current Tax Dec No." value={viewingApplication.tax_dec_no} />
                                <DetailItem label="Street" value={viewingApplication.construction_street} />
                                <DetailItem label="Barangay" value={viewingApplication.construction_barangay} />
                                <DetailItem label="City / Municipality" value={viewingApplication.construction_city_municipality} />
                                <DetailItem label="Province" value={viewingApplication.construction_province} />
                                <DetailItem
                                    label="Latitude"
                                    value={
                                        viewingApplication.construction_latitude !== null &&
                                        viewingApplication.construction_latitude !== undefined
                                            ? Number(viewingApplication.construction_latitude).toFixed(7)
                                            : null
                                    }
                                />
                                <DetailItem
                                    label="Longitude"
                                    value={
                                        viewingApplication.construction_longitude !== null &&
                                        viewingApplication.construction_longitude !== undefined
                                            ? Number(viewingApplication.construction_longitude).toFixed(7)
                                            : null
                                    }
                                />
                                {viewingApplication.construction_latitude !== null &&
                                    viewingApplication.construction_latitude !== undefined &&
                                    viewingApplication.construction_longitude !== null &&
                                    viewingApplication.construction_longitude !== undefined && (
                                        <div className="sm:col-span-2">
                                            <ConstructionGeotagMap
                                                latitude={Number(viewingApplication.construction_latitude)}
                                                longitude={Number(viewingApplication.construction_longitude)}
                                                siteSummary={[
                                                    viewingApplication.construction_street,
                                                    `Brgy. ${viewingApplication.construction_barangay}`,
                                                    viewingApplication.construction_city_municipality,
                                                ]
                                                    .filter(Boolean)
                                                    .join(', ')}
                                                applicationDetails={{
                                                    applicationNumber: viewingApplication.application_number,
                                                    applicantName: viewingApplication.client
                                                        ? formatFullName(viewingApplication.client)
                                                        : null,
                                                    projectTitle: viewingApplication.project_title,
                                                    permitType: viewingApplication.permit_type,
                                                    scopeOfWork: viewingApplication.scope_of_work,
                                                    occupancyType: viewingApplication.occupancy_type,
                                                    status: viewingApplication.status,
                                                    lotNo: viewingApplication.lot_no,
                                                    blkNo: viewingApplication.blk_no,
                                                    tctNo: viewingApplication.tct_no,
                                                    taxDecNo: viewingApplication.tax_dec_no,
                                                }}
                                                readOnly
                                                heightClass="h-56"
                                            />
                                        </div>
                                    )}
                            </DetailGroup>

                            {loadingDetails ? (
                                <div className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                                    <div className="h-4 w-44 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                                    <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
                                </div>
                            ) : (
                                viewingApplication.wizard_data && Object.keys(viewingApplication.wizard_data).length > 0 && (
                                <DetailGroup title="4. Permit Type Requirements" icon={<ListChecks className="h-4 w-4" />}>
                                    {Object.entries(viewingApplication.wizard_data).map(([key, value]) => {
                                        const label = key.replace(/_/g, ' ');
                                        if (typeof value === 'object' && value !== null && 'url' in value) {
                                            const fileVal = value as { name?: string; url?: string; mime_type?: string | null };
                                            const previewKind = detectFileKind(fileVal.name ?? fileVal.url, fileVal.mime_type ?? undefined);
                                            return (
                                                <div key={key} className="space-y-1.5">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                        {label}
                                                    </p>
                                                    <div className="flex items-center gap-2.5">
                                                        {fileVal.url && fileVal.name && (
                                                            <FileThumbnailCard
                                                                url={fileVal.url}
                                                                name={fileVal.name}
                                                                mimeType={fileVal.mime_type}
                                                                label={label}
                                                                onPreview={setPreviewFile}
                                                            />
                                                        )}
                                                        {fileVal.url && fileVal.name && previewKind !== 'other' ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPreviewFile({
                                                                        url: fileVal.url!,
                                                                        name: fileVal.name!,
                                                                        kind: previewKind,
                                                                        label,
                                                                    })
                                                                }
                                                                className="truncate text-left text-xs font-medium text-forest-700 underline hover:text-forest-600 dark:text-cyan-400"
                                                            >
                                                                {fileVal.name}
                                                            </button>
                                                        ) : (
                                                            <a
                                                                href={fileVal.url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="truncate text-xs font-medium text-forest-700 underline dark:text-cyan-400"
                                                            >
                                                                {fileVal.name || 'Download file'}
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        }

                                        const displayValue =
                                            typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value ? String(value) : '—';

                                        return <DetailItem key={key} label={label} value={displayValue} />;
                                    })}
                                </DetailGroup>
                                )
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setViewingApplication(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Close
                            </button>
                            <Link
                                href={`/permit/filing/applications/${viewingApplication.id}/edit`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 text-xs font-semibold text-brand-50 hover:bg-forest-600 dark:bg-emerald-600 dark:text-white"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Application
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Permit Application Confirmation Modal */}
            {deletingApplication && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">Delete Permit Application</h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to delete application{' '}
                            <span className="font-mono font-semibold text-slate-950 dark:text-white">
                                {deletingApplication.application_number}
                            </span>
                            ? This action cannot be undone.
                        </p>

                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setDeletingApplication(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleDeleteApplicationConfirm}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <FilePreviewModal preview={previewFile} onClose={() => setPreviewFile(null)} />
        </AppShell>
    );
}

function PaginationBar<T>({
    paginator,
    numericLinks,
    unitLabel,
    ariaLabel,
}: {
    paginator: Paginated<T>;
    numericLinks: PaginationLink[];
    unitLabel: string;
    ariaLabel: string;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            <p className="text-xs text-slate-600 dark:text-slate-400">
                Showing <span className="font-semibold text-slate-900 dark:text-slate-100">{paginator.from ?? 0}</span> to{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">{paginator.to ?? 0}</span> of{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">{paginator.total}</span> {unitLabel}
                {paginator.last_page > 1 && (
                    <span className="ml-2 text-slate-400 dark:text-slate-500">
                        (Page {paginator.current_page} of {paginator.last_page})
                    </span>
                )}
            </p>

            <nav aria-label={ariaLabel} className="flex flex-wrap items-center gap-1">
                <PaginationButton href={paginator.current_page > 1 ? paginator.first_page_url : null} label="First page">
                    <ChevronsLeft className="h-4 w-4" />
                </PaginationButton>
                <PaginationButton href={paginator.prev_page_url} label="Previous page">
                    <ChevronLeft className="h-4 w-4" />
                </PaginationButton>

                {numericLinks.map((link, idx) => (
                    <PaginationButton
                        key={`${link.label}-${idx}`}
                        href={link.url}
                        active={link.active}
                        label={`Page ${link.label}`}
                    >
                        <span>{link.label}</span>
                    </PaginationButton>
                ))}

                <PaginationButton href={paginator.next_page_url} label="Next page">
                    <ChevronRight className="h-4 w-4" />
                </PaginationButton>
                <PaginationButton
                    href={paginator.current_page < paginator.last_page ? paginator.last_page_url : null}
                    label="Last page"
                >
                    <ChevronsRight className="h-4 w-4" />
                </PaginationButton>
            </nav>
        </div>
    );
}

function PaginationButton({
    href,
    active = false,
    label,
    children,
}: {
    href: string | null;
    active?: boolean;
    label: string;
    children: ReactNode;
}) {
    const baseClass =
        'inline-flex h-8 min-w-8 items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition';

    if (!href) {
        return (
            <span
                aria-disabled="true"
                aria-label={label}
                className={`${baseClass} cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600`}
            >
                {children}
            </span>
        );
    }

    return (
        <Link
            href={href}
            preserveScroll
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={`${baseClass} ${
                active
                    ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
        >
            {children}
        </Link>
    );
}

function DetailGroup({
    title,
    icon,
    children,
}: {
    title: string;
    icon: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800 dark:text-cyan-300">
                {icon}
                <span>{title}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
        </div>
    );
}

function DetailItem({ label, value }: { label: string; value?: string | null }) {
    return (
        <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>
            <p className="mt-0.5 text-xs font-medium text-slate-900 dark:text-slate-100">{value || '—'}</p>
        </div>
    );
}
