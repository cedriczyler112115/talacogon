<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class LibCategory extends Model
{
    use HasUuids;

    protected $fillable = [
        'name',
        'type',
        'color',
        'description',
    ];
}
