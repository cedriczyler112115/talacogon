<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'position', 'department', 'office', 'contact_number', 'employee_id', 'employment_type', 'location', 'email', 'lib_user_level_id', 'is_approved', 'approved_at', 'approved_by', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuids, Notifiable;

    /**
     * Administrator who approved this user account.
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(self::class, 'approved_by');
    }

    /**
     * User access level assigned to this user.
     */
    public function userLevel(): BelongsTo
    {
        return $this->belongsTo(LibUserLevel::class, 'lib_user_level_id');
    }

    /**
     * Resolve the active user level for this account, defaulting to Staff.
     */
    public function resolveUserLevel(): ?LibUserLevel
    {
        if ($this->lib_user_level_id !== null) {
            $assigned = $this->relationLoaded('userLevel')
                ? $this->userLevel
                : $this->userLevel()->first();

            if ($assigned !== null && $assigned->is_active) {
                return $assigned;
            }
        }

        return LibUserLevel::query()
            ->where('is_active', true)
            ->whereRaw('LOWER(name) = ?', ['staff'])
            ->first();
    }

    /**
     * Determine whether the user holds administrator privileges (Admin or code 1).
     */
    public function isAdmin(): bool
    {
        $level = $this->resolveUserLevel();

        if ($level === null) {
            return false;
        }

        return (string) $level->code === '1' || strtolower($level->name) === 'admin';
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'is_approved' => 'boolean',
            'approved_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
