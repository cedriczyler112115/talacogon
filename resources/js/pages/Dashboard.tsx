import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { AppShell } from '@/components/app-shell';
import {
    Activity,
    ArrowUpRight,
    BarChart3,
    CheckCircle2,
    ClipboardList,
    Clock,
    DollarSign,
    FileText,
    FolderKanban,
    HardHat,
    LineChart,
    Map,
    MapPin,
    PieChart,
    TrendingUp,
    Truck,
} from 'lucide-react';

function LguEngineeringAnalytics() {
    const [analyticsTab, setAnalyticsTab] = useState<'workflow' | 'capex' | 'barangay' | 'fleet'>('workflow');
    const [activeMonthIndex, setActiveMonthIndex] = useState<number>(7); // Default to August
    const [selectedBarangayIdx, setSelectedBarangayIdx] = useState<number>(0);

    // 1. Transaction Workflow Data
    const monthlyData = [
        { month: 'Jan', applications: 142, approved: 128, inspections: 64, revenue: '₱385,000', backlog: 14 },
        { month: 'Feb', applications: 168, approved: 154, inspections: 72, revenue: '₱420,000', backlog: 14 },
        { month: 'Mar', applications: 195, approved: 180, inspections: 88, revenue: '₱510,000', backlog: 15 },
        { month: 'Apr', applications: 210, approved: 198, inspections: 95, revenue: '₱545,000', backlog: 12 },
        { month: 'May', applications: 245, approved: 232, inspections: 110, revenue: '₱630,000', backlog: 13 },
        { month: 'Jun', applications: 280, approved: 265, inspections: 130, revenue: '₱715,000', backlog: 15 },
        { month: 'Jul', applications: 260, approved: 248, inspections: 118, revenue: '₱680,000', backlog: 12 },
        { month: 'Aug', applications: 310, approved: 295, inspections: 142, revenue: '₱825,000', backlog: 15 },
        { month: 'Sep', applications: 335, approved: 320, inspections: 155, revenue: '₱890,000', backlog: 15 },
        { month: 'Oct', applications: 350, approved: 338, inspections: 162, revenue: '₱940,000', backlog: 12 },
        { month: 'Nov', applications: 375, approved: 360, inspections: 175, revenue: '₱995,000', backlog: 15 },
        { month: 'Dec', applications: 410, approved: 395, inspections: 190, revenue: '₱1,120,000', backlog: 15 },
    ];

    const transactionTypes = [
        { title: 'Building Permits & Structural Clearances', total: 1240, approved: 1180, pending: 60, avgDays: '3.1 days', share: 38, barColor: '#10b981' },
        { title: 'Public Works & Infrastructure Orders', total: 840, approved: 790, pending: 50, avgDays: '4.2 days', share: 26, barColor: '#d4aa00' },
        { title: 'Certificate of Occupancy & Inspection', total: 580, approved: 560, pending: 20, avgDays: '2.5 days', share: 18, barColor: '#0284c7' },
        { title: 'Barangay Road & Bridge Maintenance', total: 390, approved: 365, pending: 25, avgDays: '3.8 days', share: 12, barColor: '#a855f7' },
        { title: 'Heavy Equipment Rental & Usage', total: 195, approved: 190, pending: 5, avgDays: '1.8 days', share: 6, barColor: '#f59e0b' },
    ];

    // 2. LGU CAPEX Budget Data
    const capexSectors = [
        { name: 'Flood Control & River Protection Dikes', allocated: 48.5, expended: 43.6, status: '90.0% Disbursed', color: '#10b981' },
        { name: 'Barangay Concrete Roads & Farm-to-Market Paving', allocated: 38.0, expended: 34.2, status: '90.0% Disbursed', color: '#d4aa00' },
        { name: 'Municipal Evacuation Centers & Multi-Purpose Halls', allocated: 26.4, expended: 23.2, status: '87.8% Disbursed', color: '#0284c7' },
        { name: 'Public Waterworks & Drainage Network Upgrades', allocated: 19.2, expended: 16.8, status: '87.5% Disbursed', color: '#a855f7' },
        { name: 'Solar Streetlighting & District Electrification', allocated: 14.0, expended: 13.3, status: '95.0% Disbursed', color: '#f59e0b' },
    ];

    // 3. Barangay Infrastructure Data
    const barangayProjects = [
        { name: 'San Nicolas', completed: 8, ongoing: 4, proposed: 2, totalValue: '₱24.2M' },
        { name: 'Zillovia', completed: 6, ongoing: 3, proposed: 1, totalValue: '₱18.5M' },
        { name: 'Causwagan', completed: 7, ongoing: 2, proposed: 2, totalValue: '₱16.8M' },
        { name: 'Sabang Gibong', completed: 5, ongoing: 4, proposed: 3, totalValue: '₱21.4M' },
        { name: 'Del Monte', completed: 6, ongoing: 2, proposed: 1, totalValue: '₱14.2M' },
        { name: 'Zamora', completed: 5, ongoing: 3, proposed: 1, totalValue: '₱12.6M' },
        { name: 'Batucan', completed: 4, ongoing: 2, proposed: 2, totalValue: '₱10.8M' },
        { name: 'San Isidro', completed: 5, ongoing: 1, proposed: 1, totalValue: '₱9.5M' },
    ];

    // 4. Equipment Motorpool Fleet Data
    const fleetEquipment = [
        { category: 'Heavy Dump Trucks', operational: 9, total: 10, availability: 90, status: 'Optimal', fuelEfficiency: '8.4 km/L' },
        { category: 'Hydraulic Crawler Excavators', operational: 5, total: 6, availability: 83, status: 'Good', fuelEfficiency: '14.2 L/hr' },
        { category: 'Motor Graders (Road Paving)', operational: 4, total: 4, availability: 100, status: 'Optimal', fuelEfficiency: '11.5 L/hr' },
        { category: 'Vibratory Tandem Road Rollers', operational: 4, total: 4, availability: 100, status: 'Optimal', fuelEfficiency: '9.8 L/hr' },
        { category: 'Wheel Backhoe Loaders', operational: 2, total: 3, availability: 66, status: 'Under Maintenance', fuelEfficiency: '7.6 L/hr' },
    ];

    const keySignals = [
        { label: 'Total YTD Applications', value: '3,280', change: '+18.4% YoY', positive: true, icon: FileText, desc: '16 Barangays served' },
        { label: 'Approved Permits Issued', value: '3,115', change: '95.0% Approval', positive: true, icon: CheckCircle2, desc: 'Fully processed & compliant' },
        { label: 'Avg SLA Processing Time', value: '3.1 Days', change: '-24% turnaround', positive: true, icon: Clock, desc: 'SLA target: <= 5.0 days' },
        { label: 'Total Fees & Revenues', value: '₱8.64M', change: '+21.5% target', positive: true, icon: TrendingUp, desc: 'Collected YTD 2026' },
    ];

    const activeMonthData = monthlyData[activeMonthIndex];

    // SVG Graph 1 Calculations
    const graphWidth = 700;
    const graphHeight = 220;
    const paddingX = 40;
    const paddingY = 25;
    const maxVal = 450;

    const getX = (index: number) => paddingX + (index * (graphWidth - paddingX * 2)) / (monthlyData.length - 1);
    const getY = (val: number) => graphHeight - paddingY - (val / maxVal) * (graphHeight - paddingY * 2);

    const appPoints = monthlyData.map((d, i) => `${getX(i)},${getY(d.applications)}`).join(' ');
    const appAreaPoints = `${getX(0)},${graphHeight - paddingY} ${appPoints} ${getX(monthlyData.length - 1)},${graphHeight - paddingY}`;
    const approvedPoints = monthlyData.map((d, i) => `${getX(i)},${getY(d.approved)}`).join(' ');
    const approvedAreaPoints = `${getX(0)},${graphHeight - paddingY} ${approvedPoints} ${getX(monthlyData.length - 1)},${graphHeight - paddingY}`;
    const inspectPoints = monthlyData.map((d, i) => `${getX(i)},${getY(d.inspections)}`).join(' ');

    return (
        <div className="space-y-5">
            {/* Top Operational Key Signals Banner */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {keySignals.map((sig) => {
                    const Icon = sig.icon;
                    return (
                        <div key={sig.label} className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs hover:shadow-md transition-all">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{sig.label}</span>
                                <div className="rounded-xl bg-brand-50 dark:bg-slate-800 p-2 text-brand-700 dark:text-brand-300">
                                    <Icon className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="mt-2.5 flex items-baseline justify-between">
                                <h4 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">{sig.value}</h4>
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                    <ArrowUpRight className="h-3 w-3" />
                                    {sig.change}
                                </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{sig.desc}</p>
                        </div>
                    );
                })}
            </div>

            {/* Interactive Engineering Analytics Multi-Graph Card */}
            <div className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4">
                {/* Header & Graph Selector Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                                <LineChart className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                                Engineering Analytics & Operational Intelligence
                            </h3>
                            <span className="rounded-full bg-forest-100 dark:bg-forest-950 px-2.5 py-0.5 text-[10px] font-bold text-forest-800 dark:text-forest-300">
                                4 Live Graphs
                            </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            Comprehensive real-time analytics for LGU permits, CAPEX fund utilization, barangay project distribution, and equipment motorpool.
                        </p>
                    </div>

                    {/* Graph Switcher Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={() => setAnalyticsTab('workflow')}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
                                analyticsTab === 'workflow'
                                    ? 'bg-brand-700 text-white shadow-xs'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                            }`}
                        >
                            <LineChart className="h-3.5 w-3.5" />
                            Permits & SLA
                        </button>
                        <button
                            type="button"
                            onClick={() => setAnalyticsTab('capex')}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
                                analyticsTab === 'capex'
                                    ? 'bg-brand-700 text-white shadow-xs'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                            }`}
                        >
                            <DollarSign className="h-3.5 w-3.5" />
                            CAPEX Budget
                        </button>
                        <button
                            type="button"
                            onClick={() => setAnalyticsTab('barangay')}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
                                analyticsTab === 'barangay'
                                    ? 'bg-brand-700 text-white shadow-xs'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                            }`}
                        >
                            <MapPin className="h-3.5 w-3.5" />
                            Barangay Projects
                        </button>
                        <button
                            type="button"
                            onClick={() => setAnalyticsTab('fleet')}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
                                analyticsTab === 'fleet'
                                    ? 'bg-brand-700 text-white shadow-xs'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                            }`}
                        >
                            <Truck className="h-3.5 w-3.5" />
                            Motorpool SLA
                        </button>
                    </div>
                </div>

                {/* GRAPH TAB 1: Permitting & Transaction Volume (Line & Area Chart) */}
                {analyticsTab === 'workflow' && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                📈 Graph 1: Monthly Permit Applications vs Approved Permits vs Inspections
                            </span>
                            <div className="flex items-center gap-2 text-xs font-bold">
                                <span className="flex items-center gap-1">
                                    <span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Applications
                                </span>
                                <span className="flex items-center gap-1">
                                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Approved
                                </span>
                                <span className="flex items-center gap-1">
                                    <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Inspections
                                </span>
                            </div>
                        </div>

                        <div className="grid gap-5 lg:grid-cols-3 items-center">
                            <div className="lg:col-span-2">
                                <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3">
                                    <svg viewBox={`0 0 ${graphWidth} ${graphHeight}`} className="w-full h-auto overflow-visible">
                                        <defs>
                                            <linearGradient id="gradApplications" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#d4aa00" stopOpacity="0.35" />
                                                <stop offset="100%" stopColor="#d4aa00" stopOpacity="0.0" />
                                            </linearGradient>
                                            <linearGradient id="gradApproved" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                                                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                                            </linearGradient>
                                        </defs>

                                        {[0, 100, 200, 300, 400].map((val) => (
                                            <g key={val}>
                                                <line
                                                    x1={paddingX}
                                                    y1={getY(val)}
                                                    x2={graphWidth - paddingX}
                                                    y2={getY(val)}
                                                    stroke="currentColor"
                                                    className="text-slate-200 dark:text-slate-800"
                                                    strokeDasharray="4 4"
                                                    strokeWidth="1"
                                                />
                                                <text
                                                    x={paddingX - 8}
                                                    y={getY(val) + 4}
                                                    textAnchor="end"
                                                    fontSize="9"
                                                    className="fill-slate-400 font-mono"
                                                >
                                                    {val}
                                                </text>
                                            </g>
                                        ))}

                                        <polygon points={appAreaPoints} fill="url(#gradApplications)" />
                                        <polygon points={approvedAreaPoints} fill="url(#gradApproved)" />

                                        <polyline fill="none" stroke="#d4aa00" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={appPoints} />
                                        <polyline fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={approvedPoints} />
                                        <polyline fill="none" stroke="#0284c7" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" points={inspectPoints} />

                                        <line x1={getX(activeMonthIndex)} y1={paddingY} x2={getX(activeMonthIndex)} y2={graphHeight - paddingY} stroke="#a855f7" strokeWidth="1.5" strokeDasharray="2 2" />

                                        {monthlyData.map((d, i) => {
                                            const cx = getX(i);
                                            const cyApp = getY(d.applications);
                                            const cyAppr = getY(d.approved);
                                            const isActive = i === activeMonthIndex;

                                            return (
                                                <g key={d.month} className="cursor-pointer" onClick={() => setActiveMonthIndex(i)} onMouseEnter={() => setActiveMonthIndex(i)}>
                                                    <rect x={cx - 18} y={paddingY} width="36" height={graphHeight - paddingY * 2} fill="transparent" />
                                                    <circle cx={cx} cy={cyApp} r={isActive ? 6 : 4} className={`transition-all ${isActive ? 'fill-brand-500 stroke-white stroke-2' : 'fill-brand-600'}`} />
                                                    <circle cx={cx} cy={cyAppr} r={isActive ? 6 : 4} className={`transition-all ${isActive ? 'fill-emerald-500 stroke-white stroke-2' : 'fill-emerald-600'}`} />
                                                    <text x={cx} y={graphHeight - 6} textAnchor="middle" fontSize="10" className={`font-bold transition-colors ${isActive ? 'fill-brand-600 dark:fill-brand-400 font-extrabold' : 'fill-slate-500 dark:fill-slate-400'}`}>
                                                        {d.month}
                                                    </text>
                                                </g>
                                            );
                                        })}
                                    </svg>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Selected Month</span>
                                        <h4 className="text-base font-bold text-slate-950 dark:text-slate-50">{activeMonthData.month} 2026 Analytics</h4>
                                    </div>
                                    <span className="rounded-full bg-brand-100 dark:bg-brand-950/80 border border-brand-300 dark:border-brand-700 px-2.5 py-0.5 text-xs font-bold text-brand-900 dark:text-brand-300">
                                        {activeMonthData.revenue}
                                    </span>
                                </div>

                                <div className="space-y-2 text-xs">
                                    <div className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800">
                                        <span className="font-semibold text-slate-600 dark:text-slate-400">Applications:</span>
                                        <span className="font-bold text-slate-950 dark:text-slate-50">{activeMonthData.applications}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800">
                                        <span className="font-semibold text-slate-600 dark:text-slate-400">Approved Permits:</span>
                                        <span className="font-bold text-emerald-700 dark:text-emerald-400">{activeMonthData.approved}</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800">
                                        <span className="font-semibold text-slate-600 dark:text-slate-400">Site Inspections:</span>
                                        <span className="font-bold text-sky-700 dark:text-sky-400">{activeMonthData.inspections}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Breakdown per Permit Type */}
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Permit Breakdown Summary:</p>
                            <div className="grid gap-2 sm:grid-cols-5">
                                {transactionTypes.map((type) => (
                                    <div key={type.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs">
                                        <p className="font-bold text-slate-900 dark:text-slate-100 truncate">{type.title}</p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{type.total} processed &bull; {type.avgDays}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* GRAPH TAB 2: Infrastructure CAPEX Budget & Disbursement Graph */}
                {analyticsTab === 'capex' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                💰 Graph 2: Capital Infrastructure CAPEX Allocation vs Disbursed Funds (Total: ₱140.1M)
                            </span>
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                Overall CAPEX Utilization: 89.9%
                            </span>
                        </div>

                        <div className="space-y-3">
                            {capexSectors.map((sector) => {
                                const percent = Math.round((sector.expended / sector.allocated) * 100);

                                return (
                                    <div key={sector.name} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950 p-4 space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: sector.color }} />
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{sector.name}</h4>
                                            </div>
                                            <div className="flex items-center gap-3 text-xs">
                                                <span className="font-mono text-slate-600 dark:text-slate-400">
                                                    Allocated: <strong>₱{sector.allocated.toFixed(1)}M</strong>
                                                </span>
                                                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                                                    Expended: <strong>₱{sector.expended.toFixed(1)}M</strong>
                                                </span>
                                                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                                    {sector.status}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
                                            <div
                                                className="h-full rounded-full transition-all duration-500"
                                                style={{ width: `${percent}%`, backgroundColor: sector.color }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* GRAPH TAB 3: Barangay Infrastructure Distribution */}
                {analyticsTab === 'barangay' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                📍 Graph 3: Active Engineering Work Orders & Completed Projects Across 16 Barangays
                            </span>
                            <span className="text-xs font-mono text-slate-500">Talacogon LGU District Projects</span>
                        </div>

                        <div className="grid gap-4 lg:grid-cols-3">
                            <div className="lg:col-span-2 space-y-2">
                                <div className="grid gap-2">
                                    {barangayProjects.map((brgy, idx) => {
                                        const isSelected = idx === selectedBarangayIdx;
                                        const totalProjects = brgy.completed + brgy.ongoing + brgy.proposed;

                                        return (
                                            <div
                                                key={brgy.name}
                                                onClick={() => setSelectedBarangayIdx(idx)}
                                                className={`cursor-pointer rounded-xl border p-3 transition-all flex items-center justify-between gap-3 ${
                                                    isSelected
                                                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                                                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-[130px]">
                                                    <MapPin className="h-4 w-4 text-brand-600" />
                                                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Brgy. {brgy.name}</span>
                                                </div>

                                                <div className="flex-1 space-y-1">
                                                    <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 flex overflow-hidden">
                                                        <div style={{ width: `${(brgy.completed / totalProjects) * 100}%` }} className="bg-emerald-500 h-full" title="Completed" />
                                                        <div style={{ width: `${(brgy.ongoing / totalProjects) * 100}%` }} className="bg-amber-500 h-full" title="Ongoing" />
                                                        <div style={{ width: `${(brgy.proposed / totalProjects) * 100}%` }} className="bg-slate-400 h-full" title="Proposed" />
                                                    </div>
                                                </div>

                                                <div className="text-right text-xs shrink-0 font-mono">
                                                    <span className="font-bold text-slate-900 dark:text-slate-100">{totalProjects} Projects</span>
                                                    <span className="block text-[10px] text-slate-500">{brgy.totalValue}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                                <div className="border-b border-slate-200 dark:border-slate-800 pb-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Barangay Profile</span>
                                    <h4 className="text-base font-bold text-slate-950 dark:text-slate-50">Brgy. {barangayProjects[selectedBarangayIdx].name}</h4>
                                    <p className="text-xs text-slate-500 mt-0.5">Project Investment: <strong>{barangayProjects[selectedBarangayIdx].totalValue}</strong></p>
                                </div>

                                <div className="space-y-2 text-xs">
                                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                        <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed Infrastructure:
                                        </span>
                                        <span className="font-bold">{barangayProjects[selectedBarangayIdx].completed} projects</span>
                                    </div>
                                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                        <span className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                                            <Clock className="h-3.5 w-3.5" /> Under Construction:
                                        </span>
                                        <span className="font-bold">{barangayProjects[selectedBarangayIdx].ongoing} projects</span>
                                    </div>
                                    <div className="flex justify-between items-center p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                        <span className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-400">
                                            <FileText className="h-3.5 w-3.5" /> Proposed / Bidding:
                                        </span>
                                        <span className="font-bold">{barangayProjects[selectedBarangayIdx].proposed} projects</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* GRAPH TAB 4: Motorpool Heavy Equipment Operations */}
                {analyticsTab === 'fleet' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                🚜 Graph 4: LGU Heavy Equipment Motorpool Readiness & Machinery Operational SLA
                            </span>
                            <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                                Fleet Operational Capacity: 88.9%
                            </span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                            {fleetEquipment.map((eq) => (
                                <div key={eq.category} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-center space-y-2">
                                    <div className="relative inline-flex items-center justify-center">
                                        <svg className="h-16 w-16 transform -rotate-90">
                                            <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="5" className="text-slate-200 dark:text-slate-800 fill-none" />
                                            <circle
                                                cx="32"
                                                cy="32"
                                                r="24"
                                                stroke={eq.availability >= 90 ? '#10b981' : eq.availability >= 80 ? '#d4aa00' : '#f59e0b'}
                                                strokeWidth="5"
                                                strokeDasharray={`${(eq.availability / 100) * 150} 150`}
                                                strokeLinecap="round"
                                                className="fill-none transition-all duration-500"
                                            />
                                        </svg>
                                        <span className="absolute text-xs font-bold font-mono text-slate-900 dark:text-slate-100">{eq.availability}%</span>
                                    </div>

                                    <div>
                                        <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">{eq.category}</h5>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                            {eq.operational}/{eq.total} Units Active
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-white dark:bg-slate-900 p-1.5 border border-slate-200 dark:border-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-400">
                                        Avg Fuel: {eq.fuelEfficiency}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export interface LibCategory {
    id: number;
    name: string;
    type: string;
    description?: string;
}

export default function Dashboard() {
    return (
        <AppShell title="Dashboard" breadcrumbs={['Home', 'Dashboard']}>
            <Head title="Dashboard" />
            <div className="space-y-5">
                {/* Executive GIS Project Maps Link Banner */}
                <section className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-gradient-to-r from-slate-900 via-brand-950 to-emerald-950 p-5 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 max-w-2xl">
                        <div className="rounded-2xl bg-white/10 p-3.5 shrink-0 border border-white/20">
                            <Map className="h-7 w-7 text-brand-300" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                                    Project Maps Sidebar Menu
                                </span>
                                <h3 className="text-base font-bold text-white">Interactive GIS Project Maps</h3>
                            </div>
                            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                                Access 16 Barangay GIS polygon boundaries, interactive location pins, layer catalog, and boundary shape editor on the dedicated Project Maps page.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/maps"
                            className="inline-flex items-center gap-2 rounded-xl bg-brand-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-brand-300 transition-all shadow-sm"
                        >
                            <Map className="h-4 w-4" /> Open Project Maps (/maps)
                        </Link>
                    </div>
                </section>

                {/* Permanently Visible Executive Summary KPI Metrics Grid (Placed directly below Project Maps) */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                                <BarChart3 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                                Executive Key Performance Indicators & Infrastructure Overview
                            </h3>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">8 Executive Signals &bull; YTD 2026</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            {
                                title: 'Total Infrastructure Projects',
                                value: '148',
                                change: '+12.4% YTD',
                                positive: true,
                                icon: FolderKanban,
                                description: '₱140.1M Capital Allocated',
                                accentColor: 'border-l-brand-500',
                            },
                            {
                                title: 'Projects Under Construction',
                                value: '38',
                                change: 'Active On-Site',
                                positive: true,
                                icon: Clock,
                                description: 'Ongoing field operations',
                                accentColor: 'border-l-amber-500',
                            },
                            {
                                title: 'Completed Infrastructure',
                                value: '82',
                                change: '100% Inspected',
                                positive: true,
                                icon: CheckCircle2,
                                description: 'Turned over & operational',
                                accentColor: 'border-l-emerald-500',
                            },
                            {
                                title: 'Total CAPEX Expended',
                                value: '₱125.8M',
                                change: '89.9% Disbursed',
                                positive: true,
                                icon: DollarSign,
                                description: '₱14.3M Balance remaining',
                                accentColor: 'border-l-emerald-600',
                            },
                            {
                                title: 'Barangays Covered',
                                value: '16',
                                change: '100% Coverage',
                                positive: true,
                                icon: MapPin,
                                description: 'Talacogon Municipal District',
                                accentColor: 'border-l-sky-500',
                            },
                            {
                                title: 'Active Work Orders',
                                value: '24',
                                change: 'Avg 3.1 Days',
                                positive: true,
                                icon: ClipboardList,
                                description: 'SLA processing on-track',
                                accentColor: 'border-l-purple-500',
                            },
                            {
                                title: 'Equipment Motorpool Availability',
                                value: '88.9%',
                                change: '24/27 Machinery',
                                positive: true,
                                icon: Truck,
                                description: 'Optimal fleet readiness',
                                accentColor: 'border-l-blue-500',
                            },
                            {
                                title: 'Field Inspections Conducted',
                                value: '1,449',
                                change: '+18.4% YoY',
                                positive: true,
                                icon: Activity,
                                description: 'Quality assurance reports',
                                accentColor: 'border-l-teal-500',
                            },
                        ].map((kpi) => {
                            const Icon = kpi.icon;
                            return (
                                <div
                                    key={kpi.title}
                                    className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs hover:shadow-md transition-all border-l-4 ${kpi.accentColor}`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{kpi.title}</span>
                                        <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-2 text-slate-700 dark:text-slate-300">
                                            <Icon className="h-4 w-4" />
                                        </div>
                                    </div>
                                    <div className="mt-2.5 flex items-baseline justify-between">
                                        <h4 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">{kpi.value}</h4>
                                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                            <ArrowUpRight className="h-3 w-3" />
                                            {kpi.change}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{kpi.description}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 2. Engineering Dashboard Analytics & Operational Signals */}
                <section className="space-y-4 pt-2">
                    <LguEngineeringAnalytics />

                    {/* Field Operations Banner Card */}
                    <div className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-slate-950 p-5 text-white shadow-xs flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 max-w-2xl">
                            <div className="rounded-2xl bg-brand-300/20 p-3 shrink-0">
                                <HardHat className="h-6 w-6 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-300 font-medium">Field Operations & Management</p>
                                <h3 className="text-lg font-bold text-white">Project Management Center</h3>
                                <p className="mt-1 text-xs leading-5 text-slate-300">
                                    Track inspections, work orders, materials, and construction progress with a single, professional engineering workspace built for municipal teams.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Link href="/projects" className="rounded-xl bg-brand-300 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-brand-200 transition-colors">
                                Open Projects
                            </Link>
                            <Link href="/documents" className="rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors">
                                Open Documents
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </AppShell>
    );
}
