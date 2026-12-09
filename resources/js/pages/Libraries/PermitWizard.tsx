import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    ChevronDown,
    Layers,
    ListChecks,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { FormEventHandler, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '@/components/app-shell';

export type WizardFieldItem = {
    id: string;
    permit_wizard_step_id: string;
    label: string;
    field_key: string;
    field_type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox' | 'email' | 'tel' | 'file';
    options?: string[] | null;
    placeholder?: string | null;
    is_required: boolean;
    sort_order: number;
};

export type WizardStepItem = {
    id: string;
    lib_permit_type_id: string;
    title: string;
    description?: string | null;
    sort_order: number;
    is_active: boolean;
    fields: WizardFieldItem[];
};

type PermitTypeWithWizard = {
    id: string;
    code?: string | null;
    name: string;
    is_active: boolean;
    wizard_steps: WizardStepItem[];
};

type FieldTypeOption = {
    value: WizardFieldItem['field_type'];
    label: string;
};

type Props = {
    permitTypes: PermitTypeWithWizard[];
    selectedPermitTypeId: string | null;
    fieldTypes: FieldTypeOption[];
};

type SharedPageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const controlClass =
    'h-10 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60';

export default function PermitWizard({ permitTypes, selectedPermitTypeId, fieldTypes }: Props) {
    const { props } = usePage<SharedPageProps>();
    const [stepModalMode, setStepModalMode] = useState<'create' | 'edit' | null>(null);
    const [editingStep, setEditingStep] = useState<WizardStepItem | null>(null);
    const [deletingStep, setDeletingStep] = useState<WizardStepItem | null>(null);

    const [fieldModalMode, setFieldModalMode] = useState<'create' | 'edit' | null>(null);
    const [targetStepForField, setTargetStepForField] = useState<WizardStepItem | null>(null);
    const [editingField, setEditingField] = useState<WizardFieldItem | null>(null);
    const [deletingField, setDeletingField] = useState<WizardFieldItem | null>(null);
    const [optionsText, setOptionsText] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [permitTypeDropdownOpen, setPermitTypeDropdownOpen] = useState(false);
    const [permitTypeSearch, setPermitTypeSearch] = useState('');
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);

    const selectedPermitType = useMemo(
        () => permitTypes.find((item) => item.id === selectedPermitTypeId) ?? permitTypes[0] ?? null,
        [permitTypes, selectedPermitTypeId],
    );

    const filteredPermitTypes = useMemo(() => {
        const query = permitTypeSearch.trim().toLowerCase();
        if (!query) {
            return permitTypes;
        }

        return permitTypes.filter((item) =>
            [item.code, item.name].filter(Boolean).join(' ').toLowerCase().includes(query),
        );
    }, [permitTypeSearch, permitTypes]);

    useEffect(() => {
        if (!permitTypeDropdownOpen) {
            return;
        }

        const timer = window.setTimeout(() => {
            searchInputRef.current?.focus();
        }, 0);

        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setPermitTypeDropdownOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setPermitTypeDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [permitTypeDropdownOpen]);

    const stepForm = useForm({
        title: '',
        description: '',
        sort_order: 10,
        is_active: true,
    });

    const fieldForm = useForm<{
        label: string;
        field_type: WizardFieldItem['field_type'];
        options: string[];
        placeholder: string;
        is_required: boolean;
        sort_order: number;
    }>({
        label: '',
        field_type: 'text',
        options: [],
        placeholder: '',
        is_required: true,
        sort_order: 10,
    });

    const selectPermitType = (permitTypeId: string) => {
        router.get(
            '/libraries/permit-wizards',
            { permit_type_id: permitTypeId },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openCreateStepModal = () => {
        if (!selectedPermitType) {
            return;
        }
        stepForm.clearErrors();
        stepForm.setData({
            title: '',
            description: '',
            sort_order: (selectedPermitType.wizard_steps.length + 1) * 10,
            is_active: true,
        });
        setEditingStep(null);
        setStepModalMode('create');
    };

    const openEditStepModal = (step: WizardStepItem) => {
        stepForm.clearErrors();
        stepForm.setData({
            title: step.title,
            description: step.description ?? '',
            sort_order: step.sort_order,
            is_active: step.is_active,
        });
        setEditingStep(step);
        setStepModalMode('edit');
    };

    const closeStepModal = () => {
        setStepModalMode(null);
        setEditingStep(null);
        stepForm.clearErrors();
    };

    const submitStepForm: FormEventHandler = (event) => {
        event.preventDefault();
        if (!selectedPermitType) {
            return;
        }

        if (stepModalMode === 'edit' && editingStep) {
            stepForm.put(`/libraries/permit-wizards/steps/${editingStep.id}`, {
                preserveScroll: true,
                onSuccess: () => closeStepModal(),
            });
            return;
        }

        stepForm.post(`/libraries/permit-wizards/${selectedPermitType.id}/steps`, {
            preserveScroll: true,
            onSuccess: () => closeStepModal(),
        });
    };

    const confirmDeleteStep = () => {
        if (!deletingStep) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/libraries/permit-wizards/steps/${deletingStep.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingStep(null);
            },
        });
    };

    const openCreateFieldModal = (step: WizardStepItem) => {
        fieldForm.clearErrors();
        fieldForm.setData({
            label: '',
            field_type: 'text',
            options: [],
            placeholder: '',
            is_required: true,
            sort_order: (step.fields.length + 1) * 10,
        });
        setOptionsText('');
        setTargetStepForField(step);
        setEditingField(null);
        setFieldModalMode('create');
    };

    const openEditFieldModal = (step: WizardStepItem, field: WizardFieldItem) => {
        fieldForm.clearErrors();
        fieldForm.setData({
            label: field.label,
            field_type: field.field_type,
            options: field.options ?? [],
            placeholder: field.placeholder ?? '',
            is_required: field.is_required,
            sort_order: field.sort_order,
        });
        setOptionsText((field.options ?? []).join(', '));
        setTargetStepForField(step);
        setEditingField(field);
        setFieldModalMode('edit');
    };

    const closeFieldModal = () => {
        setFieldModalMode(null);
        setTargetStepForField(null);
        setEditingField(null);
        fieldForm.clearErrors();
    };

    const submitFieldForm: FormEventHandler = (event) => {
        event.preventDefault();

        const parsedOptions = optionsText
            .split(/[\n,]/)
            .map((item) => item.trim())
            .filter(Boolean);

        fieldForm.transform((data) => ({
            ...data,
            options: data.field_type === 'select' ? parsedOptions : [],
        }));

        if (fieldModalMode === 'edit' && editingField) {
            fieldForm.put(`/libraries/permit-wizards/fields/${editingField.id}`, {
                preserveScroll: true,
                onSuccess: () => closeFieldModal(),
            });
            return;
        }

        if (!targetStepForField) {
            return;
        }

        fieldForm.post(`/libraries/permit-wizards/steps/${targetStepForField.id}/fields`, {
            preserveScroll: true,
            onSuccess: () => closeFieldModal(),
        });
    };

    const confirmDeleteField = () => {
        if (!deletingField) {
            return;
        }

        setIsDeleting(true);
        router.delete(`/libraries/permit-wizards/fields/${deletingField.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingField(null);
            },
        });
    };

    const fieldTypeLabelMap = useMemo(
        () => Object.fromEntries(fieldTypes.map((type) => [type.value, type.label])),
        [fieldTypes],
    );

    return (
        <AppShell title="Permit Wizard" breadcrumbs={['Home', 'Libraries', 'Permit Wizard']}>
            <Head title="Permit Wizard - Libraries" />

            <div className="space-y-4">
                {props.flash?.success && (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 shadow-xs dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <p className="text-sm font-semibold">{props.flash.success}</p>
                    </div>
                )}

                <section className="rounded-2xl border border-brand-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-t-2xl border-b border-slate-200 bg-gradient-to-r from-forest-900 via-forest-800 to-slate-900 px-5 py-4 text-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                                <ListChecks className="h-5 w-5 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brand-200">
                                    Dynamic Application Builder
                                </p>
                                <h2 className="text-lg font-semibold text-white">Permit Type Wizard Steps &amp; Fields</h2>
                                <p className="text-xs text-slate-300">
                                    Configure custom wizard steps and mandatory or optional fields for each Permit Type.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Library Switcher Tabs */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                        {[
                            { href: '/libraries/permit-types', label: 'Permit Type' },
                            { href: '/libraries/scope-of-work', label: 'Scope of Work' },
                            { href: '/libraries/occupancy-type', label: 'Occupancy Type' },
                            { href: '/libraries/permit-statuses', label: 'Permit Status' },
                            { href: '/libraries/permit-wizards', label: 'Permit Wizard', active: true },
                        ].map((tab) => (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                    tab.active
                                        ? 'bg-forest-700 text-white shadow-2xs dark:bg-cyan-600'
                                        : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        ))}
                    </div>

                    {/* Permit Type Selector */}
                    <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                        {permitTypes.length === 0 ? (
                            <div className="space-y-1">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Select Permit Type to Configure
                                </p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    No permit types found. Create a Permit Type first under Libraries &rarr; Permit Type.
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <div ref={dropdownRef} className="relative w-full max-w-md space-y-1.5">
                                    <label
                                        htmlFor="permit-type-wizard-select"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                                    >
                                        Select Permit Type to Configure
                                    </label>
                                    <button
                                        id="permit-type-wizard-select"
                                        type="button"
                                        aria-haspopup="listbox"
                                        aria-expanded={permitTypeDropdownOpen}
                                        onClick={() => setPermitTypeDropdownOpen((prev) => !prev)}
                                        className={`${controlClass} flex items-center justify-between gap-2 text-left`}
                                    >
                                        <span className="flex min-w-0 items-center gap-2">
                                            {selectedPermitType ? (
                                                <>
                                                    {selectedPermitType.code && (
                                                        <span className="shrink-0 rounded-lg bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                                            {selectedPermitType.code}
                                                        </span>
                                                    )}
                                                    <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                                                        {selectedPermitType.name}
                                                    </span>
                                                    <span className="shrink-0 rounded-full bg-forest-50 px-2 py-0.5 text-[10px] font-semibold text-forest-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                                        {selectedPermitType.wizard_steps.length}{' '}
                                                        {selectedPermitType.wizard_steps.length === 1 ? 'step' : 'steps'}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-slate-400">Select permit type...</span>
                                            )}
                                        </span>
                                        <ChevronDown
                                            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                                                permitTypeDropdownOpen ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>

                                    {permitTypeDropdownOpen && (
                                        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                                            <div className="border-b border-slate-200 p-2 dark:border-slate-800">
                                                <div className="relative">
                                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                                    <input
                                                        ref={searchInputRef}
                                                        type="text"
                                                        value={permitTypeSearch}
                                                        onChange={(e) => setPermitTypeSearch(e.target.value)}
                                                        placeholder="Search permit type..."
                                                        className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-cyan-500"
                                                    />
                                                    {permitTypeSearch && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setPermitTypeSearch('');
                                                                searchInputRef.current?.focus();
                                                            }}
                                                            aria-label="Clear permit type search"
                                                            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                                        >
                                                            <X className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <ul role="listbox" className="max-h-60 overflow-y-auto p-1.5">
                                                {filteredPermitTypes.length === 0 ? (
                                                    <li className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                                                        No matching permit types found.
                                                    </li>
                                                ) : (
                                                    filteredPermitTypes.map((permitType) => {
                                                        const active = selectedPermitType?.id === permitType.id;
                                                        const stepCount = permitType.wizard_steps.length;
                                                        const stepLabel = `${stepCount} ${stepCount === 1 ? 'step' : 'steps'}`;

                                                        return (
                                                            <li key={permitType.id}>
                                                                <button
                                                                    type="button"
                                                                    role="option"
                                                                    aria-selected={active}
                                                                    onClick={() => {
                                                                        setPermitTypeDropdownOpen(false);
                                                                        setPermitTypeSearch('');
                                                                        selectPermitType(permitType.id);
                                                                    }}
                                                                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                                                                        active
                                                                            ? 'bg-forest-50 font-semibold text-forest-900 dark:bg-cyan-950/50 dark:text-cyan-200'
                                                                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                                                                    }`}
                                                                >
                                                                    <span className="flex min-w-0 items-center gap-2">
                                                                        {permitType.code && (
                                                                            <span className="shrink-0 rounded-md bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                                                                {permitType.code}
                                                                            </span>
                                                                        )}
                                                                        <span className="truncate">{permitType.name}</span>
                                                                    </span>

                                                                    <span className="flex shrink-0 items-center gap-2">
                                                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                                            {stepLabel}
                                                                        </span>
                                                                        {active && (
                                                                            <Check className="h-3.5 w-3.5 text-forest-700 dark:text-cyan-400" />
                                                                        )}
                                                                    </span>
                                                                </button>
                                                            </li>
                                                        );
                                                    })
                                                )}
                                            </ul>
                                        </div>
                                    )}
                                </div>

                                {selectedPermitType && (
                                    <button
                                        type="button"
                                        onClick={openCreateStepModal}
                                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl bg-forest-700 px-4 text-sm font-semibold text-brand-50 shadow-xs transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-500"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add Wizard Step
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Steps & Fields List */}
                    {selectedPermitType && (
                        <div className="space-y-4 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                                <div className="flex items-center gap-2.5">
                                    <Layers className="h-4 w-4 text-forest-700 dark:text-cyan-400" />
                                    <p className="text-xs text-slate-600 dark:text-slate-300">
                                        <span className="font-semibold text-slate-900 dark:text-slate-100">Step 1</span> is the
                                        built-in Applicant Profile, Application Details &amp; Location of Construction. Steps added
                                        below appear as <span className="font-semibold">Step 2, Step 3, ...</span> when filing or
                                        editing a <span className="font-semibold">{selectedPermitType.name}</span>.
                                    </p>
                                </div>
                            </div>

                            {selectedPermitType.wizard_steps.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center dark:border-slate-700">
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        No dynamic wizard steps configured for {selectedPermitType.name} yet.
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        Click <span className="font-semibold text-forest-700 dark:text-cyan-300">Add Wizard Step</span>{' '}
                                        to create custom steps and fields.
                                    </p>
                                </div>
                            ) : (
                                selectedPermitType.wizard_steps.map((step, index) => (
                                    <div
                                        key={step.id}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-950/30"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70">
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-forest-700 text-xs font-bold text-white dark:bg-cyan-600">
                                                    {index + 1}
                                                </span>
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                                                            {step.title}
                                                        </h3>
                                                        <span
                                                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                                step.is_active
                                                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                                    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                                            }`}
                                                        >
                                                            {step.is_active ? 'Active' : 'Inactive'}
                                                        </span>
                                                        <span className="text-[11px] text-slate-400">Order: {step.sort_order}</span>
                                                    </div>
                                                    {step.description && (
                                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                            {step.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openCreateFieldModal(step)}
                                                    className="inline-flex h-8 items-center gap-1 rounded-xl bg-forest-700 px-3 text-xs font-semibold text-brand-50 transition hover:bg-forest-600 dark:bg-emerald-600 dark:text-white"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                    Add Field
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditStepModal(step)}
                                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Edit Step
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeletingStep(step)}
                                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>

                                        <div className="overflow-x-auto">
                                            <table className="min-w-[700px] w-full border-collapse text-left text-sm">
                                                <thead className="bg-slate-50/60 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/40 dark:text-slate-400">
                                                    <tr>
                                                        <th className="px-4 py-2.5">Field Name</th>
                                                        <th className="px-3 py-2.5">Field Type</th>
                                                        <th className="px-3 py-2.5">Requirement</th>
                                                        <th className="px-3 py-2.5 text-center">Order</th>
                                                        <th className="px-4 py-2.5 text-right">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                    {step.fields.length === 0 ? (
                                                        <tr>
                                                            <td
                                                                colSpan={5}
                                                                className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                                                            >
                                                                No fields added to this step yet. Click{' '}
                                                                <span className="font-semibold text-forest-700 dark:text-cyan-300">
                                                                    Add Field
                                                                </span>{' '}
                                                                above.
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        step.fields.map((field) => (
                                                            <tr
                                                                key={field.id}
                                                                className="transition hover:bg-forest-50/40 dark:hover:bg-slate-800/30"
                                                            >
                                                                <td className="px-4 py-2.5">
                                                                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                                                                        {field.label}
                                                                    </div>
                                                                    {field.placeholder && (
                                                                        <div className="text-[11px] text-slate-400">
                                                                            Placeholder: {field.placeholder}
                                                                        </div>
                                                                    )}
                                                                    {field.field_type === 'select' && field.options?.length ? (
                                                                        <div className="mt-1 flex flex-wrap gap-1">
                                                                            {field.options.map((opt) => (
                                                                                <span
                                                                                    key={opt}
                                                                                    className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                                                                >
                                                                                    {opt}
                                                                                </span>
                                                                            ))}
                                                                        </div>
                                                                    ) : null}
                                                                </td>
                                                                <td className="px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300">
                                                                    {fieldTypeLabelMap[field.field_type] ?? field.field_type}
                                                                </td>
                                                                <td className="px-3 py-2.5">
                                                                    <span
                                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                            field.is_required
                                                                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                                                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                                                        }`}
                                                                    >
                                                                        {field.is_required ? 'Mandatory' : 'Optional'}
                                                                    </span>
                                                                </td>
                                                                <td className="px-3 py-2.5 text-center text-xs text-slate-500">
                                                                    {field.sort_order}
                                                                </td>
                                                                <td className="px-4 py-2.5">
                                                                    <div className="flex items-center justify-end gap-1.5">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => openEditFieldModal(step, field)}
                                                                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-forest-200 bg-forest-50 px-2 text-xs font-medium text-forest-800 hover:bg-forest-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300"
                                                                        >
                                                                            <Pencil className="h-3 w-3" />
                                                                            Edit
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setDeletingField(field)}
                                                                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
                                                                        >
                                                                            <Trash2 className="h-3 w-3" />
                                                                            Delete
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </section>
            </div>

            {/* Step Create / Edit Modal */}
            {stepModalMode && selectedPermitType && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-forest-700 dark:text-cyan-400">
                                    {selectedPermitType.name}
                                </p>
                                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                                    {stepModalMode === 'edit' ? 'Edit Wizard Step' : 'Add Wizard Step'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeStepModal}
                                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submitStepForm} className="space-y-4 p-5">
                            <Field label="Step Title" required error={stepForm.errors.title}>
                                <input
                                    type="text"
                                    value={stepForm.data.title}
                                    onChange={(e) => stepForm.setData('title', e.target.value)}
                                    placeholder="e.g. Technical Plans & Engineering Requirements"
                                    className={controlClass}
                                    required
                                />
                            </Field>

                            <Field label="Description" error={stepForm.errors.description}>
                                <textarea
                                    rows={3}
                                    value={stepForm.data.description}
                                    onChange={(e) => stepForm.setData('description', e.target.value)}
                                    placeholder="Optional instructions for applicants/staff on this step"
                                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60"
                                />
                            </Field>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Sort Order" required error={stepForm.errors.sort_order}>
                                    <input
                                        type="number"
                                        min={0}
                                        value={stepForm.data.sort_order}
                                        onChange={(e) => stepForm.setData('sort_order', Number(e.target.value))}
                                        className={controlClass}
                                        required
                                    />
                                </Field>

                                <div className="flex items-end pb-2">
                                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                                        <input
                                            type="checkbox"
                                            checked={stepForm.data.is_active}
                                            onChange={(e) => stepForm.setData('is_active', e.target.checked)}
                                            className="h-4 w-4 rounded border-slate-300 text-forest-700 focus:ring-forest-500"
                                        />
                                        Active step in wizard
                                    </label>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={closeStepModal}
                                    className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={stepForm.processing}
                                    className="inline-flex h-9 items-center rounded-xl bg-forest-700 px-4 text-xs font-semibold text-brand-50 hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white"
                                >
                                    {stepForm.processing ? 'Saving...' : stepModalMode === 'edit' ? 'Save Step' : 'Create Step'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Field Create / Edit Modal */}
            {fieldModalMode && targetStepForField && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-forest-700 dark:text-cyan-400">
                                    {targetStepForField.title}
                                </p>
                                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                                    {fieldModalMode === 'edit' ? 'Edit Wizard Field' : 'Add Wizard Field'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeFieldModal}
                                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submitFieldForm} className="space-y-4 p-5">
                            <Field label="Field Name" required error={fieldForm.errors.label}>
                                <input
                                    type="text"
                                    value={fieldForm.data.label}
                                    onChange={(e) => fieldForm.setData('label', e.target.value)}
                                    placeholder="e.g. Floor Area (sq.m)"
                                    className={controlClass}
                                    required
                                />
                            </Field>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Field Type" required error={fieldForm.errors.field_type}>
                                    <select
                                        value={fieldForm.data.field_type}
                                        onChange={(e) =>
                                            fieldForm.setData('field_type', e.target.value as WizardFieldItem['field_type'])
                                        }
                                        className={controlClass}
                                        required
                                    >
                                        {fieldTypes.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                <Field label="Sort Order" required error={fieldForm.errors.sort_order}>
                                    <input
                                        type="number"
                                        min={0}
                                        value={fieldForm.data.sort_order}
                                        onChange={(e) => fieldForm.setData('sort_order', Number(e.target.value))}
                                        className={controlClass}
                                        required
                                    />
                                </Field>
                            </div>

                            {fieldForm.data.field_type === 'select' && (
                                <Field label="Dropdown Options (comma or line separated)" required error={fieldForm.errors.options}>
                                    <textarea
                                        rows={3}
                                        value={optionsText}
                                        onChange={(e) => setOptionsText(e.target.value)}
                                        placeholder="e.g. Concrete, Steel Frame, Timber"
                                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-600 focus:bg-white focus:ring-4 focus:ring-forest-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-slate-900 dark:focus:ring-cyan-950/60"
                                        required
                                    />
                                </Field>
                            )}

                            <Field label="Placeholder / Helper Text" error={fieldForm.errors.placeholder}>
                                <input
                                    type="text"
                                    value={fieldForm.data.placeholder}
                                    onChange={(e) => fieldForm.setData('placeholder', e.target.value)}
                                    placeholder="Optional hint shown inside the input"
                                    className={controlClass}
                                />
                            </Field>

                            <Field label="Field Requirement" required>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => fieldForm.setData('is_required', true)}
                                        className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                                            fieldForm.data.is_required
                                                ? 'border-rose-500 bg-rose-50 text-rose-700 ring-2 ring-rose-200 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-900'
                                                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                        }`}
                                    >
                                        Mandatory (Required)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => fieldForm.setData('is_required', false)}
                                        className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                                            !fieldForm.data.is_required
                                                ? 'border-forest-600 bg-forest-50 text-forest-800 ring-2 ring-forest-200 dark:border-cyan-500 dark:bg-cyan-950/60 dark:text-cyan-200 dark:ring-cyan-900'
                                                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                        }`}
                                    >
                                        Optional
                                    </button>
                                </div>
                            </Field>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={closeFieldModal}
                                    className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={fieldForm.processing}
                                    className="inline-flex h-9 items-center rounded-xl bg-forest-700 px-4 text-xs font-semibold text-brand-50 hover:bg-forest-600 disabled:opacity-50 dark:bg-emerald-600 dark:text-white"
                                >
                                    {fieldForm.processing ? 'Saving...' : fieldModalMode === 'edit' ? 'Save Field' : 'Add Field'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Step Confirmation */}
            {deletingStep && (
                <DeleteModal
                    title="Delete Wizard Step"
                    message={`Delete "${deletingStep.title}" and all of its fields?`}
                    isDeleting={isDeleting}
                    onCancel={() => setDeletingStep(null)}
                    onConfirm={confirmDeleteStep}
                />
            )}

            {/* Delete Field Confirmation */}
            {deletingField && (
                <DeleteModal
                    title="Delete Wizard Field"
                    message={`Delete "${deletingField.label}" from this step?`}
                    isDeleting={isDeleting}
                    onCancel={() => setDeletingField(null)}
                    onConfirm={confirmDeleteField}
                />
            )}
        </AppShell>
    );
}

function DeleteModal({
    title,
    message,
    isDeleting,
    onCancel,
    onConfirm,
}: {
    title: string;
    message: string;
    isDeleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{message}</p>

                <div className="mt-5 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        disabled={isDeleting}
                        onClick={onCancel}
                        className="inline-flex h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={isDeleting}
                        onClick={onConfirm}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>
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

