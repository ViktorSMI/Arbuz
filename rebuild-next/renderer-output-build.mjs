import {readFile} from 'node:fs/promises';

// Opt-in specialization of the pinned Three renderer. Canvas and the one
// arena mirror share otherwise identical PBR programs. Only the final output
// conversion is selected per pass; offscreen lighting remains linear.
const edit=(src,key,out)=>{
 if(src.split(key).length!==2)throw Error('unexpected Three shader reuse site: '+key);
 return src.replace(key,out);
};
export const shaderReuse={
 name:'arbuz-dynamic-display-output',
 setup(build){
  build.onLoad({filter:/[\\/]three[\\/]build[\\/]three\.module\.js$/},async({path})=>{
   let s=await readFile(path,'utf8');
   s=edit(s,'function getProgram( material, scene, object ) {',`const arbuzUnsupportedOutput = new WeakSet();
   function arbuzShareOutput( material ) {
     return _this.arbuzWetTarget && material.userData.arbuzWetActor === true && material.isMeshStandardMaterial === true &&
       !arbuzUnsupportedOutput.has(material) && !(material.transmission > 0) &&
       material.toneMapped === true && ColorManagement.workingColorSpace === LinearSRGBColorSpace &&
       _this.toneMapping === ACESFilmicToneMapping &&
       _this.outputColorSpace === SRGBColorSpace &&
       !_this.xr.isPresenting &&
       ( _currentRenderTarget === null || _currentRenderTarget === _this.arbuzWetTarget );
   }
   function getProgram( material, scene, object ) {`);
   s=edit(s,'const programCacheKey = programCache.getProgramCacheKey( parameters );',`const sharedOutput = arbuzShareOutput( material );
   let programCacheKey = sharedOutput ?
     programCache.getProgramCacheKey({ ...parameters, toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace }) + '|arbuz-output-1' :
     programCache.getProgramCacheKey( parameters );
   materialProperties.arbuzSharedOutput = Boolean(sharedOutput);`);
   s=edit(s,'program = programCache.acquireProgram( parameters, programCacheKey );',`let compileParameters = parameters;
   if ( sharedOutput ) {
     const tone = '#include <tonemapping_fragment>';
     const encoding = '#include <colorspace_fragment>';
     if (!parameters.fragmentShader.includes(tone) || !parameters.fragmentShader.includes(encoding)) {
       arbuzUnsupportedOutput.add(material);
       materialProperties.arbuzSharedOutput = false;
       programCacheKey = programCache.getProgramCacheKey(parameters);
     } else compileParameters = {
       ...parameters, toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace,
       fragmentShader: 'uniform bool arbuzLinearWet;\\n' + parameters.fragmentShader
         .replace(tone, 'if (!arbuzLinearWet) { gl_FragColor.rgb = toneMapping( gl_FragColor.rgb ); }')
         .replace(encoding, 'if (!arbuzLinearWet) { gl_FragColor = linearToOutputTexel( gl_FragColor ); }')
     };
   }
   program = programs.get(programCacheKey) ?? programCache.acquireProgram( compileParameters, programCacheKey );`);
   s=edit(s,'} else if ( materialProperties.outputColorSpace !== colorSpace ) {',`} else if ( materialProperties.arbuzSharedOutput !== Boolean(arbuzShareOutput(material)) ) {
     needsProgramChange = true;
   } else if ( materialProperties.outputColorSpace !== colorSpace ) {`);
   s=edit(s,'if ( material.id !== _currentMaterialId ) {',`if (materialProperties.arbuzSharedOutput) {
     p_uniforms.setValue(_gl, 'arbuzLinearWet', _currentRenderTarget !== null);
   }
   if ( material.id !== _currentMaterialId ) {`);
   return {contents:s,loader:'js'};
  });
 }
};
