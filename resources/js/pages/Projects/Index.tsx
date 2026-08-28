import { Head } from '@inertiajs/react';
import { AppShell } from '@/components/app-shell';
import { BadgeCheck, CalendarRange, MapPinned, Users } from 'lucide-react';

const projects = [
    {
        number: 'ENG-2026-001',
        name: 'Talacogon Drainage Improvement',
        client: 'Municipality of Talacogon',
        status: 'Active',
        completion: '62%',
    },
    {
        number: 'ENG-2026-014',
        name: 'Road Shoulder Rehabilitation',
        client: 'LGU Infrastructure',
        status: 'Planning',
        completion: '18%',
    },
    {
        number: 'ENG-2026-022',
        name: 'Barangay Multi-Purpose Hall',
        client: 'Barangay Council',
        status: 'Delayed',
        completion: '47%',
    },
];

const tabs = [
    'Overview',
    'Timeline',
    'Tasks',
    'Documents',
    'Plans',
    'Budget',
    'Expenses',
    'Materials',
    'Equipment',
    'Workforce',
    'Inspections',
    'Issues',
    'Change Orders',
    'Contracts',
    'Reports',
    'Activity Log',
];

export default function ProjectsIndex() {
    return (
        <AppShell title="Projects" breadcrumbs={['Home', 'Projects']}>
            <Head title="Projects" />

            <div className="space-y-4">
                <section className="grid gap-3 lg:grid-cols-4">
                    {[
                        { label: 'Planning', value: '5', icon: CalendarRange },
                        { label: 'Active', value: '18', icon: BadgeCheck },
                        { label: 'Field Teams', value: '24', icon: Users },
                        { label: 'Locations', value: '11', icon: MapPinned },
                    ].map((item) => {
                        const Icon = item.icon;
                        return (
                            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-500">{item.label}</p>
                                        <p className="mt-1.5 text-2xl font-semibold text-slate-950">{item.value}</p>
                                    </div>
                                    <Icon className="h-4.5 w-4.5 text-slate-500" />
                                </div>
                            </div>
                        );
                    })}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="text-base font-semibold text-slate-950">Project management module</h3>
                            <p className="mt-1 text-xs text-slate-500">
                                Information-rich cards for project number, status, location, and completion.
                            </p>
                        </div>
                        <button className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white">
                            New project
                        </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                        {tabs.map((tab) => (
                            <button key={tab} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="mt-4 grid gap-3">
                        {projects.map((project) => (
                            <article key={project.number} className="rounded-2xl border border-slate-200 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                                            {project.number}
                                        </p>
                                        <h4 className="mt-1.5 text-lg font-semibold text-slate-950">{project.name}</h4>
                                        <p className="mt-1 text-xs text-slate-500">{project.client}</p>
                                    </div>
                                    <div className="rounded-full bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white">
                                        {project.status}
                                    </div>
                                </div>

                                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                    {[
                                        ['Project Manager', 'Engr. A. D. Santos'],
                                        ['Location', 'Talacogon, Agusan Del Sur'],
                                        ['Completion', project.completion],
                                    ].map(([label, value]) => (
                                        <div key={label} className="rounded-2xl bg-slate-50 p-3">
                                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
                                            <p className="mt-1.5 text-xs font-semibold text-slate-950">{value}</p>
                                        </div>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            </div>
        </AppShell>
    );
}
