<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LibUserLevel extends AbstractPermitLibrary
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'name',
        'description',
        'sort_order',
        'is_active',
    ];

    /**
     * Sidebar menu items allowed for this user level.
     */
    public function sidebarMenuItems(): BelongsToMany
    {
        return $this->belongsToMany(
            SidebarMenuItem::class,
            'lib_user_level_sidebar_menu_item',
            'lib_user_level_id',
            'sidebar_menu_item_id',
        )->using(LibUserLevelSidebarMenuItem::class)->withTimestamps();
    }

    /**
     * Users assigned to this user level.
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'lib_user_level_id');
    }
}
