let ctx, fx, music;
const soundtrack=new Audio("assets/audio/warrens-waltz.ogg");soundtrack.loop=true;soundtrack.preload="auto";
const marketTrack=new Audio("assets/audio/market.ogg");marketTrack.loop=true;let mode="menu";let unlocked=false;
const bossTracks=Object.fromEntries(["tollkeeper","sewer_king","hollow_owl","pale_serpent"].map(k=>{const a=new Audio(`assets/audio/boss_${k}.ogg`);a.loop=true;return [k,a];}));
const battleTracks=[1,2,3].map(i=>{const a=new Audio(`assets/audio/combat_${i}.ogg`);a.loop=true;return a;});let battleIndex=0,duck=false;
export function setForgeDucking(value){duck=value;update();}
let intense=false;
export function bossIntensity(next){intense=next;update();}
function syncMusic(){const wanted=mode==="silent"?null:mode==="market"?marketTrack:mode==="battle"?battleTracks[battleIndex]:bossTracks[mode]||soundtrack;for(const a of [soundtrack,marketTrack,...Object.values(bossTracks),...battleTracks]){if(a!==wanted){a.pause();a.currentTime=0;}else if(unlocked&&a.paused)a.play().catch(()=>{});}}
export function setMusic(next,newBattle=false){if(next===mode&&!newBattle)return;if(next==="battle"&&newBattle)battleIndex=(battleIndex+1+Math.floor(Math.random()*2))%3;mode=next;intense=false;update();syncMusic();}
const settings={fx:0.55,music:0.2,mute:false};
function init(){if(!ctx){ctx=new AudioContext();fx=ctx.createGain();music=ctx.createGain();fx.connect(ctx.destination);music.connect(ctx.destination);update();}if(ctx.state==='suspended')ctx.resume().catch(()=>{});unlocked=true;syncMusic();}
const entrances = Object.fromEntries(["forge","result_victory","result_boss","result_defeat","expedition","battle","elite","boss","tollkeeper","sewer_king","hollow_owl","pale_serpent"].map(k=>{const a=new Audio(`assets/audio/${k.startsWith("result_")?k:"entrance_"+k}.ogg`);a.preload="auto";return [k,a];}));
export function stopEntrance(k){const a=entrances[k];if(a){a.pause();a.currentTime=0;}}
export function playEntrance(k){const a=entrances[k];if(!a)return;for(const clip of Object.values(entrances)){clip.pause();clip.currentTime=0;}a.volume=settings.mute?0:settings.fx;a.play().catch(()=>{});}
function update(){for(const a of Object.values(entrances))a.volume=settings.mute?0:settings.fx;soundtrack.volume=marketTrack.volume=settings.mute?0:settings.music*(duck?.35:1);for(const a of battleTracks)a.volume=settings.mute?0:settings.music*.78;for(const a of Object.values(bossTracks))a.volume=settings.mute?0:Math.min(1,settings.music*(intense?1.35:1));if(ctx){fx.gain.value=settings.mute?0:settings.fx;music.gain.value=settings.mute?0:settings.music;}}
function tone(f,end,d,v,type='sine',delay=0,out=fx){const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d);}
function noise(d,v,frequency=1000,delay=0){const t=ctx.currentTime+delay,b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=b;f.type='bandpass';f.frequency.value=frequency;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(f);f.connect(g);g.connect(fx);n.start(t);}
export function sound(k){if(!ctx||ctx.state!=='running')return;const r=.88+Math.random()*.24;switch(k){
case 'reward': [880,1175,1568].forEach((f,i)=>tone(f,f,.22,.12,'sine',i*.07));break;case 'promotion':[392,523,659,784].forEach((f,i)=>tone(f,f,.38,.15,'sine',i*.1));break;case 'paper':noise(.09,.16,1900*r);noise(.07,.09,3100*r,.035);break;
case 'card-rich':noise(.15,.24,1200*r);noise(.08,.12,2800*r,.04);break;
case 'blade':noise(.13,.32,2300*r);noise(.17,.42,420*r,.035);tone(105*r,43,.19,.19,'triangle',.035);break;
case 'heavy':noise(.22,.42,280*r);tone(85*r,28,.32,.3,'triangle');noise(.12,.24,1700*r,.04);break;
case 'blast':noise(.38,.48,230*r);tone(72*r,26,.36,.26,'triangle');noise(.12,.25,2600*r,.07);break;
case 'dust':noise(.28,.3,750*r);noise(.12,.2,340*r,.07);break;
case 'guard':noise(.07,.22,2500*r);[630,1013,1690].forEach((f,i)=>tone(f*r,f*r*.97,.3-i*.055,.11,'sine',i*.012));break;
case 'mend':case 'rune':[330,440,660].forEach((f,i)=>tone(f*r,f*r,.36,.12,'sine',i*.075));break;
case 'rot-rich':noise(.42,.2,490*r);[0,.09,.19].forEach((t,i)=>tone((110+i*30)*r,55,.15,.1,'triangle',t));break;
case 'screech':noise(.35,.22,1700*r);tone(650*r,170,.4,.14,'triangle');break;
case 'boss-swing':noise(.32,.3,420*r);tone(95*r,38,.35,.25,'triangle');break;
case 'fall':noise(.26,.32,190*r);tone(85,32,.24,.16,'triangle');break;
case 'rat-fall':tone(220,196,.45,.15,'sine');tone(147,110,.55,.13,'sine',.08);break;
case 'swing':noise(.25,.5,1400);break;case 'crossbow':tone(180,65,.15,.3,'triangle');noise(.1,.5,2400);break;case 'hit':noise(.22,.65,350);tone(130,45,.25,.3,'triangle');break;case 'block':tone(1100,700,.35,.22,'triangle');tone(1730,1200,.2,.12);break;case 'heal':[440,660,880].forEach((f,i)=>tone(f,f,.45,.17,'sine',i*.12));break;case 'poison':noise(.5,.3,600);tone(150,60,.4,.15,'sawtooth');break;case 'card':noise(.16,.35,2600);break;case 'turn':tone(85,38,.45,.45,'triangle');break;case 'death':tone(240,35,.65,.3,'sawtooth');noise(.4,.25,250);break;case 'boss-victory':[262,392,523,659,784,1047].forEach((f,i)=>tone(f,f,.8,.22,'triangle',i*.18));break;case 'victory':[392,523,659,784].forEach((f,i)=>tone(f,f,i===3?.85:.28,.23,'triangle',i*.19));break;case 'defeat':[330,294,220,165].forEach((f,i)=>tone(f,f,.65,.18,'sine',i*.27));break;}}
function ambient(){if(!ctx||ctx.state!=='running'||document.hidden)return;tone(55,54,2,.09,'sine',0,music);tone(82,80,2,.045,'sine',0,music);tone(800,300,.13,.12,'sine',Math.random(),music);}
document.addEventListener('pointerdown',()=>{try{init();}catch{}});
for(const key of ['fx','music'])document.getElementById('volume-'+key).addEventListener('input',e=>{settings[key]=Number(e.target.value);update();});
document.getElementById('mute-audio').addEventListener('click',e=>{settings.mute=!settings.mute;e.target.textContent=settings.mute?'Unmute':'Mute';update();});
