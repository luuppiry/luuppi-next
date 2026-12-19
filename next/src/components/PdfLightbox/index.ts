'use client';

import dynamic from 'next/dynamic';

const PdfViewer = dynamic(() => import('./PdfLightbox'), { ssr: false });

export default PdfViewer;
