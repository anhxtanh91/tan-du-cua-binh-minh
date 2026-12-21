shader_type spatial;
uniform float burn = 0.0;
uniform float phase = 0.0;
void fragment(){
	float height = UV.y;
	float pane = fract(UV.x*6.0);
	float shimmer = 0.96+0.027*sin(TIME*6.1+phase)+0.013*sin(TIME*10.7-phase);
	float core = 1.0-smoothstep(0.01,0.49,abs(height-0.54));
	float glint = 1.0-smoothstep(0.0,0.12,abs(pane+height*0.32-0.43));
	float edge = smoothstep(0.0,0.14,min(pane,1.0-pane));
	ALBEDO = mix(vec3(0.14,0.10,0.056),vec3(0.53,0.38,0.19),edge)+vec3(0.22,0.22,0.18)*glint;
	EMISSION = mix(vec3(1.0,0.29,0.055),vec3(1.0,0.79,0.39),core)*burn*shimmer*(0.42+1.28*core)*mix(0.48,1.0,edge);
	ROUGHNESS = 0.26;
	SPECULAR = 0.64;
}
