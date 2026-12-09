<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class PermitWizardField extends Model
{
    use HasUuids;

    /**
     * Supported dynamic field types.
     *
     * @var list<string>
     */
    public const FIELD_TYPES = [
        'text',
        'textarea',
        'number',
        'date',
        'select',
        'checkbox',
        'email',
        'tel',
        'file',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'permit_wizard_step_id',
        'label',
        'field_key',
        'field_type',
        'options',
        'placeholder',
        'is_required',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'is_required' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * Get the wizard step that owns this field.
     */
    public function step(): BelongsTo
    {
        return $this->belongsTo(PermitWizardStep::class, 'permit_wizard_step_id');
    }

    /**
     * Generate a unique snake_case field_key within the given step.
     */
    public static function generateUniqueKey(string $stepId, string $label, ?string $ignoreId = null): string
    {
        $base = Str::snake(Str::ascii($label));
        $base = preg_replace('/[^a-z0-9_]+/', '_', $base ?? '') ?? '';
        $base = trim($base, '_');

        if ($base === '') {
            $base = 'field';
        }

        $candidate = $base;
        $counter = 2;

        while (
            self::query()
                ->where('permit_wizard_step_id', $stepId)
                ->where('field_key', $candidate)
                ->when($ignoreId !== null, fn ($query) => $query->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = "{$base}_{$counter}";
            $counter++;
        }

        return $candidate;
    }
}
