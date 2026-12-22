shader_type spatial;
render_mode cull_disabled;
uniform sampler2D track:source_color,repeat_enable,filter_nearest;
uniform float width_m;
varying vec2 world;
void vertex(){world=(MODEL_MATRIX*vec4(VERTEX,1.)).xz;}
void fragment(){
 vec2 p=floor(world*9.)/9.;
 float edge=abs(UV.x-.5)*2.;
 float noise=fract(sin(dot(p,vec2(12.99,78.23)))*4375.1);
 if(edge>.91+.05*sin(p.x*3.+p.y*2.)+.04*noise)discard;
 vec3 dirt=texture(track,vec2(fract(UV.y/width_m),UV.x)).rgb;
 float rut=abs(abs(UV.x-.5)-.204+.007*sin(UV.y*2.));
 ALBEDO=dirt*mix(.64,1.,smoothstep(.012,.035,rut))*(1.-.27*smoothstep(.72,.96,edge));
 ROUGHNESS=1.;
}
