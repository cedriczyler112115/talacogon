<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePermitWizardFieldRequest;
use App\Http\Requests\StorePermitWizardStepRequest;
use App\Models\LibPermitType;
use App\Models\PermitApplication;
use App\Models\PermitWizardField;
use App\Models\PermitWizardStep;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PermitWizardController extends Controller
{
    /**
     * Display the dynamic wizard builder for permit types.
     */
    public function index(Request $request): Response
    {
        $permitTypes = LibPermitType::query()
            ->with(['wizardSteps.fields'])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $requestedTypeId = trim((string) $request->query('permit_type_id', ''));
        $selectedPermitTypeId = $requestedTypeId !== '' && $permitTypes->contains('id', $requestedTypeId)
            ? $requestedTypeId
            : ($permitTypes->first()?->id ?? null);

        return Inertia::render('Libraries/PermitWizard', [
            'permitTypes' => $permitTypes,
            'selectedPermitTypeId' => $selectedPermitTypeId,
            'fieldTypes' => [
                ['value' => 'text', 'label' => 'Short Text'],
                ['value' => 'textarea', 'label' => 'Long Text / Paragraph'],
                ['value' => 'number', 'label' => 'Number'],
                ['value' => 'date', 'label' => 'Date'],
                ['value' => 'select', 'label' => 'Dropdown Select'],
                ['value' => 'checkbox', 'label' => 'Checkbox (Yes / No)'],
                ['value' => 'email', 'label' => 'Email'],
                ['value' => 'tel', 'label' => 'Phone / Contact'],
                ['value' => 'file', 'label' => 'File Upload'],
            ],
        ]);
    }

    /**
     * Create a new wizard step for a permit type.
     */
    public function storeStep(StorePermitWizardStepRequest $request, LibPermitType $permitType): RedirectResponse
    {
        $validated = $request->validated();

        $permitType->wizardSteps()->create([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'is_active' => $request->boolean('is_active', true),
        ]);

        PermitApplication::syncStepTrackingForPermitType($permitType);

        return redirect()
            ->route('libraries.permit-wizards.index', ['permit_type_id' => $permitType->id])
            ->with('success', 'Wizard step added successfully.');
    }

    /**
     * Update an existing wizard step.
     */
    public function updateStep(StorePermitWizardStepRequest $request, PermitWizardStep $step): RedirectResponse
    {
        $validated = $request->validated();

        $step->update([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'is_active' => $request->boolean('is_active', true),
        ]);

        $this->syncApplicationsForPermitType($step->lib_permit_type_id);

        return redirect()
            ->route('libraries.permit-wizards.index', ['permit_type_id' => $step->lib_permit_type_id])
            ->with('success', 'Wizard step updated successfully.');
    }

    /**
     * Delete a wizard step and its fields.
     */
    public function destroyStep(PermitWizardStep $step): RedirectResponse
    {
        $permitTypeId = $step->lib_permit_type_id;
        $step->delete();

        $this->syncApplicationsForPermitType($permitTypeId);

        return redirect()
            ->route('libraries.permit-wizards.index', ['permit_type_id' => $permitTypeId])
            ->with('success', 'Wizard step deleted successfully.');
    }

    /**
     * Add a dynamic field to a wizard step.
     */
    public function storeField(StorePermitWizardFieldRequest $request, PermitWizardStep $step): RedirectResponse
    {
        $validated = $request->validated();

        $step->fields()->create([
            'label' => $validated['label'],
            'field_key' => PermitWizardField::generateUniqueKey($step->id, $validated['label']),
            'field_type' => $validated['field_type'],
            'options' => $validated['field_type'] === 'select' ? array_values($validated['options'] ?? []) : null,
            'placeholder' => $validated['placeholder'] ?? null,
            'is_required' => $request->boolean('is_required'),
            'sort_order' => $validated['sort_order'],
        ]);

        $this->syncApplicationsForPermitType($step->lib_permit_type_id);

        return redirect()
            ->route('libraries.permit-wizards.index', ['permit_type_id' => $step->lib_permit_type_id])
            ->with('success', 'Wizard field added successfully.');
    }

    /**
     * Update an existing wizard field.
     */
    public function updateField(StorePermitWizardFieldRequest $request, PermitWizardField $field): RedirectResponse
    {
        $validated = $request->validated();
        $field->load('step');

        $field->update([
            'label' => $validated['label'],
            'field_key' => PermitWizardField::generateUniqueKey($field->permit_wizard_step_id, $validated['label'], $field->id),
            'field_type' => $validated['field_type'],
            'options' => $validated['field_type'] === 'select' ? array_values($validated['options'] ?? []) : null,
            'placeholder' => $validated['placeholder'] ?? null,
            'is_required' => $request->boolean('is_required'),
            'sort_order' => $validated['sort_order'],
        ]);

        $this->syncApplicationsForPermitType($field->step->lib_permit_type_id);

        return redirect()
            ->route('libraries.permit-wizards.index', ['permit_type_id' => $field->step->lib_permit_type_id])
            ->with('success', 'Wizard field updated successfully.');
    }

    /**
     * Delete a dynamic field from a wizard step.
     */
    public function destroyField(PermitWizardField $field): RedirectResponse
    {
        $field->load('step');
        $permitTypeId = $field->step->lib_permit_type_id;
        $field->delete();

        $this->syncApplicationsForPermitType($permitTypeId);

        return redirect()
            ->route('libraries.permit-wizards.index', ['permit_type_id' => $permitTypeId])
            ->with('success', 'Wizard field deleted successfully.');
    }

    /**
     * Refresh cached step tracking columns on existing applications after wizard changes.
     */
    private function syncApplicationsForPermitType(string $permitTypeId): void
    {
        $permitType = LibPermitType::query()->find($permitTypeId);

        if ($permitType) {
            PermitApplication::syncStepTrackingForPermitType($permitType);
        }
    }
}
