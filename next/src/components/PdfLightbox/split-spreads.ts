import { PDFDocument } from 'pdf-lib';

export async function splitSpreads(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch PDF (${res.status})`);

  const src = await PDFDocument.load(await res.arrayBuffer());
  const out = await PDFDocument.create();

  // Target size = first page (cover). Fall back to A4 portrait.
  const first = src.getPage(0).getSize();
  const target =
    first.width <= first.height ? first : { width: 595.28, height: 841.89 };

  for (let i = 0; i < src.getPageCount(); i++) {
    const page = src.getPage(i);
    const { width, height } = page.getSize();

    // Portrait pages (cover / back): copy as-is
    if (width <= height) {
      const [copy] = await out.copyPages(src, [i]);
      out.addPage(copy);
      continue;
    }

    const half = width / 2;
    const mb = page.getMediaBox(); // handle non-zero origins
    const [left, right] = await out.embedPages(
      [page, page],
      [
        { left: mb.x, bottom: mb.y, right: mb.x + half, top: mb.y + height },
        {
          left: mb.x + half,
          bottom: mb.y,
          right: mb.x + width,
          top: mb.y + height,
        },
      ],
    );

    // Uniform scale so the half fits the cover's page size
    const scale = Math.min(target.width / half, target.height / height);
    const w = half * scale;
    const h = height * scale;

    for (const embedded of [left, right]) {
      const p = out.addPage([target.width, target.height]);
      p.drawPage(embedded, {
        x: (target.width - w) / 2,
        y: (target.height - h) / 2,
        width: w,
        height: h,
      });
    }
  }

  return await out.save();
}
