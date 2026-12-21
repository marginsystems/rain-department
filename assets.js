import packs from "./.generated/manifest.js";

const message = document.querySelector("#status");
const progress = document.querySelector("#progress");
const total = packs.reduce((sum, pack) => sum + pack.length, 0);
let loaded = 0;

async function load({ url, length, entries }) {
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok)
    throw Error("Recording data unavailable (" + response.status + ")");
  let received = 0;
  const stream = response.body
    .pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          received += chunk.byteLength;
          loaded += chunk.byteLength;
          const percent = Math.min(99, Math.floor((loaded * 100) / total));
          if (!progress.hidden) {
            progress.value = percent;
            message.textContent = "Loading recording  " + percent + "%";
          }
          controller.enqueue(chunk);
        },
      }),
    )
    .pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  if (
    received !== length ||
    buffer.byteLength !== entries.reduce((sum, [, size]) => sum + size, 0)
  )
    throw Error("Incomplete recording");
  let offset = 0;
  return entries.map(([name, size]) => {
    const bytes = new Uint8Array(buffer.slice(offset, offset + size));
    offset += size;
    return [name, bytes];
  });
}

const assets = Object.fromEntries((await Promise.all(packs.map(load))).flat());
if (!progress.hidden) message.textContent = "Starting camera";
progress.value = 100;
export default assets;
