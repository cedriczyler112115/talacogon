<?php

namespace App\Http\Requests;

use App\Models\PermitApplication;
use App\Models\PermitWizardStep;
use App\Rules\AllowedUploadFile;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePermitApplicationStepRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Validate only the dynamic wizard fields belonging to the targeted step.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var PermitApplication|null $application */
        $application = $this->route('permitApplication');
        /** @var PermitWizardStep|null $step */
        $step = $this->route('step');

        if (! $application || ! $step) {
            return [];
        }

        $application->loadMissing('files');
        $step->loadMissing('fields');

        $existingWizardData = is_array($application->wizard_data) ? $application->wizard_data : [];
        $rules = [
            'wizard_data' => ['nullable', 'array'],
            'wizard_files' => ['nullable', 'array'],
            'wizard_removed_files' => ['nullable', 'array'],
        ];

        foreach ($step->fields as $field) {
            $key = $field->field_key;

            if ($field->field_type === 'file') {
                $existingFile = $existingWizardData[$key] ?? null;
                $hasStoredFileRecord = $application->files->firstWhere('field_key', $key) !== null;
                $hasExistingFile = ((is_array($existingFile) && ! empty($existingFile['path'])) || $hasStoredFileRecord)
                    && ! $this->boolean("wizard_removed_files.{$key}");

                $rules["wizard_files.{$key}"] = [
                    $field->is_required && ! $hasExistingFile ? 'required' : 'nullable',
                    'file',
                    new AllowedUploadFile(allowPdf: true),
                    'max:20480',
                ];

                continue;
            }

            if ($field->field_type === 'checkbox') {
                $rules["wizard_data.{$key}"] = [
                    $field->is_required ? 'accepted' : 'nullable',
                    'boolean',
                ];

                continue;
            }

            $fieldRules = [$field->is_required ? 'required' : 'nullable'];

            match ($field->field_type) {
                'number' => $fieldRules[] = 'numeric',
                'date' => $fieldRules[] = 'date',
                'email' => $fieldRules[] = 'email',
                'select' => $fieldRules[] = Rule::in($field->options ?? []),
                default => array_push($fieldRules, 'string', 'max:2000'),
            };

            $rules["wizard_data.{$key}"] = $fieldRules;
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        /** @var PermitWizardStep|null $step */
        $step = $this->route('step');
        if (! $step) {
            return [];
        }

        $step->loadMissing('fields');
        $attributes = [];

        foreach ($step->fields as $field) {
            $targetKey = $field->field_type === 'file'
                ? "wizard_files.{$field->field_key}"
                : "wizard_data.{$field->field_key}";
            $attributes[$targetKey] = $field->label;
        }

        return $attributes;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'wizard_files.*.uploaded' => 'The :attribute failed to upload. Make sure the file is 20 MB or smaller and your PHP server upload_max_filesize / post_max_size allow 20 MB+.',
            'wizard_files.*.max' => 'The :attribute must not exceed 20 MB.',
        ];
    }
}

