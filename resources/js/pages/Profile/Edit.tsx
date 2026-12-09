import { Head, useForm } from '@inertiajs/react';
import { AppShell } from '@/components/app-shell';
import { Save, ShieldCheck } from 'lucide-react';
import { FormEventHandler } from 'react';

type ProfileUser = {
    id: string;
    name: string;
    email: string;
    position?: string | null;
    department?: string | null;
    office?: string | null;
    contact_number?: string | null;
    employee_id?: string | null;
    employment_type?: string | null;
    location?: string | null;
};

type Props = {
    user: ProfileUser;
};

export default function Edit({ user }: Props) {
    const profileForm = useForm({
        name: user.name ?? '',
        email: user.email ?? '',
        position: user.position ?? '',
        department: user.department ?? 'District Engineering Department',
        office: user.office ?? '',
        contact_number: user.contact_number ?? '',
        employee_id: user.employee_id ?? '',
        employment_type: user.employment_type ?? 'Regular',
        location: user.location ?? 'Municipality of Talacogon, Agusan Del Sur',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submitProfile: FormEventHandler = (e) => {
        e.preventDefault();
        profileForm.put('/profile', { preserveScroll: true });
    };

    const submitPassword: FormEventHandler = (e) => {
        e.preventDefault();
        passwordForm.put('/profile/password', { preserveScroll: true });
    };

    return (
        <AppShell title="Profile Settings" breadcrumbs={['Home', 'Profile Settings']}>
            <Head title="Profile Settings" />

            <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-800 text-brand-50 dark:bg-cyan-700 dark:text-white">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">Account overview</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Edit your login details and password securely.</p>
                        </div>
                    </div>

                    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Current user</p>
                        <p className="mt-1.5 text-sm font-semibold text-slate-950 dark:text-slate-100">{user.name}</p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{user.email}</p>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {[
                            ['Position', profileForm.data.position || 'Engineering Staff'],
                            ['Department', profileForm.data.department || 'District Engineering Department'],
                            ['Office', profileForm.data.office || 'Engineering Office'],
                            ['Employee ID', profileForm.data.employee_id || 'Not set'],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/40">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{label}</p>
                                <p className="mt-1.5 text-xs font-semibold text-slate-950 dark:text-slate-100">{value}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">Engineering department details</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Update your profile and the basic office information used by the engineering department.</p>

                    <form onSubmit={submitProfile} className="mt-4 space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Name</label>
                                <input
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                                {profileForm.errors.name && <p className="mt-1.5 text-xs text-red-600 dark:text-rose-400">{profileForm.errors.name}</p>}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Position</label>
                                <input
                                    value={profileForm.data.position}
                                    onChange={(e) => profileForm.setData('position', e.target.value)}
                                    placeholder="Engineer, Inspector, Technician"
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Email</label>
                                <input
                                    type="email"
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                                {profileForm.errors.email && <p className="mt-1.5 text-xs text-red-600 dark:text-rose-400">{profileForm.errors.email}</p>}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Contact number</label>
                                <input
                                    value={profileForm.data.contact_number}
                                    onChange={(e) => profileForm.setData('contact_number', e.target.value)}
                                    placeholder="+63 9XX XXX XXXX"
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Department</label>
                                <input
                                    value={profileForm.data.department}
                                    onChange={(e) => profileForm.setData('department', e.target.value)}
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Office</label>
                                <input
                                    value={profileForm.data.office}
                                    onChange={(e) => profileForm.setData('office', e.target.value)}
                                    placeholder="Engineering Office, 2nd Floor"
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Employee ID</label>
                                <input
                                    value={profileForm.data.employee_id}
                                    onChange={(e) => profileForm.setData('employee_id', e.target.value)}
                                    placeholder="ENG-001"
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Employment type</label>
                                <input
                                    value={profileForm.data.employment_type}
                                    onChange={(e) => profileForm.setData('employment_type', e.target.value)}
                                    placeholder="Regular / Job Order / Contractual"
                                    className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Location</label>
                            <input
                                value={profileForm.data.location}
                                onChange={(e) => profileForm.setData('location', e.target.value)}
                                className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={profileForm.processing}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-forest-700 px-4 text-sm font-semibold text-brand-50 hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                        >
                            <Save className="h-4 w-4" />
                            {profileForm.processing ? 'Saving...' : 'Save changes'}
                        </button>
                    </form>
                </section>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">Change password</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Use your current password first, then enter the new password twice to confirm the change.
                </p>

                <form onSubmit={submitPassword} className="mt-4 grid gap-4 md:grid-cols-3">
                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Current password</label>
                        <input
                            type="password"
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                        />
                        {passwordForm.errors.current_password && <p className="mt-1.5 text-xs text-red-600 dark:text-rose-400">{passwordForm.errors.current_password}</p>}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">New password</label>
                        <input
                            type="password"
                            value={passwordForm.data.password}
                            onChange={(e) => passwordForm.setData('password', e.target.value)}
                            className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                        />
                        {passwordForm.errors.password && <p className="mt-1.5 text-xs text-red-600 dark:text-rose-400">{passwordForm.errors.password}</p>}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">Confirm password</label>
                        <input
                            type="password"
                            value={passwordForm.data.password_confirmation}
                            onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                            className="h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-forest-600 focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950/60"
                        />
                    </div>

                    <div className="md:col-span-3">
                        <button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                        >
                            <Save className="h-4 w-4" />
                            {passwordForm.processing ? 'Updating password...' : 'Update password'}
                        </button>
                    </div>
                </form>
            </div>
        </AppShell>
    );
}
