<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PermitApplicationAudit extends Model
{
    use HasUuids;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'permit_application_id',
        'user_id',
        'user_name',
        'step_id',
        'step_title',
        'field_key',
        'field_label',
        'action',
        'old_value',
        'new_value',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [];
    }

    /**
     * Permit application this audit record belongs to.
     */
    public function application(): BelongsTo
    {
        return $this->belongsTo(PermitApplication::class, 'permit_application_id');
    }

    /**
     * User who performed this change.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Convert this audit row into a frontend payload.
     *
     * @return array{id: int, user_name: string, step_id: ?int, step_title: ?string, field_key: string, field_label: string, action: string, old_value: ?string, new_value: ?string, created_at: ?string}
     */
    public function toFrontendPayload(): array
    {
        return [
            'id' => $this->id,
            'user_name' => $this->user_name,
            'step_id' => $this->step_id,
            'step_title' => $this->step_title,
            'field_key' => $this->field_key,
            'field_label' => $this->field_label,
            'action' => $this->action,
            'old_value' => $this->old_value,
            'new_value' => $this->new_value,
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
