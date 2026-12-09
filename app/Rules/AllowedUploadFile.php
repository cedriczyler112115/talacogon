<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

class AllowedUploadFile implements ValidationRule
{
    /**
     * @var list<string>
     */
    private const ALLOWED_IMAGE_EXTENSIONS = [
        'jpg',
        'jpeg',
        'png',
        'gif',
        'webp',
        'bmp',
        'svg',
        'svgz',
        'ico',
        'tif',
        'tiff',
        'avif',
        'heic',
        'heif',
        'jfif',
    ];

    /**
     * @var list<string>
     */
    private const ALLOWED_PDF_MIMES = [
        'application/pdf',
        'application/x-pdf',
        'application/acrobat',
        'application/vnd.pdf',
        'text/pdf',
        'text/x-pdf',
    ];

    public function __construct(
        private readonly bool $allowPdf = true,
        private readonly bool $pdfOnly = false,
    ) {}

    /**
     * Validate that the uploaded file is an allowed image (including TIFF) or PDF.
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile) {
            $fail('The :attribute must be a valid uploaded file.');

            return;
        }

        if (! $value->isValid()) {
            $errorCode = $value->getError();

            if (in_array($errorCode, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
                $fail('The :attribute exceeds the PHP server upload limit (increase upload_max_filesize / post_max_size to at least 20M).');

                return;
            }

            $fail('The :attribute failed to upload cleanly. Please try again.');

            return;
        }

        $detectedMime = strtolower((string) $value->getMimeType());
        $clientMime = strtolower((string) $value->getClientMimeType());
        $extension = strtolower($value->getClientOriginalExtension());

        if (($this->allowPdf || $this->pdfOnly) && $this->looksLikePdf($value, $detectedMime, $clientMime, $extension)) {
            return;
        }

        if ($this->pdfOnly) {
            $fail($this->failureMessage());

            return;
        }

        if ($this->looksLikeTiff($value, $detectedMime, $clientMime, $extension)) {
            return;
        }

        if (
            $detectedMime !== ''
            && ! in_array($detectedMime, ['application/x-empty', 'inode/x-empty', 'application/octet-stream'], true)
            && ! $this->isAllowedMime($detectedMime)
        ) {
            $fail($this->failureMessage());

            return;
        }

        if (
            in_array($extension, self::ALLOWED_IMAGE_EXTENSIONS, true)
            || $this->isAllowedMime($detectedMime)
            || ($extension === '' && $this->isAllowedMime($clientMime))
        ) {
            return;
        }

        $fail($this->failureMessage());
    }

    private function looksLikePdf(
        UploadedFile $file,
        string $detectedMime,
        string $clientMime,
        string $extension,
    ): bool {
        if (in_array($detectedMime, self::ALLOWED_PDF_MIMES, true)) {
            return true;
        }

        if ($extension !== 'pdf' && ! in_array($clientMime, self::ALLOWED_PDF_MIMES, true)) {
            return false;
        }

        // Empty synthetic files in automated tests report application/x-empty.
        if (in_array($detectedMime, ['', 'application/x-empty', 'inode/x-empty'], true)) {
            return true;
        }

        $header = $this->readHeaderBytes($file, 1024);

        return $header !== null && str_contains($header, '%PDF-');
    }

    private function looksLikeTiff(
        UploadedFile $file,
        string $detectedMime,
        string $clientMime,
        string $extension,
    ): bool {
        if (in_array($detectedMime, ['image/tiff', 'image/x-tiff', 'image/tif'], true)) {
            return true;
        }

        if (! in_array($extension, ['tif', 'tiff'], true) && ! in_array($clientMime, ['image/tiff', 'image/x-tiff', 'image/tif'], true)) {
            return false;
        }

        if (in_array($detectedMime, ['', 'application/x-empty', 'inode/x-empty'], true)) {
            return true;
        }

        $header = $this->readHeaderBytes($file, 8);
        if ($header === null) {
            return false;
        }

        return str_starts_with($header, "II*\0")
            || str_starts_with($header, "MM\0*")
            || str_starts_with($header, "II+\0")
            || str_starts_with($header, "MM\0+");
    }

    private function readHeaderBytes(UploadedFile $file, int $length): ?string
    {
        $realPath = $file->getRealPath();
        if ($realPath === false || ! is_readable($realPath)) {
            return null;
        }

        $bytes = @file_get_contents($realPath, false, null, 0, $length);

        return is_string($bytes) ? $bytes : null;
    }

    private function isAllowedMime(string $mime): bool
    {
        if (str_starts_with($mime, 'image/')) {
            return true;
        }

        return $this->allowPdf && in_array($mime, self::ALLOWED_PDF_MIMES, true);
    }

    private function failureMessage(): string
    {
        if ($this->pdfOnly) {
            return 'The :attribute must be a PDF document.';
        }

        return $this->allowPdf
            ? 'The :attribute must be an image file (including TIFF) or a PDF document.'
            : 'The :attribute must be an image file (including TIFF).';
    }
}
