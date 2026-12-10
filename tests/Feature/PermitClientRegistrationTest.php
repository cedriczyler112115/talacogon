<?php

namespace Tests\Feature;

use App\Models\LibBarangay;
use App\Models\PermitApplication;
use App\Models\PermitClient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PermitClientRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_permit_client_crud_routes(): void
    {
        $client = PermitClient::factory()->create();

        $this->get('/permit/register')->assertRedirect('/login');
        $this->get('/permit/register/create')->assertRedirect('/login');
        $this->post('/permit/register', [])->assertRedirect('/login');
        $this->get("/permit/register/{$client->id}/edit")->assertRedirect('/login');
        $this->put("/permit/register/{$client->id}", [])->assertRedirect('/login');
        $this->delete("/permit/register/{$client->id}")->assertRedirect('/login');
    }

    public function test_permit_clients_table_has_profile_photo_and_no_construction_columns(): void
    {
        $this->assertTrue(Schema::hasColumn('permit_clients', 'profile_photo_path'));
        $this->assertFalse(Schema::hasColumn('permit_clients', 'application_number'));

        foreach ([
            'lot_no',
            'blk_no',
            'tct_no',
            'tax_dec_no',
            'construction_street',
            'construction_barangay',
            'construction_city_municipality',
            'construction_province',
        ] as $removedColumn) {
            $this->assertFalse(Schema::hasColumn('permit_clients', $removedColumn));
        }
    }

    public function test_permit_register_index_displays_paginated_clients_list_and_supports_search(): void
    {
        $user = User::factory()->create();
        PermitClient::factory()->count(14)->create();
        PermitClient::factory()->create([
            'last_name' => 'TalacogonUnique',
            'first_name' => 'Maria',
        ]);

        $this->actingAs($user)
            ->get('/permit/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/RegisterClient')
                ->where('clients.total', 15)
                ->where('clients.per_page', 10)
                ->where('clients.last_page', 2)
                ->has('clients.data', 10)
            );

        $this->actingAs($user)
            ->get('/permit/register?page=2')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/RegisterClient')
                ->where('clients.current_page', 2)
                ->has('clients.data', 5)
            );

        $this->actingAs($user)
            ->get('/permit/register?search=TalacogonUnique')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/RegisterClient')
                ->where('clients.total', 1)
                ->where('clients.data.0.last_name', 'TalacogonUnique')
            );
    }

    public function test_authenticated_user_can_register_client_without_profile_photo_and_redirect_to_list(): void
    {
        $user = User::factory()->create();
        LibBarangay::query()->create(['name' => 'San Nicolas']);

        $this->actingAs($user)
            ->get('/permit/register/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Permit/ClientForm')
                ->where('client', null)
                ->has('barangays', 1)
            );

        $payload = [
            'last_name' => 'Dela Cruz',
            'first_name' => 'Juan',
            'middle_initial' => 'R.',
            'tin' => '123-456-789-000',
            'birthdate' => '1990-05-15',
            'gender' => 'Male',
            'nationality' => 'Filipino',
            'marital_status' => 'Married',
            'place_of_birth' => 'Talacogon, Agusan del Sur',
            'email' => 'juan.delacruz@example.com',
            'house_no' => '102',
            'street' => 'Rizal Street',
            'subdivision' => 'Poblacion Village',
            'barangay' => 'San Nicolas',
            'city_municipality' => 'Tampered City',
            'province' => 'Tampered Province',
            'zip_code' => '8510',
            'contact_number' => '09171234567',
        ];

        $response = $this->actingAs($user)->post('/permit/register', $payload);

        $response->assertRedirect(route('permit.register'));
        $response->assertSessionHas('success', 'Client registered successfully.');

        $client = PermitClient::query()->first();

        $this->assertNotNull($client);
        $this->assertSame('Dela Cruz', $client->last_name);
        $this->assertSame('Juan', $client->first_name);
        $this->assertSame('R.', $client->middle_initial);
        $this->assertSame('123-456-789-000', $client->tin);
        $this->assertSame('1990-05-15', $client->birthdate?->format('Y-m-d'));
        $this->assertSame('Male', $client->gender);
        $this->assertSame('Filipino', $client->nationality);
        $this->assertSame('Married', $client->marital_status);
        $this->assertSame('Talacogon, Agusan del Sur', $client->place_of_birth);
        $this->assertSame('juan.delacruz@example.com', $client->email);
        $this->assertSame($client->birthdate?->age, $client->age);
        $this->assertSame('Talacogon', $client->city_municipality);
        $this->assertSame('Agusan del Sur', $client->province);
        $this->assertNull($client->profile_photo_path);
        $this->assertNull($client->profile_photo_url);
        $this->assertSame($user->id, $client->created_by);
    }

    public function test_authenticated_user_can_upload_replace_and_remove_optional_profile_photo(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();

        $firstPhoto = UploadedFile::fake()->image('client-1.jpg', 200, 200);

        $this->actingAs($user)->post('/permit/register', [
            'last_name' => 'Santos',
            'first_name' => 'Pedro',
            'middle_initial' => 'M.',
            'tin' => '987-654-321-000',
            'profile_photo' => $firstPhoto,
            'house_no' => '45',
            'street' => 'Bonifacio St',
            'subdivision' => '',
            'barangay' => 'San Isidro',
            'zip_code' => '8510',
            'contact_number' => '09187654321',
        ])->assertRedirect(route('permit.register'));

        $client = PermitClient::query()->firstOrFail();
        $firstPath = $client->profile_photo_path;

        $this->assertNotNull($firstPath);
        Storage::disk('public')->assertExists($firstPath);
        $this->assertSame('/storage/'.$firstPath, $client->profile_photo_url);

        $secondPhoto = UploadedFile::fake()->image('client-2.png', 200, 200);

        $this->actingAs($user)->post("/permit/register/{$client->id}", [
            '_method' => 'put',
            'last_name' => 'Santos-Reyes',
            'first_name' => 'Pedro',
            'middle_initial' => 'M.',
            'tin' => '987-654-321-000',
            'profile_photo' => $secondPhoto,
            'house_no' => '45',
            'street' => 'Bonifacio St',
            'subdivision' => '',
            'barangay' => 'San Isidro',
            'zip_code' => '8510',
            'contact_number' => '09187654321',
        ])->assertRedirect(route('permit.register'));

        $client->refresh();
        $secondPath = $client->profile_photo_path;

        $this->assertSame('Santos-Reyes', $client->last_name);
        $this->assertNotNull($secondPath);
        $this->assertNotSame($firstPath, $secondPath);
        Storage::disk('public')->assertMissing($firstPath);
        Storage::disk('public')->assertExists($secondPath);

        $this->actingAs($user)->put("/permit/register/{$client->id}", [
            'last_name' => 'Santos-Reyes',
            'first_name' => 'Pedro',
            'middle_initial' => 'M.',
            'tin' => '987-654-321-000',
            'remove_profile_photo' => true,
            'house_no' => '45',
            'street' => 'Bonifacio St',
            'subdivision' => '',
            'barangay' => 'San Isidro',
            'zip_code' => '8510',
            'contact_number' => '09187654321',
        ])->assertRedirect(route('permit.register'));

        $client->refresh();
        $this->assertNull($client->profile_photo_path);
        Storage::disk('public')->assertMissing($secondPath);
    }

    public function test_deleting_client_also_deletes_stored_profile_photo(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();
        $photoPath = UploadedFile::fake()->image('delete-me.jpg')->store('permit-clients/photos', 'public');
        $client = PermitClient::factory()->create([
            'profile_photo_path' => $photoPath,
        ]);

        Storage::disk('public')->assertExists($photoPath);

        $this->actingAs($user)
            ->delete("/permit/register/{$client->id}")
            ->assertRedirect(route('permit.register'))
            ->assertSessionHas('success', 'Client deleted successfully.');

        $this->assertDatabaseMissing('permit_clients', ['id' => $client->id]);
        Storage::disk('public')->assertMissing($photoPath);
    }

    public function test_registration_and_update_validate_required_fields_and_image_type(): void
    {
        $user = User::factory()->create();
        $client = PermitClient::factory()->create();

        $expectedErrors = [
            'last_name',
            'first_name',
            'middle_initial',
            'tin',
            'barangay',
            'zip_code',
            'contact_number',
        ];

        $this->actingAs($user)
            ->post('/permit/register', [
                'birthdate' => now()->addDay()->toDateString(),
                'email' => 'not-an-email',
                'profile_photo' => UploadedFile::fake()->create('document.pdf', 100, 'application/pdf'),
            ])
            ->assertSessionHasErrors([...$expectedErrors, 'birthdate', 'email', 'profile_photo']);

        $this->actingAs($user)
            ->put("/permit/register/{$client->id}", [])
            ->assertSessionHasErrors($expectedErrors);
    }

    public function test_client_with_permit_applications_cannot_be_deleted(): void
    {
        $user = User::factory()->create();
        $clientWithApp = PermitClient::factory()->create();
        $clientWithoutApp = PermitClient::factory()->create();

        PermitApplication::factory()->create([
            'permit_client_id' => $clientWithApp->id,
        ]);

        $this->actingAs($user)
            ->get('/permit/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('clients.data.0.applications_count', fn ($count) => is_int($count))
            );

        $this->actingAs($user)
            ->delete("/permit/register/{$clientWithApp->id}")
            ->assertRedirect(route('permit.register'))
            ->assertSessionHas('error');

        $this->assertDatabaseHas('permit_clients', ['id' => $clientWithApp->id]);

        $this->actingAs($user)
            ->delete("/permit/register/{$clientWithoutApp->id}")
            ->assertRedirect(route('permit.register'))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('permit_clients', ['id' => $clientWithoutApp->id]);
    }
}
