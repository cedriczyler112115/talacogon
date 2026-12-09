<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Tables whose auto-incrementing integer `id` primary keys should be converted to UUIDs.
     *
     * @var list<string>
     */
    private const UUID_PK_TABLES = [
        'lib_user_levels',
        'users',
        'sidebar_menu_items',
        'lib_user_level_sidebar_menu_item',
        'gis_map_layers',
        'lib_barangays',
        'lib_categories',
        'lib_statuses',
        'gis_location_tags',
        'permit_clients',
        'lib_permit_types',
        'lib_scope_of_works',
        'lib_occupancy_types',
        'lib_permit_statuses',
        'permit_applications',
        'permit_application_files',
        'permit_application_audits',
        'permit_wizard_steps',
        'permit_wizard_fields',
        'permit_forms',
    ];

    /**
     * Foreign key / reference columns that point to converted UUID primary keys.
     *
     * @var list<array{table: string, column: string, references_table: string, nullable: bool, on_delete: ?string, foreign_key: bool}>
     */
    private const FK_COLUMNS = [
        ['table' => 'users', 'column' => 'lib_user_level_id', 'references_table' => 'lib_user_levels', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
        ['table' => 'sessions', 'column' => 'user_id', 'references_table' => 'users', 'nullable' => true, 'on_delete' => null, 'foreign_key' => false],
        ['table' => 'sidebar_menu_items', 'column' => 'parent_id', 'references_table' => 'sidebar_menu_items', 'nullable' => true, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'lib_user_level_sidebar_menu_item', 'column' => 'lib_user_level_id', 'references_table' => 'lib_user_levels', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'lib_user_level_sidebar_menu_item', 'column' => 'sidebar_menu_item_id', 'references_table' => 'sidebar_menu_items', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'gis_location_tags', 'column' => 'barangay_id', 'references_table' => 'lib_barangays', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
        ['table' => 'permit_clients', 'column' => 'created_by', 'references_table' => 'users', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
        ['table' => 'permit_applications', 'column' => 'permit_client_id', 'references_table' => 'permit_clients', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'permit_applications', 'column' => 'created_by', 'references_table' => 'users', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
        ['table' => 'permit_application_files', 'column' => 'permit_application_id', 'references_table' => 'permit_applications', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'permit_application_files', 'column' => 'uploaded_by', 'references_table' => 'users', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
        ['table' => 'permit_application_audits', 'column' => 'permit_application_id', 'references_table' => 'permit_applications', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'permit_application_audits', 'column' => 'user_id', 'references_table' => 'users', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
        ['table' => 'permit_application_audits', 'column' => 'step_id', 'references_table' => 'permit_wizard_steps', 'nullable' => true, 'on_delete' => null, 'foreign_key' => false],
        ['table' => 'permit_wizard_steps', 'column' => 'lib_permit_type_id', 'references_table' => 'lib_permit_types', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'permit_wizard_fields', 'column' => 'permit_wizard_step_id', 'references_table' => 'permit_wizard_steps', 'nullable' => false, 'on_delete' => 'cascade', 'foreign_key' => true],
        ['table' => 'permit_forms', 'column' => 'uploaded_by', 'references_table' => 'users', 'nullable' => true, 'on_delete' => 'set null', 'foreign_key' => true],
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'sqlite') {
            $this->convertSqlite();

            return;
        }

        $this->convertMysql();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // UUID primary key conversion is one-way to preserve generated UUID identifiers.
    }

    private function convertMysql(): void
    {
        $idMap = $this->buildIdMap();
        $databaseName = DB::getDatabaseName();
        $tablesToTouch = array_values(array_unique([
            ...self::UUID_PK_TABLES,
            'sessions',
        ]));

        DB::statement('SET FOREIGN_KEY_CHECKS = 0');

        try {
            // Drop all existing foreign key constraints on affected tables.
            $placeholders = implode(',', array_fill(0, count($tablesToTouch), '?'));
            $constraints = DB::select(
                "SELECT TABLE_NAME, CONSTRAINT_NAME
                 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
                 WHERE CONSTRAINT_SCHEMA = ?
                   AND CONSTRAINT_TYPE = 'FOREIGN KEY'
                   AND TABLE_NAME IN ({$placeholders})",
                [$databaseName, ...$tablesToTouch],
            );

            foreach ($constraints as $constraint) {
                DB::statement("ALTER TABLE `{$constraint->TABLE_NAME}` DROP FOREIGN KEY `{$constraint->CONSTRAINT_NAME}`");
            }

            // Convert primary keys to CHAR(36) UUIDs.
            foreach (self::UUID_PK_TABLES as $table) {
                if (! Schema::hasTable($table)) {
                    continue;
                }

                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `id` VARCHAR(36) NOT NULL");

                foreach ($idMap[$table] ?? [] as $oldId => $newUuid) {
                    DB::table($table)->where('id', (string) $oldId)->update(['id' => $newUuid]);
                }

                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `id` CHAR(36) NOT NULL");
            }

            // Convert foreign key columns to CHAR(36) and remap old integer values to UUIDs.
            foreach (self::FK_COLUMNS as $fk) {
                $table = $fk['table'];
                $column = $fk['column'];
                $refTable = $fk['references_table'];

                if (! Schema::hasTable($table) || ! Schema::hasColumn($table, $column)) {
                    continue;
                }

                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `{$column}` VARCHAR(36) NULL");

                foreach ($idMap[$refTable] ?? [] as $oldId => $newUuid) {
                    DB::table($table)->where($column, (string) $oldId)->update([$column => $newUuid]);
                }

                $nullSql = $fk['nullable'] ? 'NULL' : 'NOT NULL';
                DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `{$column}` CHAR(36) {$nullSql}");
            }

            // Re-add foreign key constraints.
            foreach (self::FK_COLUMNS as $fk) {
                if (! $fk['foreign_key']) {
                    continue;
                }

                $table = $fk['table'];
                $column = $fk['column'];
                $refTable = $fk['references_table'];

                if (! Schema::hasTable($table) || ! Schema::hasColumn($table, $column) || ! Schema::hasTable($refTable)) {
                    continue;
                }

                Schema::table($table, function (Blueprint $blueprint) use ($column, $refTable, $fk): void {
                    $foreign = $blueprint->foreign($column)->references('id')->on($refTable);

                    if ($fk['on_delete'] === 'cascade') {
                        $foreign->cascadeOnDelete();
                    } elseif ($fk['on_delete'] === 'set null') {
                        $foreign->nullOnDelete();
                    }
                });
            }
        } finally {
            DB::statement('SET FOREIGN_KEY_CHECKS = 1');
        }
    }

    private function convertSqlite(): void
    {
        $idMap = $this->buildIdMap();
        $fkColumnsByTable = [];

        foreach (self::FK_COLUMNS as $fk) {
            $fkColumnsByTable[$fk['table']][$fk['column']] = $fk['references_table'];
        }

        $tablesToRebuild = array_values(array_unique([
            ...self::UUID_PK_TABLES,
            'sessions',
        ]));

        DB::statement('PRAGMA foreign_keys = OFF');
        DB::statement('PRAGMA legacy_alter_table = ON');

        try {
            foreach ($tablesToRebuild as $table) {
                if (! Schema::hasTable($table)) {
                    continue;
                }

                $tableDef = DB::selectOne(
                    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
                    [$table],
                );

                if (! $tableDef || ! is_string($tableDef->sql)) {
                    continue;
                }

                $indexes = DB::select(
                    "SELECT sql FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL",
                    [$table],
                );

                $existingRows = DB::table($table)->get()->map(fn ($row): array => (array) $row)->all();
                $createSql = $tableDef->sql;

                if (in_array($table, self::UUID_PK_TABLES, true)) {
                    $createSql = preg_replace(
                        '/"id"\s+integer\s+primary\s+key\s+autoincrement\s+not\s+null/i',
                        '"id" varchar(36) primary key not null',
                        $createSql,
                    ) ?? $createSql;
                }

                foreach ($fkColumnsByTable[$table] ?? [] as $fkCol => $refTable) {
                    $quotedCol = preg_quote($fkCol, '/');
                    $createSql = preg_replace(
                        '/"'.$quotedCol.'"\s+integer\b/i',
                        '"'.$fkCol.'" varchar(36)',
                        $createSql,
                    ) ?? $createSql;
                }

                $backupTable = $table.'_uuid_bak';
                DB::statement("DROP TABLE IF EXISTS \"{$backupTable}\"");
                DB::statement("ALTER TABLE \"{$table}\" RENAME TO \"{$backupTable}\"");
                DB::statement($createSql);

                foreach ($existingRows as $row) {
                    if (in_array($table, self::UUID_PK_TABLES, true) && isset($row['id'])) {
                        $oldId = (string) $row['id'];
                        $row['id'] = $idMap[$table][$oldId] ?? (string) Str::uuid();
                    }

                    foreach ($fkColumnsByTable[$table] ?? [] as $fkCol => $refTable) {
                        if (isset($row[$fkCol]) && $row[$fkCol] !== null) {
                            $oldFk = (string) $row[$fkCol];
                            $row[$fkCol] = $idMap[$refTable][$oldFk] ?? $row[$fkCol];
                        }
                    }

                    DB::table($table)->insert($row);
                }

                DB::statement("DROP TABLE \"{$backupTable}\"");

                foreach ($indexes as $index) {
                    if (is_string($index->sql) && $index->sql !== '') {
                        DB::statement($index->sql);
                    }
                }
            }
        } finally {
            DB::statement('PRAGMA legacy_alter_table = OFF');
            DB::statement('PRAGMA foreign_keys = ON');
        }
    }

    /**
     * Build a table => [oldId => newUuid] mapping for all existing rows.
     *
     * @return array<string, array<string, string>>
     */
    private function buildIdMap(): array
    {
        $map = [];

        foreach (self::UUID_PK_TABLES as $table) {
            $map[$table] = [];

            if (! Schema::hasTable($table)) {
                continue;
            }

            $ids = DB::table($table)->pluck('id');
            foreach ($ids as $oldId) {
                $oldKey = (string) $oldId;
                $map[$table][$oldKey] = Str::isUuid($oldKey) ? $oldKey : (string) Str::uuid();
            }
        }

        return $map;
    }
};
