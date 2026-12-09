<?php

namespace App\Http\Requests;

use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Rules\AllowedUploadFile;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePermitApplicationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'construction_city_municipality' => 'Talacogon',
            'construction_province' => 'Agusan del Sur',
        ]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            'project_title' => ['nullable', 'string', 'max:255'],
            'permit_type' => ['required', 'string', 'max:255'],
            'scope_of_work' => ['nullable', 'string', 'max:255'],
            'occupancy_type' => ['nullable', 'string', 'max:255'],
            'lot_no' => ['nullable', 'string', 'max:100'],
            'blk_no' => ['nullable', 'string', 'max:100'],
            'tct_no' => ['nullable', 'string', 'max:100'],
            'tax_dec_no' => ['nullable', 'string', 'max:100'],
            'construction_street' => ['nullable', 'string', 'max:255'],
            'construction_barangay' => ['required', 'string', 'max:255'],
            'construction_city_municipality' => ['required', 'string', 'max:255'],
            'construction_province' => ['required', 'string', 'max:255'],
            'construction_latitude' => ['required', 'numeric', 'between:-90,90'],
            'construction_longitude' => ['required', 'numeric', 'between:-180,180'],
            'wizard_data' => ['nullable', 'array'],
            'wizard_files' => ['nullable', 'array'],
            'wizard_removed_files' => ['nullable', 'array'],
        ];

        return [
            ...$rules,
            ...$this->dynamicWizardRules(enforceRequired: false),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        $attributes = [];
        $permitType = $this->selectedPermitType();

        if (! $permitType) {
            return $attributes;
        }

        foreach ($permitType->activeWizardSteps as $step) {
            foreach ($step->fields as $field) {
                $targetKey = $field->field_type === 'file'
                    ? "wizard_files.{$field->field_key}"
                    : "wizard_data.{$field->field_key}";
                $attributes[$targetKey] = $field->label;
            }
        }

        return $attributes;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'construction_latitude.required' => 'Latitude is required. Please pin the construction location on the map or enter a coordinate.',
            'construction_longitude.required' => 'Longitude is required. Please pin the construction location on the map or enter a coordinate.',
            'wizard_files.*.uploaded' => 'The :attribute failed to upload. Make sure the file is 20 MB or smaller and your PHP server upload_max_filesize / post_max_size allow 20 MB+.',
            'wizard_files.*.max' => 'The :attribute must not exceed 20 MB.',
        ];
    }

    /**
     * Build dynamic validation rules from the selected permit type's active wizard steps.
     *
     * @return array<string, array<int, mixed>>
     */
    protected function dynamicWizardRules(bool $enforceRequired = true): array
    {
        $permitType = $this->selectedPermitType();

        if (! $permitType) {
            return [];
        }

        /** @var PermitApplication|null $existingApplication */
        $existingApplication = $this->route('permitApplication');
        $existingApplication?->loadMissing('files');
        $existingWizardData = is_array($existingApplication?->wizard_data) ? $existingApplication->wizard_data : [];

        $rules = [];

        foreach ($permitType->activeWizardSteps as $step) {
            foreach ($step->fields as $field) {
                $key = $field->field_key;
                $isRequired = $enforceRequired && $field->is_required;

                if ($field->field_type === 'file') {
                    $existingFile = $existingWizardData[$key] ?? null;
                    $hasStoredFileRecord = $existingApplication?->files->firstWhere('field_key', $key) !== null;
                    $hasExistingFile = ((is_array($existingFile) && ! empty($existingFile['path'])) || $hasStoredFileRecord)
                        && ! $this->boolean("wizard_removed_files.{$key}");

                    $rules["wizard_files.{$key}"] = [
                        $isRequired && ! $hasExistingFile ? 'required' : 'nullable',
                        'file',
                        new AllowedUploadFile(allowPdf: true),
                        'max:20480',
                    ];

                    continue;
                }

                if ($field->field_type === 'checkbox') {
                    $rules["wizard_data.{$key}"] = [
                        $isRequired ? 'accepted' : 'nullable',
                        'boolean',
                    ];

                    continue;
                }

                $fieldRules = [$isRequired ? 'required' : 'nullable'];

                match ($field->field_type) {
                    'number' => $fieldRules[] = 'numeric',
                    'date' => $fieldRules[] = 'date',
                    'email' => $fieldRules[] = 'email',
                    'select' => $fieldRules[] = Rule::in($field->options ?? []),
                    default => array_push($fieldRules, 'string', 'max:2000'),
                };

                $rules["wizard_data.{$key}"] = $fieldRules;
            }
        }

        return $rules;
    }

    protected function selectedPermitType(): ?LibPermitType
    {
        $permitTypeName = trim((string) $this->input('permit_type', ''));

        if ($permitTypeName === '') {
            return null;
        }

        return LibPermitType::query()
            ->where('name', $permitTypeName)
            ->with('activeWizardSteps.fields')
            ->first();
    }
}
