// Pull a single part at a time. Decompress straight into the final GLB buffer,
// without retaining another Blob, concatenated download or decoded copy.
let manifest;
export function delivery(){
  return manifest??=fetch(new URL('./delivery.json?v=1223',import.meta.url))
    .then(r=>{if(!r.ok)throw Error('校园资源清单不可用');return r.json()})
    .catch(e=>{manifest=null;throw e});
}
export function openParts({files,bytes},progress=()=>{}){
  let reader,part=0,received=0;
  const stream=new ReadableStream({
    async pull(controller){
      while(true){
        if(!reader){
          if(part===files.length){controller.close();return}
          const response=await fetch(new URL(files[part++],import.meta.url));
          if(!response.ok||!response.body)throw Error('校园分片下载失败');
          reader=response.body.getReader();
        }
        const next=await reader.read();
        if(next.done){reader=null;continue}
        received+=next.value.byteLength;
        progress(bytes?Math.min(99,Math.floor(received*100/bytes)):null,part,files.length);
        controller.enqueue(next.value);return;
      }
    },
    cancel(){return reader?.cancel()}
  });
  return stream.pipeThrough(new DecompressionStream('gzip')).getReader();
}
// Student rigs still use the small, contiguous GLB decoder.
export async function inflate(source,progress){
  const {size}=source;
  const input=openParts(source,progress);
  let target=new Uint8Array(12),offset=0;
  try{
    while(true){
      const {done,value}=await input.read();if(done)break;
      if(offset<12&&offset+value.length>=12){
        target.set(value.subarray(0,12-offset),offset);
        const dv=new DataView(target.buffer),length=dv.getUint32(8,true);
        if(dv.getUint32(0,true)!==0x46546c67||length>210000000||length<28||size&&length!==size)throw Error('无效的校园资源');
        const bytes=new Uint8Array(length);bytes.set(target);target=bytes;
      }
      target.set(value,offset);offset+=value.byteLength;
    }
    if(offset<28||offset!==target.length)throw Error('校园文件不完整');
    return target.buffer;
  }finally{await input.cancel().catch(()=>{})}
}
