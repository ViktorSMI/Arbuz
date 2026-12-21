// The stock PBR loops evaluate the BRDF even for light with zero irradiance.
// Never change the number, uniforms or order of lights in the program.
export function finiteLightShader(source){
  const direct='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  let shader=source;
  for(const [name,uniforms,macro] of [
    ['pointLight','pointLights','defined( STANDARD ) && NUM_POINT_LIGHT_SHADOWS == 0'],
    ['spotLight','spotLights','defined( STANDARD ) && NUM_SPOT_LIGHT_SHADOWS == 0 && NUM_SPOT_LIGHT_MAPS == 0']
  ]){
    const assign=name+' = '+uniforms+'[ i ];';
    const start=shader.indexOf(assign);
    const end=shader.indexOf(direct,start);
    if(start<0||end<start||shader.indexOf(assign,start+assign.length)>=0)return source;
    const between=shader.slice(start+assign.length,end);
    // Unsupported or changed Three chunk: leave the original intact.
    if(!between.includes('( '+name+', geometryPosition, directLight );')||
       between.includes('#pragma unroll_loop_end'))return source;
    const injected=`
#if ${macro}
{
  vec3 arbuzLightOffset = ${name}.position - geometryPosition;
  // Leave a relative margin at the edge to preserve the stock float rounding.
  if ( !( ${name}.distance > 0.0 && dot( arbuzLightOffset, arbuzLightOffset ) >
      (${name}.distance * ${name}.distance) * 1.0002 ) ) {
#endif
${between}
#if ${macro}
    if ( directLight.visible )
#endif
    ${direct}
#if ${macro}
  }
}
#endif
`;
    shader=shader.slice(0,start+assign.length)+'\n'+injected+shader.slice(end+direct.length);
  }
  return shader;
}
