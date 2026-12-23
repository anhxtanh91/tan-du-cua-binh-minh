shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
varying vec2 sea;
void vertex(){
 sea = VERTEX.xz + vec2(126.,340.);
 VERTEX.y += 0.045*sin(sea.x*2.+sea.y*4.+TIME)+.04*cos(sea.y*2.5-TIME);
}
void fragment(){
 if(sea.y< -126.75 && sea.y> -235. && sea.x> -165. && sea.x<63.) discard;
 vec2 p=floor(sea*16.)/16.;
 float ripple=sin(p.x*1.3+p.y*.87+TIME*.5)*.38+sin(p.y*2.1-p.x*.9-TIME*.6)*.27;
 p.y+=ripple;
 float v=sin(p.y*7.+sin(p.x*2.2+TIME)*1.5+TIME*1.7)+cos(p.y*11.-TIME*1.4+p.x*1.2)+sin(p.x*4.+p.y*3.+TIME);
 float a=smoothstep(0.,8.,p.y-28.);
 vec3 c=mix(vec3(.045,.20,.21),vec3(.024,.12,.16),a);
 c+=vec3(.02,.045,.05)*floor(v*2.)*.32;
 if(v>2.65)c+=vec3(.24,.32,.28);
 float light=exp(-abs(p.x+17.+v*.58)*.64)*smoothstep(.15,2.,v);
 ALBEDO=c+light*vec3(.34,.21,.08);
 ROUGHNESS=.82;
}
