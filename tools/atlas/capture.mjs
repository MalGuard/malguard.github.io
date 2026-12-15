import {readFileSync} from 'node:fs';

// Read the browser capture's intrinsic dimensions to reserve space before decode.
export function capture(key,alt){
  const size=src=>{
    const data=readFileSync(new URL('../../assets/atlas/'+src,import.meta.url));
    if(data.toString('ascii',12,16)!=='VP8 ') throw Error('Expected lossy WebP capture '+src);
    return 'width="'+(data.readUInt16LE(26)&16383)+'" height="'+(data.readUInt16LE(28)&16383)+'"';
  };
  const full='result-'+key+'.webp', mobile='result-'+key+'-mobile.webp';
  return `<picture><source media="(max-width:760px)" srcset="/assets/atlas/${mobile}" ${size(mobile)}>
    <img alt="${alt}" loading="lazy" src="/assets/atlas/${full}" ${size(full)}></picture>`;
}
