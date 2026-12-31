import { Skia } from '@shopify/react-native-skia';
import { common } from './shaders';

export * from './sceneList';

/**
 * Each scene is computed per pixel, so it is sharp on every screen and weighs nothing to download. `x` runs 0 to 1
 * across, `y` in the same unit downwards. Everything stays dim (or pale, in light themes) so that words read easily.
 */
const SCENE = `
uniform float2 res; uniform float px; uniform float t; uniform float density; uniform float dark; uniform float scene; uniform float veil;
uniform float3 base; uniform float3 warm; uniform float3 cool; uniform float3 dust;
${common}
float fbm(float2 p){ return 0.5*vn(p) + 0.27*vn(p*2.03+7.1) + 0.14*vn(p*4.1+3.7) + 0.09*vn(p*8.3+1.9); }
float disc(float2 p, float r, float e){ return 1.0 - smoothstep(r-e, r+e, length(p)); }
float stars(float2 p, float cs, float seed, float on){ float2 cell = floor(p/cs); float2 r = h2(cell + seed); float k = step(1.0-on, h1(cell*1.7+seed)); float d = length(p - (cell+0.2+0.6*r)*cs); float s = 0.5 + 0.8*r.y*r.y; float tw = 0.62 + 0.38*sin(t*(0.4+1.2*r.x) + r.y*50.0); return (exp(-d*d/(s*s)) + 0.12*exp(-d*d/(s*s*14.0)))*k*tw; }
float moon(float2 p, float r, float e){ return disc(p, r, e) * smoothstep(r*0.90-e, r*0.90+e, length(p - float2(r*0.42, -r*0.20))); }
float box(float2 p, float2 c, float2 h){ float2 d = abs(p-c) - h; return max(d.x, d.y); }
float dome(float2 p, float2 c, float r){ float2 q = p - c; float onion = length(float2(q.x, q.y*0.92)) - r; float tip = abs(q.x) + (q.y + r*1.42)*0.16 - 0.055*r; tip = max(tip, -(q.y + r*1.42)); tip = max(tip, q.y + r*0.6); return max(min(onion, max(tip, q.y)), q.y); }
float minaret(float2 p, float x, float top, float w){ float d = box(p, float2(x, top+1.0), float2(w, 1.0)); d = min(d, box(p, float2(x, top+0.075), float2(w*1.8, 0.006))); d = min(d, box(p, float2(x, top+0.17), float2(w*1.7, 0.005))); d = min(d, dome(p, float2(x, top), w*1.25)); return min(d, box(p, float2(x, top-0.032), float2(0.0012, 0.022))); }
float skyline(float2 p, float g){
  float d = p.y < g-0.6 ? 1.0 : box(p, float2(0.5, g+1.0), float2(2.0, 1.0));
  d = min(d, box(p, float2(0.60, g-0.03), float2(0.24, 0.06))); d = min(d, dome(p, float2(0.60, g-0.09), 0.118)); d = min(d, box(p, float2(0.60, g-0.265), float2(0.0014, 0.03)));
  d = min(d, dome(p, float2(0.43, g-0.085), 0.045)); d = min(d, dome(p, float2(0.77, g-0.085), 0.045));
  d = min(d, minaret(p, 0.325, g-0.33, 0.0115)); d = min(d, minaret(p, 0.885, g-0.40, 0.0125));
  d = min(d, dome(p, float2(0.12, g-0.018), 0.052)); d = min(d, box(p, float2(0.12, g), float2(0.075, 0.022))); d = min(d, minaret(p, 0.215, g-0.15, 0.007));
  return d; }
float arch(float2 p, float w){ float y = p.y; if (y > 0.0) return abs(p.x) - w; float2 q = float2(abs(p.x) + w*0.62, y); return length(q) - w*1.62; }
half4 main(float2 xy){
  float2 p = xy / px; float2 u = xy / res; float asp = res.y / res.x; float2 q = float2(u.x, u.y*asp); float e = 1.4 / res.x * px;
  float3 c = base; float gold = 0.0; float lift = dark > 0.5 ? 1.0 : 0.0;
  if (scene < 1.5) {
    float f = u.y; float3 top = dark > 0.5 ? base*0.6 + float3(0.012, 0.030, 0.046) : mix(base, cool, 0.55); float3 low = dark > 0.5 ? cool*0.95 + warm*0.35 : mix(base, warm, 0.9);
    c = mix(top, mix(cool, top, 0.35*lift), smoothstep(0.0, 0.55, f)); c = mix(c, low, smoothstep(0.45, 0.98, f));
    float2 b = float2(q.x*0.8 + q.y*0.55, q.y*0.8 - q.x*0.55); float band = exp(-pow((b.y - 0.42)*3.1, 2.0)) * fbm(b*4.0 + 3.0); c += lift * band * (cool*0.55 + float3(0.020, 0.022, 0.03));
    float st = stars(p, 19.0, 3.0, 0.34 + 0.3*band) + stars(p, 41.0, 41.0, 0.5); c = mix(c, dark > 0.5 ? float3(0.93, 0.92, 0.86) : dust, clamp(st, 0.0, 1.0) * (1.0 - smoothstep(0.55, 0.86, f)) * (dark > 0.5 ? 0.8 : 0.28));
    float2 m = q - float2(0.80, 0.315); float hal = exp(-dot(m, m)*26.0); c += lift*hal*(warm*0.55 + 0.012); c = mix(c, dark > 0.5 ? float3(0.93, 0.84, 0.64) : dust, moon(m, 0.066, e)*(dark > 0.5 ? 0.92 : 0.5));
    float g = asp - 0.235; float far = q.y - (g - 0.03 - 0.05*vn(float2(q.x*5.0, 2.0)) - 0.02*vn(float2(q.x*17.0, 5.0))); c = mix(c, mix(c, base*0.6, lift*0.5 + 0.10*(1.0-lift)), smoothstep(-e, e, far));
    float d = skyline(q, g); float3 wall = dark > 0.5 ? base*0.45 + cool*0.10 : mix(base, cool, 0.4) * 0.91; float in_ = 1.0 - smoothstep(-e, e, d); c = mix(c, wall, in_);
    c = mix(c, dust, exp(-abs(d)/(e*0.9)) * 0.42 * smoothstep(g+0.02, g-0.05, q.y));
    float2 wq = float2(mod(q.x - 0.36, 0.048) - 0.024, q.y - (g - 0.022)); float win = 1.0 - smoothstep(-e, e, arch(wq, 0.0075)); win *= step(q.y, g+0.012) * step(0.37, q.x) * step(q.x, 0.83); c = mix(c, dust*1.05, win * in_ * (0.62 + 0.2*sin(t*0.7 + floor(q.x*21.0)*2.0)) * (dark > 0.5 ? 1.0 : 0.5));
  } else if (scene < 2.5) {
    float f = u.y; float3 top = dark > 0.5 ? base*0.7 + cool*0.42 : mix(base, cool, 0.45); float3 low = dark > 0.5 ? warm*1.7 + 0.015 : mix(base, warm, 1.0); c = mix(top, low, smoothstep(0.05, 0.62, f + 0.05*fbm(q*2.0)));
    float st = stars(p, 27.0, 9.0, 0.4); c = mix(c, dust, clamp(st, 0.0, 1.0) * (1.0 - smoothstep(0.25, 0.5, f)) * lift * 0.7);
    float2 m = q - float2(0.76, 0.36); c += lift*warm*exp(-dot(m, m)*9.0)*0.9; c = mix(c, dark > 0.5 ? float3(0.90, 0.76, 0.52) : mix(base, dust, 0.45), disc(m, 0.070, e)*(dark > 0.5 ? 0.34 : 0.6));
    for (int i = 0; i < 5; i++) { float k = float(i); float sc = 1.1 + 0.35*k; float x = q.x*sc + k*3.7; float ridge = asp*(0.545 + 0.095*k) + 0.17*(vn(float2(x*1.5, k)) - 0.5) + 0.05*sin(x*3.1 + k*1.7); float dd = q.y - ridge;
      float sl = vn(float2(x*1.5 + 0.12, k)) - vn(float2(x*1.5 - 0.12, k)); float lit = clamp(0.5 - 2.3*sl, 0.0, 1.0); float3 sand = dark > 0.5 ? mix(base*0.8 + cool*0.22, warm*1.75 + 0.012, lit*(0.95 - 0.13*k)) : mix(mix(base, cool, 0.55)*0.95, mix(base, warm, 1.1), 0.3 + 0.7*lit);
      sand *= 1.0 - (dark > 0.5 ? 0.55 : 0.05)*smoothstep(0.0, 0.5, dd); float rip = sin((dd*120.0 + 6.0*vn(q*7.0 + k))*(1.0+0.1*k)); sand += (dark > 0.5 ? 0.012 : -0.010) * rip * lit * smoothstep(0.0, 0.04, dd); c = mix(c, sand, smoothstep(-e, e, dd)); c = mix(c, dust, exp(-abs(dd)/(e*1.3))*lit*(dark > 0.5 ? 0.38 : 0.3)); }
    gold = 0.5;
  } else if (scene < 3.5) {
    c = dark > 0.5 ? base*0.8 + float3(0.004, 0.012, 0.016) : base; float st = stars(p, 23.0, 5.0, 0.36); c = mix(c, float3(0.9), clamp(st, 0.0, 1.0)*lift*0.65);
    for (int i = 0; i < 3; i++) { float k = float(i); float sway = 0.22*(vn(float2(q.x*1.7 + t*0.035*(1.0+0.4*k), k*9.0 + t*0.02)) - 0.5) + 0.05*sin(q.x*7.0 + t*0.12 + k*2.0); float edge = asp*(0.36 + 0.17*k) + sway + 0.14*k*(q.x - 0.5); float a = edge - q.y; float rays = 0.45 + 0.55*vn(float2(q.x*26.0 + sway*30.0 + t*0.05, k)); float cur = smoothstep(0.0, 0.045, a) * exp(-max(a, 0.0)*(3.0 + 1.2*k)) * rays; float3 hue = k < 0.5 ? cool*2.0 : k < 1.5 ? mix(cool, warm, 0.45)*2.1 : cool*1.5 + float3(0.0, 0.012, 0.028);
      c = dark > 0.5 ? c + hue*cur*0.92 : mix(c, pow(mix(cool, warm, k*0.4), float3(2.6)), cur*0.8); }
    gold = 0.25;
  } else if (scene < 4.5) {
    c = mix(dark > 0.5 ? base*0.7 + cool*0.85 : mix(base, cool, 0.85), base, smoothstep(0.0, 1.05, u.y)); float2 w = mod(q*7.4, 6.2831853) - 250.0; float tt = t*0.30 + 20.0; float2 i2 = w; float cc = 1.0; float inten = 0.0055;
    for (int n = 0; n < 4; n++) { float k = tt*(1.0 - 3.5/float(n+1)); i2 = w + float2(cos(k - i2.x) + sin(k + i2.y), sin(k - i2.y) + cos(k + i2.x)); cc += 1.0/length(float2(w.x/(sin(i2.x+k)/inten), w.y/(cos(i2.y+k)/inten)) + 0.0001); }
    cc = 1.17 - pow(cc/4.0, 1.4); float ca = clamp(pow(abs(cc), 8.0), 0.0, 1.0) * (0.85 - 0.45*u.y); c = dark > 0.5 ? c + ca*(cool*1.25 + warm*0.55) : mix(c, float3(1.0), ca*0.75); c = mix(c, dust, pow(ca, 3.0)*(dark > 0.5 ? 0.34 : 0.10)); gold = 0.3;
  } else if (scene < 5.5) {
    float2 w = q*2.3 + float2(3.0, t*0.004); float2 a = float2(fbm(w), fbm(w + float2(5.2, 1.3))); float2 b2 = float2(fbm(w + 3.4*a + float2(1.7, 9.2)), fbm(w + 3.4*a + float2(8.3, 2.8))); float v = fbm(w + 3.2*b2);
    c = dark > 0.5 ? mix(base*0.8 + cool*0.12, cool*1.35 + base*0.5, smoothstep(0.25, 0.8, v)) : mix(base, mix(base, cool, 0.85)*0.97, smoothstep(0.35, 0.75, v)); float ve = 1.0 - smoothstep(0.0, 0.016 + 0.02*a.x, abs(b2.x - 0.5)); float vf = 1.0 - smoothstep(0.0, 0.010, abs(v - 0.44 - 0.05*a.y)); float sh = 0.45 + 0.55*vn(q*6.0 + float2(t*0.06, 0.0));
    c = mix(c, dust, clamp(ve*0.52 + vf*0.30, 0.0, 1.0) * sh * (dark > 0.5 ? 0.78 : 0.55));
  } else {
    float2 m = float2(q.x - 0.5, q.y - asp*0.40); float glow = exp(-dot(m, m)*3.0) ; c = dark > 0.5 ? base*0.8 + warm*glow*0.7 : mix(base, warm, glow*0.7);
    for (int i = 0; i < 5; i++) { float k = float(i); float w = 0.62 - 0.115*k; float d = arch(m + float2(0.0, 0.10 - 0.055*k), w); float in_ = 1.0 - smoothstep(-e, e, d); float3 deep = dark > 0.5 ? mix(base*0.7 + cool*0.30, cool*0.9 + warm*0.95, k/4.6) : mix(mix(base, cool, 0.55)*0.965, mix(base, warm, 0.75), k/4.6); deep *= 1.0 - (dark > 0.5 ? 0.45 : 0.05)*smoothstep(0.0, -0.10, d)*(1.0 - k/5.0); c = mix(c, deep, in_);
      c = mix(c, dust, (exp(-abs(d)/(e*1.1))*0.62 + exp(-abs(d + 0.017)/(e*0.8))*0.28) * (dark > 0.5 ? 0.75 : 0.6)); }
    float inn = 1.0 - smoothstep(-e, e, arch(m + float2(0.0, -0.12), 0.16)); float2 l = m - float2(0.02*sin(t*0.45)*0.6, -0.035); float ln = exp(-dot(l, l)*170.0); c = dark > 0.5 ? c + ln*(warm*2.4 + 0.02) : mix(c, dust, ln*0.22);
    float cord = (1.0 - smoothstep(0.0, e, abs(m.x - 0.012*sin(t*0.45)*smoothstep(-0.32, -0.05, m.y)))) * step(m.y, -0.065) * step(-0.30, m.y); float2 lb = l*float2(1.0, 0.72); float body = max(abs(lb.x)*1.25 + abs(lb.y)*0.75 - 0.026, abs(lb.y) - 0.026); c = mix(c, dust, (cord*0.6 + (1.0 - smoothstep(-e, e, body))*0.88) * (dark > 0.5 ? 0.9 : 0.6)); gold = 0.35;
    c = mix(c, base*(dark > 0.5 ? 0.7 : 0.985), smoothstep(asp*0.62, asp*1.02, q.y)*0.8);
  }
  if (density > 0.0 && gold > 0.0) { float2 v = p + float2(sin(t*0.05)*14.0, t*3.4) + 9.0*curl(p*0.006 + t*0.01); c = mix(c, dust, clamp(stars(v, 44.0, 71.0, 0.5*density), 0.0, 1.0)*gold); }
  c = mix(c, base, veil); c += (h1(xy + fract(t)) - 0.5) / 255.0; return half4(half3(clamp(c, 0.0, 1.0)), 1.0);
}`;
let made: ReturnType<typeof Skia.RuntimeEffect.Make> = null;
export const sceneEffect = () => { if (!made) { made = Skia.RuntimeEffect.Make(SCENE); if (!made) throw new Error('Scene failed to compile'); } return made; };
