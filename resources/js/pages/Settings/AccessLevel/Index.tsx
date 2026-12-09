import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    CheckSquare,
    KeyRound,
    LayoutDashboard,
    Save,
    Search,
    Shield,
    Square,
    icons,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/app-shell';

type MenuItemNode = {
    id: number;
    label: string;
    href?: string | null;
    icon?: string | null;
    is_active: boolean;
    children: MenuItemNode[];
};

type UserLevelItem = {
    id: number;
    name: string;
    description?: string | null;
    is_active: boolean;
    sidebar_menu_item_ids: number[];
};

type Props = {
    userLevels: UserLevelItem[];
    menuItems: MenuItemNode[];
};

type SharedPageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

function resolveIcon(iconName?: string | null): LucideIcon {
    if (!iconName) {
        return LayoutDashboard;
    }

    return (icons[iconName as keyof typeof icons] as LucideIcon | undefined) ?? LayoutDashboard;
}

function collectNodeIds(node: MenuItemNode): number[] {
    return [node.id, ...node.children.flatMap((child) => collectNodeIds(child))];
}

function collectAllMenuIds(nodes: MenuItemNode[]): number[] {
    return nodes.flatMap((node) => collectNodeIds(node));
}

function filterMenuNodes(nodes: MenuItemNode[], query: string): MenuItemNode[] {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
        return nodes;
    }

    return nodes
        .map((node) => {
            const matchesSelf =
                node.label.toLowerCase().includes(trimmed) ||
                (node.href ?? '').toLowerCase().includes(trimmed);
            const filteredChildren = filterMenuNodes(node.children, trimmed);

            if (!matchesSelf && filteredChildren.length === 0) {
                return null;
            }

            return {
                ...node,
                children: matchesSelf ? node.children : filteredChildren,
            };
        })
        .filter((node): node is MenuItemNode => node !== null);
}

export default function AccessLevelIndex({ userLevels, menuItems }: Props) {
    const { props } = usePage<SharedPageProps>();
    const [selectedLevelId, setSelectedLevelId] = useState<number | null>(userLevels[0]?.id ?? null);
    const [selectedMenuIds, setSelectedMenuIds] = useState<number[]>(
        userLevels[0]?.sidebar_menu_item_ids ?? [],
    );
    const [search, setSearch] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const selectedLevel = useMemo(
        () => userLevels.find((level) => level.id === selectedLevelId) ?? userLevels[0] ?? null,
        [selectedLevelId, userLevels],
    );

    useEffect(() => {
        if (selectedLevel) {
            setSelectedMenuIds(selectedLevel.sidebar_menu_item_ids);
        } else {
            setSelectedMenuIds([]);
        }
    }, [selectedLevel]);

    const allMenuIds = useMemo(() => collectAllMenuIds(menuItems), [menuItems]);
    const filteredMenuItems = useMemo(() => filterMenuNodes(menuItems, search), [menuItems, search]);
    const selectedSet = useMemo(() => new Set(selectedMenuIds), [selectedMenuIds]);

    const handleSelectLevel = (level: UserLevelItem) => {
        setSelectedLevelId(level.id);
        setSelectedMenuIds(level.sidebar_menu_item_ids);
    };

    const toggleNode = (node: MenuItemNode, parentIds: number[] = []) => {
        const nodeIds = collectNodeIds(node);
        const isChecked = selectedSet.has(node.id);

        setSelectedMenuIds((prev) => {
            const next = new Set(prev);

            if (isChecked) {
                nodeIds.forEach((id) => next.delete(id));
            } else {
                nodeIds.forEach((id) => next.add(id));
                parentIds.forEach((id) => next.add(id));
            }

            return Array.from(next);
        });
    };

    const handleSelectAll = () => {
        setSelectedMenuIds(allMenuIds);
    };

    const handleClearAll = () => {
        setSelectedMenuIds([]);
    };

    const handleSave = () => {
        if (!selectedLevel || isSaving) {
            return;
        }

        setIsSaving(true);
        router.put(
            `/settings/access-level/${selectedLevel.id}`,
            { sidebar_menu_item_ids: selectedMenuIds },
            {
                preserveScroll: true,
                onFinish: () => setIsSaving(false),
            },
        );
    };

    const renderMenuNode = (node: MenuItemNode, depth = 0, parentIds: number[] = []) => {
        const Icon = resolveIcon(node.icon);
        const isChecked = selectedSet.has(node.id);
        const childIds = node.children.flatMap((child) => collectNodeIds(child));
        const checkedChildCount = childIds.filter((id) => selectedSet.has(id)).length;
        const isIndeterminate = !isChecked && checkedChildCount > 0;

        return (
            <div key={node.id} className="space-y-1.5">
                <label
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
                        isChecked
                            ? 'border-forest-300 bg-forest-50/70 text-slate-900 dark:border-cyan-700/70 dark:bg-cyan-950/30 dark:text-slate-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                    style={{ marginLeft: depth > 0 ? `${depth * 24}px` : undefined }}
                >
                    <div className="flex min-w-0 items-center gap-3">
                        <input
                            type="checkbox"
                            checked={isChecked}
                            ref={(el) => {
                                if (el) {
                                    el.indeterminate = isIndeterminate;
                                }
                            }}
                            onChange={() => toggleNode(node, parentIds)}
                            className="h-4 w-4 rounded border-slate-300 text-forest-700 focus:ring-forest-600 dark:border-slate-600 dark:bg-slate-800"
                        />
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold">{node.label}</span>
                                {!node.is_active && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                        Inactive
                                    </span>
                                )}
                            </div>
                            {node.href && (
                                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                    {node.href}
                                </p>
                            )}
                        </div>
                    </div>

                    {node.children.length > 0 && (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            {node.children.length} {node.children.length === 1 ? 'submenu' : 'submenus'}
                        </span>
                    )}
                </label>

                {node.children.length > 0 && (
                    <div className="space-y-1.5">
                        {node.children.map((child) =>
                            renderMenuNode(child, depth + 1, [...parentIds, node.id]),
                        )}
                    </div>
                )}
            </div>
        );
    };

    return (
        <AppShell title="Access Level" breadcrumbs={['Settings', 'Access Level']}>
            <Head title="Access Level" />

            <div className="space-y-6">
                {props.flash?.success && (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{props.flash.success}</span>
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-100 text-forest-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                            <KeyRound className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                User Access Level Permissions
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Select a user level and choose which sidebar menu links they are allowed to access.
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/libraries/user-levels"
                        className="inline-flex h-10 items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                        <Shield className="h-4 w-4" />
                        Manage User Levels
                    </Link>
                </div>

                {userLevels.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                            No user levels found. Create user levels first under Libraries &gt; User Level.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-4">
                            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <h3 className="mb-3 px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    User Levels ({userLevels.length})
                                </h3>
                                <div className="space-y-2">
                                    {userLevels.map((level) => {
                                        const isSelected = selectedLevel?.id === level.id;
                                        return (
                                            <button
                                                key={level.id}
                                                type="button"
                                                onClick={() => handleSelectLevel(level)}
                                                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                                                    isSelected
                                                        ? 'border-forest-600 bg-forest-50 shadow-xs dark:border-cyan-500 dark:bg-cyan-950/40'
                                                        : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                                        {level.name}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                            level.is_active
                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                                : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                                        }`}
                                                    >
                                                        {level.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </div>
                                                {level.description && (
                                                    <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                                                        {level.description}
                                                    </p>
                                                )}
                                                <p className="mt-2 text-xs font-semibold text-forest-700 dark:text-cyan-400">
                                                    {level.sidebar_menu_item_ids.length} of {allMenuIds.length} menus allowed
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-8">
                            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                                    <div>
                                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                            Allowed Sidebar Menus for {selectedLevel?.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Selected: {selectedMenuIds.length} of {allMenuIds.length} menu items
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleSelectAll}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                        >
                                            <CheckSquare className="h-3.5 w-3.5" />
                                            Select All
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleClearAll}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                        >
                                            <Square className="h-3.5 w-3.5" />
                                            Clear All
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSave}
                                            disabled={isSaving || !selectedLevel}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-forest-800 disabled:opacity-50 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                                        >
                                            <Save className="h-3.5 w-3.5" />
                                            {isSaving ? 'Saving...' : 'Save Permissions'}
                                        </button>
                                    </div>
                                </div>

                                <div className="relative my-4">
                                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search sidebar menu items..."
                                        className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60"
                                    />
                                </div>

                                <div className="max-h-[62vh] space-y-2 overflow-y-auto pr-1">
                                    {filteredMenuItems.length === 0 ? (
                                        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                            No sidebar menu items match your search.
                                        </p>
                                    ) : (
                                        filteredMenuItems.map((node) => renderMenuNode(node))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppShell>
    );
}

