shader_type canvas_item;
uniform int shot = 0;
uniform float magnification = 1.0;

// Move vertices after pixel snapping so subpixel movement remains smooth.
void vertex() {
	vec2 center = vec2(240.0,135.0);
	VERTEX = center + (VERTEX-center)*magnification;
}

float falloff(vec2 p) {
	return 1.0 - smoothstep(0.0, 1.0, dot(p,p));
}

void fragment() {
	vec2 p = UV * vec2(480.0,270.0);
	vec3 c = COLOR.rgb;
	float t = TIME;
	float violet = smoothstep(0.05,0.31,c.b-c.g);
	float gold = smoothstep(0.11,0.52,c.r-c.b)*smoothstep(0.18,0.62,c.g);
	if (shot == 0) {
		vec2 q = p-vec2(160.0,44.0);
		float vortex = falloff(q/vec2(81.0,61.0));
		float wave = sin(dot(q,vec2(cos(t*1.9),sin(t*1.9)))*0.13+length(q)*0.20-t);
		c += vec3(0.65,0.28,1.0)*violet*(vortex*(0.2+0.17*wave)+0.09*(1.0+sin(t*2.3+p.y*0.07)));
	} else if (shot == 1) {
		float sparks = sin(t*5.1+p.y*0.16+p.x*0.06)*0.12+sin(t*7.4-p.x*0.21)*0.07;
		c += vec3(1.0,0.53,0.1)*gold*smoothstep(0.54,0.90,c.r)*(0.22+sparks);
	} else if (shot == 2) {
		float sun = falloff((p-vec2(279.0,76.0))/vec2(95.0,53.0));
		float blade = falloff((p-vec2(202.0,24.0))/vec2(15.0,36.0));
		float glint = 1.0-smoothstep(0.0,10.0,abs(p.y-70.0+fract(t*0.25)*112.0));
		c += vec3(1.0,0.74,0.32)*sun*(0.1+0.06*sin(t*1.55));
		c += vec3(1.0,0.94,0.73)*blade*glint*smoothstep(0.32,0.68,c.r)*0.64;
	} else if (shot == 3) {
		vec2 d = p-vec2(239.5,35.5);
		float r = length(d);
		float corona = smoothstep(20.4,22.8,r)*(1.0-smoothstep(23.0,51.0,r));
		float ray = sin(d.x*0.29+t*0.71)*sin(d.y*0.37-t*0.47);
		c += vec3(0.93,0.69,1.0)*corona*(0.073+0.039*ray+0.026*sin(t*1.8));
		float plume = smoothstep(97.0,222.0,p.y);
		float flame = 0.18*sin(p.y*0.18+t*5.3+p.x*0.12)+0.11*sin(p.x*0.32-t*7.2);
		c += vec3(1.0,0.53,0.14)*gold*plume*(0.17+flame);
		float crack = falloff((p-vec2(233.0,238.0))/vec2(92.0,45.0));
		c += vec3(0.55,0.26,0.9)*crack*(0.035+violet*0.42)*(0.58+0.42*sin(p.y*0.14+t*2.7));
	} else {
		vec2 q = p-vec2(190.0,115.0);
		float swirl = falloff(q/24.0);
		vec2 axis = vec2(cos(t*2.6),sin(t*2.6));
		float wave = sin(dot(q,axis)*0.34+length(q)*0.45-t*2.0);
		float surge = 0.5+0.5*sin(t*1.8-p.x*0.038+p.y*0.021);
		c += vec3(0.60,0.25,1.0)*violet*(0.22*surge+swirl*(0.26+0.22*wave));
		float bow = falloff((p-vec2(107.0,124.0))/vec2(35.0,66.0));
		float hammer = falloff((p-vec2(439.0,121.0))/vec2(31.0,30.0));
		c += vec3(1.0,0.72,0.22)*gold*(bow*(0.26+0.18*sin(t*2.2+p.y*0.09))+hammer*(0.24+0.2*sin(t*1.65)));
		float blade = falloff((p-vec2(338.0,115.0))/vec2(24.0,37.0));
		float glint = max(0.0,1.0-abs(fract(t*0.17)*125.0-p.y+55.0)/7.0);
		c += vec3(0.65,0.85,1.0)*blade*glint*smoothstep(0.48,0.84,c.g)*0.42;
	}
	COLOR.rgb = c;
}
