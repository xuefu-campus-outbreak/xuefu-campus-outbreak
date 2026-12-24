const zlib = require('node:zlib');

// The original export has one scene of independent nodes. Geometry for the
// replaced blocks is generated in the game, so exclude their binary data.
function replaced(name, data) {
  if (data.hiddenPrefixes.some(prefix => name.startsWith(prefix)) || data.hiddenExact.includes(name)) return true;
  if (/^([EMNSW][0-9]|NW) · (主体|立面)/.test(name)) return true;
  return /^(E[1-6] · 屋面|外场绿化|北庭树列|N6 · 屋面|切面底座|校内步道|E · 连桥|M · 弧形|北庭 · |北庭爬藤|拼 百|砖柱长廊|德文广场 · (草皮|司令)|球场与庭院植栽|步道灯|福建泉州外国语学校|S3 ·)/.test(name);
}

function packCampus(original, data) {
  const jsonEnd = 20 + original.readUInt32LE(12);
  const source = JSON.parse(original.toString('utf8', 20, jsonEnd));
  const binary = original.subarray(jsonEnd + 8);
  if (source.scenes.length !== 1 || source.buffers.length !== 1 || source.nodes.some(n => n.children) ||
      source.animations || source.skins || source.images) {
    throw new Error('Expected the flat, untextured Xuefu GLB');
  }
  const out = { ...source, nodes: [], meshes: [], accessors: [], bufferViews: [], scenes: [{nodes: []}] };
  const referenced = new Set();
  for (const id of source.scenes[0].nodes) {
    const node = source.nodes[id];
    if (replaced(node.name, data)) continue;
    const mesh = structuredClone(source.meshes[node.mesh]);
    for (const primitive of mesh.primitives) {
      // loadWorld welds these leaves and recomputes their normals after moving the trees.
      if (/^(leaf|forest|garden|moss)/i.test(source.materials[primitive.material]?.name)) {
        delete primitive.attributes.NORMAL;
      }
      for (const index of Object.values(primitive.attributes)) referenced.add(index);
      referenced.add(primitive.indices);
    }
    out.scenes[0].nodes.push(out.nodes.length);
    out.nodes.push({ ...node, mesh: out.meshes.length });
    out.meshes.push(mesh);
  }

  // Preserve shared accessors. Keep the index words together for a single
  // reversible delta pass, leaving all floating-point attributes bit exact.
  const chunks = [];
  const mapping = new Map();
  let offset = 0;
  let indicesOffset;
  const sorted = [...referenced].sort((a, b) => {
    const key = i => source.accessors[i].type === 'SCALAR' ? 1 : 0;
    return key(a) - key(b) || a - b;
  });
  for (const index of sorted) {
    const accessor = source.accessors[index];
    const view = source.bufferViews[accessor.bufferView];
    if (accessor.byteOffset || view.byteStride || accessor.sparse || accessor.type === 'SCALAR' && accessor.componentType !== 5123) {
      throw new Error('Unexpected campus attribute layout');
    }
    if (accessor.type === 'SCALAR') indicesOffset ??= offset;
    const start = view.byteOffset ?? 0;
    const bytes = binary.subarray(start, start + view.byteLength);
    const padding = (-bytes.length) & 3;
    mapping.set(index, out.accessors.length);
    out.accessors.push({ ...accessor, bufferView: out.bufferViews.length });
    out.bufferViews.push({ ...view, byteOffset: offset });
    chunks.push(bytes, Buffer.alloc(padding));
    offset += bytes.length + padding;
  }
  for (const mesh of out.meshes) {
    for (const primitive of mesh.primitives) {
      primitive.indices = mapping.get(primitive.indices);
      for (const key of Object.keys(primitive.attributes)) primitive.attributes[key] = mapping.get(primitive.attributes[key]);
    }
  }
  out.buffers = [{ byteLength: offset }];
  const json = Buffer.from(JSON.stringify(out));
  const jsonSize = (json.length + 3) & ~3;
  const binStart = 28 + jsonSize;
  const header = Buffer.alloc(binStart, 32);
  original.copy(header, 0, 0, 20);
  header.writeUInt32LE(binStart + offset, 8);
  header.writeUInt32LE(jsonSize, 12);
  json.copy(header, 20);
  header.writeUInt32LE(offset, binStart - 8);
  header.writeUInt32LE(0x004e4942, binStart - 4);
  const payload = Buffer.concat([header, ...chunks]);
  const deltaStart = binStart + indicesOffset;
  const words = new Uint16Array(payload.buffer, payload.byteOffset + deltaStart, (payload.length - deltaStart) / 2);
  for (let i = words.length - 1; i > 0; --i) words[i] -= words[i - 1];
  return { bytes: zlib.gzipSync(payload, { level: 9 }), deltaStart };
}
module.exports = { packCampus };

