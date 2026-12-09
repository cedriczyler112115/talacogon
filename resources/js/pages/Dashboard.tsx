import { Head, Link } from '@inertiajs/react';
import L from 'leaflet';
import {
    ArrowUpRight,
    Building2,
    CheckCircle2,
    Clock,
    FileCheck2,
    FilePlus2,
    FileText,
    Globe,
    Layers,
    ListChecks,
    MapPin,
    Pencil,
    TrendingUp,
    UserCheck,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { AppShell } from '@/components/app-shell';
import {
    detectFileKind,
    FilePreviewModal,
    FileThumbnailCard,
    type FilePreviewPayload,
} from '@/components/file-preview-thumbnail';
import { formatBirthdate, formatClientAge } from '@/pages/Permit/RegisterClient';

type DashboardStats = {
    total_applications: number;
    this_month_applications: number;
    on_process_count: number;
    approved_count: number;
    rejected_count: number;
    registered_clients: number;
    geotagged_count: number;
    uploaded_documents: number;
};

type StatusBreakdownItem = {
    name: string;
    color?: string | null;
    count: number;
};

type PermitTypeBreakdownItem = {
    name: string;
    code?: string | null;
    wizard_steps_count: number;
    count: number;
};

type StepPipelineItem = {
    step_number: number;
    step_name: string;
    completed: boolean;
    count: number;
};

type MonthlyTrendItem = {
    key: string;
    label: string;
    short_label: string;
    total: number;
    approved: number;
};

type BarangayCountItem = {
    name: string;
    total: number;
    geotagged: number;
};

type SimpleCountItem = {
    name: string;
    count: number;
};

type RecentApplicationItem = {
    id: number;
    application_number: string;
    project_title?: string | null;
    permit_type?: string | null;
    construction_barangay: string;
    construction_latitude?: number | null;
    construction_longitude?: number | null;
    status: string;
    current_step_number?: number;
    current_step_name?: string | null;
    current_step_completed?: boolean;
    created_at: string;
    client?: {
        id: number;
        last_name: string;
        first_name: string;
        middle_initial?: string | null;
    } | null;
};

type GeotaggedSiteItem = {
    id: number;
    permit_client_id: number;
    application_number: string;
    project_title?: string | null;
    permit_type?: string | null;
    scope_of_work?: string | null;
    occupancy_type?: string | null;
    lot_no?: string | null;
    blk_no?: string | null;
    tct_no?: string | null;
    tax_dec_no?: string | null;
    construction_street?: string | null;
    construction_barangay: string;
    construction_city_municipality: string;
    construction_province: string;
    construction_latitude: number;
    construction_longitude: number;
    status: string;
    current_step_number?: number;
    current_step_name?: string | null;
    current_step_completed?: boolean;
    created_at: string;
    wizard_data?: Record<string, unknown> | null;
    client?: {
        id: number;
        last_name: string;
        first_name: string;
        middle_initial?: string | null;
        tin?: string | null;
        birthdate?: string | null;
        age?: number | null;
        email?: string | null;
        contact_number?: string | null;
        barangay?: string | null;
        city_municipality?: string | null;
    } | null;
};

type Props = {
    stats: DashboardStats;
    statusColors?: Record<string, string | null>;
    statusBreakdown: StatusBreakdownItem[];
    permitTypeBreakdown: PermitTypeBreakdownItem[];
    stepPipelineBreakdown: StepPipelineItem[];
    monthlyTrend: MonthlyTrendItem[];
    topBarangays: BarangayCountItem[];
    scopeBreakdown: SimpleCountItem[];
    occupancyBreakdown: SimpleCountItem[];
    recentApplications: RecentApplicationItem[];
    geotaggedSites: GeotaggedSiteItem[];
};

const TALACOGON_CENTER: [number, number] = [8.4069, 125.7951];

const fallbackStatusClasses: Record<string, string> = {
    'On-Process': 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    'For Review': 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    'For Inspection': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    Approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    Released: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
    Rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
};

function createSiteMarkerIcon(color: string) {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28">
            <path fill="${color}" stroke="#ffffff" stroke-width="1.6" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            <circle cx="12" cy="9" r="2.6" fill="#ffffff"/>
        </svg>
    `;

    return L.divIcon({
        html: svg,
        className: 'dashboard-permit-site-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -26],
    });
}

function formatApplicantName(client?: RecentApplicationItem['client']): string {
    if (!client) {
        return '—';
    }

    return `${client.last_name}, ${client.first_name}${client.middle_initial ? ` ${client.middle_initial}` : ''}`;
}

function percentage(part: number, total: number): number {
    if (total <= 0) {
        return 0;
    }

    return Math.round((part / total) * 100);
}

export default function Dashboard({
    stats,
    statusColors = {},
    statusBreakdown,
    permitTypeBreakdown,
    stepPipelineBreakdown,
    monthlyTrend,
    topBarangays,
    scopeBreakdown,
    occupancyBreakdown,
    recentApplications,
    geotaggedSites,
}: Props) {
    const [mapLayer, setMapLayer] = useState<'satellite' | 'streets'>('streets');
    const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(Math.max(0, monthlyTrend.length - 1));
    const [selectedSite, setSelectedSite] = useState<GeotaggedSiteItem | null>(null);
    const [loadingSiteDetails, setLoadingSiteDetails] = useState(false);
    const [previewFile, setPreviewFile] = useState<FilePreviewPayload | null>(null);

    const openSiteDetails = async (site: GeotaggedSiteItem) => {
        setSelectedSite(site);

        if (site.wizard_data !== undefined) {
            setLoadingSiteDetails(false);

            return;
        }

        setLoadingSiteDetails(true);
        try {
            const response = await fetch(`/permit/filing/applications/${site.id}`, {
                headers: { Accept: 'application/json' },
            });

            if (response.ok) {
                const payload = (await response.json()) as {
                    wizard_data?: Record<string, unknown> | null;
                };

                setSelectedSite((current) =>
                    current && current.id === site.id
                        ? { ...current, wizard_data: payload.wizard_data ?? {} }
                        : current,
                );
            }
        } finally {
            setLoadingSiteDetails(false);
        }
    };

    const approvalRate = percentage(stats.approved_count, stats.total_applications);
    const geotagRate = percentage(stats.geotagged_count, stats.total_applications);
    const maxMonthlyTotal = Math.max(1, ...monthlyTrend.map((m) => m.total));
    const activeMonth = monthlyTrend[selectedMonthIdx] ?? monthlyTrend[monthlyTrend.length - 1];

    const mapCenter: [number, number] = useMemo(() => {
        if (geotaggedSites.length > 0) {
            return [Number(geotaggedSites[0].construction_latitude), Number(geotaggedSites[0].construction_longitude)];
        }

        return TALACOGON_CENTER;
    }, [geotaggedSites]);

    const kpiCards = [
        {
            label: 'Total Permit Applications',
            value: stats.total_applications.toLocaleString(),
            badge: `+${stats.this_month_applications} this month`,
            desc: 'All filed building & related permits',
            icon: FileText,
            accent: 'border-l-forest-700 dark:border-l-cyan-500',
            badgeCls: 'bg-forest-100 text-forest-800 dark:bg-cyan-950/70 dark:text-cyan-300',
        },
        {
            label: 'In-Process Applications',
            value: stats.on_process_count.toLocaleString(),
            badge: `${percentage(stats.on_process_count, stats.total_applications)}% active`,
            desc: 'Pending review, inspection, or steps',
            icon: Clock,
            accent: 'border-l-amber-500',
            badgeCls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
        },
        {
            label: 'Approved & Released',
            value: stats.approved_count.toLocaleString(),
            badge: `${approvalRate}% approval`,
            desc: stats.rejected_count > 0 ? `${stats.rejected_count} rejected application(s)` : 'Completed permit issuances',
            icon: CheckCircle2,
            accent: 'border-l-emerald-600',
            badgeCls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
        },
        {
            label: 'Clients, Docs & Geotags',
            value: stats.registered_clients.toLocaleString(),
            badge: `${geotagRate}% geotagged`,
            desc: `${stats.uploaded_documents} file(s) · ${stats.geotagged_count} pinned site(s)`,
            icon: Users,
            accent: 'border-l-sky-600',
            badgeCls: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
        },
    ];

    return (
        <AppShell title="Dashboard" breadcrumbs={['Home', 'Dashboard']}>
            <Head title="Dashboard - Building & Permit Processing" />

            <div className="space-y-5">
                {/* Header Banner */}
                <section className="overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 p-5 text-white shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                                <FileCheck2 className="h-6 w-6 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Office of the Building Official · Talacogon
                                </p>
                                <h2 className="text-xl font-bold text-white">
                                    Building &amp; Related Permits Dashboard
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-300">
                                    Live overview of permit applications, processing statuses, wizard step progress, uploaded requirements, and geotagged sites.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href="/permit/register/create"
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
                            >
                                <UserPlus className="h-3.5 w-3.5" />
                                Register Client
                            </Link>
                            <Link
                                href="/permit/filing"
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-300 px-4 text-xs font-semibold text-slate-950 shadow-xs transition hover:bg-brand-200"
                            >
                                <FilePlus2 className="h-3.5 w-3.5" />
                                File / Search Permits
                            </Link>
                        </div>
                    </div>
                </section>

                {/* 4 Live KPI Cards */}
                <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    {kpiCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <div
                                key={card.label}
                                className={`rounded-2xl border border-slate-200 border-l-4 bg-white p-4 shadow-2xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${card.accent}`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        {card.label}
                                    </span>
                                    <div className="rounded-xl bg-slate-100 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                        <Icon className="h-4 w-4" />
                                    </div>
                                </div>
                                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                                    <h3 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
                                        {card.value}
                                    </h3>
                                    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${card.badgeCls}`}>
                                        <ArrowUpRight className="h-3 w-3" />
                                        {card.badge}
                                    </span>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{card.desc}</p>
                            </div>
                        );
                    })}
                </section>

                {/* Breakdown Grid: Permit Types, Processing Status, Wizard Step Pipeline */}
                <section className="grid gap-4 lg:grid-cols-3">
                    {/* Permit Types Breakdown */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <Layers className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Applications by Permit Type
                                </h3>
                            </div>
                            <Link
                                href="/libraries/permit-types"
                                className="text-[11px] font-semibold text-forest-700 hover:underline dark:text-cyan-400"
                            >
                                Manage
                            </Link>
                        </div>

                        <div className="mt-3.5 space-y-3">
                            {permitTypeBreakdown.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                                    No permit types configured yet.
                                </p>
                            ) : (
                                permitTypeBreakdown.map((item) => {
                                    const pct = percentage(item.count, stats.total_applications);
                                    return (
                                        <div key={item.name} className="space-y-1.5">
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <div className="flex min-w-0 items-center gap-2">
                                                    {item.code && (
                                                        <span className="inline-flex rounded-md border border-forest-200 bg-forest-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                            {item.code}
                                                        </span>
                                                    )}
                                                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                                                        {item.name}
                                                    </span>
                                                </div>
                                                <span className="shrink-0 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                    {item.count} ({pct}%)
                                                </span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                <div
                                                    className="h-full rounded-full bg-forest-700 transition-all dark:bg-cyan-500"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Processing Status Breakdown */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Applications by Status
                                </h3>
                            </div>
                            <Link
                                href="/libraries/permit-statuses"
                                className="text-[11px] font-semibold text-forest-700 hover:underline dark:text-cyan-400"
                            >
                                Configure
                            </Link>
                        </div>

                        <div className="mt-3.5 space-y-3">
                            {statusBreakdown.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                                    No statuses configured yet.
                                </p>
                            ) : (
                                statusBreakdown.map((item) => {
                                    const pct = percentage(item.count, stats.total_applications);
                                    const dotColor = item.color || '#64748b';
                                    return (
                                        <div key={item.name} className="space-y-1.5">
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <span
                                                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                        style={{ backgroundColor: dotColor }}
                                                    />
                                                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                                                        {item.name}
                                                    </span>
                                                </div>
                                                <span className="shrink-0 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                    {item.count} ({pct}%)
                                                </span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                <div
                                                    className="h-full rounded-full transition-all"
                                                    style={{
                                                        width: `${pct}%`,
                                                        backgroundColor: dotColor,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Wizard Step Pipeline */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <ListChecks className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Wizard Step Progress
                                </h3>
                            </div>
                            <Link
                                href="/libraries/permit-wizards"
                                className="text-[11px] font-semibold text-forest-700 hover:underline dark:text-cyan-400"
                            >
                                Builder
                            </Link>
                        </div>

                        <div className="mt-3.5 space-y-2.5">
                            {stepPipelineBreakdown.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                                    No wizard step tracking recorded yet.
                                </p>
                            ) : (
                                stepPipelineBreakdown.map((step, idx) => (
                                    <div
                                        key={`${step.step_number}-${step.step_name}-${step.completed}-${idx}`}
                                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/40"
                                    >
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span
                                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${
                                                    step.completed
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-amber-500 text-white'
                                                }`}
                                            >
                                                {step.step_number}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                                    {step.step_name}
                                                </p>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                                    {step.completed ? 'All mandatory fields completed' : 'Awaiting required step fields'}
                                                </p>
                                            </div>
                                        </div>

                                        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                                            {step.count}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </section>

                {/* Monthly Trend + Top Barangays + Classifications */}
                <section className="grid gap-4 lg:grid-cols-12">
                    {/* Monthly Filings Trend */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    6-Month Filing Volume
                                </h3>
                            </div>
                            {activeMonth && (
                                <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                    {activeMonth.label}: {activeMonth.total} filed
                                </span>
                            )}
                        </div>

                        <div className="mt-4 flex h-44 items-end gap-2.5 pt-2">
                            {monthlyTrend.map((month, idx) => {
                                const barHeightPct = Math.max(6, Math.round((month.total / maxMonthlyTotal) * 100));
                                const approvedHeightPct =
                                    month.total > 0 ? Math.round((month.approved / maxMonthlyTotal) * 100) : 0;
                                const isSelected = idx === selectedMonthIdx;

                                return (
                                    <button
                                        key={month.key}
                                        type="button"
                                        onClick={() => setSelectedMonthIdx(idx)}
                                        className="group flex flex-1 flex-col items-center gap-1.5 text-center"
                                    >
                                        <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                            {month.total}
                                        </span>
                                        <div className="relative flex h-28 w-full items-end justify-center gap-1 rounded-xl bg-slate-50 px-1.5 py-1.5 dark:bg-slate-950/50">
                                            <div
                                                className={`w-1/2 rounded-t-md transition-all ${
                                                    isSelected
                                                        ? 'bg-forest-700 dark:bg-cyan-500'
                                                        : 'bg-forest-500/80 group-hover:bg-forest-600 dark:bg-cyan-600/80'
                                                }`}
                                                style={{ height: month.total > 0 ? `${barHeightPct}%` : '4px' }}
                                                title={`${month.label}: ${month.total} filed`}
                                            />
                                            <div
                                                className="w-1/2 rounded-t-md bg-emerald-500/85 transition-all"
                                                style={{ height: month.approved > 0 ? `${Math.max(6, approvedHeightPct)}%` : '4px' }}
                                                title={`${month.label}: ${month.approved} approved/released`}
                                            />
                                        </div>
                                        <span
                                            className={`text-[11px] font-semibold ${
                                                isSelected
                                                    ? 'text-forest-800 dark:text-cyan-300'
                                                    : 'text-slate-500 dark:text-slate-400'
                                            }`}
                                        >
                                            {month.short_label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-3 flex items-center justify-center gap-4 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-forest-700 dark:bg-cyan-500" />
                                Filed Permits
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                                Approved / Released
                            </span>
                        </div>
                    </div>

                    {/* Top Barangays */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Permits by Barangay
                                </h3>
                            </div>
                            <span className="text-[11px] text-slate-400">Top locations</span>
                        </div>

                        <div className="mt-3 space-y-2">
                            {topBarangays.length === 0 ? (
                                <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                                    No barangay filings recorded yet.
                                </p>
                            ) : (
                                topBarangays.map((brgy) => (
                                    <div
                                        key={brgy.name}
                                        className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                                    >
                                        <span className="font-medium text-slate-800 dark:text-slate-200">
                                            Brgy. {brgy.name}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            {brgy.geotagged > 0 && (
                                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                    {brgy.geotagged} pinned
                                                </span>
                                            )}
                                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                                                {brgy.total}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Scope of Work & Occupancy Mix */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                            <Building2 className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                            <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                Scope &amp; Occupancy Mix
                            </h3>
                        </div>

                        <div className="mt-3 space-y-4">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Scope of Work
                                </p>
                                {scopeBreakdown.length === 0 ? (
                                    <p className="mt-1 text-xs text-slate-500">No data yet.</p>
                                ) : (
                                    <div className="mt-1.5 space-y-1.5">
                                        {scopeBreakdown.map((item) => (
                                            <div key={item.name} className="flex items-center justify-between text-xs">
                                                <span className="truncate text-slate-700 dark:text-slate-300">{item.name}</span>
                                                <span className="ml-2 font-mono font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.count}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Occupancy Classification
                                </p>
                                {occupancyBreakdown.length === 0 ? (
                                    <p className="mt-1 text-xs text-slate-500">No data yet.</p>
                                ) : (
                                    <div className="mt-1.5 space-y-1.5">
                                        {occupancyBreakdown.map((item) => (
                                            <div key={item.name} className="flex items-center justify-between text-xs">
                                                <span className="truncate text-slate-700 dark:text-slate-300">{item.name}</span>
                                                <span className="ml-2 font-mono font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.count}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Geotagged Construction Map & Recent Permit Applications */}
                <section className="grid gap-4 lg:grid-cols-12">
                    {/* Geotagged Permit Sites Map */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Geotagged Permit Sites ({geotaggedSites.length})
                                </h3>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setMapLayer('streets')}
                                    className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold ${
                                        mapLayer === 'streets'
                                            ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                >
                                    <Layers className="h-3 w-3" />
                                    Streets
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMapLayer('satellite')}
                                    className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold ${
                                        mapLayer === 'satellite'
                                            ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                >
                                    <Globe className="h-3 w-3" />
                                    Satellite
                                </button>
                            </div>
                        </div>

                        <div className="mt-3 h-80 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
                            <MapContainer center={mapCenter} zoom={geotaggedSites.length > 0 ? 14 : 13} className="z-0 h-full w-full">
                                {mapLayer === 'satellite' ? (
                                    <>
                                        <TileLayer
                                            key="dash-sat"
                                            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                                            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                        />
                                        <TileLayer
                                            key="dash-sat-lbl"
                                            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                                        />
                                    </>
                                ) : (
                                    <TileLayer
                                        key="dash-osm"
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                )}

                                {geotaggedSites.map((site) => {
                                    const pinColor = statusColors[site.status] || '#2d4b18';
                                    return (
                                        <Marker
                                            key={site.id}
                                            position={[Number(site.construction_latitude), Number(site.construction_longitude)]}
                                            icon={createSiteMarkerIcon(pinColor)}
                                            eventHandlers={{
                                                click: () => {
                                                    void openSiteDetails(site);
                                                },
                                            }}
                                        >
                                            <Popup>
                                                <div className="space-y-1 text-xs">
                                                    <p className="font-mono font-bold text-slate-900">{site.application_number}</p>
                                                    <p className="font-semibold text-slate-800">
                                                        {site.project_title || site.permit_type || 'Permit Application'}
                                                    </p>
                                                    <p className="text-slate-600">
                                                        {[site.construction_street, `Brgy. ${site.construction_barangay}`]
                                                            .filter(Boolean)
                                                            .join(', ')}
                                                    </p>
                                                    <p className="text-[11px] font-semibold text-forest-700">Status: {site.status}</p>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            void openSiteDetails(site);
                                                        }}
                                                        className="inline-block font-semibold text-forest-700 underline"
                                                    >
                                                        View Application Details
                                                    </button>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                })}
                            </MapContainer>
                        </div>
                    </div>

                    {/* Recent Permit Applications */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Recent Permit Applications
                                </h3>
                            </div>
                            <Link
                                href="/permit/filing"
                                className="text-xs font-semibold text-forest-700 hover:underline dark:text-cyan-400"
                            >
                                View All Permits &rarr;
                            </Link>
                        </div>

                        <div className="mt-3 overflow-x-auto">
                            {recentApplications.length === 0 ? (
                                <div className="py-12 text-center">
                                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                        No permit applications filed yet.
                                    </p>
                                    <Link
                                        href="/permit/filing"
                                        className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-xs font-semibold text-white hover:bg-forest-600"
                                    >
                                        <FilePlus2 className="h-3.5 w-3.5" />
                                        Apply Permit
                                    </Link>
                                </div>
                            ) : (
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-100 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                                            <th className="py-2 pr-3">Application No.</th>
                                            <th className="py-2 pr-3">Applicant &amp; Project</th>
                                            <th className="py-2 pr-3">Barangay</th>
                                            <th className="py-2 pr-3">Status &amp; Step</th>
                                            <th className="py-2 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {recentApplications.map((app) => {
                                            const badgeClass =
                                                fallbackStatusClasses[app.status] ??
                                                'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
                                            return (
                                                <tr key={app.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                                    <td className="py-2.5 pr-3">
                                                        <span className="inline-flex rounded-lg border border-forest-200 bg-forest-50 px-2 py-0.5 font-mono text-[11px] font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                            {app.application_number}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                                                            {formatApplicantName(app.client)}
                                                        </div>
                                                        <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                            {app.project_title || app.permit_type || 'Permit Application'}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                                                        {app.construction_barangay}
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <div className="flex flex-col items-start gap-1">
                                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                                                                {statusColors[app.status] && (
                                                                    <span
                                                                        className="h-2 w-2 rounded-full"
                                                                        style={{ backgroundColor: statusColors[app.status] ?? undefined }}
                                                                    />
                                                                )}
                                                                {app.status}
                                                            </span>
                                                            {app.current_step_name && (
                                                                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                    Step {app.current_step_number}: {app.current_step_name}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 text-right">
                                                        <Link
                                                            href={`/permit/filing/applications/${app.id}/edit`}
                                                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-forest-200 bg-forest-50 px-2.5 text-[11px] font-semibold text-forest-800 hover:bg-forest-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300"
                                                        >
                                                            <Pencil className="h-3 w-3" />
                                                            Open
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </section>
            </div>

            {/* Application Details Modal when Pin is Clicked */}
            {selectedSite && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                    onClick={() => setSelectedSite(null)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex rounded-xl border border-forest-200 bg-forest-50 px-2.5 py-0.5 font-mono text-xs font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                        {selectedSite.application_number}
                                    </span>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            fallbackStatusClasses[selectedSite.status] ??
                                            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                        }`}
                                    >
                                        {statusColors[selectedSite.status] && (
                                            <span
                                                className="h-2 w-2 rounded-full"
                                                style={{ backgroundColor: statusColors[selectedSite.status] ?? undefined }}
                                            />
                                        )}
                                        {selectedSite.status}
                                    </span>
                                    {selectedSite.current_step_name && (
                                        <span className="inline-flex rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800 dark:bg-cyan-950/50 dark:text-cyan-300">
                                            Step {selectedSite.current_step_number}: {selectedSite.current_step_name}
                                        </span>
                                    )}
                                </div>
                                <h3 className="mt-2 text-lg font-semibold text-slate-950 dark:text-slate-100">
                                    {selectedSite.project_title || selectedSite.permit_type || 'Permit Application'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSite(null)}
                                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                aria-label="Close application details"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-4 p-5">
                            {selectedSite.client && (
                                <DetailGroup title="1. Owner / Applicant" icon={<UserCheck className="h-4 w-4" />}>
                                    <DetailItem label="Owner / Applicant" value={formatApplicantName(selectedSite.client)} />
                                    <DetailItem label="TIN" value={selectedSite.client.tin} />
                                    <DetailItem label="Date of Birth" value={formatBirthdate(selectedSite.client.birthdate)} />
                                    <DetailItem
                                        label="Age"
                                        value={formatClientAge(selectedSite.client.birthdate, selectedSite.client.age)}
                                    />
                                    <DetailItem label="Email Address" value={selectedSite.client.email} />
                                    <DetailItem label="Contact Number" value={selectedSite.client.contact_number} />
                                    <DetailItem
                                        label="Address"
                                        value={[selectedSite.client.barangay, selectedSite.client.city_municipality]
                                            .filter(Boolean)
                                            .join(', ')}
                                    />
                                </DetailGroup>
                            )}

                            <DetailGroup title="2. Application Details" icon={<FileText className="h-4 w-4" />}>
                                <DetailItem label="Project Title" value={selectedSite.project_title} />
                                <DetailItem label="Permit Type" value={selectedSite.permit_type} />
                                <DetailItem label="Scope of Work" value={selectedSite.scope_of_work} />
                                <DetailItem label="Occupancy Type" value={selectedSite.occupancy_type} />
                                <DetailItem label="Status" value={selectedSite.status} />
                            </DetailGroup>

                            <DetailGroup title="3. Location of Construction" icon={<Building2 className="h-4 w-4" />}>
                                <DetailItem label="Lot No." value={selectedSite.lot_no} />
                                <DetailItem label="Blk No." value={selectedSite.blk_no} />
                                <DetailItem label="TCT No." value={selectedSite.tct_no} />
                                <DetailItem label="Current Tax Dec No." value={selectedSite.tax_dec_no} />
                                <DetailItem label="Street" value={selectedSite.construction_street} />
                                <DetailItem label="Barangay" value={selectedSite.construction_barangay} />
                                <DetailItem label="City / Municipality" value={selectedSite.construction_city_municipality} />
                                <DetailItem label="Province" value={selectedSite.construction_province} />
                                <DetailItem label="Latitude" value={Number(selectedSite.construction_latitude).toFixed(7)} />
                                <DetailItem label="Longitude" value={Number(selectedSite.construction_longitude).toFixed(7)} />
                            </DetailGroup>

                            {loadingSiteDetails ? (
                                <div className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                                    <div className="h-4 w-44 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                                    <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
                                </div>
                            ) : (
                                selectedSite.wizard_data &&
                                Object.keys(selectedSite.wizard_data).length > 0 && (
                                    <DetailGroup title="4. Permit Type Requirements" icon={<ListChecks className="h-4 w-4" />}>
                                        {Object.entries(selectedSite.wizard_data).map(([key, value]) => {
                                            const label = key.replace(/_/g, ' ');
                                            if (typeof value === 'object' && value !== null && 'url' in value) {
                                                const fileVal = value as { name?: string; url?: string; mime_type?: string | null };
                                                const previewKind = detectFileKind(
                                                    fileVal.name ?? fileVal.url,
                                                    fileVal.mime_type ?? undefined,
                                                );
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
                                onClick={() => setSelectedSite(null)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Close
                            </button>
                            <Link
                                href={`/permit/filing/applications/${selectedSite.id}/edit`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 text-xs font-semibold text-brand-50 hover:bg-forest-600 dark:bg-emerald-600 dark:text-white"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Application
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            <FilePreviewModal preview={previewFile} onClose={() => setPreviewFile(null)} />
        </AppShell>
    );
}

function DetailGroup({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
    return (
        <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-700 dark:text-cyan-400">
                {icon}
                <span>{title}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">{children}</div>
        </div>
    );
}

function DetailItem({ label, value }: { label: string; value?: string | null }) {
    return (
        <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>
            <p className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-200">{value || '—'}</p>
        </div>
    );
}
