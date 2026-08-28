<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LibBarangay extends Model
{
    protected $fillable = [
        'name',
        'population_2020',
        'classification',
        'captain',
        'contact_number',
        'color',
        'center',
        'coordinates',
    ];

    protected function casts(): array
    {
        return [
            'population_2020' => 'integer',
            'center' => 'array',
            'coordinates' => 'array',
        ];
    }
}
