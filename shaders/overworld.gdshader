shader_type canvas_item;
// Nền thế giới mở Aethelgard: đọc lưới biome (1 ô = 16px), vẽ texture theo loại đất với mép răng cưa
// tự nhiên, viền tối 1px ở ranh giới (đường, bờ nước, chân núi), nước động, vách núi và bóng đổ.

uniform sampler2D biome : filter_nearest;
uniform sampler2D grass_tex : filter_nearest, repeat_enable;
uniform sampler2D atlas : filter_nearest, repeat_enable;
uniform sampler2D road_sdf : filter_linear;
uniform sampler2D biome_hi : filter_nearest;   // 1 ô = cell/2
uniform vec2 grid_origin;
uniform vec2 grid_size;
uniform float cell = 16.0;

varying vec2 wpos;

const int SEA = 0; const int GRASS = 1; const int FOREST = 2; const int MOUNTAIN = 3; const int DARK = 4;
const int DARK_MTN = 5; const int WATER = 6; const int RIFT = 7; const int SAND = 8; const int ROAD = 9;
const int COBBLE = 10; const int WALL = 11; const int SWAMP = 12; const int SWAMP_WATER = 13; const int BRIDGE = 14;
const int PLATEAU = 15; const int BATTLE = 16; const int MUSHROOM = 17; const int DEADFOREST = 18; const int VOID = 19;
const int BLACKROCK = 20; const int CRATER = 21; const int SNOW = 22; const int ROCKY = 23; const int SWAMP_FOREST = 24;
const int DARK_WATER = 25;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
	vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

const float HC = 8.0;

ivec2 cell_of(vec2 w) { return ivec2(floor((w - grid_origin) / HC)); }

bool inside(ivec2 c) { return c.x >= 0 && c.y >= 0 && c.x < int(grid_size.x) * 2 && c.y < int(grid_size.y) * 2; }

// R = biome (có ROAD/BRIDGE), G = nền thật dưới đường, B = vật liệu đường
int raw_bio(vec2 w) {
	ivec2 c = cell_of(w);
	if (!inside(c)) return SEA;
	return int(texelFetch(biome_hi, c, 0).r * 255.0 + 0.5);
}

int base_at(ivec2 c) {
	if (!inside(c)) return SEA;
	vec4 t = texelFetch(biome_hi, c, 0);
	int r = int(t.r * 255.0 + 0.5);
	return r == BRIDGE ? BRIDGE : int(t.g * 255.0 + 0.5);
}

vec2 jit(vec2 w) {
	vec2 q = floor(w / 2.0) * 2.0;   // răng cưa theo khối 2px cho hợp pixel art
	return q + (vec2(vnoise(q / 53.0), vnoise(q / 53.0 + 17.3)) - 0.5) * 34.0
		+ (vec2(vnoise(q / 13.0 + 3.1), vnoise(q / 13.0 + 9.7)) - 0.5) * 8.0;
}

// chọn biome theo "phiếu" song tuyến của 4 ô quanh điểm -> mép cong mềm, không góc vuông
int soft_bio(vec2 p) {
	vec2 g = (p - grid_origin) / HC - 0.5;
	ivec2 c0 = ivec2(floor(g));
	vec2 f = fract(g);
	int b0 = base_at(c0); int b1 = base_at(c0 + ivec2(1, 0));
	int b2 = base_at(c0 + ivec2(0, 1)); int b3 = base_at(c0 + ivec2(1, 1));
	float w0 = (1.0 - f.x) * (1.0 - f.y); float w1 = f.x * (1.0 - f.y);
	float w2 = (1.0 - f.x) * f.y; float w3 = f.x * f.y;
	float s0 = w0 + (b1 == b0 ? w1 : 0.0) + (b2 == b0 ? w2 : 0.0) + (b3 == b0 ? w3 : 0.0);
	float s1 = w1 + (b0 == b1 ? w0 : 0.0) + (b2 == b1 ? w2 : 0.0) + (b3 == b1 ? w3 : 0.0);
	float s2 = w2 + (b0 == b2 ? w0 : 0.0) + (b1 == b2 ? w1 : 0.0) + (b3 == b2 ? w3 : 0.0);
	float s3 = w3 + (b0 == b3 ? w0 : 0.0) + (b1 == b3 ? w1 : 0.0) + (b2 == b3 ? w2 : 0.0);
	int best = b0; float bs = s0;
	if (s1 > bs) { best = b1; bs = s1; }
	if (s2 > bs) { best = b2; bs = s2; }
	if (s3 > bs) { best = b3; }
	return best;
}

// vote mượt 3x3 ô (lều bán kính 1.5 ô): bo tròn bậc thang của lưới
int smooth_bio(vec2 p) {
	vec2 g = (p - grid_origin) / HC - 0.5;
	ivec2 c0 = ivec2(floor(g + 0.5)) - ivec2(1);
	int lab[9]; float wt[9];
	for (int k = 0; k < 9; k++) {
		ivec2 c = c0 + ivec2(k % 3, k / 3);
		vec2 d = abs(vec2(c) - g);
		wt[k] = max(0.0, 1.5 - d.x) * max(0.0, 1.5 - d.y);
		lab[k] = base_at(c);
	}
	int best = lab[4]; float bs = -1.0;
	for (int k = 0; k < 9; k++) {
		float sc = 0.0;
		for (int m = 0; m < 9; m++) sc += lab[m] == lab[k] ? wt[m] : 0.0;
		if (sc > bs) { bs = sc; best = lab[k]; }
	}
	return best;
}

int fix_bridge(int j, vec2 w, int r) {
	if (r == BRIDGE) return r;
	if (j == BRIDGE) return base_at(cell_of(w));
	return j;
}

// bản chính xác (cho ô đang vẽ và viền)
int bio(vec2 w) { int r = raw_bio(w); if (r == BRIDGE) return r; return fix_bridge(smooth_bio(jit(w)), w, r); }
// bản nhanh (cho các phép thử xa: bờ nước, vách, bóng)
int bio_f(vec2 w) { int r = raw_bio(w); if (r == BRIDGE) return r; return fix_bridge(soft_bio(jit(w)), w, r); }

// khoảng cách có dấu tới mép đường (px), âm = trên đường
float road_d(vec2 w) {
	vec2 uv = (w - grid_origin) / (grid_size * cell);
	return (texture(road_sdf, uv).r * 255.0 - 64.0) * 0.5;
}

int road_mat(vec2 w) {
	ivec2 c = cell_of(w);
	if (!inside(c)) return 0;
	return int(texelFetch(biome_hi, c, 0).b * 255.0 + 0.5);
}

bool is_water(int b) { return b == SEA || b == WATER || b == SWAMP_WATER || b == DARK_WATER; }
bool is_high(int b) { return b == MOUNTAIN || b == DARK_MTN || b == SNOW || b == WALL; }

int layer(int b) {
	if (is_water(b) || b == RIFT || b == VOID || b == CRATER) return 0;
	if (b == ROAD || b == COBBLE || b == BRIDGE) return 2;
	if (is_high(b)) return 3;
	return 1;
}

vec3 atl(int row, vec2 w, float cell_sz) {
	vec2 c = floor((w + (vec2(vnoise(w / 31.0), vnoise(w / 31.0 + 5.0)) - 0.5) * 40.0) / cell_sz);
	vec2 off = floor(vec2(hash(c), hash(c + 3.7)) * 256.0);
	ivec2 t = ivec2(mod(w + off, 256.0));
	return texelFetch(atlas, t + ivec2(0, row * 256), 0).rgb;
}

// lặp soi gương (không có đường nối) cho đất và đá cuội từ bộ tile
vec3 atl_m(int row, vec2 w) {
	vec2 m = mod(w + vec2(37.0, 91.0), 512.0);
	ivec2 t = ivec2(min(m, vec2(511.0) - m));
	return texelFetch(atlas, t + ivec2(0, row * 256), 0).rgb;
}

vec3 grass(vec2 w) {
	vec2 c = floor((w + (vec2(vnoise(w / 37.0), vnoise(w / 37.0 + 9.0)) - 0.5) * 60.0) / 384.0);
	vec2 off = floor(vec2(hash(c + 1.3), hash(c + 7.1)) * vec2(2048.0, 1408.0));
	// lặp kiểu soi gương: không có đường nối thẳng ở mép ảnh
	vec2 m = mod(w + off, vec2(4096.0, 2816.0));
	ivec2 t = ivec2(min(m, vec2(4095.0, 2815.0) - m));
	return texelFetch(grass_tex, t, 0).rgb;
}

vec3 water(vec2 w, int b) {
	vec3 deep = vec3(0.26, 0.36, 0.62);
	vec3 mid = vec3(0.31, 0.54, 0.70);
	vec3 hi = vec3(0.55, 0.78, 0.80);
	if (b == SWAMP_WATER) { deep = vec3(0.18, 0.28, 0.22); mid = vec3(0.24, 0.36, 0.25); hi = vec3(0.39, 0.50, 0.36); }
	if (b == DARK_WATER) { deep = vec3(0.13, 0.11, 0.20); mid = vec3(0.24, 0.17, 0.33); hi = vec3(0.45, 0.26, 0.56); }
	// gần bờ: nông + bọt
	bool near = false; bool shore = false;
	for (int i = 0; i < 4; i++) {
		vec2 d = vec2(float(i == 0) - float(i == 1), float(i == 2) - float(i == 3));
		if (!is_water(bio(w + d * 5.0))) shore = true;
		if (!is_water(bio_f(w + d * 22.0))) near = true;
	}
	vec3 col = (b == SEA && !near) ? deep : mid;
	float t = TIME;
	float wv = vnoise(vec2(w.x / 16.0 + t * 0.35, floor(w.y / 3.0) * 0.9));
	if (wv > 0.80) col = mix(col, hi, 0.6);
	if (shore) {
		float f = vnoise(w / 5.0 + vec2(t * 0.8, 0.0));
		col = f > 0.45 ? vec3(0.86, 0.92, 0.88) : hi;
		if (b == DARK_WATER) col = f > 0.5 ? vec3(0.72, 0.38, 0.88) : hi;
	}
	return col;
}

vec3 ground(int b, vec2 w) {
	float big = vnoise(w / 180.0);
	if (b == GRASS) return grass(w);
	if (b == FOREST) return grass(w) * vec3(0.80, 0.88, 0.80);
	if (b == PLATEAU) return grass(w) * vec3(1.12, 1.03, 0.72);
	if (b == MUSHROOM) return grass(w) * vec3(0.86, 0.72, 1.02);
	if (b == ROCKY) return vnoise(w / 14.0) > 0.55 ? atl(2, w, 160.0) : grass(w) * vec3(0.95, 0.95, 0.85);
	if (b == SAND) return atl(1, w, 160.0);
	if (b == ROAD) return atl_m(0, w);
	if (b == BRIDGE) {
		vec3 c = mod(floor(w.y), 6.0) < 1.0 ? vec3(0.29, 0.20, 0.14) : (mod(floor(w.y), 6.0) < 2.0 ? vec3(0.60, 0.45, 0.31) : vec3(0.51, 0.38, 0.26));
		if (hash(vec2(floor(w.y / 6.0), floor(w.x / 22.0))) > 0.8) c *= 0.88;
		return c;
	}
	if (b == COBBLE) return atl_m(5, w);
	if (b == WALL) return atl_m(5, w) * 0.78;
	if (b == MOUNTAIN) return atl(2, w, 200.0) * mix(0.82, 1.08, big);
	if (b == SNOW) return atl(6, w, 200.0);
	if (b == DARK) return atl(3, w, 200.0);
	if (b == DEADFOREST) return atl(3, w, 200.0) * vec3(0.92, 0.88, 0.85);
	if (b == DARK_MTN) return atl(8, w, 200.0) * mix(0.7, 1.0, big);
	if (b == SWAMP) return atl(4, w, 200.0);
	if (b == SWAMP_FOREST) return atl(4, w, 200.0) * vec3(0.85, 0.92, 0.85);
	if (b == BATTLE) return vnoise(w / 40.0) > 0.62 ? atl(7, w, 200.0) : mix(atl_m(0, w), grass(w), 0.35) * 0.9;
	if (b == BLACKROCK) return atl(8, w, 200.0);
	return vec3(0.0);
}

vec2 road_grad(vec2 w) {
	return vec2(road_d(w + vec2(3.0, 0.0)) - road_d(w - vec2(3.0, 0.0)), road_d(w + vec2(0.0, 3.0)) - road_d(w - vec2(0.0, 3.0)));
}

// hướng dọc đường (không phụ thuộc dấu): trục chính của tensor cấu trúc quanh điểm
vec2 road_tangent(vec2 w) {
	vec3 j = vec3(0.0);
	for (int i = 0; i < 4; i++) {
		vec2 o = vec2(float(i == 0) - float(i == 1), float(i == 2) - float(i == 3)) * 7.0;
		vec2 g = road_grad(w + o);
		j += vec3(g.x * g.x, g.x * g.y, g.y * g.y);
	}
	float th = 0.5 * atan(2.0 * j.y, j.x - j.z);   // hướng pháp tuyến
	return vec2(-sin(th), cos(th));
}

vec3 flagstone(vec2 w) {
	float row = floor(w.y / 14.0);
	float x = w.x + (mod(row, 2.0) < 1.0 ? 0.0 : 11.0);
	vec2 id = vec2(floor(x / 22.0), row);
	vec2 f = vec2(mod(x, 22.0), mod(w.y, 14.0));
	if (f.x < 1.0 || f.y < 1.0) return vec3(0.30, 0.28, 0.27);
	float h = hash(id);
	vec3 c = mix(vec3(0.58, 0.55, 0.50), vec3(0.70, 0.66, 0.58), h);
	if (f.y < 2.0 || f.x < 2.0) c *= 1.12;
	if (f.y > 12.0) c *= 0.82;
	if (hash(floor(w / 2.0)) > 0.93) c *= 0.9;
	return c;
}

// vật liệu: 1 đất, 2 đá lát (làng), 3 sỏi (núi), 4 ván gỗ (đầm), 5 đá đen (Bóng Tối), 6 đá phiến (thành phố)
vec3 road_surface(int m, vec2 w, float d, float e) {
	vec3 c;
	if (m == 2) {
		c = atl_m(5, w);
	} else if (m == 6) {
		c = atl_m(5, w);
	} else if (m == 3) {
		c = atl_m(9, w);   // sỏi dăm từ bộ tile mở rộng của bạn
		if (e > -3.0) c *= 0.88;
	} else if (m == 4) {
		vec2 t = road_tangent(w);
		float u = dot(w, t);
		float k = floor(u / 7.0);
		float fu = mod(u, 7.0);
		c = mix(vec3(0.47, 0.34, 0.22), vec3(0.58, 0.43, 0.29), hash(vec2(k, 2.0)));
		if (fu < 1.2) c = vec3(0.22, 0.15, 0.11);
		else if (fu < 2.2) c *= 1.12;
		if (e > -3.5) c = vec3(0.33, 0.23, 0.16);   // dầm hai bên
		if (e > -3.5 && mod(u, 42.0) < 4.0) c = vec3(0.25, 0.17, 0.12);   // cọc
	} else if (m == 5) {
		vec3 dd = atl_m(0, w);
		c = vec3(dot(dd, vec3(0.333))) * vec3(0.62, 0.56, 0.74);
		if (hash(floor(w / 3.0) + 1.7) > 0.985) c = vec3(0.62, 0.35, 0.78);
		if (e > -3.0) c *= 0.8;
	} else {
		c = atl_m(0, w);
		// vệt bánh xe
		if (abs(d + 11.0) < 1.2 && vnoise(w / 13.0) > 0.32) c *= 0.92;
		// cỏ mọc lốm đốm giữa đường
		if (abs(d + 20.0) < 3.5 && vnoise(w / 6.0 + 2.0) > 0.7) c = grass(w) * 0.95;
	}
	return c;
}

void fragment() {
	vec2 w = floor(wpos) + 0.5;
	int b = bio(w);
	// chuyển dần giữa hai vùng đất cùng lớp (cỏ -> đất tối, cỏ -> cát...): dải ~60px,
	// màu pha dần + mảng loang theo khóm, không còn cắt thẳng
	int bt = -1;
	float tmix = 0.0;
	// uốn lượn ranh giới lớn (bỏ đường thẳng của đa giác vùng)
	vec2 wv = (vec2(vnoise(w / 150.0 + 1.3), vnoise(w / 150.0 + 6.1)) - 0.5) * 150.0
		+ (vec2(vnoise(w / 45.0 + 2.2), vnoise(w / 45.0 + 8.4)) - 0.5) * 50.0;
	if (layer(b) == 1) {
		int bw = bio_f(w + wv);
		if (bw != b && layer(bw) == 1 && !is_high(bw)) b = bw;
		for (int k = 0; k < 8; k++) {
			float a = float(k) * 0.7854 + 0.39;
			int n = bio_f(w + vec2(cos(a), sin(a)) * (k % 2 == 0 ? 30.0 : 80.0));
			if (n != b && layer(n) == 1 && !is_high(n)) { bt = n; tmix += k % 2 == 0 ? 0.17 : 0.08; }
		}
		if (bt >= 0) {
			float cl = vnoise(w / 7.0 + 3.0) * 0.65 + vnoise(w / 2.5 + 11.0) * 0.35;
			if (cl < tmix * 0.9) { int t = b; b = bt; bt = t; }
		}
	}
	vec3 col;
	if (is_water(b)) {
		col = water(w, b);
	} else if (b == RIFT || b == CRATER) {
		// vực: tối dần, mép có ánh tím le lói
		bool edge = false;
		for (int i = 0; i < 4; i++) {
			vec2 d = vec2(float(i == 0) - float(i == 1), float(i == 2) - float(i == 3));
			int n = bio_f(w + d * 6.0);
			if (n != RIFT && n != CRATER) edge = true;
		}
		col = vec3(0.04, 0.03, 0.06);
		if (bio_f(w + vec2(0.0, -8.0)) != b && bio_f(w + vec2(0.0, -8.0)) != RIFT) col = vec3(0.23, 0.20, 0.18);  // vách
		float g = vnoise(w / 9.0 + vec2(0.0, TIME * 0.5));
		if (edge && g > 0.62) col = vec3(0.45, 0.22, 0.60);
		if (!edge && hash(floor(w / 3.0) + floor(TIME * 2.0)) > 0.997) col = vec3(0.72, 0.38, 0.88);
	} else if (b == VOID) {
		float s = vnoise(w / 14.0 + vec2(TIME * 0.3, -TIME * 0.2));
		col = mix(vec3(0.10, 0.04, 0.16), vec3(0.45, 0.20, 0.62), smoothstep(0.45, 0.9, s));
		if (s > 0.86) col = vec3(0.86, 0.76, 0.95);
	} else {
		col = ground(b, w);
		if (bt >= 0) col = mix(col, ground(bt, w), tmix * 0.45);
		// vách núi: mặt đứng tối ở phía dưới khối núi
		if (is_high(b)) {
			int d1 = bio_f(w + vec2(0.0, 5.0));
			int d2 = bio_f(w + vec2(0.0, 12.0));
			if (!is_high(d1) || !is_high(d2)) {
				col *= (mod(floor(w.x / 3.0), 3.0) < 1.0) ? 0.55 : 0.68;
				if (b == WALL) col = atl_m(5, w) * 0.6;
			}
			int u = bio(w + vec2(0.0, -2.0));
			if (!is_high(u)) col = mix(col, vec3(1.0), 0.18);
		} else {
			// bóng đổ phía nam núi/tường
			if (is_high(bio_f(w + vec2(0.0, -10.0))) || is_high(bio_f(w + vec2(3.0, -16.0)))) col *= 0.72;
		}
	}
	// viền tối 1px ở ranh giới (lớp cao hơn vẽ viền)
	int ly = layer(b);
	for (int i = 0; i < 4; i++) {
		vec2 d = vec2(float(i == 0) - float(i == 1), float(i == 2) - float(i == 3));
		int n = bio(w + d);
		if (n != b && layer(n) < ly) {
			col = ly == 3 ? vec3(0.13, 0.11, 0.18) : vec3(0.24, 0.21, 0.30);
			break;
		}
	}
	// đường: trường khoảng cách mượt, mép mềm có viền 1px
	if (!is_water(b) && !is_high(b) && b != RIFT && b != VOID && b != CRATER && b != BRIDGE) {
		float d = road_d(w);
		if (d < 9.0) {
			int m = road_mat(jit(w + wv + (vec2(vnoise(w / 6.0 + 4.0), vnoise(w / 6.0 + 9.0)) - 0.5) * 40.0));
			if (m > 0) {
				bool straight = m == 4;
				float e = d + (straight ? (vnoise(w / 9.0) - 0.5) * 1.5 : (vnoise(w / 7.0) - 0.5) * 5.0 + (vnoise(w / 2.5) - 0.5) * 1.5);
				// mép giao cỏ/đường: khóm cỏ lấn vào đường, vụn đất văng ra cỏ (không viền cứng)
				float blade = vnoise(vec2(w.x / 2.2, w.y / 6.5) + 31.0) + (hash(vec2(floor(w.x), 7.0)) - 0.5) * 0.25;
				vec3 grass_c = col;
				if (e < -4.5) {
					col = road_surface(m, w, d, e);
				} else if (e < 0.0) {
					// dải 4px trong mép đường: cỏ mọc lấn theo khóm, bóng dưới khóm cỏ
					if (!straight && blade > 0.5 - e * 0.12) {
						col = grass_c * (blade > 0.75 ? 1.06 : 0.9);
					} else {
						col = road_surface(m, w, d, e) * (e > -1.5 ? 0.86 : 0.93);
					}
				} else if (e < 6.0) {
					// ngoài mép: cỏ sẫm hơn chút sát đường, lấm tấm vụn đất/đá
					if (e < 2.0) col *= 0.92;
					if (hash(floor(w / 2.0) + float(m)) > 0.955 - (6.0 - e) * 0.006) col = road_surface(m, w, d, -6.0) * 0.95;
				}
			}
		}
	}
	COLOR = vec4(col, 1.0);
}
