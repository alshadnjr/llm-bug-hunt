let answer;

/** Asked once, before downloading any 3D code. Some browsers and work laptops switch 3D off. */
export function has3D() {
  if (answer === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    answer = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // hand it straight back
  }
  return answer;
}
