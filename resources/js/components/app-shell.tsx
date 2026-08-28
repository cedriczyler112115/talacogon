import { PropsWithChildren, ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    BookMarked,
    ChevronDown,
    Clock3,
    ClipboardCheck,
    ClipboardList,
    FileText,
    FolderKanban,
    Hammer,
    HelpCircle,
    Inbox,
    Layers3,
    LayoutDashboard,
    LogOut,
    Map,
    Menu,
    MessagesSquare,
    PackageCheck,
    Ruler,
    Settings2,
    ShieldCheck,
    Sun,
    Moon,
    UserRoundCog,
    Users,
    Boxes,
    BadgeDollarSign,
    FolderTree,
    Wrench,
    Search,
    icons,
    type LucideIcon,
} from 'lucide-react';

type SidebarMenuItem = {
    id: number;
    label: string;
    href?: string | null;
    icon?: string | null;
    badge_text?: string | null;
    badge_cls?: string | null;
    children?: SidebarMenuItem[];
};

type NavigationItem = {
    label: string;
    icon: LucideIcon;
    href?: string;
    badgeText?: string | null;
    badgeClass?: string | null;
    active?: boolean;
    children?: NavigationItem[];
};

type AppShellProps = PropsWithChildren<{
    title: string;
    breadcrumbs: string[];
    actions?: ReactNode;
}>;

type PageProps = {
    url?: string;
    auth?: {
        user?: {
            id: number;
            name: string;
            email: string;
        } | null;
    };
    sidebarMenuItems?: SidebarMenuItem[];
};

const fallbackNavigation: NavigationItem[] = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { label: 'Project Maps', icon: Map, href: '/maps' },
    { label: 'Projects', icon: FolderKanban, href: '/projects' },
    { label: 'Engineering', icon: Wrench, children: [{ label: 'Plans', icon: Layers3 }, { label: 'Specs', icon: FileText }, { label: 'Approvals', icon: ClipboardCheck }] },
    { label: 'Documents', icon: FileText, href: '/documents', children: [{ label: 'Library', icon: FileText }, { label: 'Routing', icon: Inbox }, { label: 'Archive', icon: BookMarked }] },
    { label: 'Plans & Drawings', icon: Layers3 },
    { label: 'Estimates', icon: Ruler },
    { label: 'Procurement', icon: Inbox },
    { label: 'Contracts', icon: BadgeDollarSign },
    { label: 'Work Orders', icon: ClipboardList },
    { label: 'Inspections', icon: ClipboardCheck },
    { label: 'Materials', icon: Boxes },
    { label: 'Equipment', icon: Hammer },
    { label: 'Workforce', icon: Users },
    { label: 'Time Tracking', icon: Clock3 },
    { label: 'Safety', icon: ShieldCheck },
    { label: 'Quality Control', icon: PackageCheck },
    { label: 'Reports', icon: BookMarked },
    { label: 'Analytics', icon: BarChart3 },
    { label: 'Notifications', icon: Bell },
    { label: 'Settings', icon: Settings2 },
];

function resolveIcon(iconName?: string | null): LucideIcon {
    if (!iconName) {
        return LayoutDashboard;
    }

    return (icons[iconName as keyof typeof icons] as LucideIcon | undefined) ?? LayoutDashboard;
}

function normalizeUrl(url?: string): string {
    if (!url) {
        return '';
    }

    const [path] = url.split(/[?#]/, 1);

    return path === '/' ? '/' : path.replace(/\/+$/, '');
}

function buildNavigation(items?: SidebarMenuItem[]): NavigationItem[] {
    if (!items?.length) {
        return fallbackNavigation;
    }

    return items.map((item) => ({
        label: item.label,
        icon: resolveIcon(item.icon),
        href: item.href || undefined,
        badgeText: item.badge_text ?? undefined,
        badgeClass: item.badge_cls ?? undefined,
        children: item.children?.length ? buildNavigation(item.children) : undefined,
    }));
}

export function AppShell({ children, title, breadcrumbs }: AppShellProps) {
    const { props, url } = usePage<PageProps>();
    const user = props.auth?.user;
    const currentUrl = normalizeUrl(url);
    const navigation = useMemo(() => buildNavigation(props.sidebarMenuItems), [props.sidebarMenuItems]);
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('theme') === 'dark' || document.documentElement.classList.contains('dark');
        }
        return false;
    });

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [isDarkMode]);

    const toggleTheme = () => {
        setIsDarkMode((prev) => !prev);
    };

    const breadcrumbText = useMemo(() => breadcrumbs.join(' / '), [breadcrumbs]);
    const logoutForm = useForm({});

    const logout = () => {
        logoutForm.post('/logout', { preserveScroll: true });
    };

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
            <div className="flex min-h-screen">
                <aside
                    className={`fixed inset-y-0 left-0 z-40 flex transform flex-col border-r border-forest-900/20 bg-gradient-to-b from-forest-900 via-forest-800 to-slate-950 text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all duration-300 lg:static ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                        } ${collapsed ? 'lg:w-[76px]' : 'lg:w-[240px]'}`}
                >
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3 py-3">
                        <div className="flex items-center gap-2.5">
                            <img
                                src="/images/logo.png"
                                alt="Municipality of Talacogon seal"
                                className="h-10 w-10 object-contain"
                            />
                            {!collapsed && (
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-brand-100">
                                        Municipality of Talacogon
                                    </p>
                                    <h1 className="text-[13px] font-semibold leading-tight text-brand-50">Engineering Dept.</h1>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setCollapsed((value) => !value)}
                            className="hidden rounded-xl border border-white/10 p-1.5 text-slate-200 hover:bg-white/10 lg:inline-flex"
                            aria-label="Collapse sidebar"
                        >
                            <Menu className="h-4 w-4" />
                        </button>
                    </div>

                    <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
                        {navigation.map((item) => (
                            <SidebarNavItem key={item.label} item={item} collapsed={collapsed} currentUrl={currentUrl} level={0} />
                        ))}
                    </nav>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-30 border-b border-brand-100 dark:border-slate-800 bg-brand-50/90 dark:bg-slate-900/90 backdrop-blur transition-colors">
                        <div className="flex items-center gap-2.5 px-3 py-2.5 lg:px-4">
                            <button
                                type="button"
                                onClick={() => setMobileOpen(true)}
                                className="inline-flex rounded-xl border border-brand-200 dark:border-slate-700 p-2 text-brand-800 dark:text-slate-200 hover:bg-brand-50 dark:hover:bg-slate-800 lg:hidden"
                                aria-label="Open sidebar"
                            >
                                <Menu className="h-4 w-4" />
                            </button>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[10px] font-medium uppercase tracking-[0.24em] text-forest-700 dark:text-brand-300">
                                    {breadcrumbText}
                                </p>
                                <h2 className="truncate text-base font-semibold text-slate-950 dark:text-slate-50">{title}</h2>
                            </div>

                            <div className="hidden min-w-[210px] items-center gap-2 rounded-2xl border border-forest-200 dark:border-slate-700 bg-forest-50 dark:bg-slate-800 px-3 py-1.5 lg:flex">
                                <Search className="h-3.5 w-3.5 text-forest-700 dark:text-slate-300" />
                                <span className="text-xs text-slate-500 dark:text-slate-400">Global search</span>
                            </div>

                            <button type="button" className="rounded-xl border border-brand-200 dark:border-slate-700 p-1.5 text-forest-700 dark:text-slate-300 hover:bg-brand-100 dark:hover:bg-slate-800 transition-colors">
                                <Bell className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" className="rounded-xl border border-brand-200 dark:border-slate-700 p-1.5 text-forest-700 dark:text-slate-300 hover:bg-brand-100 dark:hover:bg-slate-800 transition-colors">
                                <MessagesSquare className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" className="rounded-xl border border-brand-200 dark:border-slate-700 p-1.5 text-forest-700 dark:text-slate-300 hover:bg-brand-100 dark:hover:bg-slate-800 transition-colors">
                                <HelpCircle className="h-3.5 w-3.5" />
                            </button>

                            {/* User Profile Menu & Theme Toggle Button Beside Logged In Name */}
                            <div className="flex items-center gap-2">
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setUserMenuOpen((value) => !value)}
                                        className="inline-flex items-center gap-2 rounded-2xl border border-brand-200 bg-white dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 px-2.5 py-1.5 text-sm font-medium text-slate-800 shadow-xs hover:bg-brand-50 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        <span className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full bg-forest-800 text-[11px] text-brand-50">
                                            {(user?.name ?? 'AD').slice(0, 2).toUpperCase()}
                                        </span>
                                        <span className="hidden sm:inline">{user?.name ?? 'Admin'}</span>
                                        <ChevronDown className="h-3.5 w-3.5" />
                                    </button>

                                    {userMenuOpen && (
                                        <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-brand-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-xl z-50">
                                            <div className="rounded-xl bg-brand-50 dark:bg-slate-800 px-3 py-3">
                                                <p className="text-sm font-semibold text-slate-950 dark:text-slate-100">{user?.name ?? 'Admin'}</p>
                                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{user?.email ?? ''}</p>
                                            </div>

                                            <div className="mt-2 space-y-1">
                                                <Link
                                                    href="/profile"
                                                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800"
                                                    onClick={() => setUserMenuOpen(false)}
                                                >
                                                    <UserRoundCog className="h-4 w-4 text-forest-700" />
                                                    Profile settings
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={logout}
                                                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800"
                                                >
                                                    <LogOut className="h-4 w-4 text-forest-700" />
                                                    Logout
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Theme Toggle Button Beside Logged In Name */}
                                <button
                                    type="button"
                                    onClick={toggleTheme}
                                    className="inline-flex items-center gap-1.5 rounded-2xl border border-brand-200 bg-white dark:bg-slate-900 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs hover:bg-brand-50 dark:hover:bg-slate-800 transition-colors"
                                    title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                                >
                                    {isDarkMode ? (
                                        <>
                                            <Sun className="h-4 w-4 text-amber-400" />
                                            <span className="hidden sm:inline">Light Mode</span>
                                        </>
                                    ) : (
                                        <>
                                            <Moon className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                                            <span className="hidden sm:inline">Dark Mode</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </header>

                    <main className="flex-1 p-3 lg:p-4">{children}</main>
                </div>
            </div>

            {mobileOpen && (
                <div className="fixed inset-0 z-50 bg-forest-950/60 lg:hidden" onClick={() => setMobileOpen(false)}>
                    <div className="h-full w-80 max-w-[85vw]" onClick={(e) => e.stopPropagation()}>
                        <AppShellSidebarClose navigation={navigation} currentUrl={currentUrl} onClose={() => setMobileOpen(false)} />
                    </div>
                </div>
            )}
        </div>
    );
}

function SidebarNavItem({
    item,
    collapsed,
    currentUrl,
    level,
}: {
    item: NavigationItem;
    collapsed: boolean;
    currentUrl: string;
    level: number;
}) {
    const hasChildren = !!item.children?.length;
    const isCurrentRoute = !!item.href && (currentUrl === normalizeUrl(item.href) || currentUrl.startsWith(`${normalizeUrl(item.href)}/`));
    const hasActiveChild = !!item.children?.some((child) => isNavigationItemActive(child, currentUrl));
    const [open, setOpen] = useState(hasActiveChild);

    useEffect(() => {
        if (hasActiveChild) {
            setOpen(true);
        }
    }, [hasActiveChild]);

    const paddingLeft = collapsed ? 'px-3' : level === 0 ? 'px-3' : level === 1 ? 'pl-3 pr-3' : 'pl-3 pr-3';
    const rowClassName = `flex w-full items-center gap-2.5 rounded-2xl py-2 text-left text-sm font-medium transition ${paddingLeft} ${isCurrentRoute || hasActiveChild ? 'bg-brand-300/15 text-brand-50 ring-1 ring-brand-200/20' : 'text-slate-300 hover:bg-white/5 hover:text-white'
        }`;
    const badgeClassName = item.badgeClass ?? 'bg-brand-100 text-brand-800';

    return (
        <div className="group">
            {item.href && !hasChildren ? (
                <Link href={item.href} title={collapsed ? item.label : undefined} className={rowClassName}>
                    <item.icon className="h-4 w-4" />
                    {!collapsed && (
                        <>
                            <span className="min-w-0 flex-1 truncate">{item.label}</span>
                            {item.badgeText && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeClassName}`}>{item.badgeText}</span>}
                        </>
                    )}
                </Link>
            ) : (
                <button
                    type="button"
                    onClick={() => hasChildren && setOpen((value) => !value)}
                    title={collapsed ? item.label : undefined}
                    className={rowClassName}
                    aria-expanded={hasChildren ? open : undefined}
                >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {!collapsed && (
                        <>
                            <span className="min-w-0 flex-1 truncate">{item.label}</span>
                            {item.badgeText && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeClassName}`}>{item.badgeText}</span>}
                        </>
                    )}
                    {!collapsed && hasChildren && (
                        <ChevronDown className={`h-4 w-4 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`} />
                    )}
                </button>
            )}

            {!collapsed && hasChildren && open && (
                <div className="ml-6 mt-1 space-y-1 border-l border-white/10 pl-2.5">
                    {item.children?.map((child) => (
                        <SidebarNavItem key={child.label} item={child} collapsed={collapsed} currentUrl={currentUrl} level={level + 1} />
                    ))}
                </div>
            )}
        </div>
    );
}

function isNavigationItemActive(item: NavigationItem, currentUrl: string): boolean {
    const itemUrl = normalizeUrl(item.href);

    if (itemUrl && (currentUrl === itemUrl || currentUrl.startsWith(`${itemUrl}/`))) {
        return true;
    }

    return item.children?.some((child) => isNavigationItemActive(child, currentUrl)) ?? false;
}

function AppShellSidebarClose({
    navigation,
    currentUrl,
    onClose,
}: {
    navigation: NavigationItem[];
    currentUrl: string;
    onClose: () => void;
}) {
    return (
        <div className="flex h-full flex-col bg-gradient-to-b from-forest-900 via-forest-800 to-slate-950 text-slate-100">
            <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3 py-3">
                <div className="flex items-center gap-2.5">
                    <img
                        src="/images/logo.png"
                        alt="Municipality of Talacogon seal"
                        className="h-10 w-10 object-contain"
                    />
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-brand-100">
                            Municipality of Talacogon
                        </p>
                        <h1 className="text-[13px] font-semibold leading-tight text-brand-50">Engineering Dept.</h1>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-white/10 px-2.5 py-1.5 text-sm hover:bg-white/10"
                >
                    Close
                </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
                {navigation.map((item) => (
                    <SidebarNavItem key={item.label} item={item} collapsed={false} currentUrl={currentUrl} level={0} />
                ))}
            </nav>
        </div>
    );
}
