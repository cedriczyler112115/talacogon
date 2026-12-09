import { Head, router, useForm } from '@inertiajs/react';
import type { FormEventHandler, ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { BadgeCheck, Edit3, FolderTree, Pencil, Plus, Search, Trash2, X, icons, type LucideIcon } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

type SidebarMenuItem = {
    id: string;
    parent_id?: string | null;
    label: string;
    key?: string | null;
    href?: string | null;
    icon?: string | null;
    badge_text?: string | null;
    badge_cls?: string | null;
    sort_order: number;
    is_active: boolean;
    children?: SidebarMenuItem[];
};

type ParentOption = {
    id: string;
    label: string;
    parent_id?: string | null;
};

type Props = {
    items: SidebarMenuItem[];
    editingItem: SidebarMenuItem | null;
    parentOptions: ParentOption[];
};

type FlatMenuItem = {
    item: SidebarMenuItem;
    level: number;
};

const availableIcons = Object.keys(icons).sort((first, second) => first.localeCompare(second));

const controlClass =
    'h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

function flattenMenuItems(items: SidebarMenuItem[], level = 0): FlatMenuItem[] {
    return items.flatMap((item) => [
        { item, level },
        ...flattenMenuItems(item.children ?? [], level + 1),
    ]);
}

export default function Index({ items, editingItem, parentOptions }: Props) {
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [hierarchy, setHierarchy] = useState('all');
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [createParentLabel, setCreateParentLabel] = useState<string | null>(null);

    const createForm = useForm({
        parent_id: '',
        label: '',
        key: '',
        href: '',
        icon: 'LayoutDashboard',
        badge_text: '',
        badge_cls: '',
        sort_order: 0,
        is_active: true,
    });

    const editForm = useForm({
        parent_id: editingItem?.parent_id?.toString() ?? '',
        label: editingItem?.label ?? '',
        key: editingItem?.key ?? '',
        href: editingItem?.href ?? '',
        icon: editingItem?.icon ?? 'LayoutDashboard',
        badge_text: editingItem?.badge_text ?? '',
        badge_cls: editingItem?.badge_cls ?? '',
        sort_order: editingItem?.sort_order ?? 0,
        is_active: editingItem?.is_active ?? true,
    });

    const rows = useMemo(() => flattenMenuItems(items), [items]);
    const filteredRows = useMemo(() => {
        const query = search.trim().toLowerCase();

        return rows.filter(({ item, level }) => {
            const searchable = [item.label, item.key, item.href, item.icon, item.badge_text]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            const matchesSearch = !query || searchable.includes(query);
            const matchesStatus = status === 'all' || (status === 'active' ? item.is_active : !item.is_active);
            const matchesHierarchy = hierarchy === 'all' || (hierarchy === 'top' ? level === 0 : level > 0);

            return matchesSearch && matchesStatus && matchesHierarchy;
        });
    }, [hierarchy, rows, search, status]);

    const createSubmit: FormEventHandler = (event) => {
        event.preventDefault();
        createForm.post('/settings/sidebar-menu', {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setCreateModalOpen(false);
                setCreateParentLabel(null);
            },
        });
    };

    const editSubmit: FormEventHandler = (event) => {
        event.preventDefault();
        if (!editingItem) {
            return;
        }

        editForm.put(`/settings/sidebar-menu/${editingItem.id}`, {
            preserveScroll: true,
            onSuccess: () => router.visit('/settings/sidebar-menu', { preserveScroll: true }),
        });
    };

    const openCreateModal = (parent?: SidebarMenuItem) => {
        createForm.clearErrors();
        createForm.setData({
            parent_id: parent?.id.toString() ?? '',
            label: '',
            key: '',
            href: '',
            icon: 'LayoutDashboard',
            badge_text: '',
            badge_cls: '',
            sort_order: 0,
            is_active: true,
        });
        setCreateParentLabel(parent?.label ?? null);
        setCreateModalOpen(true);
    };

    const editItem = (id: string) => {
        router.visit(`/settings/sidebar-menu?edit=${id}`, { preserveScroll: true, preserveState: false });
    };

    const destroyItem = (item: SidebarMenuItem) => {
        const childWarning = item.children?.length ? ' Its child menu items will also be deleted.' : '';
        if (window.confirm(`Delete "${item.label}"?${childWarning}`)) {
            router.delete(`/settings/sidebar-menu/${item.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppShell title="Sidebar Menu" breadcrumbs={['Home', 'Settings', 'Sidebar Menu']}>
            <Head title="Sidebar Menu" />

            <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">Sidebar records</h2>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Search menu details or filter records by status and hierarchy.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-300">
                                {filteredRows.length} {filteredRows.length === 1 ? 'result' : 'results'}
                            </span>
                            <button
                                type="button"
                                onClick={() => openCreateModal()}
                                className="inline-flex h-9 items-center gap-1.5 rounded-2xl bg-forest-700 px-3.5 text-xs font-semibold text-brand-50 hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                            >
                                <Plus className="h-4 w-4" />
                                Create
                            </button>
                        </div>
                    </div>

                    <div className="mt-4 grid gap-3 lg:grid-cols-[1.3fr_0.8fr_0.8fr]">
                        <Field label="Search">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Label, key, href, icon, or badge..."
                                    className={`${controlClass} pl-9`}
                                />
                            </div>
                        </Field>
                        <Field label="Status">
                            <select value={status} onChange={(event) => setStatus(event.target.value)} className={controlClass}>
                                <option value="all">All statuses</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </Field>
                        <Field label="Hierarchy">
                            <select value={hierarchy} onChange={(event) => setHierarchy(event.target.value)} className={controlClass}>
                                <option value="all">All levels</option>
                                <option value="top">Top level only</option>
                                <option value="nested">Nested items only</option>
                            </select>
                        </Field>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-[1080px] w-full border-collapse text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                            <tr>
                                <th className="px-4 py-3">Label</th>
                                <th className="px-3 py-3">Key</th>
                                <th className="px-3 py-3">Href</th>
                                <th className="px-3 py-3">Icon</th>
                                <th className="px-3 py-3">Badge</th>
                                <th className="px-3 py-3 text-center">Order</th>
                                <th className="px-3 py-3">Active</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredRows.map(({ item, level }) => (
                                <tr key={item.id} className="transition hover:bg-forest-50/50 dark:hover:bg-slate-800/40">
                                    <td className="px-4 py-2.5">
                                        <div className="flex items-center gap-2.5" style={{ paddingLeft: `${level * 20}px` }}>
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-forest-700 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-400">
                                                <MenuIcon name={item.icon} className="h-4 w-4" />
                                            </span>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="truncate font-semibold text-slate-900 dark:text-slate-100">{item.label}</span>
                                                    {!!item.children?.length && (
                                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                            {item.children.length} {item.children.length === 1 ? 'child' : 'children'}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-slate-500 dark:text-slate-400">{level === 0 ? 'Top level item' : `Nested level ${level}`}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{item.key || '-'}</td>
                                    <td className="max-w-56 truncate px-3 py-2.5 text-slate-600 dark:text-slate-300" title={item.href ?? undefined}>
                                        {item.href || '-'}
                                    </td>
                                    <td className="px-3 py-2.5">
                                        {item.icon ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                <MenuIcon name={item.icon} className="h-3.5 w-3.5 text-forest-700 dark:text-cyan-400" />
                                                {item.icon}
                                            </span>
                                        ) : (
                                            <span className="text-slate-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5">
                                        {item.badge_text ? (
                                            <span className="rounded-full bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-800 dark:bg-amber-950/60 dark:text-amber-300">{item.badge_text}</span>
                                        ) : (
                                            <span className="text-slate-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                        <span className="inline-flex min-w-9 justify-center rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                            {item.sort_order}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                item.is_active
                                                    ? 'bg-forest-100 text-forest-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                            }`}
                                        >
                                            {item.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="flex items-center justify-end gap-1">
                                            <ActionButton label="Child" icon={Plus} onClick={() => openCreateModal(item)} />
                                            <ActionButton label="Edit" icon={Pencil} onClick={() => editItem(item.id)} />
                                            <ActionButton label="Delete" icon={Trash2} onClick={() => destroyItem(item)} danger />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredRows.length === 0 && (
                                <tr>
                                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                                        No sidebar records match the selected filters.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {createModalOpen && (
                <MenuModal
                    title={createParentLabel ? `Add child to ${createParentLabel}` : 'Create sidebar item'}
                    description={createParentLabel ? 'The selected menu is already set as the parent.' : 'Add a new top-level or nested sidebar item.'}
                    icon={Plus}
                    onClose={() => setCreateModalOpen(false)}
                >
                    <form onSubmit={createSubmit} className="space-y-4">
                        <MenuFormFields form={createForm} parentOptions={parentOptions} />
                        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setCreateModalOpen(false)}
                                className="h-10 rounded-2xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={createForm.processing}
                                className="inline-flex h-10 items-center gap-2 rounded-2xl bg-forest-700 px-4 text-sm font-semibold text-brand-50 hover:bg-forest-600 disabled:opacity-60 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                            >
                                <Plus className="h-4 w-4" />
                                Create item
                            </button>
                        </div>
                    </form>
                </MenuModal>
            )}

            {editingItem && (
                <MenuModal
                    title="Edit sidebar item"
                    description={`Update ${editingItem.label} and its menu settings.`}
                    icon={Edit3}
                    onClose={() => router.visit('/settings/sidebar-menu', { preserveScroll: true })}
                >
                    <form onSubmit={editSubmit} className="space-y-4">
                        <MenuFormFields form={editForm} parentOptions={parentOptions.filter((option) => option.id !== editingItem.id)} />
                        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => router.visit('/settings/sidebar-menu', { preserveScroll: true })}
                                className="h-10 rounded-2xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={editForm.processing}
                                className="inline-flex h-10 items-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                            >
                                <BadgeCheck className="h-4 w-4" />
                                Save changes
                            </button>
                        </div>
                    </form>
                </MenuModal>
            )}
        </AppShell>
    );
}

type MenuForm = ReturnType<typeof useForm<{
    parent_id: string;
    label: string;
    key: string;
    href: string;
    icon: string;
    badge_text: string;
    badge_cls: string;
    sort_order: number;
    is_active: boolean;
}>>;

function MenuFormFields({ form, parentOptions }: { form: MenuForm; parentOptions: ParentOption[] }) {
    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <Field label="Label">
                    <input value={form.data.label} onChange={(event) => form.setData('label', event.target.value)} className={controlClass} />
                    {form.errors.label && <ErrorText text={form.errors.label} />}
                </Field>
                <Field label="Key">
                    <input
                        value={form.data.key}
                        onChange={(event) => form.setData('key', event.target.value)}
                        placeholder="sidebar.menu"
                        className={controlClass}
                    />
                    {form.errors.key && <ErrorText text={form.errors.key} />}
                </Field>
                <Field label="Href">
                    <input
                        value={form.data.href}
                        onChange={(event) => form.setData('href', event.target.value)}
                        placeholder="/settings/sidebar-menu"
                        className={controlClass}
                    />
                    {form.errors.href && <ErrorText text={form.errors.href} />}
                </Field>
                <Field label="Parent menu">
                    <select value={form.data.parent_id} onChange={(event) => form.setData('parent_id', event.target.value)} className={controlClass}>
                        <option value="">Top level</option>
                        {parentOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.parent_id ? '- ' : ''}{option.label}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Sort order">
                    <input
                        type="number"
                        min="0"
                        value={form.data.sort_order}
                        onChange={(event) => form.setData('sort_order', Number(event.target.value))}
                        className={controlClass}
                    />
                    {form.errors.sort_order && <ErrorText text={form.errors.sort_order} />}
                </Field>
                <Field label="Badge text">
                    <input value={form.data.badge_text} onChange={(event) => form.setData('badge_text', event.target.value)} className={controlClass} />
                </Field>
                <Field label="Badge class">
                    <input
                        value={form.data.badge_cls}
                        onChange={(event) => form.setData('badge_cls', event.target.value)}
                        placeholder="bg-red-100 text-red-700"
                        className={controlClass}
                    />
                </Field>
                <label className="flex h-10 items-center gap-2 self-end rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                    <input
                        type="checkbox"
                        checked={form.data.is_active}
                        onChange={(event) => form.setData('is_active', event.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-forest-700 focus:ring-forest-600 dark:border-slate-600 dark:bg-slate-800"
                    />
                    Active
                </label>
            </div>
            <IconPicker value={form.data.icon} onChange={(icon) => form.setData('icon', icon)} />
        </>
    );
}

function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
    const [iconSearch, setIconSearch] = useState('');
    const filteredIcons = useMemo(() => {
        const query = iconSearch.trim().toLowerCase();
        return query ? availableIcons.filter((icon) => icon.toLowerCase().includes(query)) : availableIcons;
    }, [iconSearch]);

    return (
        <div>
            <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Icon</span>
                    <div className="mt-1.5 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-100 text-forest-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                            <MenuIcon name={value} className="h-4 w-4" />
                        </span>
                        <span>{value || 'No icon selected'}</span>
                    </div>
                </div>
                <div className="w-full sm:w-72">
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="icon-search">Search all icons</label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            id="icon-search"
                            value={iconSearch}
                            onChange={(event) => setIconSearch(event.target.value)}
                            placeholder="Search icon name..."
                            className={`${controlClass} pl-9`}
                        />
                    </div>
                </div>
            </div>

            <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{filteredIcons.length} icons available</span>
                <button type="button" onClick={() => onChange('')} className="font-medium text-forest-700 hover:text-forest-600 dark:text-cyan-400 dark:hover:text-cyan-300">
                    Clear selection
                </button>
            </div>

            <div className="grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-4 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-950/60">
                {filteredIcons.map((icon) => (
                    <button
                        key={icon}
                        type="button"
                        onClick={() => onChange(icon)}
                        title={icon}
                        aria-pressed={value === icon}
                        className={`flex min-w-0 items-center gap-2 rounded-xl border px-2 py-2 text-left text-xs transition ${
                            value === icon
                                ? 'border-forest-600 bg-forest-100 font-semibold text-forest-900 ring-2 ring-forest-100 dark:border-cyan-500 dark:bg-cyan-950/60 dark:text-cyan-200 dark:ring-cyan-900/40'
                                : 'border-transparent bg-white text-slate-600 hover:border-forest-200 hover:bg-forest-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'
                        }`}
                    >
                        <MenuIcon name={icon} className="h-4 w-4 shrink-0" />
                        <span className="truncate">{icon}</span>
                    </button>
                ))}
                {filteredIcons.length === 0 && (
                    <p className="col-span-full py-8 text-center text-sm text-slate-500 dark:text-slate-400">No icons match your search.</p>
                )}
            </div>
        </div>
    );
}

function MenuIcon({ name, className }: { name?: string | null; className?: string }) {
    const Icon = name ? (icons[name as keyof typeof icons] as LucideIcon | undefined) : undefined;
    const ResolvedIcon = Icon ?? FolderTree;

    return <ResolvedIcon className={className} />;
}

function MenuModal({
    title,
    description,
    icon,
    onClose,
    children,
}: {
    title: string;
    description: string;
    icon: typeof Plus;
    onClose: () => void;
    children: ReactNode;
}) {
    return (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={onClose}
        >
            <div
                className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-brand-100 bg-white p-4 shadow-2xl sm:p-5 dark:border-slate-800 dark:bg-slate-900"
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                    <FormHeader icon={icon} title={title} description={description} />
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        aria-label="Close modal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

function ActionButton({
    label,
    icon: Icon,
    onClick,
    danger = false,
}: {
    label: string;
    icon: typeof Plus;
    onClick: () => void;
    danger?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition ${
                danger
                    ? 'text-red-700 hover:bg-red-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
        >
            <Icon className="h-3.5 w-3.5" />
            {label}
        </button>
    );
}

function FormHeader({ icon: Icon, title, description }: { icon: typeof Plus; title: string; description: string }) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest-800 text-brand-50 dark:bg-cyan-700 dark:text-white">
                <Icon className="h-5 w-5" />
            </div>
            <div>
                <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">{title}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
            </div>
        </div>
    );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">{label}</span>
            {children}
        </label>
    );
}

function ErrorText({ text }: { text: string }) {
    return <p className="mt-1.5 text-xs text-red-600 dark:text-rose-400">{text}</p>;
}
