<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PermitWizardStep extends Model
{
    use HasUuids;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'lib_permit_type_id',
        'title',
        'description',
        'sort_order',
        'is_active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Get the permit type that owns this wizard step.
     */
    public function permitType(): BelongsTo
    {
        return $this->belongsTo(LibPermitType::class, 'lib_permit_type_id');
    }

    /**
     * Get the ordered fields defined on this wizard step.
     */
    public function fields(): HasMany
    {
        return $this->hasMany(PermitWizardField::class, 'permit_wizard_step_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
