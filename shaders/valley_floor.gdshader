shader_type spatial;
render_mode diffuse_lambert, specular_disabled;
uniform sampler2D grass : source_color, filter_nearest_mipmap, repeat_enable;
uniform bool channel = false;
uniform bool coast_open = false;
uniform float drought = 0.0;
uniform float grove_loss = 0.0;
varying vec2 world_xz;
varying vec2 masks;

void vertex() {
	world_xz = (MODEL_MATRIX * vec4(VERTEX,1.0)).xz;
	vec2 edge = abs(VERTEX.xz) - vec2(51.0,30.0);
	masks.x = 1.0 - smoothstep(0.0,8.0,max(edge.x,edge.y));
	masks.y = 1.0 - smoothstep(5.0,13.0,length(world_xz - vec2(-146.0,-12.0)));
}

#include "res://shaders/forest_shadow.gdshaderinc"
void fragment() {
	if (!channel && world_xz.x > -32. && world_xz.x < -2. && world_xz.y > 18. && world_xz.y < 43.25) discard;
	if (coast_open && world_xz.y > 43.25 && world_xz.x > -28.0) discard;
	vec3 tint = mix(vec3(1.0),vec3(0.82,0.62,0.34),masks.x*drought);
	tint *= mix(vec3(1.0),vec3(0.69,0.56,0.58),masks.y*grove_loss);
	ALBEDO = texture(grass,world_xz*0.25).rgb*tint*forest_shadow(world_xz);
	if(channel) ALBEDO=mix(ALBEDO,vec3(.19,.12,.064)*(.86+.4*ALBEDO.r),1.-smoothstep(.46,.99,COLOR.g));
	ROUGHNESS = 0.95;
}
