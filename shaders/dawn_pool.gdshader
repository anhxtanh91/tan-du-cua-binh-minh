shader_type spatial;
render_mode cull_disabled;
uniform sampler2D blossom : source_color, filter_nearest;
void fragment(){
	vec2 p = floor(UV * vec2(260.,156.))/vec2(260.,156.);
	vec2 q = p*2.-1.;
	float r = length(q)+0.018*sin(21.*q.x+12.*q.y)+0.015*sin(18.*q.y);
	if (r>1.) discard;
	float t = TIME;
	float w = sin(84.*p.y+t*1.5+sin(p.x*15.))+0.55*sin(p.y*142.-t*2.+p.x*12.);
	vec3 c = mix(vec3(0.022,0.121,0.157),vec3(0.11,0.42,0.37),smoothstep(0.5,0.96,r));
	vec2 mirror = vec2((p.x-0.23)*1.45+0.012*w,p.y*1.45+0.16+0.018*w);
	vec4 petals = texture(blossom,clamp(mirror,vec2(0.),vec2(1.)));
	c = mix(c,petals.rgb*vec3(0.77,0.81,0.88),petals.a*0.54);
	float glint = smoothstep(1.31,1.54,w)*smoothstep(0.12,0.57,p.y);
	c += vec3(0.52,0.62,0.56)*glint;
	c = mix(c,vec3(0.27,0.26,0.14),smoothstep(0.92,0.99,r));
	ALBEDO = c;
	ROUGHNESS = 0.42;
}
