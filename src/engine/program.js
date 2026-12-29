// A program for the graphics card from its two shaders, for code that draws with WebGL2 itself (the map, the face's dots).
//   program(gl, vertex, fragment)   throws with the compiler's words when a shader is wrong; when the phone has just taken the
//                                   graphics memory away it says nothing: the page starts anew once it is back (webglcontextrestored)
export function program(gl, vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
