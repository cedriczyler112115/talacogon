import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Library,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { FormEventHandler, ReactNode, useState } from 'react';
import { AppShell } from '@/components/app-shell';

type LibraryItem = {
    id: number;
    code?: string | null;
    color?: string | null;
    name: string;
    description?: string | null;
    sort_order: number;
    is_active: boolean;
    created_at: string;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedItems = {
    data: LibraryItem[];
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
    library: {
        slug: 'permit-types' | 'scope-of-work' | 'occupancy-type' | 'permit-statuses' | 'user-levels';
        title: string;
        plural: string;
        singular: string;
        description: string;
        has_code: boolean;
        has_color: boolean;
    };
    items: PaginatedItems;
    filters: {
        search: string;
        status: 'all' | 'active' | 'inactive';
        per_page: number;
        sort?: 'code' | 'name' | 'description' | 'sort_order' | 'is_active';
        direction?: 'asc' | 'desc';
    };
};

type SharedPageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const libraryTabs: Array<{ slug: Props['library']['slug']; label: string }> = [
    { slug: 'permit-types', label: 'Permit Type' },
    { slug: 'scope-of-work', label: 'Scope of Work' },
    { slug: 'occupancy-type', label: 'Occupancy Type' },
    { slug: 'permit-statuses', label: 'Permit Status' },
    { slug: 'user-levels', label: 'User Level' },
];

const controlBaseClass =
    'rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

const controlClass = `h-10 w-full ${controlBaseClass}`;

export default function LibrariesIndex({ library, items, filters }: Props) {
    const { props } = usePage<SharedPageProps>();
    const [search, setSearch] = useState(filters.search ?? '');
    const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
    const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);
    const [deletingItem, setDeletingItem] = useState<LibraryItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm({
        code: '',
        color: '#f59e0b',
        name: '',
        description: '',
        sort_order: 0,
        is_active: true,
    });

    const currentSort = filters.sort ?? 'sort_order';
    const currentDirection = filters.direction ?? 'asc';

    const navigateWithFilters = (
        nextSearch: string,
        nextStatus: string,
        nextPerPage: number,
        nextSort: string = currentSort,
        nextDirection: 'asc' | 'desc' = currentDirection,
    ) => {
        router.get(
            `/libraries/${library.slug}`,
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                ...(nextStatus !== 'all' ? { status: nextStatus } : {}),
                per_page: nextPerPage,
                sort: nextSort,
                direction: nextDirection,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSort = (column: 'code' | 'name' | 'description' | 'sort_order' | 'is_active') => {
        const nextDirection: 'asc' | 'desc' =
            currentSort === column && currentDirection === 'asc' ? 'desc' : 'asc';
        navigateWithFilters(search, filters.status, filters.per_page, column, nextDirection);
    };

    const renderSortIcon = (column: 'code' | 'name' | 'description' | 'sort_order' | 'is_active') => {
        if (currentSort !== column) {
            return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />;
        }

        return currentDirection === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-forest-700 dark:text-cyan-400" />
        ) : (
            <ArrowDown className="h-3.5 w-3.5 text-forest-700 dark:text-cyan-400" />
        );
    };

    const handleSearchSubmit: FormEventHandler = (event) => {
        event.preventDefault();
        navigateWithFilters(search, filters.status, filters.per_page);
    };

    const handleClearSearch = () => {
        setSearch('');
        navigateWithFilters('', filters.status, filters.per_page);
    };

    const openCreateModal = () => {
        form.clearErrors();
        form.setData({
            code: '',
            color: '#f59e0b',
            name: '',
            description: '',
            sort_order: (items.total + 1) * 10,
            is_active: true,
        });
        setEditingItem(null);
        setModalMode('create');
    };

    const openEditModal = (item: LibraryItem) => {
        form.clearErrors();
        form.setData({
            code: item.code ?? '',
            color: item.color ?? '#f59e0b',
            name: item.name,
            description: item.description ?? '',
            sort_order: item.sort_order,
            is_active: item.is_active,
        });
        setEditingItem(item);
        setModalMode('edit');
    };

    const closeFormModal = () => {
        setModalMode(null);
        setEditingItem(null);
        form.clearErrors();
    };

    const handleFormSubmit: FormEventHandler = (event) => {
        event.preventDefault();

        if (modalMode === 'edit' && editingItem) {
            form.put(`/libraries/${library.slug}/${editingItem.id}`, {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
            return;
        }

        form.post(`/libraries/${library.slug}`, {
            preserveScroll: true,
            onSuccess: () => closeFormModal(),
        });
    };

    const handleDeleteConfirm = () => {
        if (!deletingItem) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/libraries/${library.slug}/${deletingItem.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingItem(null);
            },
        });
    };

    const numericPageLinks = items.links.filter(
        (link) => !link.label.includes('Previous') && !link.label.includes('Next'),
    );

    return (
        <AppShell title={library.title} breadcrumbs={['Home', 'Libraries', library.title]}>
            <Head title={`${library.title} - Libraries`} />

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
                                <Library className="h-5 w-5 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Permit Libraries
                                </p>
                                <h2 className="text-lg font-semibold text-white">{library.plural}</h2>
                                <p className="text-xs text-slate-300">{library.description}</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-brand-400 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-brand-300"
                        >
                            <Plus className="h-4 w-4" />
                            Add {library.singular}
                        </button>
                    </div>

                    {/* Library Switcher Tabs */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                        {libraryTabs.map((tab) => {
                            const active = tab.slug === library.slug;
                            return (
                                <Link
                                    key={tab.slug}
                                    href={`/libraries/${tab.slug}`}
                                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                        active
                                            ? 'bg-forest-700 text-white shadow-2xs dark:bg-cyan-600'
                                            : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    {tab.label}
                                </Link>
                            );
                        })}
                        <Link
                            href="/libraries/permit-wizards"
                            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            Permit Wizard
                        </Link>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                        <form onSubmit={handleSearchSubmit} className="flex min-w-0 items-center gap-2">
                            <div className="relative w-56 sm:w-72">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={`Search ${library.plural.toLowerCase()}...`}
                                    className={`${controlBaseClass} h-9 w-full pl-9 pr-8`}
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
                                aria-label="Filter by status"
                            >
                                <option value="all">All statuses</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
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

                            <span className="shrink-0 whitespace-nowrap rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                                {items.total} {items.total === 1 ? 'record' : 'records'}
                            </span>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="min-w-[760px] w-full border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                                <tr>
                                    {library.has_code && (
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => handleSort('code')}
                                                className={`inline-flex items-center gap-1.5 uppercase transition hover:text-slate-800 dark:hover:text-slate-200 ${
                                                    currentSort === 'code' ? 'text-forest-800 dark:text-cyan-300' : ''
                                                }`}
                                            >
                                                <span>Code</span>
                                                {renderSortIcon('code')}
                                            </button>
                                        </th>
                                    )}
                                    <th className={library.has_code ? 'px-3 py-3' : 'px-4 py-3'}>
                                        <button
                                            type="button"
                                            onClick={() => handleSort('name')}
                                            className={`inline-flex items-center gap-1.5 uppercase transition hover:text-slate-800 dark:hover:text-slate-200 ${
                                                currentSort === 'name' ? 'text-forest-800 dark:text-cyan-300' : ''
                                            }`}
                                        >
                                            <span>Name</span>
                                            {renderSortIcon('name')}
                                        </button>
                                    </th>
                                    <th className="px-3 py-3">
                                        <button
                                            type="button"
                                            onClick={() => handleSort('description')}
                                            className={`inline-flex items-center gap-1.5 uppercase transition hover:text-slate-800 dark:hover:text-slate-200 ${
                                                currentSort === 'description' ? 'text-forest-800 dark:text-cyan-300' : ''
                                            }`}
                                        >
                                            <span>Description</span>
                                            {renderSortIcon('description')}
                                        </button>
                                    </th>
                                    <th className="px-3 py-3 text-center">
                                        <button
                                            type="button"
                                            onClick={() => handleSort('sort_order')}
                                            className={`inline-flex items-center justify-center gap-1.5 uppercase transition hover:text-slate-800 dark:hover:text-slate-200 ${
                                                currentSort === 'sort_order' ? 'text-forest-800 dark:text-cyan-300' : ''
                                            }`}
                                        >
                                            <span>Order</span>
                                            {renderSortIcon('sort_order')}
                                        </button>
                                    </th>
                                    <th className="px-3 py-3">
                                        <button
                                            type="button"
                                            onClick={() => handleSort('is_active')}
                                            className={`inline-flex items-center gap-1.5 uppercase transition hover:text-slate-800 dark:hover:text-slate-200 ${
                                                currentSort === 'is_active' ? 'text-forest-800 dark:text-cyan-300' : ''
                                            }`}
                                        >
                                            <span>Status</span>
                                            {renderSortIcon('is_active')}
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {items.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={library.has_code ? 6 : 5}
                                            className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                                        >
                                            No {library.plural.toLowerCase()} found. Click{' '}
                                            <span className="font-semibold text-forest-700 dark:text-cyan-300">
                                                Add {library.singular}
                                            </span>{' '}
                                            to create one.
                                        </td>
                                    </tr>
                                ) : (
                                    items.data.map((item) => (
                                        <tr key={item.id} className="transition hover:bg-forest-50/50 dark:hover:bg-slate-800/40">
                                            {library.has_code && (
                                                <td className="px-4 py-3">
                                                    {item.code ? (
                                                        <span className="inline-flex rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                            {item.code}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-slate-400">—</span>
                                                    )}
                                                </td>
                                            )}
                                            <td className={`${library.has_code ? 'px-3' : 'px-4'} py-3 font-semibold text-slate-900 dark:text-slate-100`}>
                                                <div className="flex items-center gap-2">
                                                    {library.has_color && (
                                                        <span
                                                            className="inline-block h-3 w-3 shrink-0 rounded-full border border-slate-200 dark:border-slate-700"
                                                            style={{ backgroundColor: item.color || '#64748b' }}
                                                        />
                                                    )}
                                                    <span>{item.name}</span>
                                                </div>
                                            </td>
                                            <td className="max-w-md px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                                {item.description || '—'}
                                            </td>
                                            <td className="px-3 py-3 text-center text-xs font-medium text-slate-600 dark:text-slate-400">
                                                {item.sort_order}
                                            </td>
                                            <td className="px-3 py-3">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        item.is_active
                                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                                                    }`}
                                                >
                                                    {item.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(item)}
                                                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-forest-200 bg-forest-50 px-2.5 text-xs font-medium text-forest-800 transition hover:bg-forest-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeletingItem(item)}
                                                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                            Showing <span className="font-semibold text-slate-900 dark:text-slate-100">{items.from ?? 0}</span> to{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{items.to ?? 0}</span> of{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{items.total}</span> records
                            {items.last_page > 1 && (
                                <span className="ml-2 text-slate-400 dark:text-slate-500">
                                    (Page {items.current_page} of {items.last_page})
                                </span>
                            )}
                        </p>

                        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
                            <PaginationButton href={items.current_page > 1 ? items.first_page_url : null} label="First page">
                                <ChevronsLeft className="h-4 w-4" />
                            </PaginationButton>
                            <PaginationButton href={items.prev_page_url} label="Previous page">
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

                            <PaginationButton href={items.next_page_url} label="Next page">
                                <ChevronRight className="h-4 w-4" />
                            </PaginationButton>
                            <PaginationButton
                                href={items.current_page < items.last_page ? items.last_page_url : null}
                                label="Last page"
                            >
                                <ChevronsRight className="h-4 w-4" />
                            </PaginationButton>
                        </nav>
                    </div>
                </section>
            </div>

            {/* Create / Edit Modal */}
            {modalMode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-forest-700 dark:text-cyan-400">
                                    {library.plural}
                                </p>
                                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                                    {modalMode === 'edit' ? `Edit ${library.singular}` : `Add ${library.singular}`}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeFormModal}
                                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleFormSubmit} className="space-y-4 p-5">
                            <div className={library.has_code || library.has_color ? 'grid gap-4 sm:grid-cols-[0.35fr_0.65fr]' : ''}>
                                {library.has_code && (
                                    <Field label="Code" error={form.errors.code}>
                                        <input
                                            type="text"
                                            name="code"
                                            value={form.data.code}
                                            onChange={(e) => form.setData('code', e.target.value)}
                                            placeholder="e.g. BP"
                                            className={controlClass}
                                        />
                                    </Field>
                                )}

                                {library.has_color && (
                                    <Field label="Badge Color" error={form.errors.color}>
                                        <div className="flex h-10 items-center gap-2 rounded-2xl border border-slate-300 bg-slate-50 px-2.5 dark:border-slate-700 dark:bg-slate-800/80">
                                            <input
                                                type="color"
                                                name="color"
                                                value={form.data.color || '#f59e0b'}
                                                onChange={(e) => form.setData('color', e.target.value)}
                                                className="h-7 w-9 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                                            />
                                            <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                                                {form.data.color}
                                            </span>
                                        </div>
                                    </Field>
                                )}

                                <Field label="Name" required error={form.errors.name}>
                                    <input
                                        type="text"
                                        name="name"
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        placeholder={`Enter ${library.singular.toLowerCase()} name`}
                                        className={controlClass}
                                        required
                                    />
                                </Field>
                            </div>

                            <Field label="Description" error={form.errors.description}>
                                <textarea
                                    name="description"
                                    rows={3}
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    placeholder="Optional description or notes"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60"
                                />
                            </Field>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Sort Order" required error={form.errors.sort_order}>
                                    <input
                                        type="number"
                                        name="sort_order"
                                        min={0}
                                        value={form.data.sort_order}
                                        onChange={(e) => form.setData('sort_order', Number(e.target.value))}
                                        className={controlClass}
                                        required
                                    />
                                </Field>

                                <div className="flex items-end pb-2">
                                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                                        <input
                                            type="checkbox"
                                            checked={form.data.is_active}
                                            onChange={(e) => form.setData('is_active', e.target.checked)}
                                            className="h-4 w-4 rounded border-slate-300 text-forest-700 focus:ring-forest-500"
                                        />
                                        Active in dropdowns
                                    </label>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={closeFormModal}
                                    className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-xs font-semibold text-brand-50 hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white"
                                >
                                    {form.processing ? 'Saving...' : modalMode === 'edit' ? 'Save Changes' : `Create ${library.singular}`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">Delete {library.singular}</h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to delete{' '}
                            <span className="font-semibold text-slate-950 dark:text-white">{deletingItem.name}</span>? This action cannot be undone.
                        </p>

                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setDeletingItem(null)}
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

function Field({
    label,
    required = false,
    error,
    children,
}: {
    label: string;
    required?: boolean;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {label}
                {required && <span className="ml-0.5 text-rose-600">*</span>}
            </label>
            {children}
            {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}
