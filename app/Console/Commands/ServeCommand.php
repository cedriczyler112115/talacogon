<?php

namespace App\Console\Commands;

use Illuminate\Foundation\Console\ServeCommand as FoundationServeCommand;

class ServeCommand extends FoundationServeCommand
{
    /**
     * Get the full server command with PHP upload limits sufficient for 20 MB files.
     *
     * @return array<int, string>
     */
    protected function serverCommand(): array
    {
        $command = parent::serverCommand();
        $binary = array_shift($command);

        return [
            (string) $binary,
            '-d',
            'upload_max_filesize=25M',
            '-d',
            'post_max_size=50M',
            '-d',
            'max_file_uploads=20',
            '-d',
            'memory_limit=256M',
            ...$command,
        ];
    }
}
