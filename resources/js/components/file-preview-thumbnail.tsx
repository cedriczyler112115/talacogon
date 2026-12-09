import { ExternalLink, FileImage, FileText, Loader2, Maximize2, X } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useEffect, useState } from 'react';
import UTIF from 'utif';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

let resolvedWorkerPromise: Promise<void> | null = null;

function ensurePdfWorkerConfigured(): Promise<void> {
    if (resolvedWorkerPromise) {
        return resolvedWorkerPromise;
    }

    resolvedWorkerPromise = (async () => {
        try {
            const response = await fetch(pdfWorkerUrl, { credentials: 'same-origin' });
            if (response.ok) {
                const scriptText = await response.text();
                const blob = new Blob([scriptText], { type: 'text/javascript' });
                pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
            }
        } catch {
            // Fall back to the direct Vite asset URL if blob creation fails.
            pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        }
    })();

    return resolvedWorkerPromise;
}

export type PreviewableFileKind = 'image' | 'tiff' | 'pdf' | 'other';

export type FilePreviewPayload = {
    url: string;
    name: string;
    kind: 'image' | 'tiff' | 'pdf';
    label?: string;
};

const IMAGE_EXTENSIONS = new Set([
    'jpg',
    'jpeg',
    'png',
    'gif',
    'webp',
    'bmp',
    'svg',
    'svgz',
    'ico',
    'avif',
    'heic',
    'heif',
    'jfif',
]);

const TIFF_EXTENSIONS = new Set(['tif', 'tiff']);

const decodedPreviewCache = new Map<string, string>();

function setBoundedCache(key: string, dataUrl: string): void {
    if (decodedPreviewCache.size >= 40) {
        const oldestKey = decodedPreviewCache.keys().next().value;
        if (oldestKey !== undefined) {
            decodedPreviewCache.delete(oldestKey);
        }
    }

    decodedPreviewCache.set(key, dataUrl);
}

export function detectFileKind(fileName?: string, mimeType?: string): PreviewableFileKind {
    const normalizedMime = (mimeType ?? '').toLowerCase().trim();
    const cleanName = (fileName ?? '').split(/[?#]/, 1)[0].toLowerCase();
    const ext = cleanName.includes('.') ? (cleanName.split('.').pop() ?? '') : '';

    if (normalizedMime === 'image/tiff' || normalizedMime === 'image/x-tiff' || TIFF_EXTENSIONS.has(ext)) {
        return 'tiff';
    }

    if (normalizedMime === 'application/pdf' || ext === 'pdf') {
        return 'pdf';
    }

    if (normalizedMime.startsWith('image/') || IMAGE_EXTENSIONS.has(ext)) {
        return 'image';
    }

    return 'other';
}

export function useDecodedTiffUrl(url?: string, enabled = true): { decodedUrl: string | null; loading: boolean; failed: boolean } {
    const cacheKey = url ? `tiff:${url}` : '';
    const cached = cacheKey ? decodedPreviewCache.get(cacheKey) ?? null : null;
    const [state, setState] = useState<{ url: string; dataUrl: string | null; failed: boolean } | null>(null);

    useEffect(() => {
        if (!enabled || !url || cached) {
            return;
        }

        let cancelled = false;

        (async () => {
            try {
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const buffer = await response.arrayBuffer();
                const ifds = UTIF.decode(buffer);
                if (!ifds.length) {
                    throw new Error('Empty TIFF file');
                }

                const firstIfd = ifds[0];
                UTIF.decodeImage(buffer, firstIfd);
                const rgba = UTIF.toRGBA8(firstIfd);

                const width = Number(firstIfd.width) || 1;
                const height = Number(firstIfd.height) || 1;

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    throw new Error('Canvas context unavailable');
                }

                const imageData = ctx.createImageData(width, height);
                imageData.data.set(rgba);
                ctx.putImageData(imageData, 0, 0);

                const dataUrl = canvas.toDataURL('image/png');
                setBoundedCache(cacheKey, dataUrl);

                if (!cancelled) {
                    setState({ url, dataUrl, failed: false });
                }
            } catch {
                if (!cancelled) {
                    setState({ url, dataUrl: null, failed: true });
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [url, enabled, cached, cacheKey]);

    if (!enabled || !url) {
        return { decodedUrl: null, loading: false, failed: false };
    }

    if (cached) {
        return { decodedUrl: cached, loading: false, failed: false };
    }

    if (state && state.url === url) {
        return { decodedUrl: state.dataUrl, loading: false, failed: state.failed };
    }

    return { decodedUrl: null, loading: true, failed: false };
}

function usePdfThumbnailUrl(url?: string, enabled = true): { thumbUrl: string | null; loading: boolean; failed: boolean } {
    const cacheKey = url ? `pdf:${url}` : '';
    const cached = cacheKey ? decodedPreviewCache.get(cacheKey) ?? null : null;
    const [state, setState] = useState<{ url: string; dataUrl: string | null; failed: boolean } | null>(null);

    useEffect(() => {
        if (!enabled || !url || cached) {
            return;
        }

        let cancelled = false;
        let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

        (async () => {
            try {
                await ensurePdfWorkerConfigured();

                const response = await fetch(url, { credentials: 'same-origin' });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const pdfBytes = await response.arrayBuffer();
                loadingTask = pdfjsLib.getDocument({
                    data: pdfBytes,
                    disableRange: true,
                    disableStream: true,
                });
                const pdf = await loadingTask.promise;
                const page = await pdf.getPage(1);

                const baseViewport = page.getViewport({ scale: 1 });
                const targetWidth = 420;
                const scale = baseViewport.width > 0 ? targetWidth / baseViewport.width : 0.6;
                const viewport = page.getViewport({ scale });

                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.floor(viewport.width));
                canvas.height = Math.max(1, Math.floor(viewport.height));

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    throw new Error('Canvas context unavailable');
                }

                await page.render({ canvasContext: ctx, canvas, viewport }).promise;
                const dataUrl = canvas.toDataURL('image/png');
                setBoundedCache(cacheKey, dataUrl);
                await pdf.destroy();

                if (!cancelled) {
                    setState({ url, dataUrl, failed: false });
                }
            } catch {
                if (!cancelled) {
                    setState({ url, dataUrl: null, failed: true });
                }
            }
        })();

        return () => {
            cancelled = true;
            loadingTask?.destroy().catch(() => undefined);
        };
    }, [url, enabled, cached, cacheKey]);

    if (!enabled || !url) {
        return { thumbUrl: null, loading: false, failed: false };
    }

    if (cached) {
        return { thumbUrl: cached, loading: false, failed: false };
    }

    if (state && state.url === url) {
        return { thumbUrl: state.dataUrl, loading: false, failed: state.failed };
    }

    return { thumbUrl: null, loading: true, failed: false };
}

export function FileThumbnailCard({
    url,
    name,
    mimeType,
    label,
    className = 'h-16 w-20 shrink-0',
    onPreview,
}: {
    url: string;
    name: string;
    mimeType?: string | null;
    label?: string;
    className?: string;
    onPreview: (payload: FilePreviewPayload) => void;
}) {
    const resolvedMime = mimeType ?? undefined;
    const byName = detectFileKind(name, resolvedMime);
    const kind = byName === 'other' ? detectFileKind(url, resolvedMime) : byName;

    const { decodedUrl: tiffThumbUrl, loading: tiffLoading } = useDecodedTiffUrl(url, kind === 'tiff');
    const { thumbUrl: pdfThumbUrl, loading: pdfLoading } = usePdfThumbnailUrl(url, kind === 'pdf');

    if (kind === 'other') {
        return null;
    }

    return (
        <button
            type="button"
            onClick={() => onPreview({ url, name, kind, label })}
            title={`Click to preview ${name}`}
            className={`group relative overflow-hidden rounded-xl border border-slate-300 bg-slate-100 text-left shadow-2xs transition hover:border-forest-600 hover:ring-2 hover:ring-forest-200 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-cyan-500 dark:hover:ring-cyan-900 ${className}`}
        >
            {kind === 'image' && (
                <img src={url} alt={name} className="h-full w-full object-cover transition group-hover:scale-105" />
            )}

            {kind === 'tiff' && (
                <div className="relative flex h-full w-full items-center justify-center bg-sky-50 dark:bg-slate-900">
                    {tiffThumbUrl ? (
                        <img
                            src={tiffThumbUrl}
                            alt={name}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-sky-700 dark:text-sky-300">
                            {tiffLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileImage className="h-5 w-5" />}
                        </div>
                    )}
                    <span className="pointer-events-none absolute top-1 left-1 rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                        TIFF
                    </span>
                </div>
            )}

            {kind === 'pdf' && (
                <div className="relative flex h-full w-full items-center justify-center bg-rose-50 dark:bg-slate-900">
                    {pdfThumbUrl ? (
                        <img
                            src={pdfThumbUrl}
                            alt={name}
                            className="h-full w-full object-cover object-top transition group-hover:scale-105"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-rose-700 dark:text-rose-300">
                            {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-5 w-5" />}
                        </div>
                    )}
                    <span className="pointer-events-none absolute top-1 left-1 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                        PDF
                    </span>
                </div>
            )}

            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/0 transition group-hover:bg-slate-950/35">
                <Maximize2 className="h-4 w-4 text-white opacity-0 drop-shadow-xs transition group-hover:opacity-100" />
            </span>
        </button>
    );
}

export function FilePreviewModal({
    preview,
    onClose,
}: {
    preview: FilePreviewPayload | null;
    onClose: () => void;
}) {
    const {
        decodedUrl: tiffModalUrl,
        loading: tiffLoading,
        failed: tiffFailed,
    } = useDecodedTiffUrl(preview?.url, preview?.kind === 'tiff');

    if (!preview) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                    <div className="min-w-0">
                        {preview.label && (
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700 dark:text-cyan-400">
                                {preview.label}
                            </p>
                        )}
                        <h3 className="truncate text-sm font-semibold text-slate-950 dark:text-slate-100">{preview.name}</h3>
                    </div>

                    <div className="flex items-center gap-2">
                        <a
                            href={preview.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open in New Tab
                        </a>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            aria-label="Close file preview"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
                    {preview.kind === 'image' && (
                        <img
                            src={preview.url}
                            alt={preview.name}
                            className="max-h-[75vh] max-w-full rounded-xl object-contain shadow-md"
                        />
                    )}

                    {preview.kind === 'tiff' && (
                        <>
                            {tiffLoading && (
                                <div className="flex flex-col items-center gap-2 py-16 text-sm text-slate-500 dark:text-slate-400">
                                    <Loader2 className="h-7 w-7 animate-spin text-sky-600" />
                                    <span>Decoding TIFF image…</span>
                                </div>
                            )}
                            {!tiffLoading && tiffModalUrl && (
                                <img
                                    src={tiffModalUrl}
                                    alt={preview.name}
                                    className="max-h-[75vh] max-w-full rounded-xl object-contain shadow-md"
                                />
                            )}
                            {!tiffLoading && tiffFailed && (
                                <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                                    <FileImage className="h-10 w-10 text-sky-600 dark:text-sky-400" />
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        Unable to render this TIFF variant inline.
                                    </p>
                                    <a
                                        href={preview.url}
                                        download={preview.name}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest-700 px-4 text-xs font-semibold text-white hover:bg-forest-600"
                                    >
                                        Download TIFF File
                                    </a>
                                </div>
                            )}
                        </>
                    )}

                    {preview.kind === 'pdf' && (
                        <iframe
                            src={preview.url}
                            title={preview.name}
                            className="h-[75vh] w-full rounded-xl border border-slate-200 bg-white dark:border-slate-700"
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
