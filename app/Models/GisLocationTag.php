<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class GisLocationTag extends Model
{
    use HasUuids;

    protected $fillable = [
        'title',
        'barangay_id',
        'barangay_name',
        'category',
        'status',
        'latitude',
        'longitude',
        'icon_type',
        'color',
        'description',
        'custom_fields',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'custom_fields' => 'array',
        ];
    }

    public function barangay()
    {
        return $this->belongsTo(LibBarangay::class, 'barangay_id');
    }
}
