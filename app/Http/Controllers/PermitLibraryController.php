<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePermitLibraryRequest;
use App\Models\AbstractPermitLibrary;
use App\Models\LibOccupancyType;
use App\Models\LibPermitStatus;
use App\Models\LibPermitType;
use App\Models\LibScopeOfWork;
use App\Models\LibUserLevel;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PermitLibraryController extends Controller
{
    /**
     * @var array<string, array{model: class-string<AbstractPermitLibrary>, table: string, title: string, plural: string, singular: string, description: string, has_code: bool, has_color: bool}>
     */
    private const LIBRARIES = [
        'permit-types' => [
            'model' => LibPermitType::class,
            'table' => 'lib_permit_types',
            'title' => 'Permit Type',
            'plural' => 'Permit Types',
            'singular' => 'Permit Type',
            'description' => 'Manage building and ancillary permit types used in permit applications.',
            'has_code' => true,
            'has_color' => false,
        ],
        'scope-of-work' => [
            'model' => LibScopeOfWork::class,
            'table' => 'lib_scope_of_works',
            'title' => 'Scope of Work',
            'plural' => 'Scope of Works',
            'singular' => 'Scope of Work',
            'description' => 'Manage construction scopes of work available for permit filing.',
            'has_code' => false,
            'has_color' => false,
        ],
        'occupancy-type' => [
            'model' => LibOccupancyType::class,
            'table' => 'lib_occupancy_types',
            'title' => 'Occupancy Type',
            'plural' => 'Occupancy Types',
            'singular' => 'Occupancy Type',
            'description' => 'Manage building occupancy classifications for permit applications.',
            'has_code' => false,
            'has_color' => false,
        ],
        'permit-statuses' => [
            'model' => LibPermitStatus::class,
            'table' => 'lib_permit_statuses',
            'title' => 'Permit Status',
            'plural' => 'Permit Statuses',
            'singular' => 'Permit Status',
            'description' => 'Manage workflow statuses available when filing or updating permit applications.',
            'has_code' => false,
            'has_color' => true,
        ],
        'user-levels' => [
            'model' => LibUserLevel::class,
            'table' => 'lib_user_levels',
            'title' => 'User Level',
            'plural' => 'User Levels',
            'singular' => 'User Level',
            'description' => 'Manage user access levels such as Admin and Staff.',
            'has_code' => true,
            'has_color' => false,
        ],
    ];

    /**
     * Resolve the database table name for a given library slug.
     */
    public static function tableFor(string $library): string
    {
        return self::resolveConfig($library)['table'];
    }

    /**
     * Determine whether the given library supports a code column.
     */
    public static function hasCodeFor(string $library): bool
    {
        return self::resolveConfig($library)['has_code'];
    }

    /**
     * Determine whether the given library supports a color column.
     */
    public static function hasColorFor(string $library): bool
    {
        return self::resolveConfig($library)['has_color'];
    }

    /**
     * Display the paginated CRUD listing for a permit library.
     */
    public function index(Request $request, string $library): Response
    {
        $config = self::resolveConfig($library);
        $modelClass = $config['model'];

        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $perPage = in_array($request->integer('per_page'), [10, 15, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $allowedSorts = ['name', 'description', 'sort_order', 'is_active'];
        if ($config['has_code']) {
            $allowedSorts[] = 'code';
        }

        $requestedSort = (string) $request->query('sort', 'sort_order');
        $sort = in_array($requestedSort, $allowedSorts, true) ? $requestedSort : 'sort_order';
        $direction = strtolower((string) $request->query('direction', 'asc')) === 'desc' ? 'desc' : 'asc';

        $items = $modelClass::query()
            ->when($search !== '', function (Builder $query) use ($search, $config): void {
                $like = "%{$search}%";
                $query->where(function (Builder $subQuery) use ($like, $config): void {
                    $subQuery
                        ->where('name', 'like', $like)
                        ->orWhere('description', 'like', $like);

                    if ($config['has_code']) {
                        $subQuery->orWhere('code', 'like', $like);
                    }
                });
            })
            ->when($status === 'active', fn (Builder $query): Builder => $query->where('is_active', true))
            ->when($status === 'inactive', fn (Builder $query): Builder => $query->where('is_active', false))
            ->orderBy($sort, $direction)
            ->when($sort !== 'name', fn (Builder $query): Builder => $query->orderBy('name'))
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Libraries/Index', [
            'library' => [
                'slug' => $library,
                'title' => $config['title'],
                'plural' => $config['plural'],
                'singular' => $config['singular'],
                'description' => $config['description'],
                'has_code' => $config['has_code'],
                'has_color' => $config['has_color'],
            ],
            'items' => $items,
            'filters' => [
                'search' => $search,
                'status' => in_array($status, ['all', 'active', 'inactive'], true) ? $status : 'all',
                'per_page' => $perPage,
                'sort' => $sort,
                'direction' => $direction,
            ],
        ]);
    }

    /**
     * Store a new library item.
     */
    public function store(StorePermitLibraryRequest $request, string $library): RedirectResponse
    {
        $config = self::resolveConfig($library);
        $modelClass = $config['model'];
        $validated = $request->validated();

        $attributes = [
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'is_active' => $request->boolean('is_active', true),
        ];

        if ($config['has_code']) {
            $attributes['code'] = $validated['code'] ?? null;
        }

        if ($config['has_color']) {
            $attributes['color'] = $validated['color'] ?? null;
        }

        $modelClass::query()->create($attributes);

        return redirect()
            ->route('libraries.index', ['library' => $library])
            ->with('success', "{$config['singular']} created successfully.");
    }

    /**
     * Update an existing library item.
     */
    public function update(StorePermitLibraryRequest $request, string $library, string $id): RedirectResponse
    {
        $config = self::resolveConfig($library);
        $modelClass = $config['model'];
        $item = $modelClass::query()->findOrFail($id);
        $validated = $request->validated();

        $attributes = [
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'is_active' => $request->boolean('is_active', true),
        ];

        if ($config['has_code']) {
            $attributes['code'] = $validated['code'] ?? null;
        }

        if ($config['has_color']) {
            $attributes['color'] = $validated['color'] ?? null;
        }

        $item->update($attributes);

        return redirect()
            ->route('libraries.index', ['library' => $library])
            ->with('success', "{$config['singular']} updated successfully.");
    }

    /**
     * Delete a library item.
     */
    public function destroy(string $library, string $id): RedirectResponse
    {
        $config = self::resolveConfig($library);
        $modelClass = $config['model'];
        $item = $modelClass::query()->findOrFail($id);
        $item->delete();

        return redirect()
            ->route('libraries.index', ['library' => $library])
            ->with('success', "{$config['singular']} deleted successfully.");
    }

    /**
     * @return array{model: class-string<AbstractPermitLibrary>, table: string, title: string, plural: string, singular: string, description: string, has_code: bool, has_color: bool}
     */
    private static function resolveConfig(string $library): array
    {
        abort_unless(array_key_exists($library, self::LIBRARIES), 404);

        return self::LIBRARIES[$library];
    }
}
