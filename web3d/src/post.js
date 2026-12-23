// Hậu kỳ kiểu Octopath (chuyển từ shaders/hd2d_3d_dof.gdshader): tilt-shift DoF hai đầu màn hình,
// bloom ấm nhẹ, bụi nắng lơ lửng, tông màu rừng, vignette. Chạy sau OutputPass nên làm việc trên màu sRGB như bản Godot.
import * as THREE from 'three';

export const OctoShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    px: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    forest_depth: { value: 1 },
    daylight: { value: 1 },
    focus_y: { value: 0.56 },
    focus_band: { value: 0.15 },
    dof_strength: { value: 1.35 },
    bloom_strength: { value: 0.22 },
    bloom_threshold: { value: 0.8 },
    vignette_strength: { value: 0.36 },
    warmth: { value: 0.04 },
    mote_intensity: { value: 0.7 },
    grade_tint: { value: new THREE.Vector3(1.02, 1.0, 0.92) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, forest_depth, daylight, focus_y, focus_band, dof_strength, bloom_strength, bloom_threshold,
      vignette_strength, warmth, mote_intensity;
    uniform vec2 px;
    uniform vec3 grade_tint;
    varying vec2 vUv;
    float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 tap(vec2 uv){ return texture2D(tDiffuse, clamp(uv, vec2(0.002), vec2(0.998))).rgb; }
    void main(){
      vec2 uv = vUv;
      // Godot SCREEN_UV có y = 0 ở đỉnh màn hình
      float sy = 1.0 - uv.y;
      float dy = abs(sy - focus_y);
      float fg_boost = sy > focus_y ? 1.25 : 0.82;
      float coc = smoothstep(focus_band, focus_band + 0.32, dy) * fg_boost * dof_strength;
      vec3 base_col = texture2D(tDiffuse, uv).rgb;
      vec3 col = base_col;
      if (coc > 0.015 || bloom_strength > 0.005) {
        vec2 r = px * (1.6 + 1.8 * coc);
        vec3 a = tap(uv + r), b = tap(uv - r), c = tap(uv + vec2(r.x, -r.y)), d = tap(uv - vec2(r.x, -r.y));
        // thêm một vòng mẫu xa hơn cho bokeh mềm hơn ở hai đầu màn hình
        vec2 r2 = r * 2.2;
        vec3 e = tap(uv + vec2(r2.x, 0.0)), f = tap(uv - vec2(r2.x, 0.0)), g = tap(uv + vec2(0.0, r2.y)), h = tap(uv - vec2(0.0, r2.y));
        vec3 soft = (a + b + c + d) * 0.16 + (e + f + g + h) * 0.09;
        col = mix(base_col, soft, clamp(coc, 0.0, 0.82));
        vec3 peak = max(max(a, b), max(c, d));
        float lum = max(peak.r, max(peak.g, peak.b));
        col += peak * smoothstep(bloom_threshold, 1.08, lum) * bloom_strength * 0.48;
      }
      float sun_diag = 1.0 - smoothstep(0.05, 0.75, uv.x * 0.75 + sy * 0.62);
      col += vec3(1.0, 0.86, 0.62) * sun_diag * max(warmth, 0.0) * 0.10;
      if (mote_intensity > 0.01) {
        vec2 grid_uv = vec2(uv.x, sy) * vec2(22.0, 12.0);
        grid_uv.x -= uTime * 0.16;
        grid_uv.y -= sin(uTime * 0.4 + uv.x * 4.0) * 0.22 + uTime * 0.06;
        vec2 cell = floor(grid_uv);
        vec2 fr = fract(grid_uv) - 0.5;
        float rnd = hash21(cell);
        if (rnd > 0.82) {
          vec2 drift = vec2(sin(uTime * 0.9 + rnd * 17.0), cos(uTime * 1.1 + rnd * 23.0)) * 0.20;
          float dd = length(fr - drift);
          float twinkle = 0.5 + 0.5 * sin(uTime * 2.4 + rnd * 31.0);
          col += vec3(1.0, 0.90, 0.64) * (1.0 - smoothstep(0.01, 0.10, dd)) * twinkle * mote_intensity * 0.45;
        }
      }
      if (forest_depth > 0.001) {
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float shadow = 1.0 - smoothstep(0.12, 0.58, luma);
        vec3 cool = mix(vec3(0.84, 0.97, 1.12), vec3(0.83, 0.89, 1.01), daylight);
        vec3 lit = mix(vec3(0.93, 1.02, 1.08), vec3(1.04, 1.0, 0.90), daylight);
        vec3 toned = mix(col, vec3(luma), 0.14) * mix(lit, cool, shadow);
        col = mix(col, toned, forest_depth);
      }
      col *= grade_tint;
      col = pow(clamp(col, 0.0, 1.0), vec3(1.04));
      vec2 vc = uv - 0.5;
      float vig = 1.0 - dot(vc * vec2(1.15, 1.32), vc * vec2(1.15, 1.32)) * vignette_strength * 1.65;
      col *= clamp(vig, 0.48, 1.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
};
