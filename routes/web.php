<?php

use App\Http\Controllers\GisLocationTagController;
use App\Http\Controllers\GisMapLayerController;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\GisLocationTag;
use App\Models\GisMapLayer;
use App\Models\LibBarangay;
use App\Models\LibCategory;
use App\Models\LibStatus;
use App\Models\SidebarMenuItem;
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

Route::post('/logout', function (Request $request) {
    Auth::guard('web')->logout();

    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return redirect()->route('login');
})->middleware('auth')->name('logout');

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard', [
        'initialLayers' => GisMapLayer::orderBy('id', 'asc')->get(),
        'initialLocationTags' => GisLocationTag::with('barangay')->orderBy('id', 'asc')->get(),
        'categories' => LibCategory::orderBy('name', 'asc')->get(),
        'statuses' => LibStatus::orderBy('name', 'asc')->get(),
        'barangays' => LibBarangay::orderBy('name', 'asc')->get(),
    ]);
})->middleware('auth')->name('dashboard');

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
                        ->find($request->integer('edit'))
                    : null,
                'parentOptions' => SidebarMenuItem::query()
                    ->orderBy('sort_order')
                    ->get(['id', 'label', 'parent_id']),
            ]);
        })->name('sidebar-menu.index');

        Route::post('/sidebar-menu', function (Request $request) {
            $validated = $request->validate([
                'parent_id' => ['nullable', 'integer', 'exists:sidebar_menu_items,id'],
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
                'parent_id' => ['nullable', 'integer', 'exists:sidebar_menu_items,id'],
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
    });
});
