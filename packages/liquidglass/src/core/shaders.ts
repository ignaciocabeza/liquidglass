// The liquid glass, as two WebGL 1 fragment shaders. `GROUND` paints the world
// under the glass: a soft three-colour gradient (or the page's backdrop picture), with whatever the surface
// painted on top of it (pictures, video, timeline clips) as one texture.
// `GLASS` draws one island of drops at a time: rounded boxes joined by a smooth
// minimum, so drops that come near each other run together like liquid. Each
// kind of glass bends the world behind it in its own way.

/** The most drops one island can hold (a uniform array, so a fixed size). More are left out, with a warning. */
export const MOST = 16;
/** How far a drop's shadow and blur reach, in CSS pixels. */
export const REACH = 26;
export const KINDS = { glass: 0, lens: 1, clear: 2, frost: 3, thread: 4, text: 5 } as const;
export type Kind = keyof typeof KINDS;

const WORLD = `precision highp float;
uniform vec2 V; uniform float S;
uniform vec3 G0; uniform vec3 G1; uniform vec3 G2;
uniform sampler2D layer; uniform float hasLayer;
uniform sampler2D backdrop; uniform float hasBackdrop; uniform vec2 BOFF; uniform vec2 BVP; uniform vec2 BIMG; uniform vec4 BVEIL;
#define PX (.75/S)
float box(vec2 p,vec4 b,float m){float r=min(min(b.z,b.w),m);vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 world(vec2 p){
vec3 c;
// A page backdrop: one picture behind the whole page, seen through this surface at its place on the screen
// (BOFF), covering the viewport (BVP) like background-size: cover.
if(hasBackdrop>.5){vec2 q=p+BOFF;float k=max(BVP.x/BIMG.x,BVP.y/BIMG.y);c=texture2D(backdrop,clamp(((q-BVP*.5)/k+BIMG*.5)/BIMG,0.,1.)).rgb;c=mix(c,BVEIL.rgb,BVEIL.a);}
else{float t=clamp(.66*p.x/V.x+.34*p.y/V.y,0.,1.);c=mix(mix(G0,G1,smoothstep(0.,.55,t)),G2,smoothstep(.4,1.,t));}
if(hasLayer>.5){vec2 u=p/V;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 k=texture2D(layer,u);c=c*(1.-k.a)+k.rgb;}}
return c;}
vec2 at(){return vec2(gl_FragCoord.x,V.y*S-gl_FragCoord.y)/S;}
`;

export const GROUND = `${WORLD}void main(){gl_FragColor=vec4(world(at()),1.);}`;

/**
 * Frost reads the world blurred. This draws it small, one texel for every SOFT_STEP CSS pixels (S is
 * 1/SOFT_STEP here), each texel the average of 4x4 points over its square, so fine detail (a page of
 * small text) is averaged, not picked up here and there; BLUR then softens it.
 */
export const SOFT_STEP = 4;
export const SHRINK = `${WORLD}void main(){vec2 p=at();vec3 c=vec3(0.);
for(int i=0;i<4;i++)for(int j=0;j<4;j++)c+=world(p+(vec2(float(i),float(j))-1.5)*${SOFT_STEP}.*.25);
gl_FragColor=vec4(c/16.,1.);}`;

/** One pass of a Gaussian blur (deviation SIGMA texels) along DIR (one texel, in texture units). */
export const BLUR = `precision mediump float;
uniform sampler2D src; uniform vec2 CS; uniform vec2 DIR; uniform float SIGMA;
void main(){vec2 u=gl_FragCoord.xy/CS;vec3 c=vec3(0.);float t=0.;
for(int i=-6;i<=6;i++){float x=float(i);float w=exp(-x*x/(2.*SIGMA*SIGMA));c+=texture2D(src,u+DIR*x).rgb*w;t+=w;}
gl_FragColor=vec4(c/t,1.);}`;

export const GLASS = `${WORLD}
uniform vec4 b[${MOST}]; uniform vec4 m[${MOST}]; uniform float n,k,kind,clock; uniform vec3 flood;
uniform vec3 ACC; uniform vec3 DNG; uniform vec3 THR; uniform vec3 SHD; uniform float MILK; uniform float SOLID; uniform vec3 SOLIDC; uniform float CONTRAST; uniform vec3 EDGE;
// LDIR: where the light comes from (it turns toward the pointer while you use the glass).
// GLOW: light from within after a press: x, y, how far it has spread, how bright.
uniform vec2 LDIR; uniform vec4 GLOW;
// THICK: 0 for small glass up to 1 for big glass (menus, sidebars), which reads as a thicker material:
// deeper shadow, stronger lensing, softer scatter, and colour from nearby content spilling onto it.
uniform float THICK;
// DIM: how much clear glass dims bright pictures under it and around it, 0 to 1. Full for small
// controls, so their symbols stay legible; none for big glass and frames around content, which show
// the picture as it is.
uniform float DIM;
// Text made of glass: its letters, drawn soft (blurred) into GLYPH over GBOX (x, y, width, height in
// CSS pixels); the edge is where the blur is half, GSPREAD how far the blur reaches.
uniform sampler2D glyph; uniform vec4 GBOX; uniform float GSPREAD;
// The world blurred, for frost (see SHRINK and BLUR): SOFT is the CSS size the texture covers, from the
// bottom left. Without it (hasSoft 0) frost averages a few points of the sharp world instead.
uniform sampler2D soft; uniform float hasSoft; uniform vec2 SOFT;
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
// A drop's m.w holds 2 when it is pale, plus how far it has materialized (0 to 1);
// m.y holds 2 when it magnifies, plus how far it has turned danger red.
float pale(float w){return step(1.5,w);}
float red(float y){return y-2.*step(1.5,y);}
// How materialized the glass is here: the level of the nearest drop. Glass appears and leaves by
// bending light more or less, not by fading. Also: whether that drop magnifies, and its centre.
float level(vec2 p,out vec2 cen,out float mag){float best=1e9,lv=1.;cen=b[0].xy;mag=0.;for(int i=0;i<${MOST};i++){if(float(i)>=n)break;float di=box(p,b[i],m[i].z);if(di<best){best=di;lv=m[i].w-2.*pale(m[i].w);cen=b[i].xy;mag=step(1.5,m[i].y);}}return lv;}
#define BUSYGAIN 5.
vec3 frosted(vec2 p){return texture2D(soft,vec2(p.x,V.y-p.y)/SOFT).rgb;}
// How busy the ground is around p (pictures, video): the shadow grows there and stays light on plain ground.
// Frost reads it from the blurred world: points of the sharp one trace fine detail (text) in the shadow as copies.
float busy(vec2 p){bool f0=hasSoft>.5&&kind>2.5&&kind<3.5;vec2 r=vec2(9.,0.);
float a=lum(f0?frosted(p-r):world(p-r)),c=lum(f0?frosted(p+r):world(p+r)),e=lum(f0?frosted(p-r.yx):world(p-r.yx)),f=lum(f0?frosted(p+r.yx):world(p+r.yx));
float u=(a+c+e+f)*.25;return clamp((abs(a-u)+abs(c-u)+abs(e-u)+abs(f-u))*(f0?BUSYGAIN:2.5),0.,1.);}
// Tinted glass: the colour becomes a tone that follows the brightness behind it, with a little of the
// content's own colour coming through, like coloured glass, instead of a flat fill.
vec3 tint(vec3 c,vec2 p){vec3 w=world(p);float L=lum(w);return clamp(c*(.74+.5*L)+(w-vec3(L))*.16,0.,1.);}
// How milky the glass is: a fixed amount, or (MILK<0) following how light the ground behind it is, like Apple's regular glass.
float milk(vec3 c){return MILK<0.?mix(.3,1.,smoothstep(.12,.6,dot(c,vec3(.3,.55,.15)))):MILK;}
float join(float a,float b){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float map(vec2 p){if(kind>4.5){vec2 u=(p-GBOX.xy)/GBOX.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 40.;float a=texture2D(glyph,u).a;return a<.02?40.:(.5-a)*GSPREAD;}
float d=box(p,b[0],m[0].z);for(int i=1;i<${MOST};i++){if(float(i)>=n)break;d=join(d,box(p,b[i],m[i].z));}return d;}
vec3 strong(vec3 c,float a){return clamp(mix(vec3(dot(c,vec3(.3,.55,.15))),c,a),0.,1.);}
vec3 pour(vec3 q,vec2 p,vec4 b,vec4 m){if(m.x<.01)return q;
float y=b.y+b.w+3.-(2.*b.w+6.)*m.x+(1.2+1.8*(1.-m.x))*sin(p.x*.15+m.x*9.+clock*5.)*step(m.x,.995);vec3 c=mix(ACC,DNG,red(m.y));
float d=box(p,b,m.z);vec3 t=tint(c,p)+.08*smoothstep(b.y+4.,b.y-b.w,p.y)+.22*exp(-pow((d+1.)/.8,2.));
return mix(q,t,smoothstep(PX,-PX,d+min(1.5,b.w*.2))*smoothstep(-PX,PX,p.y-y));}
void main(){vec2 p=at();float d=map(p);if(d>${REACH}.)discard;
vec2 cen;float mag;float lv=level(p,cen,mag);
// The drop shadow. Thread glass (a scrollbar thumb, a timeline thread) casts none while it is a line a
// few pixels wide, where a shadow reads as a smudge (Apple's scroll indicators have none); it grows in
// as the thread swells, full once it is pill-sized, so a grown thread is shadowed like a button.
float fat=kind>3.5&&kind<4.5?smoothstep(5.,12.,min(b[0].z,b[0].w)):1.;
float s=smoothstep(15.+10.*THICK,-8.,map(p-vec2(0.,6.+8.*THICK)));float dark=0.;vec3 sh=SHD;
if(s>.01&&d>-PX&&fat>.001){dark=(.13+.17*busy(p))*(1.+.6*THICK)*s*s*lv*fat;sh=mix(SHD,world(p)*.55,.35*THICK);}
// Clear glass over pictures and video dims just around itself, so small controls stay legible.
float halo=0.;if(kind>1.5&&kind<2.5&&hasLayer>.5&&d>-PX)halo=.26*DIM*texture2D(layer,p/V).a*exp(-max(d,0.)/9.)*lv;
if(d>PX){float a=dark+halo*(1.-dark);gl_FragColor=vec4(sh*dark,a);return;}
vec2 g=vec2(map(p+vec2(.7,0.))-map(p-vec2(.7,0.)),map(p+vec2(0.,.7))-map(p-vec2(0.,.7)));g/=max(length(g),.001);
float e=clamp(-d/20.,0.,1.),l=pow(1.-e,2.),a=dot(g,LDIR),rim=exp(-pow((d+.95)/.65,2.));vec3 q;
if(kind>.5&&kind<1.5){vec2 w=p-b[0].xy;float c=clamp(-d/b[0].z,0.,1.);q=world(b[0].xy+w*mix(1.,mix(1.5,.45,c),lv));
q=mix(q,vec3(1.),.20+.30*smoothstep(.2,-1.,w.y/b[0].w)*c)+.95*exp(-pow((d+1.1)/.8,2.));}
else if(kind>1.5&&kind<2.5){float z=min(b[0].z,b[0].w);l=pow(1.-clamp(-d/min(12.,z*.3),0.,1.),2.);vec2 o=-g*l*min(15.,z*.4)*lv;q=world(p+o);
if(l>.02){q.r=world(p+o*.86).r;q.b=world(p+o*1.14).b;}
float mk=milk(q);
// Over bright pictures and video (not plain bright ground) clear glass dims itself, as Apple suggests.
float media=hasLayer>.5?texture2D(layer,(p+o)/V).a:0.;q*=1.-.35*DIM*media*smoothstep(.62,.92,dot(q,vec3(.3,.55,.15)));
q=mix(q,vec3(1.),(.07+.30*l*smoothstep(-.5,1.,a)+.16*l*smoothstep(.1,-1.,a))*mk)+rim*(.16+.84*pow(abs(a),2.5));q=mix(q,SOLIDC,SOLID*.82);}
else if(kind>2.5&&kind<3.5){if(hasSoft>.5)q=frosted(p-g*l*20.*lv);else{q=vec3(0.);for(int i=0;i<8;i++){float t=float(i)*.785;q+=world(p-(g*l*20.+vec2(cos(t),sin(t))*(i-(i/2)*2==0?13.:6.))*lv);}
q*=.125;}q=mix(strong(q,1.25),vec3(1.),(.64+.16*l*smoothstep(-.1,1.,g.y))*milk(q))+rim*.6;q=mix(q,SOLIDC,SOLID*.82);
for(int i=0;i<${MOST};i++){if(float(i)>=n)break;q=pour(q,p,b[i],m[i]);}}
else{vec2 o=-g*l*38.*lv*(1.+.35*THICK)*(kind>4.5?.3:1.);
// A magnifying drop (a slider's or switch's knob in use) enlarges what is under its middle.
vec2 at2=p+o;if(mag>.5)at2=cen+(p-cen)*mix(1.,.7,lv)+o;q=world(at2);if(l>.03){q.r=world(at2-o*.12).r;q.b=world(at2+o*.14).b;}
// Colour from content just past the edge spills onto big glass.
if(THICK>.01){vec3 near=world(p+g*28.);q+=(near-vec3(lum(near)))*.25*THICK*(.4+.6*l);}
float mk=milk(q);q=mix(strong(q,1.3),vec3(1.),(.50-.30*l+.22*l*smoothstep(-.1,1.,g.y))*mk)+rim*(.16+.70*pow(abs(a),3.))*(1.+CONTRAST);q=mix(q,vec3(1.),.42*pale(m[0].w)*mk);
if(kind<3.5||kind>4.5)q=mix(q,SOLIDC,SOLID*.82);
if(kind>3.5&&kind<4.5)q=mix(q,THR,.85*smoothstep(7.,5.,min(b[0].z,b[0].w))*(1.-m[0].x));
for(int i=0;i<${MOST};i++){if(float(i)>=n)break;q=pour(q,p,b[i],m[i]);}
if(flood.x>.01){float y=mix(flood.z,flood.y,flood.x)+3.*(1.-flood.x)*sin(p.x*.06+clock*5.);
q=mix(q,tint(ACC,p)+.08*smoothstep(flood.z,flood.y,p.y),smoothstep(-3.,-4.5,d)*smoothstep(-PX,PX,p.y-y));}}
if(kind<3.5||kind>4.5)q=mix(q,EDGE,CONTRAST*.75*exp(-pow((d+1.3)/.8,2.)));
if(GLOW.w>.001){float gd=length(p-GLOW.xy);float gw=GLOW.w*exp(-gd*gd/(GLOW.z*GLOW.z));q=1.-(1.-q)*(1.-.5*gw);q+=.12*gw*rim;}
q=mix(world(p),q,smoothstep(0.,.7,lv));
float c=smoothstep(PX,-PX,d);gl_FragColor=vec4(mix(sh*dark,q,c),mix(dark,1.,c));}`;

export const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

// Live media (a playing video, a live canvas) reach the GPU as their own textures, at full sharpness,
// and are laid over the painted layer here, into one texture the glass then bends. These draw into
// that texture, whose rows run from the top of the surface: p is in CSS pixels from its top left.

/** Copies the painted layer (src) into the combined texture, which is CS device pixels. */
export const COPY = `precision mediump float;
uniform sampler2D src; uniform vec2 CS;
void main(){gl_FragColor=texture2D(src,gl_FragCoord.xy/CS);}`;

/**
 * Lays one picture (src) over it: drawn over RECT (x, y, w, h, CSS pixels), cut to CLIP (x, y, w, h)
 * with corners CR, at ALPHA. Its texture is premultiplied, so is what it writes.
 */
export const MEDIA = `precision highp float;
uniform sampler2D src; uniform float S; uniform vec4 RECT; uniform vec4 CLIP; uniform float CR; uniform float ALPHA;
float box(vec2 p,vec4 b,float m){float r=min(min(b.z,b.w),m);vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
vec2 p=gl_FragCoord.xy/S;
vec2 h=CLIP.zw*.5;
float cover=clamp(.5-box(p,vec4(CLIP.xy+h,h),CR)*S,0.,1.);
vec2 uv=(p-RECT.xy)/RECT.zw;
if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)cover=0.;
gl_FragColor=texture2D(src,clamp(uv,0.,1.))*ALPHA*cover;}`;
