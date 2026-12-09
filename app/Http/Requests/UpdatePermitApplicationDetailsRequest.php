<?php

namespace App\Http\Requests;

use App\Models\LibPermitStatus;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

class UpdatePermitApplicationDetailsRequest extends StorePermitApplicationRequest
{
    /**
     * Validate only base application details, construction location, geotagging, and status.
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

        $baseRules = collect(parent::rules())
            ->reject(fn ($rule, string $key): bool => str_starts_with($key, 'wizard_data.') || str_starts_with($key, 'wizard_files.'))
            ->all();

        return [
            ...$baseRules,
            'status' => ['sometimes', 'required', 'string', Rule::in($allowedStatuses)],
        ];
    }
}
