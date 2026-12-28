// Lossless byte planes on positions, plus deltas on the index streams.
// Never quantize the exported geometry, including individual stair treads.
export function lanes(raw,encode=false){
  const view=new DataView(raw),head=view.getUint32(12,true),start=28+head;
  if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==raw.byteLength)throw Error('Invalid campus file');
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,head)));
  const todo=new Set();
  for(const m of doc.meshes){
    const p=m.primitives[0];todo.add(p.indices);todo.add(p.attributes.POSITION);
  }
  const tmp=new Uint8Array(Math.max(...doc.bufferViews.map(v=>v.byteLength)));
  for(const id of todo){
    const a=doc.accessors[id],b=doc.bufferViews[a.bufferView],size=b.byteLength,stride=size/a.count;
    if(b.byteStride||a.byteOffset||![4,12].includes(stride))throw Error('Unexpected vertex format');
    const src=new Uint8Array(raw,start+(b.byteOffset||0),size);
    let i=0;
    for(let lane=0;lane<stride;lane++){
      let last=0;
      for(let j=lane;j<size;j+=stride){
        if(encode){tmp[i++]=src[j]-last;if(stride===4)last=src[j]}
        else {tmp[j]=last+src[i++];if(stride===4)last=tmp[j]}
      }
    }
    src.set(tmp.subarray(0,size));
  }
}
