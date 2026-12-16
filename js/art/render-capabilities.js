// Three uses RGBA16F for the composer and PMREM. Check a real
// framebuffer rather than assuming the extension alone is sufficient.
export function canRenderHalfFloat(gl) {
  if (gl.isContextLost()) return false;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  if (!texture || !framebuffer) {
    if (texture) gl.deleteTexture(texture);
    if (framebuffer) gl.deleteFramebuffer(framebuffer);
    return false;
  }
  const oldTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);
  const oldDraw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
  const oldRead = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  try {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 2, 2, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  } finally {
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, oldDraw);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, oldRead);
    gl.bindTexture(gl.TEXTURE_2D, oldTexture);
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
  }
}
