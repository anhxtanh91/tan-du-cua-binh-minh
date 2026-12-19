shader_type spatial;
// Ngọn lửa pixel art: sheet 8 khung ngang, luôn quay về camera, mỗi ngọn lệch pha theo vị trí.
render_mode unshaded, cull_disabled, depth_draw_opaque;

uniform sampler2D sheet : source_color, filter_nearest;
uniform float frames = 8.0;
uniform float fps = 9.0;
uniform float boost = 1.35;

void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec3 wp = NODE_POSITION_WORLD;
	float seed = fract(sin(dot(wp.xz + wp.y, vec2(12.9898, 78.233))) * 43758.5453);
	float f = mod(floor(TIME * fps * (0.85 + 0.3 * seed) + seed * frames), frames);
	vec4 c = texture(sheet, vec2((UV.x + f) / frames, UV.y));
	ALBEDO = c.rgb * boost;
	ALPHA = c.a;
	ALPHA_SCISSOR_THRESHOLD = 0.5;
}
