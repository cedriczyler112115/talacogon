<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LibCategory extends Model
{
    protected $fillable = [
        'name',
        'type',
        'color',
        'description',
    ];
}
