<?php

namespace App\Http\Requests;

use App\Models\LibPermitStatus;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdatePermitApplicationRequest extends StorePermitApplicationRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $stepNames = $this->selectedPermitType()?->activeWizardSteps
            ->pluck('title')
            ->all() ?? [];

        $libraryStatuses = LibPermitStatus::query()
            ->pluck('name')
            ->all();

        $allowedStatuses = array_values(array_unique([
            'On-Process',
            'For Review',
            'Approved',
            'Rejected',
            'Completed - Permit Released',
            ...$libraryStatuses,
            ...$stepNames,
        ]));

        return [
            ...parent::rules(),
            ...$this->dynamicWizardRules(enforceRequired: true),
            'status' => ['sometimes', 'required', 'string', Rule::in($allowedStatuses)],
        ];
    }
}
