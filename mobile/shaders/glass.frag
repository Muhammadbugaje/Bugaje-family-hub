#version 460 core
#include <flutter/runtime_effect.glsl>
precision highp float;
// Liquid glass for Android. The pane is a thick lens: flat in the middle, curved at its rim, so what is behind bends and gathers at the edge.
uniform vec2 uSize;      // the picture behind, in pixels (set by the engine)
uniform vec4 uPane;      // left, top, width, height of the glass
uniform float uRound;    // corner radius
uniform float uBand;     // how wide the curved rim is
uniform float uBend;     // how strongly the rim bends the light
uniform float uSoft;     // how much the middle is frosted
uniform float uDark;     // 1 on a dark page
uniform vec4 uTint;
uniform sampler2D uBack; // the picture behind (set by the engine)
out vec4 fragColor;

float pane(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
vec3 look(vec2 px) {
  vec2 uv = clamp(px / uSize, vec2(0.001), vec2(0.999));
#ifdef IMPELLER_TARGET_OPENGLES
  uv.y = 1.0 - uv.y;
#endif
  return texture(uBack, uv).rgb;
}
void main() {
  vec2 px = FlutterFragCoord().xy, half_ = uPane.zw * 0.5, p = px - uPane.xy - half_;
  float d = pane(p, half_, uRound);
  vec2 e = vec2(1.0, 0.0);
  vec2 n = vec2(pane(p + e.xy, half_, uRound) - pane(p - e.xy, half_, uRound), pane(p + e.yx, half_, uRound) - pane(p - e.yx, half_, uRound));
  n = n / max(length(n), 0.0001);
  float k = clamp(1.0 + d / uBand, 0.0, 1.0);              // 0 inside, 1 on the very edge
  float lens = 1.0 - sqrt(max(0.0, 1.0 - k * k));          // the side of a round bead
  vec2 bend = -n * lens * uBend;
  // A soft, turning handful of looks: frosts the middle and stays clearer at the rim.
  vec3 c = vec3(0.0); float w = 0.0, soft = uSoft * (1.0 - 0.65 * k);
  for (int i = 0; i < 18; i++) {
    float f = (float(i) + 0.5) / 18.0, a = float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * soft; float g = 1.0 - 0.55 * f;
    vec2 at = px + bend + o;
    c += vec3(look(at + bend * 0.07).r, look(at).g, look(at - bend * 0.07).b) * g; w += g;   // the colours part a little where it bends most
  }
  c /= w;
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(grey), c, 1.35);
  c = mix(c, uTint.rgb, uTint.a);
  // Light from above, caught on the rim, with a fainter answer from below.
  float top = max(0.0, dot(n, normalize(vec2(-0.45, -1.0)))), low = max(0.0, dot(n, normalize(vec2(0.45, 1.0))));
  float line = smoothstep(-2.6, -0.4, d) , glow = k * k * k;
  c += line * (0.16 + 0.62 * top + 0.34 * low) * mix(0.9, 0.55, uDark) + glow * (0.10 * top + 0.05 * low);
  c -= glow * 0.05 * (1.0 - top);
  fragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
