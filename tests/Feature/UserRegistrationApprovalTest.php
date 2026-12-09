<?php

namespace Tests\Feature;

use App\Models\LibUserLevel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UserRegistrationApprovalTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_registration_creates_unapproved_staff_user_and_redirects_to_login(): void
    {
        $response = $this->post('/register', [
            'name' => 'Maria Clara',
            'email' => 'maria.clara@talacogon.gov.ph',
            'position' => 'Engineering Assistant',
            'department' => 'District Engineering Department',
            'office' => 'Office of the Building Official',
            'contact_number' => '09171234567',
            'employee_id' => 'EMP-102',
            'employment_type' => 'Regular',
            'location' => 'Municipality of Talacogon, Agusan Del Sur',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
        ]);

        $response->assertRedirect(route('login'))
            ->assertSessionHas('success');

        $this->assertGuest();

        $user = User::query()->where('email', 'maria.clara@talacogon.gov.ph')->firstOrFail();

        $this->assertFalse($user->is_approved);
        $this->assertNull($user->approved_at);
        $this->assertNull($user->approved_by);
        $this->assertSame('Engineering Assistant', $user->position);
        $this->assertSame('EMP-102', $user->employee_id);
        $this->assertSame('Staff', $user->userLevel?->name);
    }

    public function test_unapproved_user_cannot_log_in(): void
    {
        $user = User::factory()->create([
            'email' => 'pending.user@talacogon.gov.ph',
            'password' => bcrypt('secret1234'),
            'is_approved' => false,
            'approved_at' => null,
            'approved_by' => null,
        ]);

        $response = $this->from('/login')->post('/login', [
            'email' => $user->email,
            'password' => 'secret1234',
        ]);

        $response->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_non_admin_cannot_access_or_manage_user_approvals(): void
    {
        $staff = User::factory()->create([
            'is_approved' => true,
        ]);

        $pending = User::factory()->create([
            'is_approved' => false,
            'approved_at' => null,
        ]);

        $this->actingAs($staff)->get('/settings/users')->assertForbidden();
        $this->actingAs($staff)->put("/settings/users/{$pending->id}/approve", [])->assertForbidden();
        $this->actingAs($staff)->put("/settings/users/{$pending->id}/revoke", [])->assertForbidden();
        $this->actingAs($staff)->delete("/settings/users/{$pending->id}")->assertForbidden();
    }

    public function test_admin_can_view_and_approve_pending_user_and_user_can_then_log_in(): void
    {
        $admin = User::factory()->admin()->create();
        $staffLevel = LibUserLevel::query()->where('code', '2')->firstOrFail();

        $pending = User::factory()->create([
            'email' => 'newly.registered@talacogon.gov.ph',
            'password' => bcrypt('secret1234'),
            'is_approved' => false,
            'approved_at' => null,
            'approved_by' => null,
        ]);

        $this->actingAs($admin)
            ->get('/settings/users')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Settings/Users/Index')
                ->where('pendingCount', 1)
                ->has('users.data', 2)
            );

        $this->actingAs($admin)
            ->put("/settings/users/{$pending->id}/approve", [
                'lib_user_level_id' => $staffLevel->id,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $pending->refresh();

        $this->assertTrue($pending->is_approved);
        $this->assertNotNull($pending->approved_at);
        $this->assertSame($admin->id, $pending->approved_by);
        $this->assertSame($staffLevel->id, $pending->lib_user_level_id);

        $this->post('/login', [
            'email' => $pending->email,
            'password' => 'secret1234',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($pending);
    }

    public function test_admin_can_remove_user_access_and_user_is_logged_out_and_blocked(): void
    {
        $admin = User::factory()->admin()->create();
        $staff = User::factory()->create([
            'email' => 'revoked.staff@talacogon.gov.ph',
            'password' => bcrypt('secret1234'),
            'is_approved' => true,
            'approved_at' => now(),
            'approved_by' => $admin->id,
        ]);

        $this->actingAs($admin)
            ->put("/settings/users/{$staff->id}/revoke")
            ->assertRedirect()
            ->assertSessionHas('success');

        $staff->refresh();

        $this->assertFalse($staff->is_approved);
        $this->assertNull($staff->approved_at);
        $this->assertNull($staff->approved_by);

        $this->actingAs($staff)
            ->get('/dashboard')
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');

        $this->assertGuest();

        $this->from('/login')->post('/login', [
            'email' => $staff->email,
            'password' => 'secret1234',
        ])->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }
}
