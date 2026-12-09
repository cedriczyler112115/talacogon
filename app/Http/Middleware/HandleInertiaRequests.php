<?php

namespace App\Http\Middleware;

use App\Models\SidebarMenuItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $userLevel = $user?->resolveUserLevel();
        $allowedMenuItemIds = null;

        if ($userLevel !== null && DB::table('lib_user_level_sidebar_menu_item')->exists()) {
            $allowedMenuItemIds = $userLevel->sidebarMenuItems()
                ->pluck('sidebar_menu_items.id')
                ->map(fn ($id): string => (string) $id)
                ->all();
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'user_level' => $userLevel?->name,
                    'user_level_code' => $userLevel?->code,
                    'is_admin' => $user->isAdmin(),
                ] : null,
            ],
            'flash' => [
                'success' => fn (): mixed => $request->session()->get('success'),
                'error' => fn (): mixed => $request->session()->get('error'),
                'submitted_application_number' => fn (): mixed => $request->session()->get('submitted_application_number'),
            ],
            'sidebarMenuItems' => SidebarMenuItem::query()
                ->whereNull('parent_id')
                ->where('is_active', true)
                ->with('activeChildrenRecursive')
                ->orderBy('sort_order')
                ->get()
                ->map(fn (SidebarMenuItem $item): ?array => $this->mapSidebarMenuItem($item, $allowedMenuItemIds))
                ->filter()
                ->values(),
        ];
    }

    /**
     * @param  array<int, string>|null  $allowedMenuItemIds
     * @return array{id: string, label: string, href: ?string, icon: ?string, badge_text: ?string, badge_cls: ?string, children: array<int, mixed>}|null
     */
    private function mapSidebarMenuItem(SidebarMenuItem $item, ?array $allowedMenuItemIds = null): ?array
    {
        $children = $item->activeChildrenRecursive
            ->map(fn (SidebarMenuItem $child): ?array => $this->mapSidebarMenuItem($child, $allowedMenuItemIds))
            ->filter()
            ->values()
            ->all();

        if ($allowedMenuItemIds !== null) {
            $isDirectlyAllowed = in_array($item->id, $allowedMenuItemIds, true);
            $hasAllowedChildren = $children !== [];

            if (! $isDirectlyAllowed && ! $hasAllowedChildren) {
                return null;
            }
        }

        return [
            'id' => $item->id,
            'label' => $item->label,
            'href' => $item->href,
            'icon' => $item->icon,
            'badge_text' => $item->badge_text,
            'badge_cls' => $item->badge_cls,
            'children' => $children,
        ];
    }
}
