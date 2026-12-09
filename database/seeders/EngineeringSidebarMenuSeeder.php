<?php

namespace Database\Seeders;

use App\Models\SidebarMenuItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EngineeringSidebarMenuSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            SidebarMenuItem::query()
                ->whereNull('parent_id')
                ->whereNotIn('label', ['Settings', 'My Account'])
                ->get()
                ->each(fn (SidebarMenuItem $item) => $item->delete());

            $this->seedItems($this->engineeringItems());
            $this->normalizeRetainedMenus();
        });
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     */
    private function seedItems(array $items, ?int $parentId = null): void
    {
        foreach ($items as $item) {
            $children = $item['children'] ?? [];
            unset($item['children']);

            $menuItem = SidebarMenuItem::query()->updateOrCreate(
                ['key' => $item['key']],
                [
                    ...$item,
                    'parent_id' => $parentId,
                    'is_active' => true,
                ],
            );

            $this->seedItems($children, $menuItem->id);
        }
    }

    private function normalizeRetainedMenus(): void
    {
        $settings = SidebarMenuItem::query()->firstOrCreate(
            ['parent_id' => null, 'label' => 'Settings'],
            ['key' => 'settings', 'icon' => 'Settings2', 'sort_order' => 900, 'is_active' => true],
        );
        $settings->update(['key' => 'settings', 'icon' => 'Settings2', 'sort_order' => 900, 'is_active' => true]);

        $this->normalizeChild($settings, 'Profile', 'settings.profile', '/profile', 'UserRoundCog', 10);
        $this->normalizeChild($settings, 'Security', 'settings.security', '/settings/security', 'ShieldCheck', 20);
        $this->normalizeChild($settings, 'Sidebar Menu', 'settings.sidebar-menu', '/settings/sidebar-menu', 'FolderTree', 30);
        $this->normalizeChild($settings, 'Access Level', 'settings.access-level', '/settings/access-level', 'KeyRound', 40);
        $this->normalizeChild($settings, 'User Approvals', 'settings.users', '/settings/users', 'UserCheck', 50);

        $myAccount = SidebarMenuItem::query()->firstOrCreate(
            ['parent_id' => null, 'label' => 'My Account'],
            ['key' => 'my-account', 'icon' => 'CircleUserRound', 'sort_order' => 1000, 'is_active' => true],
        );
        $myAccount->update(['key' => 'my-account', 'icon' => 'CircleUserRound', 'sort_order' => 1000, 'is_active' => true]);

        $this->normalizeChild($myAccount, 'Profile', 'my-account.profile', '/profile', 'UserRoundCog', 10);
        $this->normalizeChild($myAccount, 'Logout', 'my-account.logout', '/logout', 'LogOut', 20);
    }

    private function normalizeChild(
        SidebarMenuItem $parent,
        string $label,
        string $key,
        string $href,
        string $icon,
        int $sortOrder,
    ): void {
        SidebarMenuItem::query()->updateOrCreate(
            ['parent_id' => $parent->id, 'label' => $label],
            [
                'key' => $key,
                'href' => $href,
                'icon' => $icon,
                'sort_order' => $sortOrder,
                'is_active' => true,
            ],
        );
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function engineeringItems(): array
    {
        return [
            ['label' => 'Dashboard', 'key' => 'dashboard', 'href' => '/dashboard', 'icon' => 'LayoutDashboard', 'sort_order' => 10],
            ['label' => 'Projects', 'key' => 'projects', 'href' => '/projects', 'icon' => 'FolderKanban', 'sort_order' => 20],
            ['label' => 'Engineering', 'key' => 'engineering', 'href' => null, 'icon' => 'Wrench', 'sort_order' => 30, 'children' => [
                ['label' => 'Plans & Drawings', 'key' => 'engineering.plans', 'href' => '/engineering/plans-drawings', 'icon' => 'DraftingCompass', 'sort_order' => 10],
                ['label' => 'Program of Works', 'key' => 'engineering.program-of-works', 'href' => '/engineering/program-of-works', 'icon' => 'ClipboardList', 'sort_order' => 20],
                ['label' => 'Estimates & BOQ', 'key' => 'engineering.estimates', 'href' => '/engineering/estimates', 'icon' => 'Calculator', 'sort_order' => 30],
                ['label' => 'Technical Specifications', 'key' => 'engineering.specifications', 'href' => '/engineering/specifications', 'icon' => 'FileText', 'sort_order' => 40],
                ['label' => 'Project Monitoring', 'key' => 'engineering.monitoring', 'href' => '/engineering/project-monitoring', 'icon' => 'ChartNoAxesCombined', 'sort_order' => 50],
            ]],
            ['label' => 'Documents', 'key' => 'documents', 'href' => '/documents', 'icon' => 'Files', 'sort_order' => 40, 'children' => [
                ['label' => 'Document Library', 'key' => 'documents.library', 'href' => '/documents', 'icon' => 'Library', 'sort_order' => 10],
                ['label' => 'Routing & Approvals', 'key' => 'documents.routing', 'href' => '/documents/routing', 'icon' => 'Route', 'sort_order' => 20],
                ['label' => 'Archive', 'key' => 'documents.archive', 'href' => '/documents/archive', 'icon' => 'Archive', 'sort_order' => 30],
            ]],
            ['label' => 'Procurement', 'key' => 'procurement', 'href' => null, 'icon' => 'ShoppingCart', 'sort_order' => 50, 'children' => [
                ['label' => 'Purchase Requests', 'key' => 'procurement.requests', 'href' => '/procurement/purchase-requests', 'icon' => 'FilePlus', 'sort_order' => 10],
                ['label' => 'Bidding & Awards', 'key' => 'procurement.bidding', 'href' => '/procurement/bidding', 'icon' => 'Gavel', 'sort_order' => 20],
                ['label' => 'Suppliers', 'key' => 'procurement.suppliers', 'href' => '/procurement/suppliers', 'icon' => 'Building2', 'sort_order' => 30],
            ]],
            ['label' => 'Contracts', 'key' => 'contracts', 'href' => null, 'icon' => 'Handshake', 'sort_order' => 60, 'children' => [
                ['label' => 'Contract Registry', 'key' => 'contracts.registry', 'href' => '/contracts', 'icon' => 'ScrollText', 'sort_order' => 10],
                ['label' => 'Change Orders', 'key' => 'contracts.change-orders', 'href' => '/contracts/change-orders', 'icon' => 'RefreshCcw', 'sort_order' => 20],
                ['label' => 'Billing & Payments', 'key' => 'contracts.billing', 'href' => '/contracts/billing', 'icon' => 'ReceiptText', 'sort_order' => 30],
            ]],
            ['label' => 'Field Operations', 'key' => 'field-operations', 'href' => null, 'icon' => 'Construction', 'sort_order' => 70, 'children' => [
                ['label' => 'Work Orders', 'key' => 'field-operations.work-orders', 'href' => '/work-orders', 'icon' => 'ClipboardList', 'sort_order' => 10],
                ['label' => 'Inspections', 'key' => 'field-operations.inspections', 'href' => '/inspections', 'icon' => 'ClipboardCheck', 'sort_order' => 20],
                ['label' => 'Materials', 'key' => 'field-operations.materials', 'href' => '/materials', 'icon' => 'Boxes', 'sort_order' => 30],
                ['label' => 'Equipment', 'key' => 'field-operations.equipment', 'href' => '/equipment', 'icon' => 'Truck', 'sort_order' => 40],
                ['label' => 'Workforce', 'key' => 'field-operations.workforce', 'href' => '/workforce', 'icon' => 'Users', 'sort_order' => 50],
                ['label' => 'Time Tracking', 'key' => 'field-operations.time-tracking', 'href' => '/time-tracking', 'icon' => 'Clock3', 'sort_order' => 60],
            ]],
            ['label' => 'Compliance', 'key' => 'compliance', 'href' => null, 'icon' => 'ShieldCheck', 'sort_order' => 80, 'children' => [
                ['label' => 'Safety', 'key' => 'compliance.safety', 'href' => '/safety', 'icon' => 'TriangleAlert', 'sort_order' => 10],
                ['label' => 'Quality Control', 'key' => 'compliance.quality-control', 'href' => '/quality-control', 'icon' => 'BadgeCheck', 'sort_order' => 20],
                ['label' => 'Permits & Clearances', 'key' => 'compliance.permits', 'href' => '/permits-clearances', 'icon' => 'FileBadge', 'sort_order' => 30],
            ]],
            ['label' => 'Reports', 'key' => 'reports', 'href' => null, 'icon' => 'ChartColumn', 'sort_order' => 90, 'children' => [
                ['label' => 'Project Reports', 'key' => 'reports.projects', 'href' => '/reports/projects', 'icon' => 'FileChartColumn', 'sort_order' => 10],
                ['label' => 'Financial Reports', 'key' => 'reports.financial', 'href' => '/reports/financial', 'icon' => 'BadgeDollarSign', 'sort_order' => 20],
                ['label' => 'Accomplishment Reports', 'key' => 'reports.accomplishments', 'href' => '/reports/accomplishments', 'icon' => 'ChartNoAxesCombined', 'sort_order' => 30],
                ['label' => 'Analytics', 'key' => 'reports.analytics', 'href' => '/analytics', 'icon' => 'ChartSpline', 'sort_order' => 40],
            ]],
            ['label' => 'Notifications', 'key' => 'notifications', 'href' => '/notifications', 'icon' => 'Bell', 'sort_order' => 100],
        ];
    }
}
