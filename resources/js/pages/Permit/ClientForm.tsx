import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Camera, MapPin, RotateCcw, Save, Trash2, Upload, UserPlus } from 'lucide-react';
import { ChangeEvent, FormEventHandler, ReactNode, useEffect, useRef, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { detectFileKind, useDecodedTiffUrl } from '@/components/file-preview-thumbnail';
import { formatClientAge, type PermitClientRecord } from '@/pages/Permit/RegisterClient';

type BarangayOption = {
    id: number;
    name: string;
};

type Props = {
    client: PermitClientRecord | null;
    barangays: BarangayOption[];
};

const inputClass =
    'h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

const readOnlyInputClass =
    'h-10 w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100 px-3 text-sm font-medium text-slate-600 outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400';

export default function ClientForm({ client, barangays }: Props) {
    const isEditing = client !== null;
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(client?.profile_photo_url ?? null);
    const [selectedPhotoMeta, setSelectedPhotoMeta] = useState<{ name?: string; type?: string }>({});

    const form = useForm<{
        last_name: string;
        first_name: string;
        middle_initial: string;
        tin: string;
        birthdate: string;
        gender: string;
        nationality: string;
        marital_status: string;
        place_of_birth: string;
        email: string;
        profile_photo: File | null;
        remove_profile_photo: boolean;
        house_no: string;
        street: string;
        subdivision: string;
        barangay: string;
        city_municipality: string;
        province: string;
        zip_code: string;
        contact_number: string;
    }>({
        last_name: client?.last_name ?? '',
        first_name: client?.first_name ?? '',
        middle_initial: client?.middle_initial ?? '',
        tin: client?.tin ?? '',
        birthdate: client?.birthdate ? client.birthdate.slice(0, 10) : '',
        gender: client?.gender ?? '',
        nationality: client?.nationality ?? 'Filipino',
        marital_status: client?.marital_status ?? '',
        place_of_birth: client?.place_of_birth ?? '',
        email: client?.email ?? '',
        profile_photo: null,
        remove_profile_photo: false,
        house_no: client?.house_no ?? '',
        street: client?.street ?? '',
        subdivision: client?.subdivision ?? '',
        barangay: client?.barangay ?? '',
        city_municipality: 'Talacogon',
        province: 'Agusan del Sur',
        zip_code: client?.zip_code ?? '8510',
        contact_number: client?.contact_number ?? '',
    });

    const todayIso = new Date().toISOString().slice(0, 10);

    useEffect(() => {
        return () => {
            if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(photoPreviewUrl);
            }
        };
    }, [photoPreviewUrl]);

    const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null;
        if (!file) {
            return;
        }

        if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(photoPreviewUrl);
        }

        setPhotoPreviewUrl(URL.createObjectURL(file));
        setSelectedPhotoMeta({ name: file.name, type: file.type });
        form.setData((prev) => ({
            ...prev,
            profile_photo: file,
            remove_profile_photo: false,
        }));
    };

    const handleRemovePhoto = () => {
        if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(photoPreviewUrl);
        }

        setPhotoPreviewUrl(null);
        setSelectedPhotoMeta({});
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        form.setData((prev) => ({
            ...prev,
            profile_photo: null,
            remove_profile_photo: isEditing && Boolean(client?.profile_photo_url),
        }));
    };

    const isTiffPhoto = Boolean(
        photoPreviewUrl
            && detectFileKind(selectedPhotoMeta.name ?? photoPreviewUrl, selectedPhotoMeta.type) === 'tiff',
    );
    const { decodedUrl: decodedTiffPhotoUrl } = useDecodedTiffUrl(photoPreviewUrl ?? undefined, isTiffPhoto);
    const displayPhotoUrl = isTiffPhoto ? decodedTiffPhotoUrl : photoPreviewUrl;

    const handleReset = () => {
        form.reset();
        form.clearErrors();
        handleRemovePhoto();
    };

    const handleSubmit: FormEventHandler = (event) => {
        event.preventDefault();

        if (isEditing && client) {
            form.transform((data) => ({
                ...data,
                _method: 'put',
            }));
            form.post(`/permit/register/${client.id}`, {
                forceFormData: true,
            });
            return;
        }

        form.transform((data) => data);
        form.post('/permit/register', {
            forceFormData: true,
        });
    };

    const pageTitle = isEditing ? 'Edit Client' : 'Register Client';

    return (
        <AppShell title={pageTitle} breadcrumbs={['Home', 'Permit', 'Clients', isEditing ? 'Edit' : 'Register']}>
            <Head title={`${pageTitle} - Permit`} />

            <datalist id="talacogon-barangays">
                {barangays.map((barangay) => (
                    <option key={barangay.id} value={barangay.name} />
                ))}
            </datalist>

            <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                            <UserPlus className="h-5 w-5 text-brand-200" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                Client Profiling
                            </p>
                            <h2 className="text-lg font-semibold text-white">
                                {isEditing ? 'Update Client Profile' : 'Client Profiling & Registration Form'}
                            </h2>
                        </div>
                    </div>

                    <Link
                        href="/permit/register"
                        className="inline-flex h-9 items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Clients
                    </Link>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6 p-5">
                    {/* 1. Owner / Applicant Name */}
                    <FormSection
                        step="1"
                        title="Owner / Applicant Name"
                        description="Enter the full legal name, TIN, and an optional profile photo of the owner or applicant."
                        icon={<UserPlus className="h-4 w-4 text-forest-700 dark:text-cyan-400" />}
                    >
                        <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/60">
                            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                                {displayPhotoUrl ? (
                                    <img
                                        src={displayPhotoUrl}
                                        alt="Client profile preview"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <Camera className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                    Profile Photo <span className="font-normal text-slate-400">(Optional)</span>
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                    Upload a portrait image (JPG, PNG, WEBP, or TIFF up to 20MB).
                                </p>

                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        name="profile_photo"
                                        accept="image/*,.tif,.tiff,.heic,.heif,.avif"
                                        onChange={handlePhotoChange}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-forest-200 bg-forest-50 px-3 text-xs font-semibold text-forest-800 transition hover:bg-forest-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                                    >
                                        <Upload className="h-3.5 w-3.5" />
                                        {photoPreviewUrl ? 'Change Photo' : 'Upload Photo'}
                                    </button>

                                    {photoPreviewUrl && (
                                        <button
                                            type="button"
                                            onClick={handleRemovePhoto}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Remove
                                        </button>
                                    )}
                                </div>

                                {form.errors.profile_photo && (
                                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{form.errors.profile_photo}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Field label="Lastname" required error={form.errors.last_name}>
                                <input
                                    type="text"
                                    name="last_name"
                                    value={form.data.last_name}
                                    onChange={(e) => form.setData('last_name', e.target.value)}
                                    placeholder="e.g. Dela Cruz"
                                    className={inputClass}
                                    required
                                />
                            </Field>

                            <Field label="Firstname" required error={form.errors.first_name}>
                                <input
                                    type="text"
                                    name="first_name"
                                    value={form.data.first_name}
                                    onChange={(e) => form.setData('first_name', e.target.value)}
                                    placeholder="e.g. Juan"
                                    className={inputClass}
                                    required
                                />
                            </Field>

                            <Field label="M.I." required error={form.errors.middle_initial}>
                                <input
                                    type="text"
                                    name="middle_initial"
                                    maxLength={10}
                                    value={form.data.middle_initial}
                                    onChange={(e) => form.setData('middle_initial', e.target.value)}
                                    placeholder="e.g. R."
                                    className={inputClass}
                                    required
                                />
                            </Field>

                            <Field label="TIN" required error={form.errors.tin}>
                                <input
                                    type="text"
                                    name="tin"
                                    value={form.data.tin}
                                    onChange={(e) => form.setData('tin', e.target.value)}
                                    placeholder="000-000-000-000"
                                    className={inputClass}
                                    required
                                />
                            </Field>

                            <Field label="Birthdate" error={form.errors.birthdate}>
                                <input
                                    type="date"
                                    name="birthdate"
                                    max={todayIso}
                                    value={form.data.birthdate}
                                    onChange={(e) => form.setData('birthdate', e.target.value)}
                                    className={inputClass}
                                />
                                {form.data.birthdate && (
                                    <p className="mt-1 text-[11px] font-medium text-forest-700 dark:text-cyan-400">
                                        Computed Age: {formatClientAge(form.data.birthdate)}
                                    </p>
                                )}
                            </Field>

                            <Field label="Gender" error={form.errors.gender}>
                                <select
                                    name="gender"
                                    value={form.data.gender}
                                    onChange={(e) => form.setData('gender', e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">Select gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Non-Binary">Non-Binary</option>
                                    <option value="Prefer not to say">Prefer not to say</option>
                                </select>
                            </Field>

                            <Field label="Marital Status" error={form.errors.marital_status}>
                                <select
                                    name="marital_status"
                                    value={form.data.marital_status}
                                    onChange={(e) => form.setData('marital_status', e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">Select marital status</option>
                                    <option value="Single">Single</option>
                                    <option value="Married">Married</option>
                                    <option value="Widowed">Widowed</option>
                                    <option value="Separated">Separated</option>
                                    <option value="Annulled / Divorced">Annulled / Divorced</option>
                                </select>
                            </Field>

                            <Field label="Nationality" error={form.errors.nationality}>
                                <input
                                    type="text"
                                    name="nationality"
                                    value={form.data.nationality}
                                    onChange={(e) => form.setData('nationality', e.target.value)}
                                    placeholder="e.g. Filipino"
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Place of Birth" error={form.errors.place_of_birth}>
                                <input
                                    type="text"
                                    name="place_of_birth"
                                    value={form.data.place_of_birth}
                                    onChange={(e) => form.setData('place_of_birth', e.target.value)}
                                    placeholder="e.g. Talacogon, Agusan del Sur"
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Email Address" error={form.errors.email}>
                                <input
                                    type="email"
                                    name="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    placeholder="e.g. juan.delacruz@email.com"
                                    className={inputClass}
                                />
                            </Field>
                        </div>
                    </FormSection>

                    {/* 2. Address */}
                    <FormSection
                        step="2"
                        title="Address"
                        description="Residential or mailing address and contact details of the owner or applicant."
                        icon={<MapPin className="h-4 w-4 text-forest-700 dark:text-cyan-400" />}
                    >
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Field label="House No." error={form.errors.house_no}>
                                <input
                                    type="text"
                                    name="house_no"
                                    value={form.data.house_no}
                                    onChange={(e) => form.setData('house_no', e.target.value)}
                                    placeholder="e.g. 123 / Blk 4"
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Street" error={form.errors.street}>
                                <input
                                    type="text"
                                    name="street"
                                    value={form.data.street}
                                    onChange={(e) => form.setData('street', e.target.value)}
                                    placeholder="e.g. Rizal Street"
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Subdivision" error={form.errors.subdivision}>
                                <input
                                    type="text"
                                    name="subdivision"
                                    value={form.data.subdivision}
                                    onChange={(e) => form.setData('subdivision', e.target.value)}
                                    placeholder="e.g. Poblacion Village"
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Barangay" required error={form.errors.barangay}>
                                <input
                                    type="text"
                                    name="barangay"
                                    list="talacogon-barangays"
                                    value={form.data.barangay}
                                    onChange={(e) => form.setData('barangay', e.target.value)}
                                    placeholder="Select or type barangay"
                                    className={inputClass}
                                    required
                                />
                            </Field>

                            <Field label="City / Municipality" required error={form.errors.city_municipality}>
                                <input
                                    type="text"
                                    name="city_municipality"
                                    value={form.data.city_municipality}
                                    readOnly
                                    className={readOnlyInputClass}
                                    required
                                />
                            </Field>

                            <Field label="Province" required error={form.errors.province}>
                                <input
                                    type="text"
                                    name="province"
                                    value={form.data.province}
                                    readOnly
                                    className={readOnlyInputClass}
                                    required
                                />
                            </Field>

                            <Field label="Zip Code" required error={form.errors.zip_code}>
                                <input
                                    type="text"
                                    name="zip_code"
                                    value={form.data.zip_code}
                                    onChange={(e) => form.setData('zip_code', e.target.value)}
                                    placeholder="e.g. 8510"
                                    className={inputClass}
                                    required
                                />
                            </Field>

                            <Field label="Contact Number" required error={form.errors.contact_number}>
                                <input
                                    type="text"
                                    name="contact_number"
                                    value={form.data.contact_number}
                                    onChange={(e) => form.setData('contact_number', e.target.value)}
                                    placeholder="e.g. 09XX XXX XXXX"
                                    className={inputClass}
                                    required
                                />
                            </Field>
                        </div>
                    </FormSection>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Fields marked with <span className="font-semibold text-rose-600">*</span> are required.
                        </p>

                        <div className="flex items-center gap-2.5">
                            {isEditing ? (
                                <Link
                                    href="/permit/register"
                                    className="inline-flex h-10 items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back
                                </Link>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    disabled={form.processing}
                                    className="inline-flex h-10 items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    Reset
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex h-10 items-center gap-2 rounded-2xl bg-forest-700 px-5 text-sm font-semibold text-brand-50 shadow-xs transition hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                            >
                                {isEditing ? <Save className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                                {form.processing
                                    ? isEditing
                                        ? 'Saving Changes...'
                                        : 'Registering Client...'
                                    : isEditing
                                      ? 'Update Client'
                                      : 'Save Client'}
                            </button>
                        </div>
                    </div>
                </form>
            </section>
        </AppShell>
    );
}

function FormSection({
    step,
    title,
    description,
    icon,
    action,
    children,
}: {
    step: string;
    title: string;
    description: string;
    icon: ReactNode;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-forest-700 text-xs font-bold text-white dark:bg-cyan-600">
                        {step}
                    </span>
                    <div>
                        <div className="flex items-center gap-1.5">
                            {icon}
                            <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">{title}</h3>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
                    </div>
                </div>
                {action}
            </div>
            {children}
        </div>
    );
}

function Field({
    label,
    required = false,
    error,
    children,
}: {
    label: string;
    required?: boolean;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {label}
                {required && <span className="ml-0.5 text-rose-600">*</span>}
            </label>
            {children}
            {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}
