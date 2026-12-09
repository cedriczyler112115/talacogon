<?php

use App\Http\Controllers\AccessLevelController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FilingPermitController;
use App\Http\Controllers\GisLocationTagController;
use App\Http\Controllers\GisMapLayerController;
use App\Http\Controllers\PermitClientController;
use App\Http\Controllers\PermitFormController;
use App\Http\Controllers\PermitLibraryController;
use App\Http\Controllers\PermitTrackController;
use App\Http\Controllers\PermitWizardController;
use App\Http\Controllers\UserApprovalController;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\GisLocationTag;
use App\Models\GisMapLayer;
use App\Models\LibBarangay;
use App\Models\LibCategory;
use App\Models\LibStatus;
use App\Models\LibUserLevel;
use App\Models\SidebarMenuItem;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

Route::redirect('/', '/login');

Route::get('/login', function () {
    return Inertia::render('Auth/Login');
})->name('login');

Route::post('/login', function (LoginRequest $request) {
    $request->authenticate();

    $request->session()->regenerate();

    return redirect()->intended('/dashboard');
})->name('login.store');

Route::post('/register', function (RegisterRequest $request) {
    $validated = $request->validated();
    $staffLevelId = LibUserLevel::query()
        ->where('is_active', true)
        ->whereRaw('LOWER(name) = ?', ['staff'])
        ->value('id');

    User::query()->create([
        'name' => $validated['name'],
        'email' => $validated['email'],
        'position' => $validated['position'] ?? null,
        'department' => $validated['department'] ?? null,
        'office' => $validated['office'] ?? null,
        'contact_number' => $validated['contact_number'] ?? null,
        'employee_id' => $validated['employee_id'] ?? null,
        'employment_type' => $validated['employment_type'] ?? null,
        'location' => $validated['location'] ?? null,
        'lib_user_level_id' => $staffLevelId,
        'is_approved' => false,
        'approved_at' => null,
        'approved_by' => null,
        'password' => $validated['password'],
    ]);

    return redirect()
        ->route('login')
        ->with('success', 'Registration submitted! Your account is pending administrator approval before you can sign in.');
})->name('register.store');

Route::post('/logout', function (Request $request) {
    Auth::guard('web')->logout();

    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return redirect()->route('login');
})->middleware('auth')->name('logout');

Route::get('/dashboard', DashboardController::class)
    ->middleware('auth')
    ->name('dashboard');

Route::get('/maps', function () {
    return Inertia::render('Maps', [
        'initialLayers' => GisMapLayer::orderBy('id', 'asc')->get(),
        'initialLocationTags' => GisLocationTag::with('barangay')->orderBy('id', 'asc')->get(),
        'categories' => LibCategory::orderBy('name', 'asc')->get(),
        'statuses' => LibStatus::orderBy('name', 'asc')->get(),
        'barangays' => LibBarangay::orderBy('name', 'asc')->get(),
    ]);
})->middleware('auth')->name('maps');

Route::middleware('auth')->group(function () {
    Route::prefix('gis-map-layers')->name('gis-map-layers.')->group(function () {
        Route::get('/', [GisMapLayerController::class, 'index'])->name('index');
        Route::post('/', [GisMapLayerController::class, 'store'])->name('store');
        Route::put('/{gisMapLayer}', [GisMapLayerController::class, 'update'])->name('update');
        Route::patch('/{gisMapLayer}/toggle', [GisMapLayerController::class, 'toggle'])->name('toggle');
        Route::delete('/{gisMapLayer}', [GisMapLayerController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('gis-location-tags')->name('gis-location-tags.')->group(function () {
        Route::get('/', [GisLocationTagController::class, 'index'])->name('index');
        Route::post('/', [GisLocationTagController::class, 'store'])->name('store');
        Route::put('/{gisLocationTag}', [GisLocationTagController::class, 'update'])->name('update');
        Route::delete('/{gisLocationTag}', [GisLocationTagController::class, 'destroy'])->name('destroy');
    });

    Route::get('/projects', function () {
        return Inertia::render('Projects/Index');
    })->name('projects.index');

    Route::get('/documents', function () {
        return Inertia::render('Documents/Index');
    })->name('documents.index');

    Route::prefix('permit/register')->name('permit.')->group(function () {
        Route::get('/', [PermitClientController::class, 'index'])->name('register');
        Route::get('/create', [PermitClientController::class, 'create'])->name('register.create');
        Route::post('/', [PermitClientController::class, 'store'])->name('register.store');
        Route::get('/{permitClient}/edit', [PermitClientController::class, 'edit'])->name('register.edit');
        Route::put('/{permitClient}', [PermitClientController::class, 'update'])->name('register.update');
        Route::delete('/{permitClient}', [PermitClientController::class, 'destroy'])->name('register.destroy');
    });

    Route::prefix('permit/track')->name('permit.track.')->group(function () {
        Route::get('/', [PermitTrackController::class, 'index'])->name('index');
        Route::get('/{permitApplication}', [PermitTrackController::class, 'show'])->name('show');
        Route::put('/{permitApplication}', [PermitTrackController::class, 'update'])->name('update');
        Route::put('/{permitApplication}/details', [PermitTrackController::class, 'updateDetails'])->name('details.update');
        Route::put('/{permitApplication}/steps/{step}', [PermitTrackController::class, 'updateStep'])->name('steps.update');
        Route::put('/{permitApplication}/release', [PermitTrackController::class, 'release'])->name('release');
    });

    Route::prefix('permit/filing')->name('permit.filing.')->group(function () {
        Route::get('/', [FilingPermitController::class, 'index'])->name('index');
        Route::get('/apply/{permitClient}', [FilingPermitController::class, 'create'])->name('create');
        Route::post('/apply/{permitClient}', [FilingPermitController::class, 'store'])->name('store');
        Route::get('/applications/{permitApplication}', [FilingPermitController::class, 'show'])->name('show');
        Route::get('/applications/{permitApplication}/edit', [FilingPermitController::class, 'edit'])->name('edit');
        Route::put('/applications/{permitApplication}', [FilingPermitController::class, 'update'])->name('update');
        Route::put('/applications/{permitApplication}/details', [FilingPermitController::class, 'updateDetails'])->name('details.update');
        Route::put('/applications/{permitApplication}/steps/{step}', [FilingPermitController::class, 'updateStep'])->name('steps.update');
        Route::put('/applications/{permitApplication}/release', [FilingPermitController::class, 'release'])->name('release');
        Route::delete('/applications/{permitApplication}', [FilingPermitController::class, 'destroy'])->name('destroy');
    });

    Route::get('/profile', function (Request $request) {
        return Inertia::render('Profile/Edit', [
            'user' => $request->user(),
        ]);
    })->name('profile.edit');

    Route::put('/profile', function (Request $request) {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'position' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'office' => ['nullable', 'string', 'max:255'],
            'contact_number' => ['nullable', 'string', 'max:50'],
            'employee_id' => ['nullable', 'string', 'max:100'],
            'employment_type' => ['nullable', 'string', 'max:100'],
            'location' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email,'.$request->user()->id],
        ]);

        $user = $request->user();
        $user->name = $validated['name'];
        $user->position = $validated['position'] ?? null;
        $user->department = $validated['department'] ?? null;
        $user->office = $validated['office'] ?? null;
        $user->contact_number = $validated['contact_number'] ?? null;
        $user->employee_id = $validated['employee_id'] ?? null;
        $user->employment_type = $validated['employment_type'] ?? null;
        $user->location = $validated['location'] ?? null;
        $user->email = $validated['email'];

        $user->save();

        return back()->with('success', 'Profile updated successfully.');
    })->name('profile.update');

    Route::put('/profile/password', function (Request $request) {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('success', 'Password updated successfully.');
    })->name('profile.password');

    Route::prefix('libraries/permit-wizards')->name('libraries.permit-wizards.')->group(function () {
        Route::get('/', [PermitWizardController::class, 'index'])->name('index');
        Route::post('/{permitType}/steps', [PermitWizardController::class, 'storeStep'])->name('steps.store');
        Route::put('/steps/{step}', [PermitWizardController::class, 'updateStep'])->name('steps.update');
        Route::delete('/steps/{step}', [PermitWizardController::class, 'destroyStep'])->name('steps.destroy');
        Route::post('/steps/{step}/fields', [PermitWizardController::class, 'storeField'])->name('fields.store');
        Route::put('/fields/{field}', [PermitWizardController::class, 'updateField'])->name('fields.update');
        Route::delete('/fields/{field}', [PermitWizardController::class, 'destroyField'])->name('fields.destroy');
    });

    Route::redirect('/libraries', '/libraries/permit-types')->name('libraries.redirect');
    Route::redirect('/libraries/scope-of-works', '/libraries/scope-of-work');
    Route::redirect('/libraries/occupancy-types', '/libraries/occupancy-type');

    Route::prefix('libraries/{library}')
        ->whereIn('library', ['permit-types', 'scope-of-work', 'occupancy-type', 'permit-statuses', 'user-levels'])
        ->name('libraries.')
        ->group(function () {
            Route::get('/', [PermitLibraryController::class, 'index'])->name('index');
            Route::post('/', [PermitLibraryController::class, 'store'])->name('store');
            Route::put('/{id}', [PermitLibraryController::class, 'update'])->name('update');
            Route::delete('/{id}', [PermitLibraryController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('settings')->name('settings.')->group(function () {
        Route::get('/sidebar-menu', function (Request $request) {
            return Inertia::render('Settings/SidebarMenu/Index', [
                'items' => SidebarMenuItem::query()
                    ->with(['children' => function ($query) {
                        $query->orderBy('sort_order');
                    }, 'children.children' => function ($query) {
                        $query->orderBy('sort_order');
                    }])
                    ->whereNull('parent_id')
                    ->orderBy('sort_order')
                    ->get(),
                'editingItem' => $request->query('edit')
                    ? SidebarMenuItem::query()
                        ->with('children')
                        ->find(trim((string) $request->query('edit', '')))
                    : null,
                'parentOptions' => SidebarMenuItem::query()
                    ->orderBy('sort_order')
                    ->get(['id', 'label', 'parent_id']),
            ]);
        })->name('sidebar-menu.index');

        Route::post('/sidebar-menu', function (Request $request) {
            $validated = $request->validate([
                'parent_id' => ['nullable', 'uuid', 'exists:sidebar_menu_items,id'],
                'label' => ['required', 'string', 'max:255'],
                'key' => ['nullable', 'string', 'max:255', 'unique:sidebar_menu_items,key'],
                'href' => ['nullable', 'string', 'max:255', 'starts_with:/'],
                'icon' => ['nullable', 'string', 'max:255'],
                'badge_text' => ['nullable', 'string', 'max:255'],
                'badge_cls' => ['nullable', 'string', 'max:255'],
                'sort_order' => ['required', 'integer', 'min:0'],
                'is_active' => ['nullable', 'boolean'],
            ]);

            SidebarMenuItem::create([
                'parent_id' => $validated['parent_id'] ?? null,
                'label' => $validated['label'],
                'key' => $validated['key'] ?? null,
                'href' => $validated['href'] ?? null,
                'icon' => $validated['icon'] ?? null,
                'badge_text' => $validated['badge_text'] ?? null,
                'badge_cls' => $validated['badge_cls'] ?? null,
                'sort_order' => $validated['sort_order'],
                'is_active' => $request->boolean('is_active'),
            ]);

            return back()->with('success', 'Sidebar menu item created successfully.');
        })->name('sidebar-menu.store');

        Route::put('/sidebar-menu/{sidebarMenuItem}', function (Request $request, SidebarMenuItem $sidebarMenuItem) {
            $validated = $request->validate([
                'parent_id' => ['nullable', 'uuid', 'exists:sidebar_menu_items,id'],
                'label' => ['required', 'string', 'max:255'],
                'key' => ['nullable', 'string', 'max:255', Rule::unique('sidebar_menu_items', 'key')->ignore($sidebarMenuItem)],
                'href' => ['nullable', 'string', 'max:255', 'starts_with:/'],
                'icon' => ['nullable', 'string', 'max:255'],
                'badge_text' => ['nullable', 'string', 'max:255'],
                'badge_cls' => ['nullable', 'string', 'max:255'],
                'sort_order' => ['required', 'integer', 'min:0'],
                'is_active' => ['nullable', 'boolean'],
            ]);

            $sidebarMenuItem->update([
                'parent_id' => $validated['parent_id'] ?? null,
                'label' => $validated['label'],
                'key' => $validated['key'] ?? null,
                'href' => $validated['href'] ?? null,
                'icon' => $validated['icon'] ?? null,
                'badge_text' => $validated['badge_text'] ?? null,
                'badge_cls' => $validated['badge_cls'] ?? null,
                'sort_order' => $validated['sort_order'],
                'is_active' => $request->boolean('is_active'),
            ]);

            return back()->with('success', 'Sidebar menu item updated successfully.');
        })->name('sidebar-menu.update');

        Route::delete('/sidebar-menu/{sidebarMenuItem}', function (SidebarMenuItem $sidebarMenuItem) {
            $sidebarMenuItem->delete();

            return back()->with('success', 'Sidebar menu item deleted successfully.');
        })->name('sidebar-menu.destroy');

        Route::get('/access-level', [AccessLevelController::class, 'index'])
            ->name('access-level.index');
        Route::put('/access-level/{userLevel}', [AccessLevelController::class, 'update'])
            ->name('access-level.update');

        Route::get('/users', [UserApprovalController::class, 'index'])
            ->name('users.index');
        Route::put('/users/{user}/approve', [UserApprovalController::class, 'approve'])
            ->name('users.approve');
        Route::put('/users/{user}/revoke', [UserApprovalController::class, 'revoke'])
            ->name('users.revoke');
        Route::delete('/users/{user}', [UserApprovalController::class, 'destroy'])
            ->name('users.destroy');
    });

    Route::prefix('forms')->name('forms.')->group(function () {
        Route::get('/', [PermitFormController::class, 'index'])->name('index');
        Route::post('/', [PermitFormController::class, 'store'])->name('store');
        Route::get('/{permitForm}/download', [PermitFormController::class, 'download'])->name('download');
        Route::delete('/{permitForm}', [PermitFormController::class, 'destroy'])->name('destroy');
    });
});
