export function Ground() {
  // Ground plane removed — canvas is transparent so the website's CSS white
  // background shows through. This gives a pixel-perfect white match with
  // the rest of the site — no WebGL vs CSS white colour mismatch.
  return null;
}
