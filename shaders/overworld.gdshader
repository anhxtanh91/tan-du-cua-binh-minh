shader_type canvas_item;
// Nền thế giới mở Aethelgard: đọc lưới biome (1 ô = 16px), vẽ texture theo loại đất với mép răng cưa
// tự nhiên, viền tối 1px ở ranh giới (đường, bờ nước, chân núi), nước động, vách núi và bóng đổ.

uniform sampler2D biome : filter_nearest;
uniform sampler2D grass_tex : filter_nearest, repeat_enable;
uniform sampler2D atlas : filter_nearest, repeat_enable;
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

int raw_bio(vec2 w) {
	ivec2 c = ivec2(floor((w - grid_origin) / cell));
	if (c.x < 0 || c.y < 0 || c.x >= int(grid_size.x) || c.y >= int(grid_size.y)) return SEA;
	return int(texelFetch(biome, c, 0).r * 255.0 + 0.5);
}

vec2 jit(vec2 w) {
	vec2 q = floor(w / 2.0) * 2.0;   // răng cưa theo khối 2px cho hợp pixel art
	return w + (vec2(vnoise(q / 23.0), vnoise(q / 23.0 + 17.3)) - 0.5) * 18.0
		+ (vec2(vnoise(q / 6.0 + 3.1), vnoise(q / 6.0 + 9.7)) - 0.5) * 4.0;
}

int bio(vec2 w) {
	// cầu giữ mép thẳng (không răng cưa)
	int r = raw_bio(w);
	if (r == BRIDGE) return r;
	int j = raw_bio(jit(w));
	if (j == BRIDGE) return r;
	return j;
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

vec3 grass(vec2 w) {
	vec2 c = floor((w + (vec2(vnoise(w / 37.0), vnoise(w / 37.0 + 9.0)) - 0.5) * 60.0) / 384.0);
	vec2 off = floor(vec2(hash(c + 1.3), hash(c + 7.1)) * vec2(2048.0, 1408.0));
	ivec2 t = ivec2(mod(w + off, vec2(2048.0, 1408.0)));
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
		if (!is_water(bio(w + d * 7.0))) shore = true;
		if (!is_water(bio(w + d * 22.0))) near = true;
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
	if (b == ROAD) return atl(0, w, 160.0);
	if (b == BRIDGE) {
		vec3 c = mod(floor(w.y), 6.0) < 1.0 ? vec3(0.29, 0.20, 0.14) : (mod(floor(w.y), 6.0) < 2.0 ? vec3(0.60, 0.45, 0.31) : vec3(0.51, 0.38, 0.26));
		if (hash(vec2(floor(w.y / 6.0), floor(w.x / 22.0))) > 0.8) c *= 0.88;
		return c;
	}
	if (b == COBBLE) return atl(5, w, 4096.0);
	if (b == WALL) return atl(5, w, 4096.0) * 0.78;
	if (b == MOUNTAIN) return atl(2, w, 200.0) * mix(0.82, 1.08, big);
	if (b == SNOW) return atl(6, w, 200.0);
	if (b == DARK) return atl(3, w, 200.0);
	if (b == DEADFOREST) return atl(3, w, 200.0) * vec3(0.92, 0.88, 0.85);
	if (b == DARK_MTN) return atl(8, w, 200.0) * mix(0.7, 1.0, big);
	if (b == SWAMP) return atl(4, w, 200.0);
	if (b == SWAMP_FOREST) return atl(4, w, 200.0) * vec3(0.85, 0.92, 0.85);
	if (b == BATTLE) return vnoise(w / 40.0) > 0.62 ? atl(7, w, 200.0) : mix(atl(0, w, 200.0), grass(w), 0.35) * 0.9;
	if (b == BLACKROCK) return atl(8, w, 200.0);
	return vec3(0.0);
}

void fragment() {
	vec2 w = floor(wpos) + 0.5;
	int b = bio(w);
	vec3 col;
	if (is_water(b)) {
		col = water(w, b);
	} else if (b == RIFT || b == CRATER) {
		// vực: tối dần, mép có ánh tím le lói
		bool edge = false;
		for (int i = 0; i < 4; i++) {
			vec2 d = vec2(float(i == 0) - float(i == 1), float(i == 2) - float(i == 3));
			int n = bio(w + d * 6.0);
			if (n != RIFT && n != CRATER) edge = true;
		}
		col = vec3(0.04, 0.03, 0.06);
		if (bio(w + vec2(0.0, -8.0)) != b && bio(w + vec2(0.0, -8.0)) != RIFT) col = vec3(0.23, 0.20, 0.18);  // vách
		float g = vnoise(w / 9.0 + vec2(0.0, TIME * 0.5));
		if (edge && g > 0.62) col = vec3(0.45, 0.22, 0.60);
		if (!edge && hash(floor(w / 3.0) + floor(TIME * 2.0)) > 0.997) col = vec3(0.72, 0.38, 0.88);
	} else if (b == VOID) {
		float s = vnoise(w / 14.0 + vec2(TIME * 0.3, -TIME * 0.2));
		col = mix(vec3(0.10, 0.04, 0.16), vec3(0.45, 0.20, 0.62), smoothstep(0.45, 0.9, s));
		if (s > 0.86) col = vec3(0.86, 0.76, 0.95);
	} else {
		col = ground(b, w);
		// vách núi: mặt đứng tối ở phía dưới khối núi
		if (is_high(b)) {
			int d1 = bio(w + vec2(0.0, 5.0));
			int d2 = bio(w + vec2(0.0, 12.0));
			if (!is_high(d1) || !is_high(d2)) {
				col *= (mod(floor(w.x / 3.0), 3.0) < 1.0) ? 0.55 : 0.68;
				if (b == WALL) col = atl(5, w, 4096.0) * 0.6;
			}
			int u = bio(w + vec2(0.0, -2.0));
			if (!is_high(u)) col = mix(col, vec3(1.0), 0.18);
		} else {
			// bóng đổ phía nam núi/tường
			if (is_high(bio(w + vec2(0.0, -10.0))) || is_high(bio(w + vec2(3.0, -16.0)))) col *= 0.72;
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
	COLOR = vec4(col, 1.0);
}
