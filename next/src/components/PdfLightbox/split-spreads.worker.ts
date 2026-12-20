// eslint-disable-next-line spaced-comment
/// <reference lib="webworker" />
import { splitSpreads } from './split-spreads';

self.onmessage = async (e: MessageEvent<{ url: string }>) => {
  try {
    const bytes = await splitSpreads(e.data.url);
    // Transfer the buffer instead of copying it
    self.postMessage({ ok: true, bytes }, [bytes.buffer]);
  } catch (err) {
    self.postMessage({ ok: false, error: String(err) });
  }
};
