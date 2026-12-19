import { PDFDocument } from 'pdf-lib';

/** Turns landscape 2-up pages into two portrait pages (left, then right) for mobile. */
export async function splitSpreads(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch PDF (${res.status})`);

  const src = await PDFDocument.load(await res.arrayBuffer());
  const out = await PDFDocument.create();

  for (let i = 0; i < src.getPageCount(); i++) {
    const page = src.getPage(i);
    const { width, height } = page.getSize();

    // Cover / back (portrait): copy as-is
    if (width <= height) {
      const [copy] = await out.copyPages(src, [i]);
      out.addPage(copy);
      continue;
    }

    // Content spread (landscape): crop into left and right halves
    const half = width / 2;
    const [left, right] = await out.embedPages(
      [page, page],
      [
        { left: 0, bottom: 0, right: half, top: height },
        { left: half, bottom: 0, right: width, top: height },
      ],
    );

    for (const embedded of [left, right]) {
      const p = out.addPage([half, height]);
      p.drawPage(embedded, { x: 0, y: 0 });
    }
  }

  const bytes = await out.save();
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}
