shader_type canvas_item;
uniform sampler2D original : source_color, filter_linear, repeat_disable;
uniform vec4 region = vec4(0.,0.,1.,1.);
vec3 old(vec2 pixel){
	return texture(original,pixel/vec2(2048.,1152.)).rgb;
}
void fragment(){
	vec2 uv=region.xy+UV*region.zw;
	vec3 ink=texture(TEXTURE,uv).rgb;
	vec2 paper_uv=1.-abs(mod(uv*vec2(6.,4.),2.)-1.);
	vec3 paper=old(vec2(49.,610.)+paper_uv*vec2(127.,120.));
	float value=dot(ink,vec3(.299,.587,.114));
	vec3 wash=paper*(.16+.93*value);
	if(ink.b>ink.r+.09){
		wash=mix(vec3(.16,.24,.24),paper,smoothstep(.22,.81,value)*.94);
	}else if(ink.g>ink.r+.035){
		wash*=vec3(.81,1.08,.88);
	}
	vec2 p=uv*vec2(1887.,2047.);
	// Reuse the engraved title and compass in the open sea west of Peacehaven.
	if(p.x<410. && p.y<419.){
		wash=paper;
		if(p.y>34. && p.y<101. && p.x>27. && p.x<401.)
			wash=old(vec2(641.,18.)+(p-vec2(27.,34.))*vec2(2.04,2.02));
		if(p.x>53. && p.x<353. && p.y>115. && p.y<395.)
			wash=old(vec2(45.,54.)+p-vec2(53.,115.));
	}
	float border=min(min(UV.x,1.-UV.x)*region.z, min(UV.y,1.-UV.y)*region.w*1.085)/region.w;
	wash*=.78+.22*smoothstep(0.,.065,border);
	if(border<.008 || (border>.014 && border<.018))wash=vec3(.22,.13,.07);
	COLOR=vec4(wash,1.);
}
