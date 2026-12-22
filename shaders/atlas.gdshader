shader_type spatial;
render_mode cull_disabled;
uniform sampler2D atlas:filter_nearest,repeat_disable;
uniform sampler2D grass:source_color,filter_nearest,repeat_enable;
uniform sampler2D dirt:source_color,filter_nearest,repeat_enable;
uniform sampler2D rock:source_color,filter_nearest,repeat_enable;
uniform sampler2D timber:source_color,filter_nearest,repeat_enable;
uniform vec2 center;
varying vec2 p;
varying vec3 data;
varying float elevation;
void vertex(){
 p=VERTEX.xz+center;
 data=textureLod(atlas,(p+vec2(464.5,296.5))/vec2(1176.,1272.),0.).rgb*255.;
 elevation=(data.r-24.)/12.;
 if(data.b>225. && data.g<102.) elevation=0.;
 VERTEX.y=elevation-.055;
}
void fragment(){
 if (p.y < -126.75 && p.y > -235. && p.x > -165. && p.x < 63.) discard;
 vec2 uv=floor(p*11.)/11.;
 vec3 lawn=texture(grass,uv/3.5).rgb;
 vec3 stone=texture(rock,uv/4.).rgb;
 vec3 ground=lawn*mix(vec3(.93,1.,.79),vec3(.48,.69,.48),smoothstep(65.,97.,data.b)*(1.-smoothstep(108.,135.,data.b)));
 if(data.b>128. && data.b<175.)ground=mix(lawn,stone,.64);
 if(data.b>=175.)ground=mix(ground,stone,.92);
 vec3 road=texture(dirt,uv/3.2).rgb*vec3(1.,.87,.68);
 float shore=44.-.0061*(p.x+154.)*(p.x+154.)+1.4*sin((p.x+154.)/9.);
 if(p.x>-191. && p.x< -110. && p.y>shore-5.5 && p.y<shore+1.0)
    ground=mix(ground,texture(dirt,uv/3.).rgb*vec3(1.17,1.05,.88),smoothstep(shore-5.5,shore-3.,p.y));
 float edge=fract(sin(dot(uv,vec2(19.23,7.86)))*5331.);
 ground=mix(road,ground,smoothstep(66.,95.,data.g+edge*10.));
 if(data.b>218. && data.g<100.)ground=texture(timber,uv/vec2(3.,1.3)).rgb*vec3(1.,.79,.51);
 if(data.b>175. && data.b<222. && data.g<109.)ground=stone*.48;
 ALBEDO=ground;
 ROUGHNESS=1.;
}
