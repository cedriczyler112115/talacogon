<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class PermitApplicationFile extends Model
{
    use HasUuids;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'permit_application_id',
        'field_key',
        'disk',
        'path',
        'original_name',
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
     * Get the permit application that owns this uploaded file.
     */
    public function application(): BelongsTo
    {
        return $this->belongsTo(PermitApplication::class, 'permit_application_id');
    }

    /**
     * Get the user who uploaded this file.
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * Convert this file record to the wizard payload structure expected by the UI.
     *
     * @return array{path: string, name: string, url: string, mime_type: ?string, size: ?int}
     */
    public function toWizardPayload(): array
    {
        return [
            'path' => $this->path,
            'name' => $this->original_name,
            'url' => '/storage/'.ltrim($this->path, '/'),
            'mime_type' => $this->mime_type,
            'size' => $this->size,
        ];
    }

    /**
     * Remove the underlying stored file from disk when present.
     */
    public function deleteFromStorage(): void
    {
        $disk = $this->disk ?: 'public';

        if ($this->path !== '' && Storage::disk($disk)->exists($this->path)) {
            Storage::disk($disk)->delete($this->path);
        }
    }
}
