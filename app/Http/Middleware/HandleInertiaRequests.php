<?php

namespace App\Http\Middleware;

use App\Models\SidebarMenuItem;
use Illuminate\Http\Request;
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
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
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
                ->map(fn (SidebarMenuItem $item) => $this->mapSidebarMenuItem($item))
                ->values(),
        ];
    }

    /**
     * @return array{id: int, label: string, href: ?string, icon: ?string, badge_text: ?string, badge_cls: ?string, children: array<int, mixed>}
     */
    private function mapSidebarMenuItem(SidebarMenuItem $item): array
    {
        return [
            'id' => $item->id,
            'label' => $item->label,
            'href' => $item->href,
            'icon' => $item->icon,
            'badge_text' => $item->badge_text,
            'badge_cls' => $item->badge_cls,
            'children' => $item->activeChildrenRecursive
                ->map(fn (SidebarMenuItem $child) => $this->mapSidebarMenuItem($child))
                ->values()
                ->all(),
        ];
    }
}
