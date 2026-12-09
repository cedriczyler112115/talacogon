<?php

namespace App\Http\Controllers;

use App\Models\LibUserLevel;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class UserApprovalController extends Controller
{
    /**
     * Display registered user accounts for administrator approval and user level assignment.
     */
    public function index(Request $request): Response
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only administrators can manage user approvals.');

        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $perPage = in_array($request->integer('per_page'), [10, 15, 25, 50], true)
            ? $request->integer('per_page')
            : 15;

        $users = User::query()
            ->with(['userLevel:id,code,name', 'approver:id,name'])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where(function (Builder $subQuery) use ($like): void {
                    $subQuery
                        ->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('position', 'like', $like)
                        ->orWhere('department', 'like', $like)
                        ->orWhere('employee_id', 'like', $like);
                });
            })
            ->when($status === 'pending', fn (Builder $query): Builder => $query->where('is_approved', false))
            ->when($status === 'approved', fn (Builder $query): Builder => $query->where('is_approved', true))
            ->orderBy('is_approved')
            ->latest('created_at')
            ->paginate($perPage)
            ->through(fn (User $account): array => [
                'id' => $account->id,
                'name' => $account->name,
                'email' => $account->email,
                'position' => $account->position,
                'department' => $account->department,
                'office' => $account->office,
                'contact_number' => $account->contact_number,
                'employee_id' => $account->employee_id,
                'employment_type' => $account->employment_type,
                'location' => $account->location,
                'lib_user_level_id' => $account->lib_user_level_id,
                'user_level_name' => $account->userLevel?->name,
                'is_approved' => (bool) $account->is_approved,
                'approved_at' => $account->approved_at?->toDateTimeString(),
                'approved_by_name' => $account->approver?->name,
                'created_at' => $account->created_at?->toDateTimeString(),
            ])
            ->withQueryString();

        $userLevels = LibUserLevel::query()
            ->activeOrdered()
            ->get(['id', 'code', 'name']);

        return Inertia::render('Settings/Users/Index', [
            'users' => $users,
            'userLevels' => $userLevels,
            'pendingCount' => User::query()->where('is_approved', false)->count(),
            'filters' => [
                'search' => $search,
                'status' => in_array($status, ['all', 'pending', 'approved'], true) ? $status : 'all',
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Approve a user account and assign their user level.
     */
    public function approve(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only administrators can approve users.');

        $validated = $request->validate([
            'lib_user_level_id' => ['nullable', 'uuid', 'exists:lib_user_levels,id'],
        ]);

        $userLevelId = $validated['lib_user_level_id']
            ?? $user->lib_user_level_id
            ?? LibUserLevel::query()->where('is_active', true)->whereRaw('LOWER(name) = ?', ['staff'])->value('id');

        $user->update([
            'lib_user_level_id' => $userLevelId,
            'is_approved' => true,
            'approved_at' => now(),
            'approved_by' => $request->user()->id,
        ]);

        return back()->with('success', "User \"{$user->name}\" has been approved.");
    }

    /**
     * Revoke an approved user's access to the system without deleting their account.
     */
    public function revoke(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only administrators can remove user access.');

        if ($user->id === $request->user()->id) {
            return back()->with('error', 'You cannot remove access from your own active account.');
        }

        $user->update([
            'is_approved' => false,
            'approved_at' => null,
            'approved_by' => null,
        ]);

        if (
            config('session.driver') === 'database'
            && Schema::hasTable((string) config('session.table', 'sessions'))
        ) {
            DB::table((string) config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->delete();
        }

        return back()->with('success', "System access for \"{$user->name}\" has been removed.");
    }

    /**
     * Reject or delete a pending/unwanted user account.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only administrators can remove users.');

        if ($user->id === $request->user()->id) {
            return back()->with('error', 'You cannot delete your own active account.');
        }

        $name = $user->name;
        $user->delete();

        return back()->with('success', "User \"{$name}\" removed successfully.");
    }
}
