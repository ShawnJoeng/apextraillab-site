// Compact geometry shared by the orbit viewers. Each public mesh.json has a
// gzip-packed mesh.bin twin (scripts/pack-meshes.mjs): positions quantised to
// 16 bits and delta coded in byte planes, triangle indices as delta varints.
// Typed arrays also keep decoded models small enough to cache between switches.
const MAGIC=0x4d585041; // 'APXM'
const neutral=[.78,.79,.75];
const swatch=color=>[0,1,2].map(i=>{const value=Number(color?.[i]??.5);return Math.max(.025,Math.min(1,value>1?value/255:value));});

// Normalises the JSON preview format into the compact form drawn by cad-renderer.js.
export function compactGeometry(data){
  if(data.kind)return data;
  if(Array.isArray(data.points)&&data.points.length){
    return {kind:'points',points:Float32Array.from(data.points.flat()),pointColors:Float32Array.from(data.pointColors.flat()),pointSpacing:data.pointSpacing};
  }
  const vertices=data.vertices||[],faces=data.faces||[],positions=new Float32Array(vertices.length*3);
  vertices.forEach((point,i)=>{positions[i*3]=point[0];positions[i*3+1]=point[1];positions[i*3+2]=point[2];});
  const indices=new Uint32Array(faces.length*3),materialIds=new Uint32Array(faces.length),palette=[],lookup=new Map();
  let count=0;
  faces.forEach((face,index)=>{
    if(face.length<3||[0,1,2].some(i=>!(face[i]>=0&&face[i]<vertices.length)))return;
    let base=data.faceColors?.[index]??data.colors?.[index]??neutral;
    if(typeof base==='number')base=data.materials?.[base]?.color||neutral;
    const color=swatch(base),key=color.join();
    if(!lookup.has(key)){lookup.set(key,palette.length);palette.push(color);}
    indices.set([face[0],face[1],face[2]],count*3);materialIds[count++]=lookup.get(key);
  });
  return {kind:'mesh',positions,indices:indices.slice(0,count*3),materialIds:materialIds.slice(0,count),palette:Float32Array.from(palette.flat())};
}

export function geometryBytes(geometry){
  return ['positions','indices','materialIds','points','pointColors'].reduce((sum,key)=>sum+(geometry[key]?.byteLength||0),0);
}

async function inflate(buffer){
  const bytes=new Uint8Array(buffer);
  if(bytes[0]!==0x1f||bytes[1]!==0x8b)return buffer;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

function dequantize(bytes,count,lo,hi){
  const components=lo.length,out=new Float32Array(count*components);
  for(let c=0;c<components;c++){
    const high=c*2*count,low=high+count,scale=(hi[c]-lo[c])/65535;let value=0;
    for(let i=0;i<count;i++){const zigzag=bytes[high+i]<<8|bytes[low+i];value=(value+((zigzag>>>1)^-(zigzag&1)))&65535;out[i*components+c]=lo[c]+value*scale;}
  }
  return out;
}

export async function decodeMesh(buffer){
  buffer=await inflate(buffer);
  const view=new DataView(buffer);
  if(view.byteLength<8||view.getUint32(0,true)!==MAGIC)throw new Error('Unknown mesh format');
  const headerLength=view.getUint32(4,true),header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,headerLength)));
  const section=name=>{const [offset,length]=header.sections[name];return new Uint8Array(buffer,8+headerLength+offset,length);};
  if(header.kind==='points')return {kind:'points',points:dequantize(section('positions'),header.count,header.lo,header.hi),pointColors:dequantize(section('colors'),header.count,header.colorLo,header.colorHi),pointSpacing:header.pointSpacing};
  const varints=section('indices'),indices=new Uint32Array(header.faces*3);
  for(let i=0,p=0,previous=0;i<indices.length;i++){
    let value=0,scale=1,byte;
    do{byte=varints[p++];value+=(byte&127)*scale;scale*=128;}while(byte&128);
    previous+=value%2?-(value+1)/2:value/2;indices[i]=previous;
  }
  const ids=section('materialIds').slice(),materialIds=header.idBytes===1?ids:header.idBytes===2?new Uint16Array(ids.buffer):new Uint32Array(ids.buffer);
  return {kind:'mesh',positions:dequantize(section('positions'),header.count,header.lo,header.hi),indices,materialIds,palette:Float32Array.from(header.palette.flat())};
}
