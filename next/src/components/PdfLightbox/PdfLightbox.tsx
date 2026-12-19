'use client';
import { Dictionary } from '@/models/locale';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';

const PdfLightboxViewer = dynamic(() => import('./PdfLightboxViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <span className="loading loading-spinner loading-lg" />
    </div>
  ),
});

interface PdfLightboxProps {
  pdfUrl: string | undefined;
  dictionary: Dictionary;
  title: string;
  /** Where to go on close. Omit when intercepted (uses router.back()). */
  closeHref?: string;
}

export default function PdfLightbox({
  pdfUrl,
  dictionary,
  title,
  closeHref,
}: PdfLightboxProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open on mount, lock background scroll
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Fires for Esc and the X button (both end up in dialog.close())
  const handleClosed = useCallback(() => {
    if (closeHref) router.push(closeHref);
    else router.back();
  }, [router, closeHref]);

  const requestClose = useCallback(() => dialogRef.current?.close(), []);

  return (
    <dialog
      ref={dialogRef}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/90 focus-visible:outline-none"
      onClose={handleClosed}
    >
      {pdfUrl && (
        <PdfLightboxViewer
          dictionary={dictionary}
          pdfUrl={pdfUrl}
          title={title}
          onClose={requestClose}
        />
      )}
    </dialog>
  );
}
