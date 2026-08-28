<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LibStatus extends Model
{
    protected $fillable = [
        'name',
        'color',
        'description',
    ];
}
