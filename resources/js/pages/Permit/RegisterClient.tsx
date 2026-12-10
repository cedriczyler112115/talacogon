import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Eye,
    MapPin,
    Pencil,
    Search,
    Trash2,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { AppShell } from '@/components/app-shell';

export type PermitClientRecord = {
    id: number;
    last_name: string;
    first_name: string;
    middle_initial: string;
    tin: string;
    birthdate?: string | null;
    age?: number | null;
    gender?: string | null;
    nationality?: string | null;
    marital_status?: string | null;
    place_of_birth?: string | null;
    email?: string | null;
    profile_photo_path?: string | null;
    profile_photo_url?: string | null;
    house_no?: string | null;
    street?: string | null;
    subdivision?: string | null;
    barangay: string;
    city_municipality: string;
    province: string;
    zip_code: string;
    contact_number: string;
    applications_count?: number;
    created_at: string;
};

export function formatBirthdate(birthdate?: string | null): string {
    if (!birthdate) {
        return '—';
    }

    const parsed = new Date(`${birthdate.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
        return birthdate;
    }

    return parsed.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

export function formatClientAge(birthdate?: string | null, age?: number | null): string {
    if (age !== null && age !== undefined && Number.isFinite(age)) {
        return `${age} yrs old`;
    }

    if (!birthdate) {
        return '—';
    }

    const birth = new Date(`${birthdate.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(birth.getTime())) {
        return '—';
    }

    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        years--;
    }

    return years >= 0 ? `${years} yrs old` : '—';
}

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedClients = {
    data: PermitClientRecord[];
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
    clients: PaginatedClients;
    filters: {
        search: string;
        per_page: number;
    };
};

type SharedPageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const controlClass =
    'h-10 rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

function formatFullName(client: PermitClientRecord): string {
    return `${client.last_name}, ${client.first_name}${client.middle_initial ? ` ${client.middle_initial}` : ''}`;
}

function getInitials(client: PermitClientRecord): string {
    return `${client.first_name.charAt(0)}${client.last_name.charAt(0)}`.toUpperCase();
}

export default function RegisterClient({ clients, filters }: Props) {
    const { props } = usePage<SharedPageProps>();
    const [search, setSearch] = useState(filters.search ?? '');
    const [viewingClient, setViewingClient] = useState<PermitClientRecord | null>(null);
    const [deletingClient, setDeletingClient] = useState<PermitClientRecord | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const navigateWithFilters = (nextSearch: string, nextPerPage: number) => {
        router.get(
            '/permit/register',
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

    const handleClearSearch = () => {
        setSearch('');
        navigateWithFilters('', filters.per_page);
    };

    const handlePerPageChange = (nextPerPage: number) => {
        navigateWithFilters(search, nextPerPage);
    };

    const handleDeleteConfirm = () => {
        if (!deletingClient) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/permit/register/${deletingClient.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingClient(null);
            },
        });
    };

    const numericPageLinks = clients.links.filter(
        (link) => !link.label.includes('Previous') && !link.label.includes('Next'),
    );

    return (
        <AppShell title="Clients" breadcrumbs={['Home', 'Permit', 'Register Client']}>
            <Head title="Clients - Permit" />

            <div className="space-y-4">
                {props.flash?.success && (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 shadow-xs dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <p className="text-sm font-semibold">{props.flash.success}</p>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                                <Users className="h-5 w-5 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Client Profiling Directory
                                </p>
                                <h2 className="text-lg font-semibold text-white">Registered Clients</h2>
                            </div>
                        </div>

                        <Link
                            href="/permit/register/create"
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-brand-400 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-brand-300"
                        >
                            <UserPlus className="h-4 w-4" />
                            Register
                        </Link>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2">
                            <div className="relative w-72 max-w-full">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search name, TIN, barangay, zip, contact..."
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
                                Search
                            </button>
                        </form>

                        <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                                <span>Rows per page</span>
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

                    <div className="overflow-x-auto">
                        <table className="min-w-[820px] w-full border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3">Owner / Applicant</th>
                                    <th className="px-3 py-3">TIN</th>
                                    <th className="px-3 py-3">Address</th>
                                    <th className="px-3 py-3">Contact Number</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {clients.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                            No clients found. Click <span className="font-semibold text-forest-700 dark:text-cyan-300">Register</span> to add a new client.
                                        </td>
                                    </tr>
                                ) : (
                                    clients.data.map((client) => {
                                        const ownerAddress = [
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

                                        return (
                                            <tr key={client.id} className="transition hover:bg-forest-50/50 dark:hover:bg-slate-800/40">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <ClientAvatar client={client} size="sm" />
                                                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                                                            {formatFullName(client)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-400">
                                                    {client.tin || '—'}
                                                </td>
                                                <td className="max-w-sm px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                    {ownerAddress}
                                                </td>
                                                <td className="px-3 py-3 text-xs text-slate-700 dark:text-slate-300">
                                                    <div className="font-medium">{client.contact_number}</div>
                                                    {client.email && (
                                                        <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                                                            {client.email}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewingClient(client)}
                                                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                                            title="View details"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" />
                                                            View
                                                        </button>
                                                        <Link
                                                            href={`/permit/register/${client.id}/edit`}
                                                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-forest-200 bg-forest-50 px-2.5 text-xs font-medium text-forest-800 transition hover:bg-forest-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                                                            title="Edit client"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                            Edit
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            disabled={(client.applications_count ?? 0) > 0}
                                                            onClick={() => setDeletingClient(client)}
                                                            className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition ${
                                                                (client.applications_count ?? 0) > 0
                                                                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500'
                                                                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60'
                                                            }`}
                                                            title={
                                                                (client.applications_count ?? 0) > 0
                                                                    ? 'Cannot delete client with existing permit application(s)'
                                                                    : 'Delete client'
                                                            }
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Full Pagination Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                            Showing <span className="font-semibold text-slate-900 dark:text-slate-100">{clients.from ?? 0}</span> to{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{clients.to ?? 0}</span> of{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{clients.total}</span> results
                            {clients.last_page > 1 && (
                                <span className="ml-2 text-slate-400 dark:text-slate-500">
                                    (Page {clients.current_page} of {clients.last_page})
                                </span>
                            )}
                        </p>

                        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
                            <PaginationButton
                                href={clients.current_page > 1 ? clients.first_page_url : null}
                                label="First page"
                            >
                                <ChevronsLeft className="h-4 w-4" />
                            </PaginationButton>
                            <PaginationButton href={clients.prev_page_url} label="Previous page">
                                <ChevronLeft className="h-4 w-4" />
                            </PaginationButton>

                            {numericPageLinks.map((link, idx) => (
                                <PaginationButton
                                    key={`${link.label}-${idx}`}
                                    href={link.url}
                                    active={link.active}
                                    label={`Page ${link.label}`}
                                >
                                    <span>{link.label}</span>
                                </PaginationButton>
                            ))}

                            <PaginationButton href={clients.next_page_url} label="Next page">
                                <ChevronRight className="h-4 w-4" />
                            </PaginationButton>
                            <PaginationButton
                                href={clients.current_page < clients.last_page ? clients.last_page_url : null}
                                label="Last page"
                            >
                                <ChevronsRight className="h-4 w-4" />
                            </PaginationButton>
                        </nav>
                    </div>
                </section>
            </div>

            {/* View Client Modal */}
            {viewingClient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div className="flex items-center gap-3">
                                <ClientAvatar client={viewingClient} size="lg" />
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-forest-700 dark:text-cyan-400">
                                        Client Profile
                                    </p>
                                    <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                                        {formatFullName(viewingClient)}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingClient(null)}
                                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-4 p-5">
                            <DetailGroup title="1. Owner / Applicant Personal Information" icon={<UserPlus className="h-4 w-4" />}>
                                <DetailItem label="Lastname" value={viewingClient.last_name} />
                                <DetailItem label="Firstname" value={viewingClient.first_name} />
                                <DetailItem label="M.I." value={viewingClient.middle_initial} />
                                <DetailItem label="TIN" value={viewingClient.tin} />
                                <DetailItem label="Birthdate" value={formatBirthdate(viewingClient.birthdate)} />
                                <DetailItem label="Age" value={formatClientAge(viewingClient.birthdate, viewingClient.age)} />
                                <DetailItem label="Gender" value={viewingClient.gender} />
                                <DetailItem label="Nationality" value={viewingClient.nationality} />
                                <DetailItem label="Marital Status" value={viewingClient.marital_status} />
                                <DetailItem label="Place of Birth" value={viewingClient.place_of_birth} />
                                <DetailItem label="Email Address" value={viewingClient.email} />
                            </DetailGroup>

                            <DetailGroup title="2. Address" icon={<MapPin className="h-4 w-4" />}>
                                <DetailItem label="House No." value={viewingClient.house_no} />
                                <DetailItem label="Street" value={viewingClient.street} />
                                <DetailItem label="Subdivision" value={viewingClient.subdivision} />
                                <DetailItem label="Barangay" value={viewingClient.barangay} />
                                <DetailItem label="City / Municipality" value={viewingClient.city_municipality} />
                                <DetailItem label="Province" value={viewingClient.province} />
                                <DetailItem label="Zip Code" value={viewingClient.zip_code} />
                                <DetailItem label="Contact Number" value={viewingClient.contact_number} />
                            </DetailGroup>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setViewingClient(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Close
                            </button>
                            <Link
                                href={`/permit/register/${viewingClient.id}/edit`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 text-xs font-semibold text-brand-50 hover:bg-forest-600 dark:bg-emerald-600 dark:text-white"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Client
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingClient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">Delete Client</h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to delete{' '}
                            <span className="font-semibold text-slate-950 dark:text-white">{formatFullName(deletingClient)}</span>? This action cannot be undone.
                        </p>

                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setDeletingClient(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleDeleteConfirm}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppShell>
    );
}

function ClientAvatar({ client, size }: { client: PermitClientRecord; size: 'sm' | 'lg' }) {
    const dimensionClass = size === 'lg' ? 'h-14 w-14 text-base' : 'h-9 w-9 text-xs';

    if (client.profile_photo_url) {
        return (
            <img
                src={client.profile_photo_url}
                alt={formatFullName(client)}
                className={`${dimensionClass} shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700`}
            />
        );
    }

    return (
        <span
            className={`${dimensionClass} inline-flex shrink-0 items-center justify-center rounded-full border border-forest-200 bg-forest-100 font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950 dark:text-cyan-300`}
        >
            {getInitials(client)}
        </span>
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
    children: React.ReactNode;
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
    icon: React.ReactNode;
    children: React.ReactNode;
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
