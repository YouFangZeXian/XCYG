import {delivery,openParts} from './streaming.js?v=1228fast';
import {decodeMap} from './map-stream.js?v=stream2';

self.onmessage=async({data:{files,lite}})=>{
  let reader;
  try{
    let previous='';
    const source=lite?(await delivery()).campus:{files};
    reader=openParts(source,(pct,i,n)=>{
      const label=pct===null?`${i} / ${n}`:`${pct}%`;
      if(label!==previous){previous=label;postMessage({status:'载入校园 · '+label})}
    });
    const payload=await decodeMap(reader,lite,source.size);
    const buffers=[...payload.arrays,...payload.images].filter(Boolean).map(a=>a.buffer);
    postMessage(payload,buffers);
  }catch(e){postMessage({error:e.message})}
  finally{await reader?.cancel().catch(()=>{})}
};
