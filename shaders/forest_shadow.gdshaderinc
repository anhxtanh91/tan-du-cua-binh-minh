// Continuous canopy shade across trail and floor. No zone-local offsets.
vec3 forest_shadow(vec2 world) {
	float woods = smoothstep(21.0,48.0,length(world));
	vec2 q = world*vec2(0.69,0.54);
	float gaps = sin(q.x+0.71*q.y) + 0.73*cos(q.y*1.9-q.x*0.42);
	gaps += 0.39*sin(q.x*3.1+q.y*2.3+0.18*sin(TIME*0.48));
	float shade = (1.0-smoothstep(-1.25,0.32,gaps))*woods;
	return mix(vec3(1.0),vec3(0.64,0.72,0.85),shade);
}
