shader_type spatial;
render_mode unshaded, cull_disabled;
varying vec2 sea;
void vertex(){
 sea = (MODEL_MATRIX * vec4(VERTEX,1.)).xz;
 VERTEX.y += 0.045*sin(sea.x*2.+sea.y*4.+TIME)+.04*cos(sea.y*2.5-TIME);
}
void fragment(){
 vec2 p=floor(sea*16.)/16.;
 float v=sin(p.y*7.+sin(p.x*2.2+TIME)*1.5+TIME*1.7)+cos(p.y*11.-TIME*1.4+p.x*1.2)+sin(p.x*4.+p.y*3.+TIME);
 float a=smoothstep(0.,8.,p.y-28.);
 vec3 c=mix(vec3(.16,.43,.41),vec3(.035,.16,.22),a);
 c+=vec3(.04,.09,.10)*floor(v*2.)*.4;
 if(v>2.42)c+=vec3(.31,.42,.37);
 float light=exp(-abs(p.x+17.+v*.58)*.64)*smoothstep(.15,2.,v);
 ALBEDO=c+light*vec3(.69,.39,.11);
}
