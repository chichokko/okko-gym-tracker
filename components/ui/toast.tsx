import { toast as sonnerToast, Toaster as SonnerToaster } from 'sonner';

export const Toaster = () => (
  <SonnerToaster
    position="bottom-right"
    toastOptions={{
      className: 'font-sans text-sm',
      style: {
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        color: 'var(--text-primary)',
        borderRadius: '10px',
      },
    }}
    closeButton
  />
);

export const toast = {
  success: (message: string) => sonnerToast.success(message),
  error: (message: string) => sonnerToast.error(message),
  warning: (message: string) => sonnerToast.warning(message),
  info: (message: string) => sonnerToast.info(message),
  loading: (message: string) => sonnerToast.loading(message),
  dismiss: (id?: string | number) => sonnerToast.dismiss(id),
  promise: <T,>(
    promise: Promise<T> | (() => Promise<T>),
    options: {
      loading: string;
      success: string;
      error: string;
    }
  ) => sonnerToast.promise(promise, options),
};
