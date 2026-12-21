// WebGL's stock transparent DoubleSide path submits all back faces before
// any front faces. Keep that order and both surfaces, but express the back
// sheet with reversed winding and signed normals so it can use the exact
// same front-facing shader. Position, tint and UV buffers are shared;
// keep the two fixed district sheets on the same geometry lifetime.
export function orderedRoadBack(T,geometry){
  const back=new T.BufferGeometry(),idx=geometry.index.array,n=geometry.attributes.normal;
  for(const name of ['position','color','uv'])back.setAttribute(name,geometry.attributes[name]);
  const normals=new Float32Array(n.array.length);
  for(let i=0;i<normals.length;i++)normals[i]=-n.array[i];
  back.setAttribute('normal',new T.BufferAttribute(normals,3));
  const flipped=new idx.constructor(idx.length);
  for(let i=0;i<idx.length;i+=3){
    flipped[i]=idx[i];flipped[i+1]=idx[i+2];flipped[i+2]=idx[i+1];
  }
  back.setIndex(new T.BufferAttribute(flipped,1));
  return back;
}
