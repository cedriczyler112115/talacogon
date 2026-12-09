import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Download,
    Eye,
    FileText,
    Plus,
    Search,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import {
    FilePreviewModal,
    FilePreviewPayload,
    FileThumbnailCard,
} from '@/components/file-preview-thumbnail';

type PermitFormTile = {
    id: number;
    original_name: string;
    mime_type?: string | null;
    size?: number | null;
    url: string;
    uploaded_by_name?: string | null;
    created_at?: string | null;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedForms = {
    data: PermitFormTile[];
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
    forms: PaginatedForms;
    canManage: boolean;
    filters: {
        search: string;
        sort_by?: 'name' | 'number';
        sort: 'asc' | 'desc';
        per_page: number;
    };
};

type SharedPageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const controlBaseClass =
    'rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

function formatFileSize(bytes?: number | null): string {
    if (!bytes || bytes <= 0) {
        return '—';
    }

    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PermitFormsIndex({ forms, canManage, filters }: Props) {
    const { props } = usePage<SharedPageProps>();
    const [search, setSearch] = useState(filters.search ?? '');
    const [uploadModalOpen, setUploadModalOpen] = useState(false);
    const [deletingForm, setDeletingForm] = useState<PermitFormTile | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [previewFile, setPreviewFile] = useState<FilePreviewPayload | null>(null);

    const uploadForm = useForm<{ files: File[] }>({
        files: [],
    });

    const currentSortBy = filters.sort_by ?? 'name';

    const navigateWithFilters = (
        nextSearch: string,
        nextSortBy: 'name' | 'number',
        nextSort: 'asc' | 'desc',
        nextPerPage: number,
    ) => {
        router.get(
            '/forms',
            {
                ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
                sort_by: nextSortBy,
                sort: nextSort,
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
        navigateWithFilters(search, currentSortBy, filters.sort, filters.per_page);
    };

    const handleClearSearch = () => {
        setSearch('');
        navigateWithFilters('', currentSortBy, filters.sort, filters.per_page);
    };

    const handleSortSelect = (value: string) => {
        const [nextSortBy, nextSort] = value.split(':') as ['name' | 'number', 'asc' | 'desc'];
        navigateWithFilters(search, nextSortBy, nextSort, filters.per_page);
    };

    const handleUploadSubmit: FormEventHandler = (event) => {
        event.preventDefault();

        uploadForm.post('/forms', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                uploadForm.reset();
                setUploadModalOpen(false);
            },
        });
    };

    const confirmDelete = () => {
        if (!deletingForm) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/forms/${deletingForm.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingForm(null);
            },
        });
    };

    const numericLinks = forms.links.filter(
        (link) => !link.label.includes('Previous') && !link.label.includes('Next'),
    );

    return (
        <AppShell title="Permit Forms" breadcrumbs={['Home', 'Permit Forms']}>
            <Head title="Permit Forms" />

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
                                <FileText className="h-5 w-5 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Downloadable PDF Templates
                                </p>
                                <h2 className="text-lg font-semibold text-white">Permit Forms</h2>
                                <p className="text-xs text-slate-300">
                                    Browse, preview, and download official building and ancillary permit forms in PDF format.
                                </p>
                            </div>
                        </div>

                        {canManage && (
                            <button
                                type="button"
                                onClick={() => {
                                    uploadForm.clearErrors();
                                    uploadForm.reset();
                                    setUploadModalOpen(true);
                                }}
                                className="inline-flex h-10 items-center gap-2 rounded-2xl bg-brand-400 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-brand-300"
                            >
                                <Plus className="h-4 w-4" />
                                Upload PDF Form
                            </button>
                        )}
                    </div>

                    {/* Search, Sort & Per-page bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                        <form onSubmit={handleSearchSubmit} className="flex min-w-0 items-center gap-2">
                            <div className="relative w-56 sm:w-72">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by filename..."
                                    className={`${controlBaseClass} h-9 w-full pr-8 pl-9`}
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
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
                                value={`${currentSortBy}:${filters.sort}`}
                                onChange={(e) => handleSortSelect(e.target.value)}
                                className={`${controlBaseClass} h-9 w-auto shrink-0 whitespace-nowrap px-2.5 text-xs font-semibold`}
                                aria-label="Sort permit forms"
                            >
                                <option value="name:asc">Filename: A &rarr; Z</option>
                                <option value="name:desc">Filename: Z &rarr; A</option>
                                <option value="number:asc">Number: 1 &rarr; 9</option>
                                <option value="number:desc">Number: 9 &rarr; 1</option>
                            </select>

                            <select
                                value={filters.per_page}
                                onChange={(e) =>
                                    navigateWithFilters(
                                        search,
                                        currentSortBy,
                                        filters.sort,
                                        Number(e.target.value),
                                    )
                                }
                                className={`${controlBaseClass} h-9 w-auto shrink-0 whitespace-nowrap px-2.5 text-xs`}
                                aria-label="Tiles per page"
                            >
                                {[8, 16, 24, 48].map((size) => (
                                    <option key={size} value={size}>
                                        {size} / page
                                    </option>
                                ))}
                            </select>

                            <span className="shrink-0 whitespace-nowrap rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                                {forms.total} {forms.total === 1 ? 'form' : 'forms'}
                            </span>
                        </div>
                    </div>

                    {/* Tile Grid */}
                    <div className="p-5">
                        {forms.data.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-950/40">
                                <FileText className="mx-auto h-9 w-9 text-slate-400" />
                                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    No permit forms found
                                </p>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    {filters.search
                                        ? 'Try adjusting your search query.'
                                        : canManage
                                          ? 'Click "Upload PDF Form" to upload the first PDF permit form.'
                                          : 'No PDF permit forms have been uploaded yet.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {forms.data.map((form) => (
                                    <article
                                        key={form.id}
                                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-forest-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-cyan-700"
                                    >
                                        <div className="space-y-3 p-4">
                                            <div className="flex items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950/60">
                                                <FileThumbnailCard
                                                    url={form.url}
                                                    name={form.original_name}
                                                    mimeType={form.mime_type}
                                                    label={form.original_name}
                                                    className="h-56 w-full"
                                                    onPreview={setPreviewFile}
                                                />
                                            </div>

                                            <div className="min-w-0">
                                                <h3
                                                    title={form.original_name}
                                                    className="line-clamp-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
                                                >
                                                    {form.original_name}
                                                </h3>
                                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                    {formatFileSize(form.size)}
                                                    {form.created_at ? ` • ${form.created_at.slice(0, 10)}` : ''}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPreviewFile({
                                                            url: form.url,
                                                            name: form.original_name,
                                                            kind: 'pdf',
                                                            label: form.original_name,
                                                        })
                                                    }
                                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    Preview
                                                </button>
                                                <a
                                                    href={`/forms/${form.id}/download`}
                                                    className="inline-flex h-8 items-center gap-1 rounded-xl bg-forest-700 px-2.5 text-xs font-semibold text-brand-50 transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    Download
                                                </a>
                                            </div>

                                            {canManage && (
                                                <button
                                                    type="button"
                                                    onClick={() => setDeletingForm(form)}
                                                    title={`Delete ${form.original_name}`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {forms.total > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                            <p>
                                Showing <span className="font-semibold text-slate-900 dark:text-slate-100">{forms.from ?? 0}</span> to{' '}
                                <span className="font-semibold text-slate-900 dark:text-slate-100">{forms.to ?? 0}</span> of{' '}
                                <span className="font-semibold text-slate-900 dark:text-slate-100">{forms.total}</span> forms
                            </p>

                            <nav className="flex items-center gap-1" aria-label="Permit forms pagination">
                                <Link
                                    href={forms.first_page_url}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        forms.current_page <= 1 ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronsLeft className="h-3.5 w-3.5" />
                                </Link>
                                <Link
                                    href={forms.prev_page_url ?? '#'}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        !forms.prev_page_url ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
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
                                    href={forms.next_page_url ?? '#'}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        !forms.next_page_url ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </Link>
                                <Link
                                    href={forms.last_page_url}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 ${
                                        forms.current_page >= forms.last_page ? 'pointer-events-none opacity-40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <ChevronsRight className="h-3.5 w-3.5" />
                                </Link>
                            </nav>
                        </div>
                    )}
                </section>
            </div>

            {/* Upload PDF Modal (Admin only) */}
            {uploadModalOpen && canManage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <Upload className="h-5 w-5 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                    Upload PDF Permit Form
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setUploadModalOpen(false)}
                                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
                            <div>
                                <label
                                    htmlFor="permit-form-pdf"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                                >
                                    PDF Files <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="permit-form-pdf"
                                    type="file"
                                    multiple
                                    accept=".pdf,application/pdf"
                                    onChange={(e) => {
                                        const selected = Array.from(e.target.files ?? []);
                                        uploadForm.setData('files', selected);
                                    }}
                                    className="mt-1.5 block w-full rounded-2xl border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-forest-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-forest-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                />
                                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    Accepted format: PDF only (multiple files supported, no file size limit).
                                </p>

                                {uploadForm.data.files.length > 0 && (
                                    <ul className="mt-2.5 max-h-36 space-y-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
                                        {uploadForm.data.files.map((file, index) => (
                                            <li
                                                key={`${file.name}-${index}`}
                                                className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200"
                                            >
                                                <span className="truncate font-medium">{file.name}</span>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                        {formatFileSize(file.size)}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            uploadForm.setData(
                                                                'files',
                                                                uploadForm.data.files.filter((_, i) => i !== index),
                                                            )
                                                        }
                                                        aria-label={`Remove ${file.name}`}
                                                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {Object.entries(uploadForm.errors)
                                    .filter(([key]) => key === 'files' || key.startsWith('files.'))
                                    .map(([key, message]) => (
                                        <p key={key} className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                                            {message}
                                        </p>
                                    ))}
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setUploadModalOpen(false)}
                                    className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploadForm.processing || uploadForm.data.files.length === 0}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-xs font-semibold text-white hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                                >
                                    <Upload className="h-3.5 w-3.5" />
                                    {uploadForm.processing
                                        ? 'Uploading...'
                                        : uploadForm.data.files.length > 1
                                          ? `Upload ${uploadForm.data.files.length} PDFs`
                                          : 'Upload PDF'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingForm && canManage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            Delete Permit Form
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to delete{' '}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {deletingForm.original_name}
                            </span>
                            ? This will remove the PDF file from storage.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeletingForm(null)}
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

