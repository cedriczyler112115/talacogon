<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\Pivot;

class LibUserLevelSidebarMenuItem extends Pivot
{
    use HasUuids;

    protected $table = 'lib_user_level_sidebar_menu_item';
}

