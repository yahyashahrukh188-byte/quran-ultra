import { Skia } from '@shopify/react-native-skia';

export const common = `
float h1(float2 p){ p = fract(p * float2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float2 h2(float2 p){ float3 q = fract(float3(p.xyx) * float3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(float2 p){ float2 i = floor(p); float2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h1(i), h1(i+float2(1,0)), f.x), mix(h1(i+float2(0,1)), h1(i+float2(1,1)), f.x), f.y); }
float2 curl(float2 p){ float e = 0.12; float a = vn(p+float2(0,e)) - vn(p-float2(0,e)); float b = vn(p+float2(e,0)) - vn(p-float2(e,0)); return float2(a, -b) / (2.0*e); }
`;

/**
 * Atmosphere: a slow mesh gradient, one light, a khatam tessellation that only shows where the light falls on it, and
 * sparse gold dust. Everything is drawn in a single pass on the GPU.
 */
const AMBIENT = `
uniform float2 res; uniform float px; uniform float t; uniform float density; uniform float pattern; uniform float dark; uniform float2 light; uniform float reach; uniform float melt;
uniform float3 base; uniform float3 warm; uniform float3 cool; uniform float3 dust;
${common}
float khatam(float2 p, float s){ float per = 2.8284271 * s; p = mod(p + per*0.5, per) - per*0.5; float a = max(abs(p.x), abs(p.y)) - s; float b = (abs(p.x)+abs(p.y))*0.70710678 - s; return abs(min(a, b)); }
half4 main(float2 xy){
  float2 p = xy / px; float2 u = xy / res; float asp = res.y / res.x;
  float2 q = float2(u.x, u.y*asp);
  float2 l = float2(light.x, light.y*asp) + 0.03*float2(sin(t*0.11), cos(t*0.09));
  float g = exp(-dot(q-l, q-l) / (reach*reach));
  float g2 = exp(-dot(q-float2(1.0-light.x, light.y*asp+0.75), q-float2(1.0-light.x, light.y*asp+0.75)) * 2.6);
  float fold = vn(q*2.1 + float2(t*0.012, -t*0.009));
  float3 c = base; c = mix(c, warm, clamp(g*(0.62+0.5*fold), 0.0, 1.0)); c = mix(c, cool, clamp(g2*(0.55+0.6*fold), 0.0, 1.0)*0.9); float2 l3 = float2(light.x + 0.18*sin(t*0.05), asp*0.86 + 0.06*cos(t*0.07)); c = mix(c, mix(warm, cool, 0.4), clamp(exp(-dot(q-l3, q-l3)*5.0)*(0.25+0.5*fold), 0.0, 1.0)*0.6);
  if (pattern > 0.0) {
    float s = 23.0; float d = khatam(p, s); float d2 = khatam(p, s*0.82);
    float ln = smoothstep(0.75, 0.0, d) + 0.35*smoothstep(0.6, 0.0, d2);
    float lit = pow(clamp(g*1.25, 0.0, 1.0), 1.6) * (0.35 + 0.65*vn(p*0.02 + t*0.03));
    c = mix(c, dust, ln * lit * pattern * (dark > 0.5 ? 0.30 : 0.34));
  }
  if (density > 0.0) {
    for (int k = 0; k < 2; k++) {
      float fk = float(k); float cs = 34.0 + fk*27.0;
      float2 v = p + float2(sin(t*0.05+fk)*14.0, t*(3.2+2.4*fk)) + 9.0*curl(p*0.006 + fk*5.0 + t*0.01);
      float2 cell = floor(v/cs); float2 r = h2(cell + fk*71.0); float on = step(1.0 - density*0.62, h1(cell*1.7 + fk*13.0));
      float2 c0 = (cell + 0.18 + 0.64*r)*cs; float dd = length(v-c0); float size = 0.42 + 0.75*r.y*(0.6+0.6*fk);
      float tw = 0.45 + 0.55*sin(t*(0.5+r.x) + r.y*40.0);
      float a = (exp(-dd*dd/(size*size)) + 0.10*exp(-dd*dd/(size*size*16.0))) * on * tw * (0.25 + 0.75*g);
      c = mix(c, dark > 0.5 ? dust*1.15 : dust, clamp(a, 0.0, 1.0)*(dark > 0.5 ? 0.85 : 0.6));
    }
  }
  c = mix(c, base, melt * smoothstep(0.45, 0.98, u.y));
  c += (h1(xy + fract(t)) - 0.5) / 255.0 * (1.0 - melt * smoothstep(0.9, 1.0, u.y));
  return half4(half3(c), 1.0);
}`;

/**
 * The opening. Every grain has a home inside the lettering; a curling wind carries it there, holds, then carries it
 * away. `form` gathers and `away` disperses, both 0 to 1.
 */
const SPLASH = `
uniform float2 res; uniform float px; uniform float t; uniform float form; uniform float away; uniform float4 box; uniform float2 maskSize; uniform shader mask;
${common}
float3 metal(float v){ float3 a = float3(0.20,0.135,0.05); float3 b = float3(0.66,0.51,0.265); float3 c = float3(0.90,0.77,0.52); float3 d = float3(1.0,0.965,0.87);
  return v < 0.4 ? mix(a, b, v/0.4) : v < 0.75 ? mix(b, c, (v-0.4)/0.35) : mix(c, d, clamp((v-0.75)/0.25, 0.0, 1.0)); }
half4 main(float2 xy){
  float2 p = xy / px; float2 b0 = box.xy / px; float2 bs = box.zw / px;
  float3 col = float3(0.0);
  float2 n = (p - b0) / bs; float along = clamp(0.6*n.x + 0.4*vn(p*0.02), 0.0, 1.0);
  float gather = smoothstep(0.0, 1.0, clamp(form*1.55 - along*0.55, 0.0, 1.0)); float loose = 1.0 - gather;
  float gone = smoothstep(0.0, 1.0, clamp(away*1.5 - along*0.5, 0.0, 1.0));
  float2 outBy = max(abs(p - (b0 + bs*0.5)) - bs*0.5, 0.0); bool near = max(outBy.x, outBy.y) < 12.0 + 130.0*max(loose, gone);
  float2 w1 = float2(0.0); float2 w2 = float2(0.0);
  if (near && loose > 0.002) w1 = curl(p*0.0085 + t*0.10) * 44.0;
  if (near && gone > 0.002) w2 = curl(p*0.0075 + 6.3 + t*0.12) * 52.0;
  if (near) for (int k = 0; k < 4; k++) {
    float fk = float(k); float cs = 1.55 + 0.31*fk;
    float turn = 0.45*(fk-1.5); float2 v1 = float2(w1.x*cos(turn)-w1.y*sin(turn), w1.x*sin(turn)+w1.y*cos(turn)); float2 v2 = float2(w2.x*cos(turn)-w2.y*sin(turn), w2.x*sin(turn)+w2.y*cos(turn));
    float2 q = p - v1*loose*(0.7+0.35*fk) - float2(0.0, 26.0*loose*(fk-1.2)) - (v2 + float2(70.0, -46.0)*(0.5+0.4*fk)) * gone * (0.55+0.3*fk);
    float2 cell = floor(q/cs); float2 r = h2(cell + fk*113.0); float2 home = (cell + 0.2 + 0.6*r)*cs;
    float seed = h1(cell*1.31 + fk*29.0);
    float2 own = (h2(cell*1.9 + fk*57.0) - 0.5) * 2.0; own *= dot(own, own);
    float2 m = (home + own * (loose*(34.0+30.0*seed) + gone*(46.0+54.0*seed)) - b0) / bs; if (m.x < 0.0 || m.y < 0.0 || m.x > 1.0 || m.y > 1.0) continue;
    half4 s = mask.eval(m * maskSize); if (s.r < 0.35) continue;
    half gx = mask.eval((m + float2(0.004, 0.0)) * maskSize).g - mask.eval((m - float2(0.004, 0.0)) * maskSize).g;
    half gy = mask.eval((m + float2(0.0, 0.0065)) * maskSize).g - mask.eval((m - float2(0.0, 0.0065)) * maskSize).g;
    float here = smoothstep(seed*0.62, seed*0.62+0.30, form*1.05 - 0.10*float(s.b)) * (1.0 - smoothstep(seed*0.55, seed*0.55+0.42, gone*1.02));
    float sweep = exp(-pow((m.x + 0.35*m.y) - (t*0.42 - 0.62), 2.0) * 26.0);
    float lightv = 0.40 - 1.15*float(gy) - 0.55*float(gx) + 0.20*(seed-0.5) + 0.42*sweep;
    float glint = step(0.975, seed) * (0.5+0.5*sin(t*5.0 + r.x*60.0));
    float d = length(q - home); float size = 0.50 + 0.34*r.y; float a = exp(-d*d/(size*size));
    float v = clamp(lightv + glint*0.55, 0.05, 1.0);
    col = max(col, metal(v) * a * here * (0.55 + 0.5*v) * (1.0 + 0.5*loose));
  }
  float env = smoothstep(0.0, 0.16, form) * (1.0 - smoothstep(0.55, 1.0, away));
  for (int j = 0; j < 2; j++) {
    float fj = float(j); float cs = 13.0 + 11.0*fj;
    float2 v = p - curl(p*0.006 + fj*4.0 + t*0.08)*42.0 + float2(-9.0*t, 5.0*t)*(0.4+0.4*fj); float2 cell = floor(v/cs); float2 r = h2(cell + fj*37.0);
    float hz = exp(-pow(abs((p.y - (b0.y+bs.y*0.5)) / (bs.y*0.85)), 2.0));
    float on = step(1.0 - 0.50*hz*(0.35 + 0.65*max(loose, gone)), h1(cell*2.3 + fj)); float dd = length(v - (cell+0.2+0.6*r)*cs); float size = 0.45 + 0.8*r.x*r.x;
    col += metal(0.45+0.5*r.y) * exp(-dd*dd/(size*size)) * on * env * (0.35+0.65*sin(t*1.6 + r.x*50.0)*sin(t*1.6 + r.x*50.0));
  }
  float2 cc = (p - (b0 + bs*0.5)) / bs; col += float3(0.052, 0.039, 0.018) * exp(-dot(cc, cc)*3.2) * gather * (1.0-gone);
  col += (h1(xy) - 0.5) / 255.0;
  return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;

/** A small breath of gold when something is kept. `k` runs 0 to 1. */
const BURST = `
uniform float2 res; uniform float px; uniform float k; uniform float3 dust;
${common}
half4 main(float2 xy){
  float2 c = res*0.5/px; float2 p = xy/px - c; float a = 0.0; float e = 1.0 - pow(1.0-k, 3.0);
  for (int i = 0; i < 26; i++) { float fi = float(i); float2 r = h2(float2(fi, 7.0)); float th = 6.2831853*(fi/26.0) + r.x; float d = (8.0 + 24.0*r.y)*e;
    float2 q = float2(cos(th), sin(th))*d + float2(0.0, 9.0*k*k*r.x); float s = (0.9 + 0.8*r.x)*(1.0-0.5*k); float l = length(p-q); a += exp(-l*l/(s*s)) * (1.0-smoothstep(0.35+0.4*r.y, 1.0, k)); }
  a = clamp(a, 0.0, 1.0)*step(0.001, k); return half4(half3(dust)*a, a);
}`;
const make = (src: string) => { const e = Skia.RuntimeEffect.Make(src); if (!e) throw new Error('Shader failed to compile'); return e; };
let ambient: ReturnType<typeof make> | null = null, splash: ReturnType<typeof make> | null = null, burst: ReturnType<typeof make> | null = null;
export const ambientEffect = () => (ambient ??= make(AMBIENT));
export const splashEffect = () => (splash ??= make(SPLASH));
export const burstEffect = () => (burst ??= make(BURST));
