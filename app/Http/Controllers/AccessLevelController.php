<?php

namespace App\Http\Controllers;

use App\Models\LibUserLevel;
use App\Models\SidebarMenuItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccessLevelController extends Controller
{
    /**
     * Display all user levels and their assigned sidebar menu permissions.
     */
    public function index(): Response
    {
        $userLevels = LibUserLevel::query()
            ->with(['sidebarMenuItems' => function ($query): void {
                $query->where('is_active', true)->select('sidebar_menu_items.id');
            }])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (LibUserLevel $level): array => [
                'id' => $level->id,
                'name' => $level->name,
                'description' => $level->description,
                'is_active' => $level->is_active,
                'sidebar_menu_item_ids' => $level->sidebarMenuItems
                    ->pluck('id')
                    ->map(fn ($id): string => (string) $id)
                    ->values()
                    ->all(),
            ])
            ->values();

        $menuItems = SidebarMenuItem::query()
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->with('activeChildrenRecursive')
            ->orderBy('sort_order')
            ->get()
            ->map(fn (SidebarMenuItem $item): array => $this->mapMenuItem($item))
            ->values();

        return Inertia::render('Settings/AccessLevel/Index', [
            'userLevels' => $userLevels,
            'menuItems' => $menuItems,
        ]);
    }

    /**
     * Update the allowed sidebar menu items for a specific user level.
     */
    public function update(Request $request, LibUserLevel $userLevel): RedirectResponse
    {
        $validated = $request->validate([
            'sidebar_menu_item_ids' => ['present', 'array'],
            'sidebar_menu_item_ids.*' => ['string', 'uuid', 'exists:sidebar_menu_items,id'],
        ]);

        $userLevel->sidebarMenuItems()->sync($validated['sidebar_menu_item_ids'] ?? []);

        return back()->with('success', "Access permissions for {$userLevel->name} updated successfully.");
    }

    /**
     * @return array<string, mixed>
     */
    private function mapMenuItem(SidebarMenuItem $item): array
    {
        return [
            'id' => $item->id,
            'label' => $item->label,
            'href' => $item->href,
            'icon' => $item->icon,
            'is_active' => $item->is_active,
            'children' => $item->activeChildrenRecursive
                ->map(fn (SidebarMenuItem $child): array => $this->mapMenuItem($child))
                ->values()
                ->all(),
        ];
    }
}
