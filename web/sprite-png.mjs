// PNG sources remain CPU backed because water and light read their pixels.
export async function loadSpriteSheet(path) {
  if(!path.includes('/')) path='art/world/'+path;
  const response=await fetch(path+'.json');
  if(!response.ok) throw new Error('Could not load '+path+'.json');
  const meta=await response.json();
  async function atlas(suffix) {
    const image=new Image();image.src=path+suffix+'.png';await image.decode();return image;
  }
  const [normal,lit,indices]=await Promise.all([atlas(''),meta.lit?atlas('-lit'):null,atlas('-indices')]);
  function crop(source,[x,y,w,h]) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d',{willReadFrequently:true}).drawImage(source,x,y,w,h,0,0,w,h);return canvas;
  }
  const images=meta.boxes.map(box=>{
    const canvas=crop(normal,box),indexCanvas=crop(indices,box);
    canvas.colorIndices=indexCanvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    if(lit) {let bright;canvas.illuminated=()=>bright??=crop(lit,box);}
    if(meta.mask) canvas.waterMask=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    return canvas;
  });
  return meta.sprites.map(sprite=>sprite?{canvas:images[sprite.image],x:sprite.x,y:sprite.y,control:sprite.control}:null);
}
