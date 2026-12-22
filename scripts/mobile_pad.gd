extends Node

var active:=false
var callback:JavaScriptObject
var pad:JavaScriptObject
var previous:=""
var held:={}
const KEYS={
	"up":KEY_W,"down":KEY_S,"left":KEY_A,"right":KEY_D,"run":KEY_SHIFT,
	"hit":KEY_J,"dash":KEY_K,"guard":KEY_L,"use":KEY_F,"read":KEY_SPACE,
	"menu":KEY_ESCAPE,"map":KEY_M,"journal":KEY_C,"guide":KEY_E,
	"1":KEY_1,"2":KEY_2,"3":KEY_3,"4":KEY_4
}

func _ready():
	process_mode=Node.PROCESS_MODE_ALWAYS
	set_process(false)
	if not OS.has_feature("web"): return
	active=JavaScriptBridge.eval("""(()=>{const m=new URLSearchParams(location.search).get('mobile');
	return m===null ? matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent) : m==='1'})()""")
	if not active: return
	callback=JavaScriptBridge.create_callback(_touch)
	JavaScriptBridge.eval("window.kaelPad="+PAD_JS,true)
	pad=JavaScriptBridge.get_interface("kaelPad")
	pad.connectKeys(callback)
	set_process(true)

func _touch(args:Array):
	var name_key:String=args[0]
	var down:bool=args[1]
	if not KEYS.has(name_key) or held.has(name_key)==down: return
	if down: held[name_key]=true
	else: held.erase(name_key)
	var event:=InputEventKey.new()
	event.keycode=KEYS[name_key]
	event.physical_keycode=event.keycode
	event.pressed=down
	Input.parse_input_event(event)

func _mode()->String:
	var game=get_tree().current_scene
	if not game or not "_hud" in game or not game._hud: return "loading"
	var hud=game._hud
	if hud.game_menu and hud.game_menu.visible: return "map" if hud.game_menu.tab_i==0 else "menu"
	if hud.menu_panel.visible: return "choices"
	if hud.dialog_panel.visible or hud.victory_panel.visible: return "dialog"
	if game.get("_reading"): return "read"
	if get_tree().paused:
		var fishing=get_tree().get_first_node_in_group("fishing_panel")
		if fishing and fishing.visible: return "fish"
		return "choices"
	if not game.has_method("on_coast"): return "intro"
	if game.on_coast():
		if game.south.dialog.visible: return "choices" if game.south.options.size()>0 else "dialog"
		return "roadUse" if game.south.near!="" else "road"
	return "playUse" if hud.head_prompt.visible else "play"

func _process(_dt):
	var mode:=_mode()
	if mode!=previous:
		previous=mode
		pad.mode(mode)

const PAD_JS="""
(()=>{
 const root=document.createElement('div'),style=document.createElement('style');
 root.id='mobilePad';
 style.textContent=`
 #mobilePad{position:fixed;inset:0;z-index:10000;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;--u:min(1vw,1.777778vh);color:#ffe5ae;font-family:system-ui,sans-serif}
 #mobilePad button,#stick{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;touch-action:none;background:#101923bd;color:#ffe6af;border:1px solid #ddb978a6;box-shadow:inset 0 0 0 2px #15161888,0 2px 5px #0006;border-radius:50%;font:bold clamp(10px,1.6vmin,15px) system-ui;padding:0;line-height:1.1;-webkit-tap-highlight-color:transparent}
 #mobilePad button.major{background:#723d22db;border-color:#ffda82;font-size:clamp(12px,2.6vmin,20px)}
 #mobilePad button.on{background:#b77530;color:white}
 #mobilePad [hidden]{display:none!important}
 #stick{width:calc(var(--u)*17);height:calc(var(--u)*17);left:14%;top:73%;background:radial-gradient(#11192344,#15182088);border:1px solid #ffe0a579}
 #stick i{position:absolute;left:29%;top:29%;width:42%;height:42%;border-radius:50%;background:#edd39a7a;border:1px solid #ffe9b5;box-shadow:0 2px 8px #0008}
 #rotateTip{display:none}
 @media(orientation:portrait){#rotateTip{display:block;text-align:center;margin-top:9vh;font-size:15px}#stick{top:81%}}
 `;
 document.head.append(style);document.body.append(root);
 const tip=document.createElement('div');tip.id='rotateTip';tip.textContent='Xoay ngang điện thoại để chơi';root.append(tip);
 let send=()=>{},stickId=null,buttons=[],held=new Set();
 const press=(key,on)=>{if(held.has(key)===on)return;on?held.add(key):held.delete(key);send(key,on)};
 const stick=document.createElement('div'),knob=document.createElement('i');stick.id='stick';stick.hidden=true;stick.append(knob);root.append(stick);
 function move(e){
  if(stickId!==e.pointerId)return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y),f=Math.min(1,r.width*.29/(d||1));
  knob.style.transform='translate('+x*f+'px,'+y*f+'px)';
  const go=d>r.width*.09;
  for(const [k,v] of [['right',x],['left',-x],['up',-y],['down',y]])press(k,go&&v>d*.38);
  press('run',d>r.width*.36);
 }
 function stop(){stickId=null;knob.style.transform='';for(let k of ['left','right','up','down','run'])press(k,false)}
 stick.onpointerdown=e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(stickId);move(e)};
 stick.onpointermove=move;
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(stickId===e.pointerId)stop()};
 function add(modes,key,label,x,y,size=7,major=false){
  let b=document.createElement('button');b.textContent=label;b.dataset.key=key;b.className=major?'major':'';
  b.hidden=true;b.style.cssText='left:'+x+'%;top:'+y+'%;width:calc(var(--u)*'+size+');height:calc(var(--u)*'+size+')';
  root.append(b);let id=null;
  function release(){if(id===null)return;id=null;b.classList.remove('on');if(key!=='full')press(key,false)}
  b.onpointerdown=e=>{
   e.preventDefault();if(id!==null)return;
   id=e.pointerId;b.setPointerCapture(id);b.classList.add('on');
   if(key==='full'){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
   }else press(key,true)
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(id===e.pointerId)release()};
  buttons.push({b,release,modes:modes.split(' ')});
 }
 const field='play playUse road roadUse',battle='play playUse intro',all=field+' intro';
 add(all+' menu choices fish','menu','☰',94,12,6.5);
 add(field+' menu','map','Bản đồ',85,12,7.5);
 add(field,'journal','Nhật ký',76,12,7.5);
 if(document.fullscreenEnabled)add(all,'full','⛶',66.5,12,6.5,true);
 add(battle,'hit','Đánh',90,73,11,true);add(battle,'dash','Né',79,82,8.5);add(battle,'guard','Đỡ',80,62,8.5);
 add('playUse roadUse','use','Dùng',91,50,9,true);
 add('road roadUse','guide','Theo đường',88,76,11,true);
 add('dialog choices menu','use','Chọn',92,77,9,true);
 add('read','read','Tiếp',90,72,10,true);
 add('fish','use','Kéo',88,70,12,true);
 add('choices menu','up','▲',7,56,7.5);add('choices menu','down','▼',7,85,7.5);
 add('menu','left','‹',4,70.5,6,true);add('menu','right','›',12,70.5,6,true);
 // Transparent hit areas track the four inventory icons inside the letterboxed viewport.
 for(let i=1;i<=4;i++){
  add(field,String(i),'',50,50,6.45);
  const b=buttons[buttons.length-1].b;
  b.setAttribute('aria-label','Vật phẩm '+i);
  b.style.cssText+=';background:transparent;border:0;box-shadow:none;left:calc(50% + '+((i-2.5)*6.5)+' * var(--u));top:calc(50% + 24.4 * var(--u))';
 }
 function clear(){stop();buttons.forEach(o=>o.release())}
 window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);window.addEventListener('resize',clear);
 return {connectKeys(cb){send=cb},mode(m){
  const onMap=m==="map"; if(onMap)m="menu";
  stick.hidden=!all.split(' ').includes(m);if(stick.hidden)stop();
  for(let o of buttons){
   o.b.hidden=!o.modes.includes(m);if(o.b.hidden)o.release();
   if(o.b.dataset.key==='map')o.b.textContent=onMap?'Zoom':'Bản đồ';
   if(o.b.dataset.key==='menu')o.b.textContent=['menu','fish','choices'].includes(m)?'Đóng':'☰';
   if(o.b.dataset.key==='use'&&o.modes.includes('dialog'))o.b.textContent=m==='dialog'?'Tiếp':'Chọn';
  }
 }};
})()
"""
