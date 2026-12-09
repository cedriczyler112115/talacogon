<?php

namespace App\Models;

use Database\Factories\PermitClientFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PermitClient extends Model
{
    /** @use HasFactory<PermitClientFactory> */
    use HasFactory, HasUuids;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'last_name',
        'first_name',
        'middle_initial',
        'tin',
        'birthdate',
        'gender',
        'nationality',
        'marital_status',
        'place_of_birth',
        'email',
        'profile_photo_path',
        'house_no',
        'street',
        'subdivision',
        'barangay',
        'city_municipality',
        'province',
        'zip_code',
        'contact_number',
        'created_by',
    ];

    /**
     * @var list<string>
     */
    protected $appends = [
        'profile_photo_url',
        'age',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'birthdate' => 'date:Y-m-d',
        ];
    }

    /**
     * Get the public URL for the client's profile photo.
     */
    protected function profilePhotoUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->profile_photo_path
                ? '/storage/'.ltrim($this->profile_photo_path, '/')
                : null,
        );
    }

    /**
     * Get the client's computed age in completed years from birthdate.
     */
    protected function age(): Attribute
    {
        return Attribute::make(
            get: fn (): ?int => $this->birthdate?->age,
        );
    }

    /**
     * Get the permit applications filed for this client.
     */
    public function applications(): HasMany
    {
        return $this->hasMany(PermitApplication::class, 'permit_client_id');
    }

    /**
     * Get the user who registered this permit client.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
