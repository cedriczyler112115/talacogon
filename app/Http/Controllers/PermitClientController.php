<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePermitClientRequest;
use App\Http\Requests\UpdatePermitClientRequest;
use App\Models\LibBarangay;
use App\Models\PermitClient;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class PermitClientController extends Controller
{
    /**
     * Display the paginated list of registered permit clients.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $perPage = in_array($request->integer('per_page'), [10, 15, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $clients = PermitClient::query()
            ->withCount('applications')
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $subQuery) use ($search): void {
                    $like = "%{$search}%";
                    $subQuery
                        ->where('last_name', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('middle_initial', 'like', $like)
                        ->orWhere('tin', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('house_no', 'like', $like)
                        ->orWhere('street', 'like', $like)
                        ->orWhere('subdivision', 'like', $like)
                        ->orWhere('barangay', 'like', $like)
                        ->orWhere('zip_code', 'like', $like)
                        ->orWhere('contact_number', 'like', $like);
                });
            })
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Permit/RegisterClient', [
            'clients' => $clients,
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Display the client registration form.
     */
    public function create(): Response
    {
        return Inertia::render('Permit/ClientForm', [
            'client' => null,
            'barangays' => LibBarangay::query()
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    /**
     * Store a newly registered permit client and redirect to the client list.
     */
    public function store(StorePermitClientRequest $request): RedirectResponse
    {
        $attributes = Arr::except($request->validated(), ['profile_photo', 'remove_profile_photo']);

        if ($request->hasFile('profile_photo')) {
            $attributes['profile_photo_path'] = $request->file('profile_photo')->store('permit-clients/photos', 'public');
        }

        PermitClient::query()->create([
            ...$attributes,
            'created_by' => $request->user()?->id,
        ]);

        return redirect()
            ->route('permit.register')
            ->with('success', 'Client registered successfully.');
    }

    /**
     * Display the edit form for an existing permit client.
     */
    public function edit(PermitClient $permitClient): Response
    {
        return Inertia::render('Permit/ClientForm', [
            'client' => $permitClient,
            'barangays' => LibBarangay::query()
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    /**
     * Update an existing permit client and redirect to the client list.
     */
    public function update(UpdatePermitClientRequest $request, PermitClient $permitClient): RedirectResponse
    {
        $attributes = Arr::except($request->validated(), ['profile_photo', 'remove_profile_photo']);

        if ($request->hasFile('profile_photo')) {
            $this->deleteStoredPhoto($permitClient->profile_photo_path);
            $attributes['profile_photo_path'] = $request->file('profile_photo')->store('permit-clients/photos', 'public');
        } elseif ($request->boolean('remove_profile_photo')) {
            $this->deleteStoredPhoto($permitClient->profile_photo_path);
            $attributes['profile_photo_path'] = null;
        }

        $permitClient->update($attributes);

        return redirect()
            ->route('permit.register')
            ->with('success', 'Client updated successfully.');
    }

    /**
     * Delete a permit client and redirect to the client list.
     */
    public function destroy(PermitClient $permitClient): RedirectResponse
    {
        if ($permitClient->applications()->exists()) {
            return redirect()
                ->route('permit.register')
                ->with('error', 'Cannot delete this client because they have existing permit application entries.');
        }

        $this->deleteStoredPhoto($permitClient->profile_photo_path);
        $permitClient->delete();

        return redirect()
            ->route('permit.register')
            ->with('success', 'Client deleted successfully.');
    }

    /**
     * Remove a stored profile photo from the public disk if it exists.
     */
    private function deleteStoredPhoto(?string $path): void
    {
        if ($path !== null && $path !== '' && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
