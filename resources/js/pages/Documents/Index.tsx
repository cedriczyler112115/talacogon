import { Head } from '@inertiajs/react';
import { AppShell } from '@/components/app-shell';
import { Archive, CheckCircle2, FileUp, GitBranch, Search } from 'lucide-react';

const documents = [
    { number: 'DOC-ENG-0012', title: 'Drainage Improvement Scope of Work', type: 'Specification', category: 'Plans', status: 'Approved' },
    { number: 'DOC-ENG-0024', title: 'Road Shoulder Project Estimate', type: 'Cost Estimate', category: 'Estimates', status: 'For Review' },
    { number: 'DOC-ENG-0031', title: 'Inspection Report - Zone 3', type: 'Inspection', category: 'QA/QC', status: 'Draft' },
];

const statusTone: Record<string, string> = {
    Draft: 'bg-slate-100 text-slate-700',
    'For Review': 'bg-sky-100 text-sky-700',
    'For Approval': 'bg-amber-100 text-amber-700',
    Approved: 'bg-emerald-100 text-emerald-700',
    Rejected: 'bg-rose-100 text-rose-700',
    Archived: 'bg-slate-200 text-slate-700',
};

export default function DocumentsIndex() {
    return (
        <AppShell title="Documents" breadcrumbs={['Home', 'Documents']}>
            <Head title="Documents" />

            <div className="space-y-4">
                <section className="grid gap-3 lg:grid-cols-4">
                    {[
                        { label: 'Upload', icon: FileUp, value: 'New file' },
                        { label: 'Preview', icon: Search, value: 'Inline' },
                        { label: 'Workflow', icon: GitBranch, value: 'Routing' },
                        { label: 'Archive', icon: Archive, value: 'Audit trail' },
                    ].map((item) => {
                        const Icon = item.icon;
                        return (
                            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-500">{item.label}</p>
                                        <p className="mt-1.5 text-xl font-semibold text-slate-950">{item.value}</p>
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
                            <h3 className="text-base font-semibold text-slate-950">Document management system</h3>
                            <p className="mt-1 text-xs text-slate-500">
                                Structured records with version history, routing, approval workflow, and audit trail.
                            </p>
                        </div>
                        <button className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white">
                            Upload document
                        </button>
                    </div>

                    <div className="mt-4 grid gap-3">
                        {documents.map((document) => (
                            <article key={document.number} className="rounded-2xl border border-slate-200 p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                                            {document.number}
                                        </p>
                                        <h4 className="mt-1.5 text-lg font-semibold text-slate-950">{document.title}</h4>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {document.type} · {document.category}
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusTone[document.status]}`}>
                                        {document.status}
                                    </span>
                                </div>

                                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                                    {[
                                        ['Project', 'Talacogon Drainage Improvement'],
                                        ['Version', 'v1.4'],
                                        ['Confidentiality', 'Internal'],
                                        ['Owner', 'District Engineering'],
                                    ].map(([label, value]) => (
                                        <div key={label} className="rounded-2xl bg-slate-50 p-3">
                                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
                                            <p className="mt-1.5 text-xs font-semibold text-slate-950">{value}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2">
                                    {['Preview', 'Download', 'Version history', 'Routing', 'Comments'].map((action) => (
                                        <button key={action} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                                            {action}
                                        </button>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>

                    <div className="mt-4 grid gap-3 lg:grid-cols-3">
                        {[
                            { title: 'Upload', icon: FileUp, desc: 'Secure file intake for plans, estimates, and forms.' },
                            { title: 'Workflow', icon: GitBranch, desc: 'Document routing and approval paths.' },
                            { title: 'Audit trail', icon: CheckCircle2, desc: 'Tracked updates, approvals, and downloads.' },
                        ].map((item) => {
                            const Icon = item.icon;
                            return (
                                <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                    <Icon className="h-4.5 w-4.5 text-slate-700" />
                                    <h4 className="mt-3 text-base font-semibold text-slate-950">{item.title}</h4>
                                    <p className="mt-1.5 text-xs leading-5 text-slate-500">{item.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </AppShell>
    );
}
