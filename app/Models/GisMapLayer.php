<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class GisMapLayer extends Model
{
    use HasUuids;

    protected $fillable = [
        'name',
        'category',
        'shape_type',
        'color',
        'border_color',
        'visible',
        'description',
        'custom_fields',
        'center',
        'coordinates',
    ];

    protected function casts(): array
    {
        return [
            'visible' => 'boolean',
            'custom_fields' => 'array',
            'center' => 'array',
            'coordinates' => 'array',
        ];
    }
}
