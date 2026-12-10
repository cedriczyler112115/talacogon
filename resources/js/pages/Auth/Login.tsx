import { Head, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Eye,
    EyeOff,
    FileCheck2,
    Lock,
    Mail,
    MapPin,
    ShieldCheck,
    UserPlus,
    X,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { FlashToaster } from '@/components/flash-toaster';

const portalHighlights = [
    {
        icon: FileCheck2,
        title: 'Unified Permit Processing',
        description: 'Manage building permits, clearances, and step-by-step approvals in one place.',
    },
    {
        icon: MapPin,
        title: 'Geotagged Construction Sites',
        description: 'Pinpoint and inspect project locations across Talacogon barangays.',
    },
    {
        icon: ShieldCheck,
        title: 'Verified Audit Trail',
        description: 'Every document upload and status update is logged with full accountability.',
    },
];

export default function Login() {
    const { flash } = usePage<{ flash?: { success?: string; error?: string } }>().props;
    const [registerModalOpen, setRegisterModalOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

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

            <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-100 px-4 py-8 sm:px-6">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.14),_transparent_42%),radial-gradient(circle_at_bottom_right,_rgba(15,23,42,0.10),_transparent_45%)]" />

                <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-[0.95fr_1.05fr]">
                    {/* Left Brand Panel */}
                    <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-forest-900 via-forest-800 to-slate-950 p-7 text-white sm:p-9">
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(52,211,153,0.18),_transparent_45%)]" />

                        <div className="relative z-10">
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/20 backdrop-blur">
                                    <img
                                        src="/images/logo.png"
                                        alt="Municipality of Talacogon seal"
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-emerald-300">
                                        Municipality of Talacogon
                                    </p>
                                    <h1 className="text-xl font-black tracking-wide text-white">E-BUILD</h1>
                                </div>
                            </div>

                            <p className="mt-5 text-sm font-medium leading-relaxed text-slate-200">
                                Electronic Building Unified Information &amp; Lifecycle Database
                            </p>

                            <div className="mt-7 space-y-4">
                                {portalHighlights.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <div key={item.title} className="flex items-start gap-3">
                                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-300 ring-1 ring-white/15">
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold text-white">{item.title}</p>
                                                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                                                    {item.description}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="relative z-10 mt-8 border-t border-white/10 pt-4 text-[11px] text-slate-300">
                            Office of the Building Official &bull; Agusan del Sur
                        </div>
                    </section>

                    {/* Right Sign-In Panel */}
                    <section className="flex flex-col justify-center p-7 sm:p-10">
                        <div className="mb-6">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Authorized Portal
                            </span>
                            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
                                Welcome back
                            </h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Sign in with your registered email and password to continue.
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
                                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="name@talacogon.gov.ph"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3.5 pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-700 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                                    />
                                </div>
                                {errors.email && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>}
                            </div>

                            <div>
                                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        placeholder="Enter your password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-700 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-forest-800 px-4 text-sm font-semibold text-white shadow-md shadow-forest-900/20 transition hover:bg-forest-700 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:opacity-60"
                            >
                                {processing ? 'Signing in...' : 'Sign In'}
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </form>

                        <div className="my-5 flex items-center gap-3">
                            <div className="h-px flex-1 bg-slate-200" />
                            <span className="text-[11px] font-medium text-slate-400">New personnel?</span>
                            <div className="h-px flex-1 bg-slate-200" />
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                registerForm.clearErrors();
                                setRegisterModalOpen(true);
                            }}
                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-100"
                        >
                            <UserPlus className="h-3.5 w-3.5 text-forest-700" />
                            Registration
                        </button>
                    </section>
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
