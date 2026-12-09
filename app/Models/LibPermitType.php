<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class LibPermitType extends AbstractPermitLibrary
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'name',
        'description',
        'sort_order',
        'is_active',
    ];

    /**
     * Get the configured wizard steps for this permit type.
     */
    public function wizardSteps(): HasMany
    {
        return $this->hasMany(PermitWizardStep::class, 'lib_permit_type_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    /**
     * Get active wizard steps ordered for the application form.
     */
    public function activeWizardSteps(): HasMany
    {
        return $this->wizardSteps()->where('is_active', true);
    }
}
