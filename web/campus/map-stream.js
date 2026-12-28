// Read the campus export directly into render-ready arrays. No complete GLB,
// no second campus-sized staging copy. All byte offsets below are BIN-relative.
const check = ok => { if (!ok) throw Error('校园模型不完整或格式不匹配'); };
const word = (a,i) => new DataView(a.buffer,a.byteOffset,a.byteLength).getUint32(i,true);

export async function decodeMap(reader, lite, expectedSize) {
  let chunk = new Uint8Array(), cursor = 0;
  async function consume(length, write) {
    let offset = 0;
    while (offset < length) {
      if (cursor === chunk.length) {
        const next = await reader.read();
        check(!next.done);
        chunk = next.value;
        cursor = 0;
      }
      const n = Math.min(length-offset,chunk.length-cursor);
      if (write) write(chunk.subarray(cursor,cursor+n),offset);
      cursor += n;
      offset += n;
    }
  }
  async function take(n) {
    const out = new Uint8Array(n);
    await consume(n,(src,i)=>out.set(src,i));
    return out;
  }
  const head = await take(20), size = word(head,8), jsonLength = word(head,12);
  check(word(head,0)===0x46546c67 && word(head,4)===2 && word(head,16)===0x4e4f534a);
  check(size<=210000000 && (!expectedSize || size===expectedSize) && jsonLength<=8000000 && jsonLength+28<=size);
  const gltf = JSON.parse(new TextDecoder().decode(await take(jsonLength)));
  const bin = await take(8), length = word(bin,0);
  check(word(bin,4)===0x004e4942 && length+jsonLength+28===size);
  const layout = new Map(), arrays = [], images = [];
  function bind(id,kind,small=false) {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
    const [type,components,width] = {
      POSITION:[5126,'VEC3',12], NORMAL:[5126,'VEC3',12], TEXCOORD_0:[5126,'VEC2',8],
      COLOR_0:[5121,'VEC4',4], INDEX:[5125,'SCALAR',4]
    }[kind];
    check(!a.byteOffset && !view.byteStride && !layout.has(a.bufferView) &&
      a.componentType===type && a.type===components && view.byteLength===a.count*width);
    layout.set(a.bufferView,{id,kind,small});
  }
  for (const mesh of gltf.meshes) {
    check(mesh.primitives.length===1);
    const p = mesh.primitives[0];
    for (const [kind,id] of Object.entries(p.attributes)) bind(id,kind);
    const small = gltf.accessors[p.attributes.POSITION].count<65535 &&
      mesh.name!=='local:backing' && mesh.name!=='local:carmine';
    bind(p.indices,'INDEX',small);
  }
  const embedded = new Set(gltf.images.map(im=>im.bufferView));
  let at = 0;
  for (const [i,v] of gltf.bufferViews.entries()) {
    const start = v.byteOffset || 0, n = v.byteLength;
    check(v.buffer===0 && Number.isInteger(start) && start>=at && Number.isInteger(n) && n>0 && start+n<=length);
    await consume(start-at);
    at = start+n;
    if (embedded.has(i)) { images[i] = await take(n); continue; }
    const entry = layout.get(i);
    check(entry);
    const {id,kind,small} = entry;
    if (kind==='NORMAL') {
      // Identical to the old normalAttr, including JS rounding of negative ties.
      // Keep at most 64 KiB of temporary floats, even on the HD export.
      const out = new Int8Array(n/4);
      for (let pos=0; pos<n; pos+=65536) {
        const floats = new Float32Array((await take(Math.min(65536,n-pos))).buffer);
        for (let j=0;j<floats.length;j++) out[pos/4+j]=Math.max(-127,Math.min(127,Math.round(floats[j]*127)));
      }
      arrays[id] = out;
    } else if (lite && (kind==='POSITION' || kind==='INDEX')) {
      // Undo the exporter's lane transform while reading; a lane may straddle
      // any number of network packets. Skip the two high bytes for Uint16.
      const stride = kind==='POSITION'?12:4, count = n/stride, width = small?2:stride;
      const out = new Uint8Array(count*width);
      for (let lane=0;lane<stride;lane++) {
        let last = 0;
        await consume(count,(src,offset)=>{
          let dst = lane+offset*width;
          if (stride===12) {
            for(let k=0;k<src.length;k++,dst+=width) out[dst]=src[k];
          } else {
            for(let k=0;k<src.length;k++,dst+=width) {
              last = (last+src[k])&255;
              if (lane<width) out[dst]=last;
              else check(last===0);
            }
          }
        });
      }
      arrays[id] = stride===12 ? new Float32Array(out.buffer) :
        small ? new Uint16Array(out.buffer) : new Uint32Array(out.buffer);
    } else if (small) {
      const out = new Uint16Array(n/4);
      for (let pos=0;pos<n;pos+=65536) {
        const src = new Uint32Array((await take(Math.min(65536,n-pos))).buffer);
        out.set(src,pos/4);
      }
      arrays[id]=out;
    } else {
      const bytes = await take(n);
      arrays[id] = kind==='COLOR_0'?bytes:kind==='INDEX'?new Uint32Array(bytes.buffer):new Float32Array(bytes.buffer);
    }
  }
  await consume(length-at);
  check(cursor===chunk.length && (await reader.read()).done);
  return {gltf,arrays,images};
}
