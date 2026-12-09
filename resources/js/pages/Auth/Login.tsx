import { Head, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck, UserPlus, Wrench, X } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { FlashToaster } from '@/components/flash-toaster';

const highlights = [
    'Engineering work orders, inspections, and project controls in one secure workspace',
    'Built for municipal infrastructure, public works, and contractor coordination',
    'Responsive and accessible for desktop, tablet, and mobile field use',
];

const metrics = [
    { label: 'Projects Monitored', value: '128', detail: 'Active municipal and district records' },
    { label: 'Documents Managed', value: '4.2k', detail: 'Plans, estimates, and compliance files' },
    { label: 'Teams Connected', value: '36', detail: 'Engineers, inspectors, and support staff' },
];

export default function Login() {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;
    const [registerModalOpen, setRegisterModalOpen] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    const registerForm = useForm({
        name: '',
        email: '',
        position: '',
        department: 'District Engineering Department',
        office: '',
        contact_number: '',
        employee_id: '',
        employment_type: 'Regular',
        location: 'Municipality of Talacogon, Agusan Del Sur',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post('/login', {
            preserveScroll: true,
        });
    };

    const submitRegister: FormEventHandler = (e) => {
        e.preventDefault();
        registerForm.post('/register', {
            preserveScroll: true,
            onSuccess: () => {
                registerForm.reset();
                setRegisterModalOpen(false);
            },
        });
    };

    return (
        <>
            <Head title="Login" />
            <FlashToaster />

            <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_32%),radial-gradient(circle_at_80%_20%,_rgba(251,191,36,0.14),_transparent_25%),linear-gradient(180deg,_#08111f_0%,_#0d1729_45%,_#f8fafc_100%)] text-slate-900">
                <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-4 lg:px-6">
                    <header className="mb-4 flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3 text-white shadow-2xl shadow-slate-950/30 backdrop-blur">
                        <div className="flex items-center gap-3">
                            <img
                                src="/images/logo.png"
                                alt="Municipality of Talacogon seal"
                                className="h-10 w-10 object-contain"
                            />
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-cyan-200/80">
                                    Talacogon
                                </p>
                                <h1 className="text-[15px] font-black tracking-wide leading-tight text-white">
                                    E-BUILD
                                </h1>
                                <p className="text-[10px] text-cyan-300 font-medium tracking-tight mt-0.5">
                                    Electronic Building Unified Information &amp; Lifecycle Database
                                </p>
                            </div>
                        </div>

                        <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 md:flex">
                            <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                            Secure government system
                        </div>
                    </header>

                    <main className="grid flex-1 items-stretch gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                        <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950 px-5 py-6 text-white shadow-2xl shadow-slate-950/30 lg:px-8 lg:py-8">
                            <div className="absolute inset-0 bg-[linear-gradient(145deg,_rgba(14,165,233,0.12),_transparent_40%),radial-gradient(circle_at_bottom_right,_rgba(245,158,11,0.14),_transparent_28%)]" />
                            <div className="relative z-10 flex h-full flex-col justify-between gap-6">
                                <div className="max-w-2xl">
                                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-medium text-cyan-100">
                                        <Wrench className="h-3.5 w-3.5" />
                                        Electronic Building Unified Information and Lifecycle Database
                                    </div>

                                    <h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl text-cyan-100">
                                        One Project. One Record. One Digital Journey.
                                    </h2>

                                    <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                                        A professional workspace for the Municipality of Talacogon, Agusan Del Sur,
                                        designed for project oversight, documents, inspections, estimates, and field
                                        coordination.
                                    </p>
                                </div>

                                <div className="grid gap-2.5 sm:grid-cols-3">
                                    {metrics.map((metric) => (
                                        <div key={metric.label} className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                                            <p className="text-2xl font-semibold text-white">{metric.value}</p>
                                            <p className="mt-1 text-xs font-medium text-cyan-100">{metric.label}</p>
                                            <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{metric.detail}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="grid gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-3 sm:grid-cols-3">
                                    {highlights.map((item) => (
                                        <div key={item} className="flex items-start gap-2.5 text-xs leading-5 text-slate-200">
                                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                                            <span>{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        <section className="flex items-center">
                            <div className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10 sm:p-6">
                                <div className="mb-5">
                                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">
                                        Secure Access
                                    </p>
                                    <h3 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-950">
                                        Sign in to continue
                                    </h3>
                                    <p className="mt-2 text-xs leading-5 text-slate-600">
                                        Access engineering plans, project controls, inspections, and municipal records
                                        with your authorized account.
                                    </p>
                                </div>

                                {flash?.success && (
                                    <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                        <span>{flash.success}</span>
                                    </div>
                                )}

                                <form onSubmit={submit} className="space-y-4">
                                    <div>
                                        <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-slate-700">
                                            Email address
                                        </label>
                                        <input
                                            id="email"
                                            type="email"
                                            autoComplete="email"
                                            placeholder="name@talacogon.gov.ph"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                                        />
                                        {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
                                    </div>

                                    <div>
                                        <div className="mb-1.5 flex items-center justify-between gap-3">
                                            <label htmlFor="password" className="block text-xs font-medium text-slate-700">
                                                Password
                                            </label>
                                            <a href="#" className="text-xs font-medium text-sky-700 hover:text-sky-800">
                                                Forgot password?
                                            </a>
                                        </div>
                                        <input
                                            id="password"
                                            type="password"
                                            autoComplete="current-password"
                                            placeholder="Enter your password"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                                        />
                                        {errors.password && <p className="mt-1.5 text-xs text-red-600">{errors.password}</p>}
                                    </div>

                                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                                        <div className="flex items-start gap-2.5">
                                            <MapPin className="mt-0.5 h-4.5 w-4.5 text-slate-500" />
                                            <div>
                                                <p className="text-xs font-semibold text-slate-900">Talacogon</p>
                                                <p className="text-[11px] text-slate-600">E-BUILD System Portal (Electronic Building Unified Information and Lifecycle Database)</p>
                                            </div>
                                        </div>
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                                            Verified environment
                                        </span>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-300"
                                    >
                                        {processing ? 'Signing in...' : 'Sign in to E-BUILD System'}
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            registerForm.clearErrors();
                                            setRegisterModalOpen(true);
                                        }}
                                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200"
                                    >
                                        <UserPlus className="h-3.5 w-3.5" />
                                        Registration
                                    </button>
                                </form>

                                <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                                            Recommended roles
                                        </p>
                                        <p className="mt-1.5 text-xs leading-5 text-slate-700">
                                            Engineering Manager, Project Engineer, Inspector, Procurement Officer, and
                                            authorized staff.
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                                            Platform focus
                                        </p>
                                        <p className="mt-1.5 text-xs leading-5 text-slate-700">
                                            Projects, plans, estimates, documents, inspections, and work orders.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </main>
                </div>
            </div>
            {registerModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
                        <div className="mb-5 flex items-start justify-between gap-4">
                            <div>
                                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                                    <UserPlus className="h-3 w-3" />
                                    New Account Registration
                                </div>
                                <h3 className="mt-2 text-lg font-bold tracking-tight text-slate-950">
                                    Register E-BUILD Account
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Fill in your employee and office details. Newly registered accounts require administrator approval before signing in.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRegisterModalOpen(false)}
                                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                aria-label="Close registration modal"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submitRegister} className="space-y-4">
                            <div className="grid gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-name">
                                        Full Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="reg-name"
                                        type="text"
                                        value={registerForm.data.name}
                                        onChange={(e) => registerForm.setData('name', e.target.value)}
                                        placeholder="Juan Dela Cruz"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                        required
                                    />
                                    {registerForm.errors.name && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.name}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-email">
                                        Email Address <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="reg-email"
                                        type="email"
                                        value={registerForm.data.email}
                                        onChange={(e) => registerForm.setData('email', e.target.value)}
                                        placeholder="juan.delacruz@talacogon.gov.ph"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                        required
                                    />
                                    {registerForm.errors.email && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.email}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-position">
                                        Position
                                    </label>
                                    <input
                                        id="reg-position"
                                        type="text"
                                        value={registerForm.data.position}
                                        onChange={(e) => registerForm.setData('position', e.target.value)}
                                        placeholder="e.g. Engineering Assistant"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    />
                                    {registerForm.errors.position && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.position}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-department">
                                        Department
                                    </label>
                                    <input
                                        id="reg-department"
                                        type="text"
                                        value={registerForm.data.department}
                                        onChange={(e) => registerForm.setData('department', e.target.value)}
                                        placeholder="District Engineering Department"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    />
                                    {registerForm.errors.department && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.department}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-office">
                                        Office
                                    </label>
                                    <input
                                        id="reg-office"
                                        type="text"
                                        value={registerForm.data.office}
                                        onChange={(e) => registerForm.setData('office', e.target.value)}
                                        placeholder="Office of the Building Official"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    />
                                    {registerForm.errors.office && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.office}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-contact">
                                        Contact Number
                                    </label>
                                    <input
                                        id="reg-contact"
                                        type="text"
                                        value={registerForm.data.contact_number}
                                        onChange={(e) => registerForm.setData('contact_number', e.target.value)}
                                        placeholder="09XXXXXXXXX"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    />
                                    {registerForm.errors.contact_number && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.contact_number}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-employee-id">
                                        Employee ID
                                    </label>
                                    <input
                                        id="reg-employee-id"
                                        type="text"
                                        value={registerForm.data.employee_id}
                                        onChange={(e) => registerForm.setData('employee_id', e.target.value)}
                                        placeholder="EMP-001"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    />
                                    {registerForm.errors.employee_id && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.employee_id}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-employment-type">
                                        Employment Type
                                    </label>
                                    <select
                                        id="reg-employment-type"
                                        value={registerForm.data.employment_type}
                                        onChange={(e) => registerForm.setData('employment_type', e.target.value)}
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    >
                                        <option value="Regular">Regular</option>
                                        <option value="Casual">Casual</option>
                                        <option value="Job Order">Job Order</option>
                                        <option value="Contract of Service">Contract of Service</option>
                                    </select>
                                    {registerForm.errors.employment_type && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.employment_type}</p>
                                    )}
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-location">
                                        Location
                                    </label>
                                    <input
                                        id="reg-location"
                                        type="text"
                                        value={registerForm.data.location}
                                        onChange={(e) => registerForm.setData('location', e.target.value)}
                                        placeholder="Municipality of Talacogon, Agusan Del Sur"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                    />
                                    {registerForm.errors.location && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.location}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-password">
                                        Password <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="reg-password"
                                        type="password"
                                        value={registerForm.data.password}
                                        onChange={(e) => registerForm.setData('password', e.target.value)}
                                        placeholder="Minimum 8 characters"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                        required
                                    />
                                    {registerForm.errors.password && (
                                        <p className="mt-1 text-xs text-red-600">{registerForm.errors.password}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="reg-password-confirmation">
                                        Confirm Password <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="reg-password-confirmation"
                                        type="password"
                                        value={registerForm.data.password_confirmation}
                                        onChange={(e) => registerForm.setData('password_confirmation', e.target.value)}
                                        placeholder="Re-enter password"
                                        className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setRegisterModalOpen(false)}
                                    className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={registerForm.processing}
                                    className="inline-flex h-9.5 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                                >
                                    <UserPlus className="h-3.5 w-3.5" />
                                    {registerForm.processing ? 'Submitting...' : 'Submit Registration'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
