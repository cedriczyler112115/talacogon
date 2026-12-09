import { router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastVariant = 'success' | 'error';

export type ToastPayload = {
    variant: ToastVariant;
    title?: string;
    message: string;
};

type ToastItem = ToastPayload & {
    id: string;
};

type FlashPageProps = {
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

export function dispatchToast(payload: ToastPayload): void {
    if (typeof window === 'undefined') {
        return;
    }

    window.dispatchEvent(new CustomEvent<ToastPayload>('app:toast', { detail: payload }));
}

export function FlashToaster() {
    const { props } = usePage<FlashPageProps>();
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const initialFlashShownRef = useRef(false);
    const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

    const dismissToast = useCallback((id: string) => {
        if (timersRef.current[id]) {
            clearTimeout(timersRef.current[id]);
            delete timersRef.current[id];
        }

        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const addToast = useCallback(
        ({ variant, title, message }: ToastPayload) => {
            const trimmed = message.trim();
            if (!trimmed) {
                return;
            }

            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const duration = variant === 'error' ? 6000 : 4500;

            setToasts((prev) => [...prev.slice(-3), { id, variant, title, message: trimmed }]);

            timersRef.current[id] = setTimeout(() => {
                dismissToast(id);
            }, duration);
        },
        [dismissToast],
    );

    useEffect(() => {
        if (initialFlashShownRef.current) {
            return;
        }

        initialFlashShownRef.current = true;

        if (props.flash?.success) {
            addToast({
                variant: 'success',
                title: 'Saved',
                message: props.flash.success,
            });
        }

        if (props.flash?.error) {
            addToast({
                variant: 'error',
                title: 'Error',
                message: props.flash.error,
            });
        }
    }, [addToast, props.flash?.error, props.flash?.success]);

    useEffect(() => {
        const removeSuccessListener = router.on('success', (event) => {
            const pageProps = (event.detail?.page?.props ?? {}) as FlashPageProps;

            if (pageProps.flash?.success) {
                addToast({
                    variant: 'success',
                    title: 'Saved',
                    message: pageProps.flash.success,
                });
            }

            if (pageProps.flash?.error) {
                addToast({
                    variant: 'error',
                    title: 'Error',
                    message: pageProps.flash.error,
                });
            }
        });

        const removeErrorListener = router.on('error', (event) => {
            const errors = (event.detail?.errors ?? {}) as Record<string, string>;
            const messages = Object.values(errors).filter(Boolean);

            if (messages.length > 0) {
                const extraCount = messages.length - 1;
                addToast({
                    variant: 'error',
                    title: 'Validation Error',
                    message: extraCount > 0 ? `${messages[0]} (+${extraCount} more)` : messages[0],
                });
            }
        });

        const handleCustomToast = (event: Event) => {
            const customEvent = event as CustomEvent<ToastPayload>;
            if (customEvent.detail?.message) {
                addToast(customEvent.detail);
            }
        };

        window.addEventListener('app:toast', handleCustomToast);

        return () => {
            removeSuccessListener();
            removeErrorListener();
            window.removeEventListener('app:toast', handleCustomToast);
        };
    }, [addToast]);

    useEffect(() => {
        const timers = timersRef.current;

        return () => {
            Object.values(timers).forEach((timer) => clearTimeout(timer));
        };
    }, []);

    if (toasts.length === 0) {
        return null;
    }

    return (
        <div
            aria-live="polite"
            aria-atomic="true"
            className="pointer-events-none fixed top-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
        >
            {toasts.map((toast) => {
                const isSuccess = toast.variant === 'success';

                return (
                    <div
                        key={toast.id}
                        role="status"
                        className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md transition-all ${
                            isSuccess
                                ? 'border-emerald-200 bg-white/95 text-emerald-950 dark:border-emerald-800/80 dark:bg-slate-900/95 dark:text-emerald-100'
                                : 'border-rose-200 bg-white/95 text-rose-950 dark:border-rose-800/80 dark:bg-slate-900/95 dark:text-rose-100'
                        }`}
                    >
                        <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                                isSuccess
                                    ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                                    : 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400'
                            }`}
                        >
                            {isSuccess ? (
                                <CheckCircle2 className="h-4 w-4" />
                            ) : (
                                <AlertCircle className="h-4 w-4" />
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            {toast.title && (
                                <p
                                    className={`text-xs font-bold uppercase tracking-wide ${
                                        isSuccess
                                            ? 'text-emerald-700 dark:text-emerald-300'
                                            : 'text-rose-700 dark:text-rose-300'
                                    }`}
                                >
                                    {toast.title}
                                </p>
                            )}
                            <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                                {toast.message}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => dismissToast(toast.id)}
                            aria-label="Dismiss notification"
                            className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}

