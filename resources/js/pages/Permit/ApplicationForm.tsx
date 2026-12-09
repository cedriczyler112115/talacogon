import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    BadgeCheck,
    Building2,
    Check,
    ChevronDown,
    Copy,
    FileCheck2,
    FileText,
    History,
    ListChecks,
    Lock,
    MapPin,
    Pencil,
    Save,
    Trash2,
    Upload,
    UserCheck,
    UserRound,
    X,
} from 'lucide-react';
import { FormEventHandler, ReactNode, useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { type BarangayGeoOption, ConstructionGeotagMap } from '@/components/construction-geotag-map';
import {
    detectFileKind,
    FilePreviewModal,
    FileThumbnailCard,
    type FilePreviewPayload,
} from '@/components/file-preview-thumbnail';
import type { WizardFieldItem, WizardStepItem } from '@/pages/Libraries/PermitWizard';
import type { PermitApplicationRow } from '@/pages/Permit/FilingPermit';
import { formatBirthdate, formatClientAge, type PermitClientRecord } from '@/pages/Permit/RegisterClient';

type PermitTypeOption = {
    id: number;
    code?: string | null;
    name: string;
    active_wizard_steps?: WizardStepItem[];
};

type LookupOption = {
    id: number;
    name: string;
};

type StepStatusInfo = {
    index: number;
    number: number;
    name: string;
    completed: boolean;
};

type PermitStatusOption = {
    id: number;
    name: string;
    color?: string | null;
};

type FieldAuditInfo = {
    user_name: string;
    action: string;
    updated_at?: string | null;
    old_value?: string | null;
    new_value?: string | null;
};

type StepAuditInfo = {
    user_name: string;
    action: string;
    updated_at?: string | null;
};

type AuditLogEntry = {
    id: number;
    user_name: string;
    step_id?: number | null;
    step_title?: string | null;
    field_key: string;
    field_label: string;
    action: string;
    old_value?: string | null;
    new_value?: string | null;
    created_at?: string | null;
};

type Props = {
    client: PermitClientRecord;
    application: PermitApplicationRow | null;
    currentStepInfo?: StepStatusInfo;
    trackMode?: boolean;
    canEdit?: boolean;
    viewOnly?: boolean;
    fieldAuditMap?: Record<string, FieldAuditInfo>;
    stepAuditMap?: Record<string, StepAuditInfo>;
    auditLogs?: AuditLogEntry[];
    barangays: BarangayGeoOption[];
    permitTypes: PermitTypeOption[];
    scopeOfWorks: LookupOption[];
    occupancyTypes: LookupOption[];
    permitStatuses: PermitStatusOption[];
};

type WizardFileValue = {
    path?: string;
    name?: string;
    url?: string;
    mime_type?: string | null;
    size?: number | null;
};

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

const inputClass =
    'h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

const readOnlyInputClass =
    'h-10 w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100 px-3 text-sm font-medium text-slate-600 outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400';

export default function ApplicationForm({
    client,
    application,
    currentStepInfo,
    trackMode = false,
    canEdit = true,
    viewOnly = false,
    fieldAuditMap = {},
    stepAuditMap = {},
    auditLogs = [],
    barangays,
    permitTypes,
    scopeOfWorks,
    occupancyTypes,
    permitStatuses,
}: Props) {
    const isEditing = application !== null;
    const [editingUnlocked, setEditingUnlocked] = useState(!viewOnly);
    const isCompletedStatus = (application?.status ?? baseData.status).trim().toLowerCase().startsWith('completed');
    const isReadOnlyView = Boolean(!canEdit || (trackMode && !canEdit) || (viewOnly && !editingUnlocked));
    const backHref = trackMode ? '/permit/track' : '/permit/filing';
    const [auditHistoryOpen, setAuditHistoryOpen] = useState(false);

    useEffect(() => {
        setEditingUnlocked(!viewOnly);
    }, [viewOnly]);
    const activeInputClass = isReadOnlyView ? readOnlyInputClass : inputClass;
    const { errors: serverErrors, flash } = usePage<{
        errors: Record<string, string>;
        flash?: { success?: string | null; error?: string | null };
    }>().props;

    const [activeStepIndex, setActiveStepIndex] = useState(currentStepInfo?.index ?? 0);
    const [expandedStepIndex, setExpandedStepIndex] = useState<number | null>(currentStepInfo?.index ?? 0);
    const [stepOneCollapsed, setStepOneCollapsed] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [savingDetails, setSavingDetails] = useState(false);
    const [savingStepId, setSavingStepId] = useState<number | null>(null);
    const [releaseModalOpen, setReleaseModalOpen] = useState(false);
    const [releasingPermit, setReleasingPermit] = useState(false);
    const [stepErrors, setStepErrors] = useState<Record<string, string>>({});

    const [baseData, setBaseData] = useState({
        project_title: application?.project_title ?? '',
        permit_type: application?.permit_type ?? permitTypes[0]?.name ?? '',
        scope_of_work: application?.scope_of_work ?? scopeOfWorks[0]?.name ?? '',
        occupancy_type: application?.occupancy_type ?? occupancyTypes[0]?.name ?? '',
        status: application?.status ?? permitStatuses[0]?.name ?? 'On-Process',
        lot_no: application?.lot_no ?? '',
        blk_no: application?.blk_no ?? '',
        tct_no: application?.tct_no ?? '',
        tax_dec_no: application?.tax_dec_no ?? '',
        construction_street: application?.construction_street ?? '',
        construction_barangay: application?.construction_barangay ?? '',
        construction_city_municipality: 'Talacogon',
        construction_province: 'Agusan del Sur',
        construction_latitude:
            application?.construction_latitude !== null && application?.construction_latitude !== undefined
                ? String(application.construction_latitude)
                : '',
        construction_longitude:
            application?.construction_longitude !== null && application?.construction_longitude !== undefined
                ? String(application.construction_longitude)
                : '',
    });

    const [wizardData, setWizardData] = useState<Record<string, unknown>>(
        () => (application?.wizard_data as Record<string, unknown> | undefined) ?? {},
    );
    const [wizardFiles, setWizardFiles] = useState<Record<string, File | null>>({});
    const [wizardRemovedFiles, setWizardRemovedFiles] = useState<Record<string, boolean>>({});
    const [previewFile, setPreviewFile] = useState<FilePreviewPayload | null>(null);

    const selectedPermitType = useMemo(
        () => permitTypes.find((type) => type.name === baseData.permit_type) ?? null,
        [permitTypes, baseData.permit_type],
    );

    const dynamicSteps: WizardStepItem[] = useMemo(
        () => selectedPermitType?.active_wizard_steps ?? [],
        [selectedPermitType],
    );

    const totalSteps = dynamicSteps.length;
    const clampedActiveStepIndex = totalSteps > 0 ? Math.min(activeStepIndex, totalSteps - 1) : 0;
    const isLastStep = totalSteps === 0 || clampedActiveStepIndex >= totalSteps - 1;
    const currentDynamicStep = totalSteps > 0 ? dynamicSteps[clampedActiveStepIndex] ?? null : null;

    const mergedErrors = useMemo(
        () => ({
            ...serverErrors,
            ...stepErrors,
        }),
        [serverErrors, stepErrors],
    );

    const setBaseField = (field: keyof typeof baseData, value: string) => {
        setBaseData((prev) => ({ ...prev, [field]: value }));
        setStepErrors((prev) => {
            if (!prev[field]) {
                return prev;
            }
            const next = { ...prev };
            delete next[field];
            return next;
        });

        if (field === 'permit_type') {
            setActiveStepIndex(0);
            setStepErrors({});
        }
    };

    const copyClientAddressToConstruction = () => {
        setBaseData((prev) => ({
            ...prev,
            construction_street: client.street ?? '',
            construction_barangay: client.barangay ?? '',
        }));
        setStepErrors((prev) => {
            const next = { ...prev };
            delete next.construction_barangay;
            return next;
        });
    };

    const validateBaseFields = (): Record<string, string> => {
        const errors: Record<string, string> = {};

        if (!baseData.permit_type.trim()) {
            errors.permit_type = 'Permit Type is required.';
        }
        if (!baseData.construction_barangay.trim()) {
            errors.construction_barangay = 'Barangay is required.';
        }
        if (isEditing && !baseData.status.trim()) {
            errors.status = 'Status is required.';
        }

        const latStr = baseData.construction_latitude.trim();
        const lngStr = baseData.construction_longitude.trim();
        if (latStr === '') {
            errors.construction_latitude = 'Latitude is required. Please pin the construction location on the map.';
        } else {
            const latNum = Number(latStr);
            if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
                errors.construction_latitude = 'Latitude must be between -90 and 90.';
            }
        }
        if (lngStr === '') {
            errors.construction_longitude = 'Longitude is required. Please pin the construction location on the map.';
        } else {
            const lngNum = Number(lngStr);
            if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
                errors.construction_longitude = 'Longitude must be between -180 and 180.';
            }
        }

        return errors;
    };

    const validateStepAt = (stepIndex: number): Record<string, string> => {
        const errors: Record<string, string> = {};
        const dynamicStep = dynamicSteps[stepIndex];
        if (!dynamicStep) {
            return errors;
        }

        for (const field of dynamicStep.fields) {
            const key = field.field_key;

            if (field.field_type === 'file') {
                const selectedFile = wizardFiles[key];
                const existingFile = wizardData[key] as WizardFileValue | null | undefined;
                const hasExistingFile = Boolean(existingFile && existingFile.path && !wizardRemovedFiles[key]);

                if (selectedFile && selectedFile.size > MAX_UPLOAD_BYTES) {
                    errors[`wizard_files.${key}`] = `${field.label} must not exceed 20 MB.`;
                    continue;
                }

                if (field.is_required && !selectedFile && !hasExistingFile) {
                    errors[`wizard_files.${key}`] = `${field.label} is required.`;
                }
                continue;
            }

            const value = wizardData[key];
            const errorKey = `wizard_data.${key}`;

            if (field.field_type === 'checkbox') {
                if (field.is_required && value !== true && value !== '1' && value !== 1) {
                    errors[errorKey] = `${field.label} must be checked.`;
                }
                continue;
            }

            const stringValue = value === null || value === undefined ? '' : String(value).trim();

            if (field.is_required && stringValue === '') {
                errors[errorKey] = `${field.label} is required.`;
                continue;
            }

            if (stringValue !== '') {
                if (field.field_type === 'number' && Number.isNaN(Number(stringValue))) {
                    errors[errorKey] = `${field.label} must be a valid number.`;
                }
                if (field.field_type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stringValue)) {
                    errors[errorKey] = `${field.label} must be a valid email address.`;
                }
            }
        }

        return errors;
    };

    const handleNextStep = () => {
        if (totalSteps === 0) {
            return;
        }

        const validationErrors = validateStepAt(clampedActiveStepIndex);
        if (Object.keys(validationErrors).length > 0) {
            setStepErrors(validationErrors);
            if (isEditing) {
                setExpandedStepIndex(clampedActiveStepIndex);
            }
            return;
        }

        setStepErrors({});
        const nextIndex = Math.min(clampedActiveStepIndex + 1, totalSteps - 1);
        setActiveStepIndex(nextIndex);
        if (isEditing) {
            setExpandedStepIndex(nextIndex);
        }
    };

    const isStepSavedComplete = (stepIndex: number): boolean => {
        const step = dynamicSteps[stepIndex];
        if (!step) {
            return true;
        }

        const savedWizard = (application?.wizard_data ?? {}) as Record<string, unknown>;

        for (const field of step.fields) {
            if (!field.is_required) {
                continue;
            }

            const savedValue = savedWizard[field.field_key];

            if (field.field_type === 'file') {
                const fileObj = (typeof savedValue === 'object' && savedValue !== null ? savedValue : null) as WizardFileValue | null;
                if (!fileObj?.path && !fileObj?.url) {
                    return false;
                }
                continue;
            }

            if (field.field_type === 'checkbox') {
                if (savedValue !== true && savedValue !== '1' && savedValue !== 1) {
                    return false;
                }
                continue;
            }

            if (savedValue === null || savedValue === undefined || String(savedValue).trim() === '') {
                return false;
            }
        }

        return true;
    };

    const unlockedUpToIndex = useMemo(() => {
        if (!isEditing || totalSteps === 0) {
            return 0;
        }

        let maxUnlocked = 0;
        while (maxUnlocked < totalSteps - 1 && isStepSavedComplete(maxUnlocked)) {
            maxUnlocked++;
        }

        return maxUnlocked;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEditing, totalSteps, application?.wizard_data, dynamicSteps]);

    const handleStepHeaderClick = (targetIndex: number) => {
        if (isEditing && targetIndex > unlockedUpToIndex) {
            return;
        }

        if (isEditing && expandedStepIndex === targetIndex) {
            setExpandedStepIndex(null);
            return;
        }

        if (targetIndex <= clampedActiveStepIndex) {
            setStepErrors({});
            setActiveStepIndex(targetIndex);
            if (isEditing) {
                setExpandedStepIndex(targetIndex);
            }
            return;
        }

        for (let idx = clampedActiveStepIndex; idx < targetIndex; idx++) {
            const validationErrors = validateStepAt(idx);
            if (Object.keys(validationErrors).length > 0) {
                setActiveStepIndex(idx);
                if (isEditing) {
                    setExpandedStepIndex(idx);
                }
                setStepErrors(validationErrors);
                return;
            }
        }

        setStepErrors({});
        setActiveStepIndex(targetIndex);
        if (isEditing) {
            setExpandedStepIndex(targetIndex);
        }
    };

    const allStepsMeta = dynamicSteps.map((step, idx) => ({
        index: idx,
        number: idx + 1,
        title: step.title,
        step,
    }));

    const liveCurrentStep: StepStatusInfo = (() => {
        for (const meta of allStepsMeta) {
            const errs = validateStepAt(meta.index);
            if (Object.keys(errs).length > 0) {
                return {
                    index: meta.index,
                    number: meta.number,
                    name: meta.title,
                    completed: false,
                };
            }
        }

        if (allStepsMeta.length > 0) {
            const lastMeta = allStepsMeta[allStepsMeta.length - 1];
            return {
                index: lastMeta.index,
                number: lastMeta.number,
                name: lastMeta.title,
                completed: true,
            };
        }

        return {
            index: 0,
            number: 1,
            name: '',
            completed: Object.keys(validateBaseFields()).length === 0,
        };
    })();

    const handleSaveDetails = () => {
        if (!application || isReadOnlyView || savingDetails) {
            return;
        }

        const baseErrors = validateBaseFields();
        if (Object.keys(baseErrors).length > 0) {
            setStepOneCollapsed(false);
            setStepErrors(baseErrors);
            return;
        }

        setStepErrors({});
        const targetUrl = trackMode
            ? `/permit/track/${application.id}/details`
            : `/permit/filing/applications/${application.id}/details`;

        router.put(targetUrl, baseData, {
            preserveScroll: true,
            onStart: () => setSavingDetails(true),
            onFinish: () => setSavingDetails(false),
        });
    };

    const handleSaveStep = (stepIndex: number, step: WizardStepItem) => {
        if (!application || isReadOnlyView || savingStepId !== null) {
            return;
        }

        const errs = validateStepAt(stepIndex);
        if (Object.keys(errs).length > 0) {
            setStepErrors(errs);
            return;
        }

        setStepErrors({});
        const payload = new FormData();
        payload.append('_method', 'put');

        step.fields.forEach((field) => {
            const key = field.field_key;

            if (field.field_type === 'file') {
                const file = wizardFiles[key];
                if (file instanceof File) {
                    payload.append(`wizard_files[${key}]`, file);
                }
                if (wizardRemovedFiles[key]) {
                    payload.append(`wizard_removed_files[${key}]`, '1');
                }
                return;
            }

            if (field.field_type === 'checkbox') {
                payload.append(`wizard_data[${key}]`, wizardData[key] ? '1' : '0');
                return;
            }

            const rawValue = wizardData[key];
            if (rawValue !== undefined && rawValue !== null) {
                payload.append(`wizard_data[${key}]`, String(rawValue));
            }
        });

        const targetUrl = trackMode
            ? `/permit/track/${application.id}/steps/${step.id}`
            : `/permit/filing/applications/${application.id}/steps/${step.id}`;

        router.post(targetUrl, payload, {
            forceFormData: true,
            preserveScroll: true,
            onStart: () => setSavingStepId(step.id),
            onSuccess: () => {
                const stepKeys = step.fields.map((f) => f.field_key);
                setWizardFiles((prev) => {
                    const next = { ...prev };
                    stepKeys.forEach((k) => delete next[k]);
                    return next;
                });
                setWizardRemovedFiles((prev) => {
                    const next = { ...prev };
                    stepKeys.forEach((k) => delete next[k]);
                    return next;
                });
                if (stepIndex + 1 < totalSteps) {
                    setActiveStepIndex(stepIndex + 1);
                    setExpandedStepIndex(stepIndex + 1);
                }
            },
            onFinish: () => setSavingStepId(null),
        });
    };

    const handleConfirmRelease = () => {
        if (!application || isReadOnlyView || releasingPermit) {
            return;
        }

        const targetUrl = trackMode
            ? `/permit/track/${application.id}/release`
            : `/permit/filing/applications/${application.id}/release`;

        router.put(
            targetUrl,
            {},
            {
                preserveScroll: true,
                onStart: () => setReleasingPermit(true),
                onSuccess: () => {
                    setBaseField('status', 'Completed - Permit Released');
                    setReleaseModalOpen(false);
                },
                onFinish: () => setReleasingPermit(false),
            },
        );
    };

    const handleSubmit: FormEventHandler = (event) => {
        event.preventDefault();

        if (isReadOnlyView) {
            return;
        }

        const baseErrors = validateBaseFields();
        if (Object.keys(baseErrors).length > 0) {
            setStepOneCollapsed(false);
            setStepErrors(baseErrors);
            return;
        }

        if (isEditing) {
            for (const meta of allStepsMeta) {
                const validationErrors = validateStepAt(meta.index);
                if (Object.keys(validationErrors).length > 0) {
                    setActiveStepIndex(meta.index);
                    setExpandedStepIndex(meta.index);
                    setStepErrors(validationErrors);
                    return;
                }
            }
        }

        const payload = new FormData();

        if (isEditing) {
            payload.append('_method', 'put');
        }

        Object.entries(baseData).forEach(([key, value]) => {
            payload.append(key, value ?? '');
        });

        if (isEditing) {
            dynamicSteps.forEach((step) => {
                step.fields.forEach((field) => {
                    const key = field.field_key;

                    if (field.field_type === 'file') {
                        const file = wizardFiles[key];
                        if (file instanceof File) {
                            payload.append(`wizard_files[${key}]`, file);
                        }
                        if (wizardRemovedFiles[key]) {
                            payload.append(`wizard_removed_files[${key}]`, '1');
                        }
                        return;
                    }

                    if (field.field_type === 'checkbox') {
                        payload.append(`wizard_data[${key}]`, wizardData[key] ? '1' : '0');
                        return;
                    }

                    const rawValue = wizardData[key];
                    if (rawValue !== undefined && rawValue !== null) {
                        payload.append(`wizard_data[${key}]`, String(rawValue));
                    }
                });
            });
        }

        const url =
            isEditing && application
                ? trackMode
                    ? `/permit/track/${application.id}`
                    : `/permit/filing/applications/${application.id}`
                : `/permit/filing/apply/${client.id}`;

        router.post(url, payload, {
            forceFormData: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
        });
    };

    const fullName = `${client.last_name}, ${client.first_name}${client.middle_initial ? ` ${client.middle_initial}` : ''}`;
    const fullAddress = [
        client.house_no,
        client.street,
        client.subdivision,
        `Brgy. ${client.barangay}`,
        client.city_municipality,
        client.province,
        client.zip_code,
    ]
        .filter(Boolean)
        .join(', ');
    const initials = `${client.first_name.charAt(0)}${client.last_name.charAt(0)}`.toUpperCase();
    const pageTitle = trackMode
        ? isReadOnlyView
            ? 'Track Permit Application'
            : 'Track & Edit Permit Application'
        : isEditing
          ? 'Edit Permit Application'
          : 'Apply Permit';
    const currentStepErrorMessages = Object.values(stepErrors);

    const configuredStatuses =
        permitStatuses.length > 0
            ? permitStatuses.map((item) => item.name)
            : ['On-Process', 'For Review', 'Approved', 'Rejected'];

    const statusOptions = Array.from(
        new Set([
            ...configuredStatuses,
            ...dynamicSteps.map((step) => step.title),
        ]),
    );

    const selectedBarangayGeo = useMemo(
        () =>
            barangays.find(
                (item) => item.name.toLowerCase() === baseData.construction_barangay.trim().toLowerCase(),
            ) ?? null,
        [barangays, baseData.construction_barangay],
    );

    const parsedLatitude =
        baseData.construction_latitude.trim() !== '' && !Number.isNaN(Number(baseData.construction_latitude))
            ? Number(baseData.construction_latitude)
            : null;
    const parsedLongitude =
        baseData.construction_longitude.trim() !== '' && !Number.isNaN(Number(baseData.construction_longitude))
            ? Number(baseData.construction_longitude)
            : null;

    const handleMapCoordinatesChange = (lat: number | null, lng: number | null) => {
        setBaseData((prev) => ({
            ...prev,
            construction_latitude: lat !== null ? String(lat) : '',
            construction_longitude: lng !== null ? String(lng) : '',
        }));
        setStepErrors((prev) => {
            const next = { ...prev };
            delete next.construction_latitude;
            delete next.construction_longitude;
            return next;
        });
    };

    const renderOwnerProfileCard = () => (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <UserCheck className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        Owner / Applicant Profile
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Selected client from the Permit Client directory.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 items-center gap-3">
                    {client.profile_photo_url ? (
                        <img
                            src={client.profile_photo_url}
                            alt={fullName}
                            className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                        />
                    ) : (
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-forest-200 bg-forest-100 text-sm font-bold text-forest-800 dark:border-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                            {initials}
                        </span>
                    )}

                    <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Owner / Applicant
                        </p>
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{fullName}</p>
                    </div>
                </div>

                <div className="min-w-0 text-left">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Email Address</p>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                        {client.email || '—'}
                    </p>
                </div>
            </div>

            <div className="grid gap-2.5 border-t border-slate-100 pt-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 dark:border-slate-800">
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">TIN</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">{client.tin}</p>
                </div>
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Contact Number</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {client.contact_number}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Date of Birth</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {formatBirthdate(client.birthdate)}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Age</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {formatClientAge(client.birthdate, client.age)}
                    </p>
                </div>
                <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Address</p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{fullAddress}</p>
                </div>
            </div>
        </div>
    );

    const renderApplicationAndLocationSidebarCard = () => {
        const baseErrorCount = Object.keys(validateBaseFields()).length;
        const isExpanded = isEditing ? !stepOneCollapsed : true;

        return (
            <div
                className={`overflow-hidden rounded-2xl border transition ${
                    baseErrorCount > 0
                        ? 'border-rose-400 bg-white ring-2 ring-rose-100 dark:border-rose-700 dark:bg-slate-900 dark:ring-rose-950/60'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
                }`}
            >
                {isEditing ? (
                    <button
                        type="button"
                        onClick={() => setStepOneCollapsed((prev) => !prev)}
                        aria-expanded={isExpanded}
                        className="flex w-full items-center justify-between gap-2.5 bg-white px-4 py-3.5 text-left transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60"
                    >
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-forest-700 text-white dark:bg-cyan-600">
                                <Building2 className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                                <span className="block text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Application &amp; Location
                                </span>
                                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    Classification, construction address, and geotagging map.
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            {stepAuditMap.base && (
                                <span
                                    title={`Last updated by ${stepAuditMap.base.user_name}${stepAuditMap.base.updated_at ? ` on ${stepAuditMap.base.updated_at}` : ''}`}
                                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                    <UserRound className="h-3 w-3 text-forest-700 dark:text-cyan-400" />
                                    <span className="max-w-[110px] truncate">{stepAuditMap.base.user_name}</span>
                                </span>
                            )}
                            <ChevronDown
                                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                }`}
                            />
                        </div>
                    </button>
                ) : (
                    <div className="flex items-center justify-between gap-2.5 bg-white px-4 py-3.5 dark:bg-slate-900">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-forest-700 text-white dark:bg-cyan-600">
                                <Building2 className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                                <span className="block text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    Application Details &amp; Location
                                </span>
                                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    Fill in project classification, site address, and pin location.
                                </p>
                            </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-forest-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                            Form
                        </span>
                    </div>
                )}

                {isExpanded && (
                    <div className="space-y-4 border-t border-slate-200 p-4 dark:border-slate-800">
                        {/* Application Details */}
                        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                                <FileText className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                    Application Details
                                </h4>
                            </div>

                            <div className="grid gap-3">
                                <Field label="Project Title" error={mergedErrors.project_title} audit={fieldAuditMap.project_title}>
                                    <input
                                        type="text"
                                        name="project_title"
                                        value={baseData.project_title}
                                        onChange={(e) => setBaseField('project_title', e.target.value)}
                                        placeholder="e.g. Proposed Two-Storey Residence"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                    />
                                </Field>

                                <Field label="Permit Type" required error={mergedErrors.permit_type} audit={fieldAuditMap.permit_type}>
                                    <select
                                        name="permit_type"
                                        value={baseData.permit_type}
                                        onChange={(e) => setBaseField('permit_type', e.target.value)}
                                        disabled={isReadOnlyView}
                                        className={activeInputClass}
                                        required
                                    >
                                        <option value="">Select permit type</option>
                                        {renderSelectOptions(permitTypes, baseData.permit_type, true)}
                                    </select>
                                </Field>

                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                                    <Field label="Scope of Work" error={mergedErrors.scope_of_work} audit={fieldAuditMap.scope_of_work}>
                                        <select
                                            name="scope_of_work"
                                            value={baseData.scope_of_work}
                                            onChange={(e) => setBaseField('scope_of_work', e.target.value)}
                                            disabled={isReadOnlyView}
                                            className={activeInputClass}
                                        >
                                            <option value="">Select scope of work</option>
                                            {renderSelectOptions(scopeOfWorks, baseData.scope_of_work)}
                                        </select>
                                    </Field>

                                    <Field label="Occupancy Type" error={mergedErrors.occupancy_type} audit={fieldAuditMap.occupancy_type}>
                                        <select
                                            name="occupancy_type"
                                            value={baseData.occupancy_type}
                                            onChange={(e) => setBaseField('occupancy_type', e.target.value)}
                                            disabled={isReadOnlyView}
                                            className={activeInputClass}
                                        >
                                            <option value="">Select occupancy type</option>
                                            {renderSelectOptions(occupancyTypes, baseData.occupancy_type)}
                                        </select>
                                    </Field>
                                </div>

                                {isEditing && (
                                    <Field label="Status" required error={mergedErrors.status} audit={fieldAuditMap.status}>
                                        <select
                                            name="status"
                                            value={baseData.status}
                                            onChange={(e) => setBaseField('status', e.target.value)}
                                            disabled={isReadOnlyView}
                                            className={activeInputClass}
                                            required
                                        >
                                            {!statusOptions.includes(baseData.status) && (
                                                <option value={baseData.status}>{baseData.status}</option>
                                            )}
                                            {statusOptions.map((opt) => (
                                                <option key={opt} value={opt}>
                                                    {opt}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                )}
                            </div>
                        </div>

                        {/* Location of Construction */}
                        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                    <Building2 className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                        Location of Construction
                                    </h4>
                                </div>

                                {!isReadOnlyView && (
                                    <button
                                        type="button"
                                        onClick={copyClientAddressToConstruction}
                                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                    >
                                        <Copy className="h-3 w-3" />
                                        Same as Client
                                    </button>
                                )}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                                <Field label="Lot No." error={mergedErrors.lot_no} audit={fieldAuditMap.lot_no}>
                                    <input
                                        type="text"
                                        name="lot_no"
                                        value={baseData.lot_no}
                                        onChange={(e) => setBaseField('lot_no', e.target.value)}
                                        placeholder="e.g. Lot 12"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                    />
                                </Field>

                                <Field label="Blk No." error={mergedErrors.blk_no} audit={fieldAuditMap.blk_no}>
                                    <input
                                        type="text"
                                        name="blk_no"
                                        value={baseData.blk_no}
                                        onChange={(e) => setBaseField('blk_no', e.target.value)}
                                        placeholder="e.g. Blk 3"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                    />
                                </Field>

                                <Field label="TCT No." error={mergedErrors.tct_no} audit={fieldAuditMap.tct_no}>
                                    <input
                                        type="text"
                                        name="tct_no"
                                        value={baseData.tct_no}
                                        onChange={(e) => setBaseField('tct_no', e.target.value)}
                                        placeholder="e.g. T-12345"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                    />
                                </Field>

                                <Field label="Current Tax Dec No." error={mergedErrors.tax_dec_no} audit={fieldAuditMap.tax_dec_no}>
                                    <input
                                        type="text"
                                        name="tax_dec_no"
                                        value={baseData.tax_dec_no}
                                        onChange={(e) => setBaseField('tax_dec_no', e.target.value)}
                                        placeholder="e.g. TD-2026-0045"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                    />
                                </Field>
                            </div>

                            <div className="grid gap-3">
                                <Field label="Street" error={mergedErrors.construction_street} audit={fieldAuditMap.construction_street}>
                                    <input
                                        type="text"
                                        name="construction_street"
                                        value={baseData.construction_street}
                                        onChange={(e) => setBaseField('construction_street', e.target.value)}
                                        placeholder="e.g. Purok 2 Highway"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                    />
                                </Field>

                                <Field label="Barangay" required error={mergedErrors.construction_barangay} audit={fieldAuditMap.construction_barangay}>
                                    <input
                                        type="text"
                                        name="construction_barangay"
                                        list="talacogon-barangays"
                                        value={baseData.construction_barangay}
                                        onChange={(e) => setBaseField('construction_barangay', e.target.value)}
                                        placeholder="Select or type barangay"
                                        readOnly={isReadOnlyView}
                                        className={activeInputClass}
                                        required
                                    />
                                </Field>

                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                                    <Field label="City / Municipality" required error={mergedErrors.construction_city_municipality}>
                                        <input
                                            type="text"
                                            name="construction_city_municipality"
                                            value={baseData.construction_city_municipality}
                                            readOnly
                                            className={readOnlyInputClass}
                                            required
                                        />
                                    </Field>

                                    <Field label="Province" required error={mergedErrors.construction_province}>
                                        <input
                                            type="text"
                                            name="construction_province"
                                            value={baseData.construction_province}
                                            readOnly
                                            className={readOnlyInputClass}
                                            required
                                        />
                                    </Field>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                                    <Field label="Latitude (Geotag)" required error={mergedErrors.construction_latitude} audit={fieldAuditMap.construction_latitude}>
                                        <input
                                            type="number"
                                            step="any"
                                            name="construction_latitude"
                                            value={baseData.construction_latitude}
                                            onChange={(e) => setBaseField('construction_latitude', e.target.value)}
                                            placeholder="e.g. 8.406900"
                                            readOnly={isReadOnlyView}
                                            className={activeInputClass}
                                            required
                                        />
                                    </Field>

                                    <Field label="Longitude (Geotag)" required error={mergedErrors.construction_longitude} audit={fieldAuditMap.construction_longitude}>
                                        <input
                                            type="number"
                                            step="any"
                                            name="construction_longitude"
                                            value={baseData.construction_longitude}
                                            onChange={(e) => setBaseField('construction_longitude', e.target.value)}
                                            placeholder="e.g. 125.795100"
                                            readOnly={isReadOnlyView}
                                            className={activeInputClass}
                                            required
                                        />
                                    </Field>
                                </div>
                            </div>
                        </div>

                        {/* Construction Geotagging Map (Bottom of Application & Location) */}
                        <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                                <MapPin className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                    Construction Location Geotagging
                                </h4>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {isReadOnlyView
                                    ? 'Click the pinned marker to view Application Details or maximize the map.'
                                    : 'Click on the map, drag the pin, or use GPS to geotag the construction site.'}
                            </p>
                            <ConstructionGeotagMap
                                latitude={parsedLatitude}
                                longitude={parsedLongitude}
                                selectedBarangay={selectedBarangayGeo}
                                readOnly={isReadOnlyView}
                                siteSummary={[
                                    baseData.construction_street,
                                    baseData.construction_barangay ? `Brgy. ${baseData.construction_barangay}` : '',
                                    'Talacogon, Agusan del Sur',
                                ]
                                    .filter(Boolean)
                                    .join(', ')}
                                applicationDetails={{
                                    applicationNumber: isEditing && application ? application.application_number : null,
                                    applicantName: fullName,
                                    projectTitle: baseData.project_title,
                                    permitType: baseData.permit_type,
                                    scopeOfWork: baseData.scope_of_work,
                                    occupancyType: baseData.occupancy_type,
                                    status: isEditing ? baseData.status : 'On-Process',
                                    lotNo: baseData.lot_no,
                                    blkNo: baseData.blk_no,
                                    tctNo: baseData.tct_no,
                                    taxDecNo: baseData.tax_dec_no,
                                }}
                                heightClass="h-64"
                                onCoordinatesChange={handleMapCoordinatesChange}
                            />
                        </div>

                        {isEditing && !isReadOnlyView && (
                            <div className="flex justify-end pt-1">
                                <button
                                    type="button"
                                    disabled={savingDetails}
                                    onClick={handleSaveDetails}
                                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-forest-700 px-4 text-sm font-semibold text-brand-50 shadow-xs transition hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                >
                                    <Save className="h-4 w-4" />
                                    {savingDetails ? 'Updating Application...' : 'Update Application'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderDynamicStep = (step: WizardStepItem, stepNumber: number) => (
        <FormSection
            step={String(stepNumber)}
            title={step.title}
            description={step.description || `Provide the required details for ${selectedPermitType?.name ?? 'this permit type'}.`}
            icon={<ListChecks className="h-4 w-4 text-forest-700 dark:text-cyan-400" />}
        >
            {step.fields.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    No fields configured on this step. Click Next or Update to continue.
                </p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                    {step.fields.map((field) => (
                        <DynamicWizardFieldInput
                            key={field.id}
                            field={field}
                            value={wizardData[field.field_key]}
                            selectedFile={wizardFiles[field.field_key] ?? null}
                            removedExistingFile={Boolean(wizardRemovedFiles[field.field_key])}
                            readOnly={isReadOnlyView}
                            audit={fieldAuditMap[field.field_key]}
                            error={
                                field.field_type === 'file'
                                    ? mergedErrors[`wizard_files.${field.field_key}`]
                                    : mergedErrors[`wizard_data.${field.field_key}`]
                            }
                            onChange={(nextValue) => {
                                setWizardData((prev) => ({
                                    ...prev,
                                    [field.field_key]: nextValue,
                                }));
                                setStepErrors((prev) => {
                                    const next = { ...prev };
                                    delete next[`wizard_data.${field.field_key}`];
                                    return next;
                                });
                            }}
                            onFileChange={(file) => {
                                setWizardFiles((prev) => ({
                                    ...prev,
                                    [field.field_key]: file,
                                }));
                                setWizardRemovedFiles((prev) => ({
                                    ...prev,
                                    [field.field_key]: false,
                                }));
                                setStepErrors((prev) => {
                                    const next = { ...prev };
                                    delete next[`wizard_files.${field.field_key}`];
                                    return next;
                                });
                            }}
                            onFileRemove={() => {
                                setWizardFiles((prev) => ({
                                    ...prev,
                                    [field.field_key]: null,
                                }));
                                setWizardRemovedFiles((prev) => ({
                                    ...prev,
                                    [field.field_key]: true,
                                }));
                            }}
                            onPreview={setPreviewFile}
                        />
                    ))}
                </div>
            )}
        </FormSection>
    );

    return (
        <AppShell
            title={pageTitle}
            breadcrumbs={
                trackMode
                    ? ['Home', 'Permit', 'Track', application?.application_number ?? 'Details']
                    : ['Home', 'Permit', 'Filing Permit', pageTitle]
            }
        >
            <Head title={`${pageTitle}${trackMode ? '' : ' - Filing Permit'}`} />

            <datalist id="talacogon-barangays">
                {barangays.map((barangay) => (
                    <option key={barangay.id} value={barangay.name} />
                ))}
            </datalist>

            <section className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                            <FileCheck2 className="h-5 w-5 text-brand-200" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                {isEditing ? 'Building Permit Application' : 'New Permit Application Form'}
                            </p>
                            <h2 className="text-lg font-semibold text-white">
                                {trackMode
                                    ? isReadOnlyView
                                        ? 'Track Permit Application (View Only)'
                                        : 'Track & Update Permit Application'
                                    : isEditing
                                      ? 'Update Permit Application'
                                      : 'Permit Application Form'}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur-xs">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-100">
                                Application No.
                            </p>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-white">
                                {isEditing && application ? application.application_number : 'Assigned after saving'}
                            </p>
                        </div>

                        <Link
                            href={backHref}
                            className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back
                        </Link>
                    </div>
                </div>

                {/* Top Step Status Banner (Edit / Track Mode only) */}
                {isEditing && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-forest-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
                        <div className="flex flex-wrap items-center gap-2.5">
                            {liveCurrentStep.name ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-700 px-3 py-1 text-xs font-semibold text-white dark:bg-cyan-600">
                                    <ListChecks className="h-3.5 w-3.5" />
                                    Client is on Step {liveCurrentStep.number}: {liveCurrentStep.name}
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-700 px-3 py-1 text-xs font-semibold text-white dark:bg-cyan-600">
                                    <ListChecks className="h-3.5 w-3.5" />
                                    {trackMode ? 'Tracking Permit Application' : 'Editing Permit Application'}
                                </span>
                            )}
                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                Status: {baseData.status}
                            </span>
                            {isReadOnlyView && (
                                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
                                    {!canEdit && isCompletedStatus
                                        ? 'Completed — Locked (Admin required to edit)'
                                        : trackMode && !canEdit
                                          ? 'View-Only Mode (Admin required to edit)'
                                          : 'View-Only Mode'}
                                </span>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {viewOnly && canEdit && !editingUnlocked && !trackMode && (
                                <button
                                    type="button"
                                    onClick={() => setEditingUnlocked(true)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-forest-700 px-3 text-xs font-semibold text-white transition hover:bg-forest-600 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit / Update
                                </button>
                            )}

                            {!isReadOnlyView && liveCurrentStep.name && baseData.status !== liveCurrentStep.name && (
                                <button
                                    type="button"
                                    onClick={() => setBaseField('status', liveCurrentStep.name)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-forest-300 bg-white px-3 text-xs font-semibold text-forest-800 transition hover:bg-forest-100 dark:border-cyan-700 dark:bg-slate-800 dark:text-cyan-300 dark:hover:bg-slate-700"
                                >
                                    Set Status to &ldquo;{liveCurrentStep.name}&rdquo;
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => setAuditHistoryOpen(true)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                                <History className="h-3.5 w-3.5 text-forest-700 dark:text-cyan-400" />
                                <span>Audit Trail</span>
                                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                    {auditLogs.length}
                                </span>
                            </button>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 p-5">
                    {flash?.success && (
                        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <Check className="h-4 w-4 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {currentStepErrorMessages.length > 0 && (
                        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
                            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-400" />
                            <div>
                                <p className="text-xs font-semibold">
                                    Please complete all mandatory fields in this step before proceeding.
                                </p>
                                <ul className="mt-1 list-disc pl-4 text-xs">
                                    {currentStepErrorMessages.map((msg, index) => (
                                        <li key={index}>{msg}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {isEditing ? (
                        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
                            {/* Columns 1-2 (Left): Dynamic Wizard Steps starting at Step 1 */}
                            <div className="space-y-4 lg:col-span-2">
                                {totalSteps === 0 ? (
                                    <FormSection
                                        step="Wizard"
                                        title="Permit Requirements Wizard"
                                        description="No custom wizard steps are configured for this permit type yet."
                                        icon={<ListChecks className="h-4 w-4 text-forest-700 dark:text-cyan-400" />}
                                    >
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Complete the Application &amp; Location panel on the right and click{' '}
                                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                Update Application
                                            </span>{' '}
                                            when ready. You can configure dynamic wizard steps under Libraries &rarr; Permit Wizard.
                                        </p>
                                    </FormSection>
                                ) : (
                                    <div className="space-y-3">
                                    {allStepsMeta.map((meta) => {
                                        const isLocked = meta.index > unlockedUpToIndex;
                                        const isExpanded = !isLocked && expandedStepIndex === meta.index;
                                        const isSavedComplete = isStepSavedComplete(meta.index);
                                        const isCurrentClientStep =
                                            !isLocked && meta.index === liveCurrentStep.index && !liveCurrentStep.completed;
                                        const isStepComplete = isSavedComplete && Object.keys(validateStepAt(meta.index)).length === 0;
                                        const isLastAccordionStep = meta.index === totalSteps - 1;
                                        const stepAudit = stepAuditMap[String(meta.step.id)];

                                        return (
                                            <div
                                                key={meta.index}
                                                className={`overflow-hidden rounded-2xl border transition ${
                                                    isLocked
                                                        ? 'border-slate-200 bg-slate-100/80 opacity-75 dark:border-slate-800 dark:bg-slate-950/30'
                                                        : isCurrentClientStep
                                                          ? 'border-forest-600 bg-white ring-2 ring-forest-200 dark:border-cyan-500 dark:bg-slate-900 dark:ring-cyan-900/60'
                                                          : isExpanded
                                                            ? 'border-slate-300 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900'
                                                            : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    disabled={isLocked}
                                                    onClick={() => handleStepHeaderClick(meta.index)}
                                                    aria-expanded={isExpanded}
                                                    className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition ${
                                                        isLocked
                                                            ? 'cursor-not-allowed'
                                                            : isCurrentClientStep
                                                              ? 'bg-forest-50/90 dark:bg-cyan-950/40'
                                                              : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <span
                                                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                                                                isLocked
                                                                    ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                                                    : isCurrentClientStep
                                                                      ? 'bg-forest-700 text-white dark:bg-cyan-600'
                                                                      : isStepComplete
                                                                        ? 'bg-emerald-600 text-white'
                                                                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                                            }`}
                                                        >
                                                            {isLocked ? (
                                                                <Lock className="h-3.5 w-3.5" />
                                                            ) : isStepComplete && !isCurrentClientStep ? (
                                                                <Check className="h-4 w-4" />
                                                            ) : (
                                                                meta.number
                                                            )}
                                                        </span>
                                                        <div>
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                                                    Step {meta.number}: {meta.title}
                                                                </span>
                                                                {isLocked ? (
                                                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                                        <Lock className="h-2.5 w-2.5" />
                                                                        Locked
                                                                    </span>
                                                                ) : isCurrentClientStep ? (
                                                                    <span className="inline-flex rounded-full bg-forest-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-cyan-600">
                                                                        Current Step
                                                                    </span>
                                                                ) : isStepComplete ? (
                                                                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                                        Completed
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                                        Pending
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {meta.step.description && (
                                                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                                    {meta.step.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-2">
                                                        {stepAudit && (
                                                            <span
                                                                title={`Last updated by ${stepAudit.user_name}${stepAudit.updated_at ? ` on ${stepAudit.updated_at}` : ''}`}
                                                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                            >
                                                                <UserRound className="h-3 w-3 text-forest-700 dark:text-cyan-400" />
                                                                <span className="max-w-[140px] truncate">{stepAudit.user_name}</span>
                                                            </span>
                                                        )}
                                                        <ChevronDown
                                                            className={`h-4.5 w-4.5 shrink-0 text-slate-500 transition-transform duration-200 ${
                                                                isExpanded ? 'rotate-180' : ''
                                                            }`}
                                                        />
                                                    </div>
                                                </button>

                                                {isExpanded && (
                                                    <div className="space-y-4 border-t border-slate-200 p-4 dark:border-slate-800">
                                                        {renderDynamicStep(meta.step, meta.number)}

                                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                                            <div>
                                                                {totalSteps > 1 && meta.index > 0 && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setStepErrors({});
                                                                            setActiveStepIndex(meta.index - 1);
                                                                            setExpandedStepIndex(meta.index - 1);
                                                                        }}
                                                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                                                    >
                                                                        <ArrowLeft className="h-3.5 w-3.5" />
                                                                        Previous Step
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                {!isReadOnlyView && (
                                                                    <button
                                                                        type="button"
                                                                        disabled={savingStepId === meta.step.id}
                                                                        onClick={() => handleSaveStep(meta.index, meta.step)}
                                                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-xs font-semibold text-brand-50 shadow-xs transition hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                                                    >
                                                                        <Save className="h-3.5 w-3.5" />
                                                                        {savingStepId === meta.step.id
                                                                            ? 'Saving Step...'
                                                                            : !isLastAccordionStep && meta.index + 1 > unlockedUpToIndex
                                                                              ? 'Save & Unlock Next Step'
                                                                              : 'Save Step'}
                                                                    </button>
                                                                )}

                                                                {!isLastAccordionStep && meta.index + 1 <= unlockedUpToIndex && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setStepErrors({});
                                                                            setActiveStepIndex(meta.index + 1);
                                                                            setExpandedStepIndex(meta.index + 1);
                                                                        }}
                                                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                                                    >
                                                                        Next Step
                                                                        <ArrowRight className="h-3.5 w-3.5" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                    </div>
                                )}

                                {isEditing &&
                                    !isReadOnlyView &&
                                    (totalSteps === 0 || unlockedUpToIndex >= totalSteps - 1) && (() => {
                                        const isLastStepSaved =
                                            totalSteps === 0 || isStepSavedComplete(totalSteps - 1);
                                        const isReleased =
                                            baseData.status === 'Completed - Permit Released';

                                        return (
                                            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                                                {!isLastStepSaved && (
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Save the last step first to enable Permit Release.
                                                    </p>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={!isLastStepSaved || releasingPermit || isReleased}
                                                    onClick={() => setReleaseModalOpen(true)}
                                                    className={`inline-flex h-10 items-center gap-2 rounded-2xl px-5 text-sm font-semibold shadow-xs transition ${
                                                        isReleased
                                                            ? 'cursor-default bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                                            : 'bg-blue-600 text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50'
                                                    }`}
                                                >
                                                    <BadgeCheck className="h-4 w-4" />
                                                    {isReleased
                                                        ? 'Completed - Permit Released'
                                                        : releasingPermit
                                                          ? 'Releasing Permit...'
                                                          : 'Permit Release'}
                                                </button>
                                            </div>
                                        );
                                    })()}
                            </div>

                            {/* Column 3 (Right): Owner / Applicant Profile + Application & Location + Construction Geotagging */}
                            <div className="space-y-4 lg:sticky lg:top-4 lg:col-span-1">
                                {renderOwnerProfileCard()}
                                {renderApplicationAndLocationSidebarCard()}
                            </div>
                        </div>
                    ) : (
                        <div className="w-full space-y-4">
                            {renderOwnerProfileCard()}
                            {renderApplicationAndLocationSidebarCard()}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {isEditing && liveCurrentStep.name ? (
                                <>
                                    Current Step:{' '}
                                    <span className="font-semibold text-forest-800 dark:text-cyan-300">
                                        Step {liveCurrentStep.number} — {liveCurrentStep.name}
                                    </span>{' '}
                                    ·{' '}
                                </>
                            ) : null}
                            Fields marked with <span className="font-semibold text-rose-600">*</span> are mandatory.
                        </p>

                        <div className="flex items-center gap-2.5">
                            <Link
                                href={backHref}
                                className="inline-flex h-10 items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Back
                            </Link>

                            {!isEditing && !isReadOnlyView && (
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex h-10 items-center gap-2 rounded-2xl bg-forest-700 px-5 text-sm font-semibold text-brand-50 shadow-xs transition hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                >
                                    <FileCheck2 className="h-4 w-4" />
                                    {processing ? 'Submitting Application...' : 'Submit Application'}
                                </button>
                            )}
                        </div>
                    </div>
                </form>
            </section>

            {releaseModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                    onClick={() => !releasingPermit && setReleaseModalOpen(false)}
                >
                    <div
                        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <BadgeCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                    Confirm Permit Release
                                </h3>
                            </div>
                            <button
                                type="button"
                                disabled={releasingPermit}
                                onClick={() => setReleaseModalOpen(false)}
                                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to finish this permit process and update the status to{' '}
                            <span className="font-semibold text-blue-700 dark:text-blue-400">
                                Completed - Permit Released
                            </span>
                            ?
                        </p>

                        <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                            <button
                                type="button"
                                disabled={releasingPermit}
                                onClick={() => setReleaseModalOpen(false)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={releasingPermit}
                                onClick={handleConfirmRelease}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                            >
                                <BadgeCheck className="h-3.5 w-3.5" />
                                {releasingPermit ? 'Releasing...' : 'Confirm Permit Release'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isEditing && auditHistoryOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                    onClick={() => setAuditHistoryOpen(false)}
                >
                    <div
                        className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
                            <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-50 text-forest-700 dark:bg-cyan-950/60 dark:text-cyan-400">
                                    <History className="h-4.5 w-4.5" />
                                </span>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                        Audit Trail History
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {auditLogs.length} recorded {auditLogs.length === 1 ? 'change' : 'changes'} (uploads, updates, and removals)
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAuditHistoryOpen(false)}
                                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                                aria-label="Close audit trail modal"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto">
                            {auditLogs.length === 0 ? (
                                <p className="px-6 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                                    No audit trail records recorded yet.
                                </p>
                            ) : (
                                <table className="min-w-[680px] w-full border-collapse text-left text-xs">
                                    <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                        <tr>
                                            <th className="px-4 py-3">Timestamp</th>
                                            <th className="px-3 py-3">User</th>
                                            <th className="px-3 py-3">Step</th>
                                            <th className="px-3 py-3">Field</th>
                                            <th className="px-3 py-3">Action</th>
                                            <th className="px-4 py-3">Details</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {auditLogs.map((log) => (
                                            <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                                <td className="whitespace-nowrap px-4 py-2.5 text-slate-500 dark:text-slate-400">
                                                    {log.created_at ?? '—'}
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                                                    {log.user_name}
                                                </td>
                                                <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                                                    {log.step_title || 'Application & Location'}
                                                </td>
                                                <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                                                    {log.field_label}
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                        {log.action}
                                                    </span>
                                                </td>
                                                <td className="max-w-xs truncate px-4 py-2.5 text-slate-600 dark:text-slate-300">
                                                    {log.old_value && log.new_value
                                                        ? `${log.old_value} → ${log.new_value}`
                                                        : log.new_value || log.old_value || '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        <div className="flex justify-end border-t border-slate-200 px-6 py-3 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setAuditHistoryOpen(false)}
                                className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <FilePreviewModal preview={previewFile} onClose={() => setPreviewFile(null)} />
        </AppShell>
    );
}

function DynamicWizardFieldInput({
    field,
    value,
    selectedFile,
    removedExistingFile,
    readOnly = false,
    audit,
    error,
    onChange,
    onFileChange,
    onFileRemove,
    onPreview,
}: {
    field: WizardFieldItem;
    value: unknown;
    selectedFile: File | null;
    removedExistingFile: boolean;
    readOnly?: boolean;
    audit?: FieldAuditInfo;
    error?: string;
    onChange: (nextValue: unknown) => void;
    onFileChange: (file: File | null) => void;
    onFileRemove: () => void;
    onPreview: (payload: FilePreviewPayload) => void;
}) {
    const existingFile = (typeof value === 'object' && value !== null ? value : null) as WizardFileValue | null;
    const [localObjectUrl, setLocalObjectUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!selectedFile) {
            setLocalObjectUrl(null);
            return;
        }

        const objectUrl = URL.createObjectURL(selectedFile);
        setLocalObjectUrl(objectUrl);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [selectedFile]);

    if (field.field_type === 'textarea') {
        return (
            <div className="sm:col-span-2">
                <Field label={field.label} required={field.is_required} error={error} audit={audit}>
                    <textarea
                        rows={3}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={field.placeholder ?? ''}
                        required={field.is_required}
                        readOnly={readOnly}
                        className={`w-full rounded-2xl border p-3 text-sm outline-none transition ${
                            readOnly
                                ? 'cursor-not-allowed border-slate-200 bg-slate-100 font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                                : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60'
                        }`}
                    />
                </Field>
            </div>
        );
    }

    if (field.field_type === 'select') {
        return (
            <Field label={field.label} required={field.is_required} error={error} audit={audit}>
                <select
                    value={typeof value === 'string' ? value : ''}
                    onChange={(e) => onChange(e.target.value)}
                    required={field.is_required}
                    disabled={readOnly}
                    className={readOnly ? readOnlyInputClass : inputClass}
                >
                    <option value="">Select {field.label}</option>
                    {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                            {opt}
                        </option>
                    ))}
                </select>
            </Field>
        );
    }

    if (field.field_type === 'checkbox') {
        const checked = value === true || value === '1' || value === 1;
        return (
            <div className="flex flex-col justify-end pb-1">
                <label
                    className={`inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 ${
                        readOnly ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                    }`}
                >
                    <input
                        type="checkbox"
                        checked={checked}
                        disabled={readOnly}
                        onChange={(e) => onChange(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-forest-700 focus:ring-forest-500"
                    />
                    <span>
                        {field.label}
                        {field.is_required && <span className="ml-0.5 text-rose-600">*</span>}
                    </span>
                </label>
                {audit && <FieldAuditBadge audit={audit} />}
                {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
            </div>
        );
    }

    if (field.field_type === 'file') {
        const activeFileName = selectedFile?.name ?? (!removedExistingFile ? existingFile?.name : undefined);
        const activeFileUrl = localObjectUrl ?? (!selectedFile && !removedExistingFile ? existingFile?.url : undefined);
        const activeMimeType = selectedFile?.type ?? (!removedExistingFile ? (existingFile?.mime_type ?? undefined) : undefined);
        const previewKind = activeFileName || activeFileUrl ? detectFileKind(activeFileName ?? activeFileUrl, activeMimeType) : 'other';

        return (
            <Field label={field.label} required={field.is_required} error={error} audit={audit}>
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                        {activeFileUrl && activeFileName && (
                            <FileThumbnailCard
                                url={activeFileUrl}
                                name={activeFileName}
                                mimeType={activeMimeType}
                                label={field.label}
                                onPreview={onPreview}
                            />
                        )}

                        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                            {!readOnly && (
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-50 px-3 py-1.5 text-xs font-semibold text-forest-800 hover:bg-forest-100 dark:bg-cyan-950/60 dark:text-cyan-300">
                                    <Upload className="h-3.5 w-3.5" />
                                    <span>{activeFileName ? 'Replace File' : 'Choose File'}</span>
                                    <input
                                        type="file"
                                        accept="image/*,.tif,.tiff,.heic,.heif,.avif,application/pdf,.pdf"
                                        onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
                                        className="hidden"
                                    />
                                </label>
                            )}

                            <div className="min-w-0 flex-1 truncate text-xs text-slate-600 dark:text-slate-300">
                                {activeFileUrl && activeFileName ? (
                                    previewKind !== 'other' ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onPreview({
                                                    url: activeFileUrl,
                                                    name: activeFileName,
                                                    kind: previewKind,
                                                    label: field.label,
                                                })
                                            }
                                            className="max-w-full truncate text-left font-medium text-forest-700 underline hover:text-forest-600 dark:text-cyan-400"
                                            title={`Click to preview ${activeFileName}`}
                                        >
                                            {activeFileName}
                                        </button>
                                    ) : (
                                        <a
                                            href={activeFileUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-medium text-forest-700 underline dark:text-cyan-400"
                                        >
                                            {activeFileName}
                                        </a>
                                    )
                                ) : (
                                    activeFileName || 'No file uploaded'
                                )}
                            </div>

                            {!readOnly && activeFileName && (
                                <button
                                    type="button"
                                    onClick={onFileRemove}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                                    title="Remove file"
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            )}
                        </div>
                    </div>
                    {!readOnly && (
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            Accepted: All image types (including TIFF) and PDF files (max 20 MB).
                        </p>
                    )}
                </div>
            </Field>
        );
    }

    return (
        <Field label={field.label} required={field.is_required} error={error} audit={audit}>
            <input
                type={field.field_type}
                value={value === null || value === undefined ? '' : String(value)}
                onChange={(e) => onChange(e.target.value)}
                placeholder={field.placeholder ?? ''}
                required={field.is_required}
                readOnly={readOnly}
                step={field.field_type === 'number' ? 'any' : undefined}
                className={readOnly ? readOnlyInputClass : inputClass}
            />
        </Field>
    );
}

function renderSelectOptions(options: Array<{ id: number; code?: string | null; name: string }>, currentValue: string, includeCode = false) {
    const hasCurrent = currentValue !== '' && !options.some((option) => option.name === currentValue);

    return (
        <>
            {hasCurrent && (
                <option key={`legacy-${currentValue}`} value={currentValue}>
                    {currentValue}
                </option>
            )}
            {options.map((option) => (
                <option key={option.id} value={option.name}>
                    {includeCode && option.code ? `${option.code} — ${option.name}` : option.name}
                </option>
            ))}
        </>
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

function FieldAuditBadge({ audit }: { audit: FieldAuditInfo }) {
    const verb =
        audit.action === 'uploaded'
            ? 'Uploaded'
            : audit.action === 'removed'
              ? 'Removed'
              : audit.action === 'created'
                ? 'Added'
                : 'Updated';

    return (
        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <UserRound className="h-3 w-3 shrink-0 text-forest-700 dark:text-cyan-400" />
            <span className="truncate">
                {verb} by <span className="font-semibold text-slate-700 dark:text-slate-200">{audit.user_name}</span>
                {audit.updated_at ? ` • ${audit.updated_at}` : ''}
            </span>
        </p>
    );
}

function Field({
    label,
    required = false,
    error,
    audit,
    children,
}: {
    label: string;
    required?: boolean;
    error?: string;
    audit?: FieldAuditInfo;
    children: ReactNode;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {label}
                {required && <span className="ml-0.5 text-rose-600">*</span>}
            </label>
            {children}
            {audit && <FieldAuditBadge audit={audit} />}
            {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}
