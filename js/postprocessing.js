import * as THREE from 'three';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

let composer = null;
let bloomPass = null;
let vignettePass = null;
let fxaaPass = null;
let checkedPresentation = false;
let bloomSupported = true;

// --- Screen Shake ---
let shakeIntensity = 0;
let shakeDuration = 0;
let shakeTimer = 0;

export function triggerScreenShake(intensity, duration) {
  shakeIntensity = intensity;
  shakeDuration = duration;
  shakeTimer = duration;
}

export function getScreenShakeOffset() {
  if (shakeTimer <= 0) return { x: 0, y: 0 };
  shakeTimer -= 1 / 60; // approximate dt; will be called each frame
  const decay = shakeTimer / shakeDuration;
  const x = (Math.random() * 2 - 1) * shakeIntensity * decay;
  const y = (Math.random() * 2 - 1) * shakeIntensity * decay;
  if (shakeTimer <= 0) { shakeIntensity = 0; shakeTimer = 0; }
  return { x, y };
}

// --- Vignette Shader ---
const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    intensity: { value: 0.4 },
    redTint: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float intensity;
    uniform float redTint;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      float dist = distance(vUv, vec2(0.5));
      color.rgb *= 1.0 - intensity * dist * dist * 2.0;
      color.r += redTint * dist * dist * 2.0;
      gl_FragColor = color;
    }
  `,
};

// --- Low HP effect ---
let baseBloomStrength = 0.18;

export function setLowHpEffect(hpPercent) {
  if (!bloomPass || !vignettePass) return;
  if (hpPercent < 0.3) {
    const t = 1.0 - hpPercent / 0.3; // 0 at 30%, 1 at 0%
    bloomPass.strength = baseBloomStrength + t * 0.35;
    vignettePass.uniforms.redTint.value = t * 0.4;
    vignettePass.uniforms.intensity.value = 0.4 + t * 0.3;
  } else {
    bloomPass.strength = baseBloomStrength;
    vignettePass.uniforms.redTint.value = 0.0;
    vignettePass.uniforms.intensity.value = 0.4;
  }
}

function initPostProcessing(renderer, scene, camera) {
  composer = new EffectComposer(renderer);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const resolution = new THREE.Vector2(
    renderer.domElement.clientWidth,
    renderer.domElement.clientHeight
  );
  bloomPass = new UnrealBloomPass(resolution, 0.18, 0.3, 1.18);
  composer.addPass(bloomPass);

  vignettePass = new ShaderPass(VignetteShader);
  composer.addPass(vignettePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);
  fxaaPass = new ShaderPass(FXAAShader);
  composer.addPass(fxaaPass);
  fxaaPass.uniforms.resolution.value.set(1 / composer.readBuffer.width, 1 / composer.readBuffer.height);

  return composer;
}

function hasVisiblePixels(renderer) {
  const gl = renderer.getContext();
  const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
  const pixels = new Uint8Array(4);
  // The first frame is the outdoor main menu, so a completely dark
  // backbuffer is a rendering failure, not the content of an unlit level.
  for (const [x, y] of [[.25,.75],[.75,.7],[.5,.5],[.22,.24],[.78,.26]]) {
    gl.readPixels(Math.floor(x*width), Math.floor(y*height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    if (Math.max(pixels[0], pixels[1], pixels[2]) > 12) return true;
  }
  return false;
}

export function drawCampaignFrame(renderer, scene, camera) {
  if (!composer) {
    renderer.render(scene, camera);
    return;
  }

  if (checkedPresentation) {
    composer.render();
    return;
  }

  const gl = renderer.getContext();
  if (gl.isContextLost() || !gl.drawingBufferWidth || !gl.drawingBufferHeight) return;
  checkedPresentation = true;
  try {
    composer.render();
    if (hasVisiblePixels(renderer)) return;
    if (bloomPass.enabled) {
      bloomSupported = false;
      bloomPass.enabled = false;
      composer.render();
      if (hasVisiblePixels(renderer)) return;
    }
    fxaaPass.enabled = false;
    composer.render();
    if (hasVisiblePixels(renderer)) return;
  } catch (error) {
    console.warn('Arbuz: using direct rendering after a post-processing failure.', error);
  }

  for (const pass of composer.passes) pass.dispose?.();
  composer.dispose();
  composer = bloomPass = vignettePass = fxaaPass = null;
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
}

export function getCampaignRenderMode() {
  if (!composer) return 'compatible';
  if (!fxaaPass.enabled) return 'hdr-no-fxaa';
  return bloomSupported ? 'hdr' : 'hdr-no-bloom';
}

function resizePostProcessing(width, height) {
  if (composer) {
    composer.setSize(width, height);
    if (fxaaPass) fxaaPass.uniforms.resolution.value.set(1 / composer.readBuffer.width, 1 / composer.readBuffer.height);
  }
  if (bloomPass) {
    bloomPass.resolution.set(width, height);
  }
}

function setBloomIntensity(strength) {
  if (bloomPass) {
    bloomPass.strength = strength;
    baseBloomStrength = strength;
  }
}

function setBloomEnabled(enabled) {
  if (bloomPass) {
    const next = enabled && bloomSupported;
    if (next !== bloomPass.enabled) checkedPresentation = false;
    bloomPass.enabled = next;
  }
}

function getComposer() {
  return composer;
}

export { initPostProcessing, resizePostProcessing, setBloomIntensity, setBloomEnabled, getComposer };
