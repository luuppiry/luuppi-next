'use client';
import { Dictionary } from '@/models/locale';
import { localEngine } from '@embedpdf/engine';
import { RenderLayer, renderPlugin } from '@embedpdf/react/render';
import { DocumentGate, Viewer } from '@embedpdf/react/runtime';
import {
  Scrollbar,
  Stage,
  stagePlugin,
  useStage,
  useStageState,
} from '@embedpdf/react/stage';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  FaAngleLeft,
  FaAngleRight,
  FaExternalLinkAlt,
  FaMinus,
  FaPlus,
  FaTimes,
} from 'react-icons/fa';

const QUERY = '(max-width: 640px)';

function subscribe(cb: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

export function useMobileSinglePageBytes(pdfUrl: string) {
  const isMobile = useIsMobile();
  const [result, setResult] = useState<{
    url: string;
    bytes: Uint8Array | null;
  } | null>(null);

  useEffect(() => {
    if (!isMobile) return;

    const worker = new Worker(
      new URL('./split-spreads.worker.ts', import.meta.url),
    );

    worker.onmessage = (e) =>
      setResult({ url: pdfUrl, bytes: e.data.ok ? e.data.bytes : null });
    worker.onerror = () => setResult({ url: pdfUrl, bytes: null });

    worker.postMessage({ url: new URL(pdfUrl, window.location.href).href });

    return () => worker.terminate();
  }, [isMobile, pdfUrl]);

  if (!isMobile) return { bytes: null, ready: true };

  const done = result?.url === pdfUrl;
  return { bytes: done ? result.bytes : null, ready: done };
}

const engine = localEngine();
const plugins = [
  stagePlugin({ zoom: { mode: 'fit-page' }, minZoom: 0.25, maxZoom: 3 }),
  renderPlugin(),
];

const spinner = (
  <div className="flex h-full w-full items-center justify-center">
    <span className="loading loading-spinner loading-lg" />
  </div>
);

function ZoomControls({ dictionary }: { dictionary: Dictionary }) {
  const stage = useStage();
  const { zoomLevel, zoomMode } = useStageState();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') stage.zoomIn();
      else if (e.key === '-') stage.zoomOut();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage]);

  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        aria-label="Zoom out"
        className="btn btn-ghost btn-sm text-white"
        disabled={!stage.canZoomOut()}
        type="button"
        onClick={() => stage.zoomOut()}
      >
        <FaMinus />
      </button>
      <span className="w-12 text-center text-sm tabular-nums max-sm:hidden">
        {Math.round(zoomLevel * 100)}%
      </span>
      <button
        aria-label="Zoom in"
        className="btn btn-ghost btn-sm text-white"
        disabled={!stage.canZoomIn()}
        type="button"
        onClick={() => stage.zoomIn()}
      >
        <FaPlus />
      </button>

      <div className="join ml-1 max-sm:hidden">
        <button
          aria-pressed={zoomMode === 'fit-page'}
          className={`btn join-item btn-sm ${zoomMode === 'fit-page' ? 'btn-primary' : 'btn-ghost text-white'}`}
          type="button"
          onClick={() => stage.fitPage()}
        >
          {dictionary.general.page}
        </button>
        <button
          aria-pressed={zoomMode === 'fit-width'}
          className={`btn join-item btn-sm ${zoomMode === 'fit-width' ? 'btn-primary' : 'btn-ghost text-white'}`}
          type="button"
          onClick={() => stage.fitWidth()}
        >
          {dictionary.general.width}
        </button>
      </div>
    </div>
  );
}

function PageNav() {
  const stage = useStage();
  const { currentPageIndex, pageCount } = useStageState();

  // Nothing to navigate in a single-page document
  if (pageCount <= 1) return null;

  return (
    <div
      className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/70 p-1 shadow-xl backdrop-blur"
      data-pdf-ui
    >
      <button
        aria-label="Previous page"
        className="btn btn-circle btn-ghost btn-sm text-white disabled:bg-transparent disabled:text-white/40"
        disabled={!stage.canGoPrevious()}
        type="button"
        onClick={() => stage.previousPage()}
      >
        <FaAngleLeft />
      </button>
      <span className="min-w-14 text-center text-sm tabular-nums">
        {currentPageIndex + 1} / {pageCount}
      </span>
      <button
        aria-label="Next page"
        className="btn btn-circle btn-ghost btn-sm text-white disabled:bg-transparent disabled:text-white/40"
        disabled={!stage.canGoNext()}
        type="button"
        onClick={() => stage.nextPage()}
      >
        <FaAngleRight />
      </button>
    </div>
  );
}

interface PdfLightboxViewerProps {
  pdfUrl: string;
  title: string;
  onClose: () => void;
  dictionary: Dictionary;
}

export default function PdfLightboxViewer({
  pdfUrl,
  title,
  onClose,
  dictionary,
}: PdfLightboxViewerProps) {
  const press = useRef<{ x: number; y: number; onBackdrop: boolean } | null>(
    null,
  );

  const { bytes, ready } = useMobileSinglePageBytes(pdfUrl);

  const isBackdropAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y);
    return !!el && !el.closest('[data-pdf-page], [data-axis], [data-pdf-ui]');
  };

  return (
    <>
      {ready ? (
        <Viewer
          key={pdfUrl}
          engine={engine}
          initialDocuments={[
            bytes
              ? { source: { kind: 'bytes', bytes } }
              : { source: { kind: 'url', url: pdfUrl } },
          ]}
          plugins={plugins}
        >
          <div className="flex h-full select-none flex-col text-white [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]">
            <div className="flex items-center gap-2 bg-[#5c61a3] px-3 py-2">
              <h2 className="min-w-0 flex-1 truncate text-sm font-medium">
                {title}
              </h2>

              <DocumentGate fallback={null}>
                <ZoomControls dictionary={dictionary} />
              </DocumentGate>

              <button
                aria-label={dictionary.general.open_pdf}
                className="btn btn-ghost btn-sm text-white"
                title={dictionary.general.open_pdf}
                type="button"
                onClick={() => window.open(pdfUrl, '_blank')}
              >
                <FaExternalLinkAlt />
              </button>
              <button
                aria-label="Close"
                className="btn btn-ghost btn-sm text-white"
                type="button"
                onClick={onClose}
              >
                <FaTimes />
              </button>
            </div>

            <div
              className="relative min-h-0 flex-1"
              onClickCapture={(e) => {
                const start = press.current;
                press.current = null;
                if (!start?.onBackdrop) return;
                if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6)
                  return;
                if (isBackdropAt(e.clientX, e.clientY)) onClose();
              }}
              onPointerCancelCapture={() => {
                press.current = null;
              }}
              onPointerDownCapture={(e) => {
                press.current = e.isPrimary
                  ? {
                      x: e.clientX,
                      y: e.clientY,
                      onBackdrop: isBackdropAt(e.clientX, e.clientY),
                    }
                  : null;
              }}
            >
              <DocumentGate fallback={spinner}>
                <Stage
                  className="h-full w-full bg-transparent"
                  overlay={
                    <Scrollbar
                      axis="y"
                      className="m-1 rounded-full"
                      // Primary color
                      thumbClassName="cursor-grab [--epdf-scrollbar-thumb:#787eba]"
                    />
                  }
                >
                  {() => (
                    <div className="absolute inset-0" data-pdf-page>
                      <RenderLayer />
                    </div>
                  )}
                </Stage>
              </DocumentGate>

              <DocumentGate fallback={null}>
                <PageNav />
              </DocumentGate>
            </div>
          </div>
        </Viewer>
      ) : (
        spinner
      )}
    </>
  );
}
