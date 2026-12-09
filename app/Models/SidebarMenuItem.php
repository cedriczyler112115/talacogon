<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SidebarMenuItem extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'parent_id',
        'label',
        'key',
        'href',
        'icon',
        'badge_text',
        'badge_cls',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort_order');
    }

    public function activeChildrenRecursive(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->with('activeChildrenRecursive');
    }

    /**
     * User levels permitted to access this sidebar menu item.
     */
    public function userLevels(): BelongsToMany
    {
        return $this->belongsToMany(
            LibUserLevel::class,
            'lib_user_level_sidebar_menu_item',
            'sidebar_menu_item_id',
            'lib_user_level_id',
        )->using(LibUserLevelSidebarMenuItem::class)->withTimestamps();
    }
}
