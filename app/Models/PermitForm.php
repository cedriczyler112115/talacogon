<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PermitForm extends Model
{
    use HasFactory, HasUuids;
    use HasFactory;
    use HasFactory, HasUuids;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'original_name',
        'disk',
        'path',
        'mime_type',
        'size',
        'uploaded_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
        ];
    }

    /**
     * User who uploaded this permit form.
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * Convert this record into a frontend-ready tile payload.
     *
     * @return array{id: int, original_name: string, mime_type: ?string, size: ?int, url: string, uploaded_by_name: ?string, created_at: ?string}
     */
    public function toTilePayload(): array
    {
        return [
            'id' => $this->id,
            'original_name' => $this->original_name,
            'mime_type' => $this->mime_type,
            'size' => $this->size,
            'url' => '/storage/'.ltrim($this->path, '/'),
            'uploaded_by_name' => $this->relationLoaded('uploader') ? $this->uploader?->name : null,
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
