<?php

namespace App\Http\Controllers;

use App\Models\PermitForm;
use App\Rules\AllowedUploadFile;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PermitFormController extends Controller
{
    /**
     * Display the paginated Permit Forms tile grid with search and filename/number sorting.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $sortBy = strtolower((string) $request->query('sort_by', 'name')) === 'number' ? 'number' : 'name';
        $sort = strtolower((string) $request->query('sort', 'asc')) === 'desc' ? 'desc' : 'asc';
        $perPage = in_array($request->integer('per_page'), [8, 10, 12, 16, 24, 25, 48, 50, 100], true)
            ? $request->integer('per_page')
            : 16;

        $baseQuery = PermitForm::query()
            ->with('uploader:id,name')
            ->when($search !== '', function (Builder $query) use ($search): void {
                $like = "%{$search}%";
                $query->where('original_name', 'like', $like);
            });

        if ($sortBy === 'number') {
            $allItems = $baseQuery->get()->sort(function (PermitForm $first, PermitForm $second) use ($sort): int {
                $comparison = strnatcasecmp($first->original_name, $second->original_name);

                if ($comparison === 0) {
                    $comparison = $second->id <=> $first->id;
                }

                return $sort === 'desc' ? -$comparison : $comparison;
            })->values();

            $currentPage = LengthAwarePaginator::resolveCurrentPage();
            $slice = $allItems->slice(($currentPage - 1) * $perPage, $perPage)->values();

            $forms = (new LengthAwarePaginator(
                $slice->map(fn (PermitForm $form): array => $form->toTilePayload()),
                $allItems->count(),
                $perPage,
                $currentPage,
                ['path' => $request->url()],
            ))->withQueryString();
        } else {
            $forms = $baseQuery
                ->orderBy('original_name', $sort)
                ->orderBy('id', 'desc')
                ->paginate($perPage)
                ->through(fn (PermitForm $form): array => $form->toTilePayload())
                ->withQueryString();
        }

        return Inertia::render('PermitForms/Index', [
            'forms' => $forms,
            'canManage' => $request->user()?->isAdmin() ?? false,
            'filters' => [
                'search' => $search,
                'sort_by' => $sortBy,
                'sort' => $sort,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Store one or more newly uploaded PDF permit forms (Admin only, no app-level file size limit).
     */
    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only administrators can upload permit forms.');

        $pdfRule = new AllowedUploadFile(allowPdf: true, pdfOnly: true);

        if ($request->hasFile('file') && ! $request->hasFile('files')) {
            $request->validate([
                'file' => ['required', 'file', $pdfRule],
            ]);
            $uploadedFiles = [$request->file('file')];
        } else {
            $request->validate([
                'files' => ['required', 'array', 'min:1'],
                'files.*' => ['required', 'file', $pdfRule],
            ], [
                'files.required' => 'Please select at least one PDF file to upload.',
                'files.*.uploaded' => 'One of the PDF files failed to upload due to PHP server limits (upload_max_filesize / post_max_size).',
            ]);
            $uploadedFiles = $request->file('files', []);
        }

        $folder = 'permit-forms/'.now()->format('Y/m');
        $count = 0;
        $lastName = '';

        foreach ($uploadedFiles as $uploadedFile) {
            if (! $uploadedFile) {
                continue;
            }

            $storedPath = $uploadedFile->store($folder, 'public');

            PermitForm::query()->create([
                'original_name' => $uploadedFile->getClientOriginalName(),
                'disk' => 'public',
                'path' => $storedPath,
                'mime_type' => $uploadedFile->getClientMimeType() ?: $uploadedFile->getMimeType(),
                'size' => $uploadedFile->getSize(),
                'uploaded_by' => $request->user()?->id,
            ]);

            $lastName = $uploadedFile->getClientOriginalName();
            $count++;
        }

        $message = $count === 1
            ? "Permit form \"{$lastName}\" uploaded successfully."
            : "{$count} permit forms uploaded successfully.";

        return redirect()
            ->route('forms.index')
            ->with('success', $message);
    }

    /**
     * Download an uploaded PDF permit form with its original filename.
     */
    public function download(PermitForm $permitForm): StreamedResponse
    {
        $disk = $permitForm->disk ?: 'public';

        abort_unless($permitForm->path !== '' && Storage::disk($disk)->exists($permitForm->path), 404);

        return Storage::disk($disk)->download($permitForm->path, $permitForm->original_name);
    }

    /**
     * Delete an uploaded permit form and its stored PDF file (Admin only).
     */
    public function destroy(Request $request, PermitForm $permitForm): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only administrators can delete permit forms.');

        $disk = $permitForm->disk ?: 'public';
        if ($permitForm->path !== '' && Storage::disk($disk)->exists($permitForm->path)) {
            Storage::disk($disk)->delete($permitForm->path);
        }

        $name = $permitForm->original_name;
        $permitForm->delete();

        return redirect()
            ->route('forms.index')
            ->with('success', "Permit form \"{$name}\" deleted successfully.");
    }
}
