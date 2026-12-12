/* NEKO SABER BEAT! - minimal self-written glTF 2.0 binary (.glb) loader for Three.js r147 (UMD).
   Supports: node hierarchy (TRS / matrix), indexed meshes, POSITION / NORMAL, multi-primitive meshes,
   pbrMetallicRoughness.baseColorFactor + emissiveFactor (+ KHR_materials_emissive_strength).
   Material info is left in mesh.userData.mat so the game can build toon materials. */
(function () {
  'use strict';
  const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const lin2srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

  function parseGLB(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
    let off = 12, json = null, bin = null;
    while (off < buf.byteLength) {
      const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      const chunk = buf.slice(off + 8, off + 8 + len);
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk));
      else if (type === 0x004e4942) bin = chunk;
      off += 8 + len;
    }
    return { json, bin };
  }

  function accessor(json, bin, idx) {
    const a = json.accessors[idx];
    const bv = json.bufferViews[a.bufferView];
    const T = COMP[a.componentType], n = NUM[a.type];
    const start = (bv.byteOffset || 0) + (a.byteOffset || 0);
    const stride = bv.byteStride || 0;
    const elBytes = T.BYTES_PER_ELEMENT * n;
    if (!stride || stride === elBytes) return { array: new T(bin.slice(start, start + a.count * elBytes)), size: n };
    const out = new T(a.count * n), src = new DataView(bin);
    const get = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8', 5122: 'getInt16', 5120: 'getInt8' }[a.componentType];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = src[get](start + i * stride + k * T.BYTES_PER_ELEMENT, true);
    return { array: out, size: n };
  }

  function matInfo(json, mi) {
    const m = (json.materials || [])[mi] || {};
    const pbr = m.pbrMetallicRoughness || {};
    const bc = pbr.baseColorFactor || [0.8, 0.8, 0.8, 1];
    const em = m.emissiveFactor || [0, 0, 0];
    const es = (m.extensions && m.extensions.KHR_materials_emissive_strength && m.extensions.KHR_materials_emissive_strength.emissiveStrength) || 1;
    return {
      name: m.name || 'mat',
      color: [lin2srgb(bc[0]), lin2srgb(bc[1]), lin2srgb(bc[2])],
      emissive: [lin2srgb(Math.min(1, em[0])), lin2srgb(Math.min(1, em[1])), lin2srgb(Math.min(1, em[2]))],
      emissiveStrength: es * Math.max(em[0], em[1], em[2]),
      metallic: pbr.metallicFactor === undefined ? 1 : pbr.metallicFactor,
    };
  }

  function build(json, bin) {
    const meshCache = {};
    function makeMesh(mi) {
      const md = json.meshes[mi];
      const g = new THREE.Group();
      md.primitives.forEach((p) => {
        const geo = new THREE.BufferGeometry();
        const pos = accessor(json, bin, p.attributes.POSITION);
        geo.setAttribute('position', new THREE.BufferAttribute(pos.array, 3));
        if (p.attributes.NORMAL !== undefined) geo.setAttribute('normal', new THREE.BufferAttribute(accessor(json, bin, p.attributes.NORMAL).array, 3));
        else geo.computeVertexNormals();
        if (p.indices !== undefined) geo.setIndex(new THREE.BufferAttribute(accessor(json, bin, p.indices).array, 1));
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff00ff }));
        mesh.userData.mat = matInfo(json, p.material);
        g.add(mesh);
      });
      return g;
    }
    function makeNode(ni) {
      const nd = json.nodes[ni];
      const obj = new THREE.Group();
      obj.name = nd.name || 'node' + ni;
      if (nd.matrix) new THREE.Matrix4().fromArray(nd.matrix).decompose(obj.position, obj.quaternion, obj.scale);
      if (nd.translation) obj.position.fromArray(nd.translation);
      if (nd.rotation) obj.quaternion.fromArray(nd.rotation);
      if (nd.scale) obj.scale.fromArray(nd.scale);
      if (nd.mesh !== undefined) {
        const mg = makeMesh(nd.mesh);
        mg.children.slice().forEach((m) => { m.name = obj.name; obj.add(m); });
      }
      (nd.children || []).forEach((c) => obj.add(makeNode(c)));
      return obj;
    }
    const scene = new THREE.Group();
    const sc = json.scenes[json.scene || 0];
    sc.nodes.forEach((n) => scene.add(makeNode(n)));
    return scene;
  }

  /* The Pages build (.github/workflows/pages.yml) also publishes every .glb as a gzipped .glb.gz (about 1/6 the size;
     Pages does not compress .glb itself) and sets GZ = true. The browser unzips it (DecompressionStream);
     on an older browser, or if anything about the .gz fails, the plain .glb is read instead. */
  const GZ = false;
  const fetchBuf = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); });
  async function fetchGLB(url) {
    if (GZ && typeof DecompressionStream === 'function') {
      try {
        const buf = await fetchBuf(url + '.gz');
        const b = new Uint8Array(buf, 0, 2);
        if (b[0] !== 0x1f || b[1] !== 0x8b) return buf; // already unzipped on the way (Content-Encoding)
        return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      } catch (e) { console.warn('glb.gz failed, reading the plain file', e); }
    }
    return fetchBuf(url);
  }

  class GLTFLoader {
    load(url, onLoad, _p, onError) {
      fetchGLB(url)
        .then((buf) => { const { json, bin } = parseGLB(buf); onLoad({ scene: build(json, bin), json }); })
        .catch((e) => { if (onError) onError(e); else console.error(e); });
    }
    loadAsync(url) { return new Promise((res, rej) => this.load(url, res, null, rej)); }
  }
  THREE.GLTFLoader = GLTFLoader;
})();
