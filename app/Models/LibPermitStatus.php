<?php

namespace App\Models;

class LibPermitStatus extends AbstractPermitLibrary
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'color',
        'description',
        'sort_order',
        'is_active',
    ];

    /**
     * Resolve the default permit application status name.
     */
    public static function defaultStatusName(): string
    {
        $onProcess = self::query()
            ->where('is_active', true)
            ->where('name', 'On-Process')
            ->value('name');

        if (is_string($onProcess) && $onProcess !== '') {
            return $onProcess;
        }

        $firstActive = self::query()
            ->activeOrdered()
            ->value('name');

        return is_string($firstActive) && $firstActive !== '' ? $firstActive : 'On-Process';
    }
}
