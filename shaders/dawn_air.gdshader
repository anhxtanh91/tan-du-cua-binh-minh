shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
uniform vec4 hue : source_color;
uniform float phase;
uniform bool mist = false;
void fragment(){
	float t = TIME*0.21+phase;
	vec2 p = UV*2.0-1.0;
	float fade = 1.0-smoothstep(0.52,1.0,abs(p.y));
	float field;
	if(mist){
		float drift = p.y+0.19*sin(4.0*p.x+t)+0.1*cos(7.0*p.x-t*0.6);
		field = (1.0-smoothstep(0.0,1.0,length(vec2(p.x,drift))))*(0.72+0.18*sin(p.x*8.0+t));
	}else{
		float x = p.x+0.065*sin(t);
		float bands = 0.68+0.18*sin(13.0*x+t)+0.10*cos(29.0*x-t);
		field = (1.0-smoothstep(0.05,0.99,abs(x)))*bands;
	}
	ALBEDO = hue.rgb;
	ALPHA = hue.a*field*fade;
}
