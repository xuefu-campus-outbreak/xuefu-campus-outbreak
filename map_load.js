// Assets use content hashes. A cache hit remains valid across script updates.
// The map is stored gzip-compressed. Some hosts (e.g. GitHub Pages) may add
// Content-Encoding: gzip themselves and let fetch decode it, while others send
// the .bin as-is. Handle both cases by checking the bytes we actually received.
async function fetchCampus(url, length, status, cache) {
  status.textContent = '正在读取校园地图 0%';
  const response = await fetch(url, { cache });
  if (!response.ok) throw new Error('地图请求失败 ' + response.status);
  if (!response.body) throw new Error('地图数据为空');
  const total = Number(response.headers.get('content-length')) || Number(length) || 0;
  let bytes;
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    const percent = total ? Math.min(100, Math.round(received * 100 / total)) : 0;
    status.textContent = '正在读取校园地图 ' + percent + '%';
  }
  bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  // Host did not decode Content-Encoding for us: inflate the stored gzip stream.
  if (bytes.byteLength > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    status.textContent = '正在解压校园地图…';
    const inflated = await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    ).arrayBuffer();
    bytes = new Uint8Array(inflated);
  }
  status.textContent = '正在准备校园地图 100%';
  return bytes.buffer;
}

async function unpackCampus(element, status, cache) {
  const { url, length } = element.dataset;
  if (url) {
    return fetchCampus(url, Number(length), status, cache);
  }
  status.textContent = '正在解压内置校园地图…';
  const text = element.textContent.trim();
  let bytes;
  if (Uint8Array.fromBase64) {
    bytes = Uint8Array.fromBase64(text);
  } else {
    const binary = atob(text);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; ++i) bytes[i] = binary.charCodeAt(i);
  }
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export async function loadCampus(element, status) {
  let buffer;
  try {
    buffer = await unpackCampus(element, status, 'force-cache');
  } catch (error) {
    if (!element.dataset.url) throw error;
    status.textContent = '正在重新下载校园地图…';
    buffer = await unpackCampus(element, status, 'reload');
  }
  const indices = new Uint16Array(buffer, Number(element.dataset.delta));
  for (let i = 1; i < indices.length; ++i) indices[i] += indices[i - 1];
  element.remove();
  return buffer;
}
