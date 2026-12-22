import { encounterRoster, ordinaryAction, ordinaryDamage, executeOrdinary } from "./encounters.js?v=0623";
import { evolutions, evolutionCost, evolve, ranks, earnExperience, canPromote, promote } from "./progression.js?v=0620";
import { chooseIntent, intent, describe, execute } from "./boss-attacks.js?v=0615b";
import { rooms, generateMap, reachable } from "./warrens.js?v=0623";
import { sound, setMusic, playEntrance, stopEntrance, bossIntensity, setForgeDucking } from "./audio.js?v=0620";
import { leaders, recruits, cards, enemies, cardVisuals } from "./data.js";
import { freshMeta, freshRun, createUnit } from "./state.js?v=0620";

const bosses=[
{id:'tollkeeper',name:'The Tollkeeper',hp:85,attack:6,ability:'Iron Cleaver, Bone Crusher and Pay the Toll.',title:'Warrens enforcer'},
{id:'sewer_king',name:'The Sewer King',hp:125,attack:8,ability:'Filthy Tongue, Toxic Belch and Devour.',title:'Lord of the sludge'},
{id:'hollow_owl',name:'The Hollow Owl',hp:165,attack:10,ability:'Razor Talons, Hollow Screech and Wings of Dread.',title:'The moonlit terror'},
{id:'pale_serpent',name:'The Pale Serpent',hp:205,attack:12,ability:'Venomous Fang, Constrict and Shedding Skin.',title:'The ivory nightmare'}];
const currentBoss=()=>run.map?.pending==="boss"?bosses[(run.map.region-1)%bosses.length]:null;
const blessings=[['attack',2,'Bloodlust'],['energy',1,'Royal Favour'],['block',4,'Ironhide'],['draw',1,'Quick Thinking'],['poison',3,'Plague Crown'],['heal',3,'Moss Blessing']];
const bossArt=(b,kind)=>`assets/bosses/${b.id}_${kind}.png`;
function swapArt(old,src){const img=old.cloneNode(false);img.removeAttribute('src');img.classList.add('art-loading');old.replaceWith(img);if(!src){img.hidden=true;return Promise.resolve(false);}img.hidden=false;return new Promise(resolve=>{let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;if(ok)img.classList.remove('art-loading');else img.hidden=true;resolve(ok);};const timer=setTimeout(()=>finish(false),8000);img.onerror=()=>finish(false);img.onload=()=>{if(img.decode)img.decode().then(()=>finish(true),()=>finish(false));else finish(true);};img.src=src;if(img.complete&&img.naturalWidth)img.onload();});}
async function presentBoss(b){const face=$("face-boss");face.disabled=true;$("boss-intro-title").textContent=b.name;$("boss-intro-copy").textContent=b.ability;const ready=swapArt($("boss-intro-art"),bossArt(b,"intro"));showScreen("boss-intro");await ready;if(run.map?.phase!=="boss-intro"||currentBoss()?.id!==b.id)return;face.disabled=false;playEntrance(b.id);}

const portraits = {toll_thug:"toll_thug.png",crossbow_weasel:"crossbow_weasel.png",tollkeeper:"tollkeeper.png",pretender:"the_pretender.png",scrapper:"the_scrapper.png",tinkerer:"the_tinkerer.png",guardian:"rat_companion_guardian.png",nibs:"nibs.png",grub:"grub.png",mould:"father_mould.png",squeak:"madam_squeak.png"};
function portraitMarkup(u) { return u.boss ? `<img class="full-portrait" src="${bossArt(u,"card")}" alt="${u.name}">` : portraits[u.id] ? `<img class="full-portrait" src="assets/cards/${portraits[u.id]}" alt="${u.name}">` : `<span class="sigil">${u.symbol}</span>`; }
const $ = (id) => document.getElementById(id);
let meta = loadMeta();
let run = freshRun();
let selectedLeader = null;
let selectedRecruits = [];
let pendingCard = null;
let nextUnitId = 1;
let battleEvents = [];
let choosingAttackTarget = false;
let enemyBusy=false, finishing=false;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const unitEl=u=>document.querySelector(`[data-unit="${u.unitId}"]`);
function announce(text){const el=$("combat-announcement");el.textContent=text;el.classList.remove("show");void el.offsetWidth;el.classList.add("show");}
function snapshot(){return new Map([...run.party,...run.enemies].map(u=>[u.unitId,{hp:u.hp,block:u.block,alive:u.alive}]));}
// Presentation only: compare actual combat values, never modify them.
function feedback(before, effect="damage", target=null){
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const sounds=new Set();
 for(const u of [...run.party,...run.enemies]){
  const old=before.get(u.unitId),el=unitEl(u);if(!old||!el)continue;
  const d=u.hp-old.hp,b=u.block-old.block;
  const special=(effect==="buff_all"&&u.team==="player"&&u.alive)||(effect==="mark"&&u===target)||(effect==="plague"&&u===target);
  if(!d&&!b&&!special)continue;
  const kind=effect==="rot"||effect==="plague"?"rot":effect==="random_damage"?"blast":effect==="weaken"||effect==="smoke"?"dust":effect==="mark"?"mark":effect==="buff_all"||effect==="gambit"?"rune":d<0?"slash":d>0?"mend":"guard";
  const layer=document.createElement("span");layer.className=`rk-fx rk-fx-${kind}`;layer.setAttribute("aria-hidden","true");
  for(let i=0;i<9;i++){const bit=document.createElement("i");bit.style.setProperty("--angle",`${i*40+12}deg`);bit.style.setProperty("--delay",`${i%3*35}ms`);layer.append(bit);}
  (el.querySelector(".unit-symbol")||el).append(layer);
  const numbers=[];if(d)numbers.push([`${d>0?"+":""}${d} ♥`,d<0?(kind==="rot"?"rot":"hurt"):"heal"]);if(b)numbers.push([`${b>0?"+":""}${b} ▣`,"shield"]);if(!numbers.length)numbers.push([effect==="mark"?"◎":effect==="plague"?"☠":"✦","shield"]);
  numbers.forEach(([text,style],i)=>{const n=document.createElement("span");n.className=`combat-float ${style}`;n.style.setProperty("--float-offset",`${i*30}px`);n.textContent=text;el.append(n);setTimeout(()=>n.remove(),1100);});
  if(!reduced){el.classList.add(d<0?"rk-recoil":"rk-pulse");if(d<=-12||kind==="blast")el.classList.add("rk-heavy");const bar=el.querySelector(".health-fill");if(bar&&d)bar.animate([{width:`${old.hp/u.maxHp*100}%`},{width:`${u.hp/u.maxHp*100}%`}],{duration:520,easing:"ease-out"});}
  sounds.add(kind==="rot"?"rot-rich":kind==="blast"?"blast":kind==="dust"?"dust":kind==="rune"||kind==="mark"?"rune":d<0?(d<=-12?"heavy":"blade"):d>0?"mend":"guard");
  if(b<0)sounds.add("guard");if(old.alive&&!u.alive)sounds.add(u.team==="player"?"rat-fall":"fall");
  setTimeout(()=>{layer.remove();el.classList.remove("rk-recoil","rk-pulse","rk-heavy");},1100);
 }
 for(const k of sounds)sound(k);
}
function lockControls(){for(const id of ["save-button","load-button","restart-button"])$(id).disabled=enemyBusy||finishing;}


const screens = ["menu","leaders","recruit","combat","results","chronicle","market","boss-intro","map","room"];
function showScreen(name) {
  if(name!=="results")for(const k of ["result_victory","result_boss","result_defeat"])stopEntrance(k);
  setMusic(name === "combat" ? (run.battleOver || finishing ? "silent" : (currentBoss()?.id||"battle")) : name === "market" ? "market" : ["results","boss-intro"].includes(name) ? "silent" : "menu");
  $("combat-announcement").classList.remove("show");
  screens.forEach(s => $(`screen-${s}`).classList.toggle("active", s === name));
}
function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
function loadMeta() {
  try { return JSON.parse(localStorage.getItem("ratKingdomMeta")) || freshMeta(); }
  catch { return freshMeta(); }
}
function saveGame() {
  if(!run.active)return;
  const payload = { meta, run, nextUnitId, version:"0.6.24" };
  localStorage.setItem("ratKingdomSave", JSON.stringify(payload));
  localStorage.setItem("ratKingdomMeta", JSON.stringify(meta));
  $("save-status").textContent = "Saved locally";
  log("Your expedition has been safely tucked away. Probably.");
}
function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem("ratKingdomSave"));
    if (!saved || !["0.6.13","0.6.14","0.6.15","0.6.16","0.6.17","0.6.18","0.6.19","0.6.20","0.6.21","0.6.22","0.6.23","0.6.24"].includes(saved.version)) { log("No saved expedition found."); return false; }
    meta = saved.meta || meta; run = saved.run; if(!["0.6.20","0.6.21","0.6.22","0.6.23","0.6.24"].includes(saved.version)&&run.result?.chosen)run.result.blessingConfirmed=true; nextUnitId = saved.nextUnitId || 1;
    if(!run.map){run.map=generateMap(Math.floor((run.chapter||0)/3)+1);run.chapter=(run.map.region-1)*3;openMap();return true;} if(run.map.phase==="map"){openMap();return true;} if(run.map.phase==="room"){renderRoom();return true;} if(run.map.phase==="market"){openMarket();return true;} if(run.map.phase==="boss-intro"){const b=currentBoss();presentBoss(b);return true;} renderCombat(); if(run.battleOver && run.result?.boss && !run.result.chosen && run.result.won){renderResults();showScreen("results");}else if(run.battleOver && alive(run.party).length){renderResults();showScreen("results");} else showScreen(run.battleOver ? "chronicle" : "combat");
    $("save-status").textContent = "Save loaded";
    return true;
  } catch { log("The save appears to have been eaten by something."); return false; }
}
function addChronicle(title, text) {
  meta.chronicle.unshift({ title, text, date:new Date().toLocaleDateString("en-GB") });
  localStorage.setItem("ratKingdomMeta", JSON.stringify(meta));
}
function unitId() { return `rat-${nextUnitId++}`; }
function startNewGame() {
  selectedLeader = null; selectedRecruits = []; $("confirm-leader-button").disabled=true;
  renderLeaders(); showScreen("leaders");
}
function renderLeaders() {
  $("leader-list").innerHTML = leaders.map(l => `
    <div class="inspect-wrap"><button class="character-card ${selectedLeader?.id===l.id?"selected":""}" data-leader="${l.id}">
      <div class="portrait">${portraitMarkup(l)}</div>
      <div class="character-card-body">
        <div class="character-subtitle">${l.title}</div><h3>${l.name}</h3>
        <p>${l.description}</p>
        <div class="statline"><span>♥ ${l.stats.hp} health</span><span>✦ ${l.stats.cunning} cunning</span></div>
        <p><b>${l.ability}:</b> ${perkText(l.id)}</p>
      </div>
    </button><button type="button" class="inspect-art" aria-label="Enlarge artwork" title="Enlarge artwork">🔍</button></div>`).join("");
  document.querySelectorAll("[data-leader]").forEach(b => b.addEventListener("click", () => {
    selectedLeader = leaders.find(l=>l.id===b.dataset.leader); renderLeaders(); $("confirm-leader-button").disabled = false;
  }));
}
function renderRecruit() {
  $("recruit-list").innerHTML = recruits.map(r => `
    <div class="inspect-wrap"><button class="character-card recruit-card ${selectedRecruits.includes(r.id)?"selected":""}" data-recruit="${r.id}">
      <div class="portrait">${portraitMarkup(r)}</div>
      <div class="character-card-body">
        <div class="character-subtitle">${r.title}</div><h3>${r.name}</h3>
        <p>${r.description}</p>
        <div class="statline"><span>♥ ${r.hp}</span><span>LOYALTY ${r.loyalty}</span></div>
        <p><b>${r.trait}:</b> ${perkText(r.id)}${r.id==='nibs'?' · +2 scrap after victory':''}</p>
      </div>
    </button><button type="button" class="inspect-art" aria-label="Enlarge artwork" title="Enlarge artwork">🔍</button></div>`).join("");
  document.querySelectorAll("[data-recruit]").forEach(b => b.addEventListener("click", () => {
    const id=b.dataset.recruit;
    if (selectedRecruits.includes(id)) selectedRecruits=selectedRecruits.filter(x=>x!==id);
    else if (selectedRecruits.length<2) selectedRecruits.push(id);
    renderRecruit();
  }));
  $("recruit-count").textContent = `${selectedRecruits.length} / 2 recruited`;
  $("start-combat-button").disabled = selectedRecruits.length !== 2;
}
function beginExpedition() {
  run = freshRun(); $("encounter-title").textContent="A toll in blood and cheese";$("encounter-eyebrow").textContent="The Dripping Warrens · Encounter 1";run.chapter=0; run.active = true; run.leaderId = selectedLeader.id;
  const leaderUnit = createUnit({id:selectedLeader.id,name:selectedLeader.name,title:selectedLeader.title,symbol:selectedLeader.symbol,hp:selectedLeader.stats.hp,attack:selectedLeader.stats.attack,courage:selectedLeader.stats.courage,cunning:selectedLeader.stats.cunning,loyalty:70,trait:"Leader"}, "player", true);
  leaderUnit.unitId = unitId(); leaderUnit.ability = selectedLeader.ability;
  run.party.push(leaderUnit);
  selectedRecruits.forEach(id => {
    const template=recruits.find(r=>r.id===id); const u=createUnit(template,"player"); u.unitId=unitId(); run.party.push(u);
  });
  const enemySet=[clone(enemies[0]),clone(enemies[1])];
  run.enemies=enemySet.map(e=>{const u=createUnit(e,"enemy");u.unitId=unitId();u.maxHp=e.maxHp;return u;});
  const leaderCards = selectedLeader.startingCards;
  const deck = [...leaderCards,"cheap_shot","brace","dirty_trick","last_crumb","rally","tunnel_rush","smoke_and_mirrors","rat_king_gambit","plague_bite","marked_for_dinner","desperate_scramble"];
  run.drawPile = shuffle(deck.map(id=>clone(cards[id])));
  run.hand=[]; run.maxEnergy=energyCapacity();
  run.energy=run.maxEnergy;
  drawCards(stats().draw); run.turn=1;
  run.map=generateMap(1); run.curse=0; openMap(); regionTransition();
  log(`${selectedLeader.name} leads ${run.party.map(x=>x.name).join(", ")} into the tunnels.`);
}
function shuffle(a) { for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; }
function drawCards(n) {
  for(let i=0;i<n;i++){
    if(!run.drawPile.length){run.drawPile=shuffle(run.discardPile);run.discardPile=[];}
    if(run.drawPile.length) run.hand.push(run.drawPile.pop());
  }
}
function log(message, kind="normal") { run.log=message; battleEvents.unshift({message,kind}); battleEvents=battleEvents.slice(0,40); const feed=$("battle-feed"); if(feed) feed.innerHTML=battleEvents.map(e=>`<li class="event-${e.kind}">${escapeHtml(e.message)}</li>`).join(""); }
const perks={guardian:{block:3},nibs:{attack:2},grub:{attack:2},mould:{poison:2,heal:2},squeak:{energy:1,draw:1},pretender:{draw:1},scrapper:{attack:2},tinkerer:{energy:1}};
function alive(list){return list.filter(u=>u.alive&&u.hp>0);}
// Average living-rat cunning, bounded to the original 0–10 scale.
function cunningRating(party){const live=alive(party);return live.length?Math.max(0,Math.min(10,Math.round(live.reduce((sum,u)=>sum+(Number(u.cunning)||0),0)/live.length))):0;}
function cunningBlock(rating){return Math.floor(rating/3);}
function riskSuccess(type,rating){return Math.min(90,(type==='mushroom'?70:65)+2*rating);}
function stats(party=run.party){const live=alive(party), st={attack:0,block:0,poison:0,heal:0,energy:3,draw:5,hp:0,maxHp:0};for(const u of live){st.hp+=u.hp;st.maxHp+=u.maxHp;st.block+=u.promotionBlock||0;for(const [k,v] of Object.entries(perks[u.id]||{}))st[k]+=v;}for(const [k,v] of Object.entries(run.blessings||{}))st[k]+=v;st.attack=Math.max(-1,Math.min(6,st.attack)-(run.curse||0));st.energy=Math.min(5,st.energy);st.cunning=cunningRating(party);return st;}
function energyCapacity(){return stats().energy;}
function perkText(id){return Object.entries(perks[id]||{}).map(([k,v])=>`+${v} ${{attack:'card damage',block:'block',poison:'rot damage',heal:'healing',energy:'energy per turn',draw:'hand size'}[k]}`).join(' · ');}
const statLabels={hp:'Health',energy:'Energy / turn',attack:'Card damage',block:'Block',poison:'Rot damage',heal:'Healing',draw:'Hand size',cunning:'Cunning'};
const statIcons={hp:'♥',energy:'ϟ',attack:'⚔',block:'⛨',poison:'☠',heal:'✚',draw:'▤',cunning:'✦'};
function statTile(k,v){return `<span class="stat-tile stat-${k}"><span class="stat-label">${statIcons[k]} ${statLabels[k]}</span><b>${v}</b></span>`;}
function statsMarkup(){const s=stats(),buff=run.attackBuff||0;return `<strong>GANG BUILD</strong>${statTile('hp',s.hp+'/'+s.maxHp)}${statTile('energy',s.energy)}${statTile('attack','+'+s.attack+(buff?' (+'+buff+' turn)':''))}${statTile('block','+'+s.block)}${statTile('poison','+'+s.poison)}${statTile('heal','+'+s.heal)}${statTile('draw',s.draw)}${statTile('cunning',s.cunning+' / 10')}<small class="cunning-detail">Cunning: +${cunningBlock(s.cunning)} Smoke &amp; Mirrors block; +${riskSuccess('treasure',s.cunning)}% risky encounter success; ${riskSuccess('mushroom',s.cunning)}% glowing mushrooms.</small>`;}
function perkMarkup(id){return Object.entries(perks[id]||{}).map(([k,v])=>`<span class="perk-chip stat-${k}"><b>${statIcons[k]} +${v}</b> ${statLabels[k]}</span>`).join('');}
const damageEffects=['damage','decree','random_damage','weaken','sweep','plague'];
function effective(c,extra=0){const s=stats();return Math.max(0,c.value+extra+(damageEffects.includes(c.effect)?s.attack+(run.attackBuff||0)-(run.dread||0):['block','smoke','scramble'].includes(c.effect)?s.block+(c.effect==='smoke'?cunningBlock(s.cunning):0):['heal','crumb'].includes(c.effect)?s.heal:0));}
function cardText(c,extra=0){let t=c.effect==='buff_all'?`All damage cards deal ${c.value} extra damage this turn.`:c.text.replace(/\d+/,String(effective(c,extra)));if(c.effect==='plague')t=t.replace(/\d+ rot/,`${3+(c.extraRot||0)+stats().poison} rot`);return t;}
function renderCombat() {
  if(!run.active) return;
  const boss=run.enemies.find(e=>e.boss);$("enemy-heading").textContent=boss?boss.name:"Enemy forces";bossIntensity(!!boss&&boss.hp/boss.maxHp<=.25);
  $("cheese-count").textContent=run.resources.cheese;
  $("scrap-count").textContent=run.resources.scrap;
  $("spore-count").textContent=run.resources.spores;
  $("energy-label").textContent=`Energy ${run.energy} / ${run.maxEnergy}`;
  $("turn-label").textContent=run.battleOver?"ENCOUNTER COMPLETE":enemyBusy?"ENEMY TURN":`YOUR TURN · ${run.turn}`;
  $("party-board").style.setProperty("--units",Math.max(1,run.party.length));
  $("enemy-board").style.setProperty("--units",Math.max(1,run.enemies.length));
  $("party-board").innerHTML=run.party.map(u=>unitMarkup(u,false)).join("");
  $("enemy-board").innerHTML=run.enemies.map(u=>unitMarkup(u,true)).join("");
  document.querySelectorAll("[data-unit]").forEach(el=>el.addEventListener("click",()=>onUnitClick(el.dataset.unit)));
  $("hand").innerHTML=run.hand.map((c,i)=>`
    <div class="inspect-wrap hand-wrap"><button class="playing-card ${cards[c.id]?.art?.endsWith(".png")?"full-art-card":""} card-${c.type.toLowerCase()} ${run.selectedCardId===c.id+"-"+i?"selected":""} ${c.cost>run.energy?"unaffordable":""}" data-card-index="${i}" ${(run.battleOver||enemyBusy||finishing)?"disabled":""} aria-label="${escapeHtml(c.name)}. Cost ${c.cost}. ${escapeHtml(cardText(c))}">
      <span class="card-frame-corner corner-tl">✦</span><span class="card-frame-corner corner-br">✦</span>
      <span class="card-cost"><b>${c.cost}</b><small>ENERGY</small></span>
      <span class="card-type">${c.type}</span>
      <span class="card-art"><img class="card-art-image" src="assets/cards/${cards[c.id]?.art||c.art||"warband.webp"}" alt="" loading="lazy"><span class="card-art-shade"></span><span class="card-art-caption">${cardVisuals[c.id]?.epithet||"Warren lore"}</span></span>
      <span class="card-copy"><strong class="card-name">${c.name}</strong><span class="card-rules">${escapeHtml(cardText(c))}</span></span>
      <span class="card-bottom"><span>${cardVisuals[c.id]?.rarity||"Common"}</span><span>RAT KINGDOM</span></span>
      <span class="card-flavour">“${cardVisuals[c.id]?.flavour||"The warrens remember."}”</span>
    </button><button type="button" class="inspect-art" aria-label="Enlarge artwork" title="Enlarge artwork">🔍</button><button type="button" class="discard-card" data-discard="${i}" title="Discard card" aria-label="Discard card" ${run.battleOver||enemyBusy||finishing?"disabled":""}>×</button></div>`).join("");
  document.querySelectorAll("[data-card-index]").forEach(el=>el.addEventListener("click",()=>selectCard(Number(el.dataset.cardIndex))));
  document.querySelectorAll("[data-discard]").forEach(b=>b.onclick=()=>{if(enemyBusy||finishing||run.battleOver)return;const c=run.hand.splice(Number(b.dataset.discard),1)[0];if(c)run.discardPile.push(c);pendingCard=null;run.selectedCardId=null;renderCombat();});
  $("gang-stats").innerHTML=statsMarkup();
  $("end-turn-button").disabled=run.battleOver||enemyBusy||finishing;
  $("end-turn-button").textContent="End turn";
  $("selection-hint").textContent=pendingCard?"Choose a highlighted target.":"Play cards using energy. Your gang supplies passive bonuses.";
  const feed=$("battle-feed"); if(feed) feed.innerHTML=(battleEvents.length?battleEvents:[{message:run.log,kind:"normal"}]).map(e=>`<li class="event-${e.kind}">${escapeHtml(e.message)}</li>`).join("");
}
function unitMarkup(u,enemy) {
  const selected=run.selectedUnitId===u.unitId;
  const targetable=u.alive && (enemy ? pendingCard?.target==="enemy" : pendingCard?.target==="ally");
  const pct=Math.max(0,Math.round(u.hp/u.maxHp*100));
  return `<div class="unit ${selected?"selected":""} ${targetable?"targetable":""} ${!u.alive?"dead":""}" data-unit="${u.unitId}">
    <div class="unit-symbol ${(u.boss||portraits[u.id])?"illustrated-unit":""}">${portraitMarkup(u)}</div>${(u.boss||portraits[u.id])?'<button type="button" class="inspect-art" aria-label="Enlarge artwork" title="Enlarge artwork">🔍</button>':''}<div class="unit-name">${u.name}</div><div class="unit-role">${u.title||u.trait||""}</div>
    <div class="health-track"><div class="health-fill" style="width:${pct}%"></div></div>
    <div class="unit-meta"><span>♥ ${Math.max(0,u.hp)}/${u.maxHp}</span><span>${u.block?`▣ ${u.block}`:""}</span></div>
    ${enemy?(u.boss?`<span class="intent boss-intent ${intent(u)[2]==='shed'?'intent-defence':''}"><strong>${describe(u)[0]}</strong><small>${describe(u)[1]}</small></span>`:`<span class="intent ${ordinaryAction(u,run.turn)!=='attack'?'intent-defence':''}"><strong>${ordinaryAction(u,run.turn)==='guard'?'GUARD ALLIES':ordinaryAction(u,run.turn)==='heal'?'HEAL ALLIES':`⚔ ${ordinaryDamage(u,run.turn)} DAMAGE`}</strong><small>${ordinaryAction(u,run.turn)==='attack'?(run.party.find(x=>x.unitId===u.targetId&&x.alive)||alive(run.party)[0])?.name||'':ordinaryAction(u,run.turn)==='guard'?'Block for every enemy':'Restore enemy health'}</small></span>`):(u.poison?`<div class="unit-status">☠ ROT ${u.poison}</div>`:"")}
    ${enemy&&u.poison?`<div class="unit-status">☠ ROT ${u.poison}</div>`:""}${!enemy?`<div class="rat-perk">${u.alive?perkMarkup(u.id):'Fallen · bonus lost'}</div>`:""}
  </div>`;
}
function selectCard(index) {
  if(run.battleOver||enemyBusy||finishing) return;
  const card=run.hand[index]; if(!card) return;
  if(card.cost>run.energy){log("Not enough energy. The gang is running on fumes.");return;}
  choosingAttackTarget=false;
  if(card.target==="none"){playCard(index,null);return;}
  sound("paper");pendingCard={...card,index};
  run.selectedCardId=card.id+"-"+index;
  renderCombat();
  log(card.target==="enemy"?`Choose an enemy for ${card.name}.`:`Choose an ally for ${card.name}.`);
}
function onUnitClick(id) {
  if(enemyBusy||finishing||run.battleOver)return;
  const enemy=run.enemies.find(u=>u.unitId===id);
  const ally=run.party.find(u=>u.unitId===id);
  if(pendingCard) {
    if(pendingCard.target==="enemy" && enemy?.alive) {playCard(pendingCard.index,enemy);return;}
    if(pendingCard.target==="ally" && ally?.alive) {playCard(pendingCard.index,ally);return;}
  }
  if(ally?.alive) {
    run.selectedUnitId=id; run.selectedCardId=null; pendingCard=null; choosingAttackTarget=false; renderCombat();
    log(`${ally.name}: ${perkText(ally.id)}.`);
  }
}
function playCard(index,target) {
  if(enemyBusy||finishing||run.battleOver)return;const before=snapshot();
  const c=run.hand[index]; if(!c || c.cost>run.energy) return;
  sound("card-rich");run.energy-=c.cost;
  const leader=run.party.find(u=>u.leader);
  let msg="";
  const v=effective(c);
  switch(c.effect) {
    case "damage": {
      let dmg=v;

      dealDamage(target,dmg); msg=`${target.name} takes ${dmg} damage.`;
      break;
    }
    case "buff_all": run.attackBuff=(run.attackBuff||0)+v; msg="The gang finds a common purpose. Briefly."; break;
    case "block": target.block+=v; msg=`${target.name} gains ${v} block.`; break;
    case "heal": target.hp=Math.min(target.maxHp,target.hp+v); msg=`${target.name} recovers ${v} health.`; break;
    case "decree": dealDamage(target,v); drawCards(1); run.royalDecreeUsed=true; msg="By dubious royal authority, damage is dealt and another card is drawn."; break;
    case "random_damage": {const e=alive(run.enemies); if(e.length){const victim=e[Math.floor(Math.random()*e.length)];dealDamage(victim,v);msg=`The contraption explodes near ${victim.name}.`; }else msg="The contraption explodes at nobody in particular.";break;}
    case "weaken": dealDamage(target,v); target.weakened=true; msg=`${target.name} is weakened.`; break;
    case "crumb": {const healed=Math.min(v,target.maxHp-target.hp);target.hp+=healed;msg=`${target.name} eats the last crumb and recovers ${healed} health.`;break;}
    case "sweep": alive(run.enemies).slice().forEach(e=>dealDamage(e,v)); msg=`Tunnel Rush hits every enemy for ${v}.`; break;
    case "smoke": alive(run.party).forEach(u=>u.block+=v); drawCards(1); msg=`Every ally gains ${v} block. You draw a card.`; break;
    case "gambit": {const boss=run.party.find(u=>u.leader&&u.alive);drawCards(2);if(boss){const loss=Math.min(boss.hp,v);boss.hp-=loss;if(boss.hp===0){boss.alive=false;onRatDeath(boss);}msg=`Your leader pays ${loss} health to draw two cards.`;}else{msg="Draw two cards. Your fallen leader pays no health.";}break;}
    case "plague": dealDamage(target,v); target.poison=(target.poison||0)+3+(c.extraRot||0)+stats().poison; msg=`${target.name} takes ${v} damage and is infected with rot.`; break;
    case "mark": target.marked=v; msg=`${target.name} is marked. The next strike deals ${v} extra damage.`; break;
    case "scramble": target.block+=v; if(target.hp<=target.maxHp/2)drawCards(1); msg=`${target.name} gains ${v} block${target.hp<=target.maxHp/2?" and you draw a card":""}.`; break;
  }
  if(c.extraGuard)alive(run.party).forEach(u=>u.block+=c.extraGuard);
  run.discardPile.push(c); run.hand.splice(index,1); pendingCard=null; run.selectedCardId=null;
  log(msg); renderCombat();feedback(before,c.effect,target);if(c.effect==="gambit"||c.effect==="decree"||c.effect==="smoke")sound("paper");checkBattleEnd();if(run.battleOver){$("end-turn-button").disabled=true;document.querySelectorAll("[data-card-index],[data-discard]").forEach(el=>el.disabled=true);}
}
function dealDamage(target,amount) {
  let dmg=Math.max(0,amount);
  if(target.marked){dmg+=target.marked;log(`${target.name} is struck on the marked spot!`,"hit");target.marked=0;}
  const blocked=Math.min(target.block,dmg);target.block-=blocked;dmg-=blocked;target.hp-=dmg;
  log(`${target.name} suffers ${dmg} damage${blocked?` (${blocked} blocked)`:""}.`,target.team==="player"?"hit":"normal");
  if(target.hp<=0){target.hp=0;target.alive=false;log(`${target.name} has fallen.`,"death");if(target.team==="player")onRatDeath(target);}
}
function onRatDeath(rat) {
  meta.deaths++;
  run.fallenIds??=[]; if(!run.fallenIds.includes(rat.id))run.fallenIds.push(rat.id);
  addChronicle(`${rat.name} fell in the Warrens`,`${rat.name} died during the first expedition. The tunnels have one more secret and one fewer rat.`);
  run.party.filter(u=>u.alive).forEach(u=>{
    if(u.id==="grub" && rat.id==="nibs") u.memories.push("Nibs' death");
  });
}
function planTargets(){const live=alive(run.party);for(const e of alive(run.enemies)){if(e.boss||!live.length)continue;e.targetId=(e.role==='assassin'?live.reduce((a,b)=>a.hp<=b.hp?a:b):live[(run.turn+run.enemies.indexOf(e))%live.length]).unitId;}}
function enemyDamage(e){return e.attack+(e.boss&&((e.id==='tollkeeper'&&run.turn%3===0)||(e.id==='pale_serpent'&&run.turn%2===0))?Math.ceil(e.attack/2):0);}
function renderResults(){const r=run.result;if(!r)return;const b=r.boss;const ordinary=r.won&&!b;$("screen-results").classList.toggle("ordinary-victory",ordinary);if(ordinary&&!r.victoryArt)r.victoryArt=1+Math.floor(Math.random()*3);$("result-title").textContent=r.won?(b?'BOSS VANQUISHED':'The tunnel is yours'):'A very short reign';$("result-copy").textContent=r.won?`${b?b.name+' has fallen. ':''}All enemies defeated in ${run.turn} turns.`:'Your gang has fallen. The Chronicle remembers.';$("result-details").innerHTML=r.won?`<div class="victory-layout ${b?'with-boss':'with-victory-art'}">${b?`<img class="victory-boss" src="${bossArt(b,'intro')}" alt="${b.name}">`:`<img class="victory-scene" src="assets/encounters/victory_0${r.victoryArt}.png" alt="">`}<div><h3>Rewards collected</h3><div class="reward-grid">${[['🧀','Cheese',r.cheese],['⚙','Scrap',r.scrap],['☘','Spores',r.spores]].map(([i,n,v])=>`<div><b>${i} +${v}</b><span>${n}</span></div>`).join('')}</div><h3>Gang condition · ${r.recovery}% recovery</h3>${run.party.map(u=>`<div class="result-rat">${portraitMarkup(u)}<div><strong>${u.name}</strong><span>${u.hp}/${u.maxHp} HP</span><div class="health-track"><div class="health-fill" style="width:${u.hp/u.maxHp*100}%"></div></div></div></div>`).join('')}</div></div>${b?`<section class="blessing-panel ${r.chosen?'blessing-picked':'blessing-pending'}"><h3>✦ Permanent blessing earned ✦</h3><p class="blessing-instruction">Choose one blessing to empower your gang. <strong>${r.chosen?'1 / 1 selected':'0 / 1 selected'}</strong></p><div class="reward-grid blessing-grid">${r.choices.map(([k,v,n])=>`<button type="button" class="blessing" data-blessing="${k}" aria-pressed="${r.chosen===k}" ${r.blessingConfirmed?'disabled':''}><strong><span aria-hidden="true">${({attack:'⚔',energy:'♛',block:'▣',draw:'▤',poison:'☣',heal:'♥'})[k]}</span> ${n}</strong><b>+${v} ${statLabels[k]}</b><span class="blessing-select">${r.chosen===k?'✓ Selected':'Select'}</span></button>`).join('')}</div></section>`:''}`:'';$("continue-results-button").textContent=r.won?'Continue to the Map':'View Chronicle';$("continue-results-button").disabled=!!(b&&r.won&&!r.chosen);document.querySelectorAll('[data-blessing]').forEach(el=>el.onclick=()=>{if(r.blessingConfirmed)return;r.chosen=el.dataset.blessing;renderResults();});renderPromotions();}
function checkBattleEnd() {
  if(run.battleOver)return;
  if(!alive(run.enemies).length) {
    const b=currentBoss(), recovery=b?35:10;const cheese=b?12:run.elite?5:3,scrap=(b?7:run.elite?4:2)+(run.party.some(u=>u.id==='nibs'&&u.alive)?2:0),spores=b?3:1;
    run.battleOver=true;if(b)run.curse=0;run.resources.cheese+=cheese;run.resources.scrap+=scrap;run.resources.spores+=spores;alive(run.party).forEach(u=>u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*recovery/100)));run.marketRested=false;run.marketOffers=null;run.marketSold=[];
    earnExperience(run.party);run.result={won:true,boss:b,cheese,scrap,spores,recovery,choices:b?shuffle(blessings.filter(([k])=>k!=='energy'||stats().energy<5).filter(([k])=>k!=='attack'||stats().attack<6)).slice(0,3):[],chosen:null};addChronicle(b?b.name+' vanquished':'Encounter won',`Encounter ${run.chapter} completed in ${run.turn} turns.`);renderResults();
    finishBattle();
  } else if(!alive(run.party).length) {
    run.battleOver=true;
    run.result={won:false};renderResults();
    $("result-title").textContent="A very short reign";
    $("result-copy").textContent="Your gang has been wiped out. The tunnels are quiet again. They prefer it that way.";
    $("result-details").textContent="This expedition is over. Your Chronicle remembers the fallen.";
    addChronicle("The expedition ended","The entire gang was lost in the Dripping Warrens.");
    finishBattle();
  }
}
function finishBattle(){finishing=true;lockControls();const won=alive(run.enemies).length===0;announce(won?"VICTORY":"DEFEAT");setMusic("silent");setTimeout(()=>{finishing=false;lockControls();showScreen("results");playEntrance(won?(currentBoss()?"result_boss":"result_victory"):"result_defeat");if(won)sound("reward");},1600);}
async function enemyTurn(){
  enemyBusy=true;lockControls();renderCombat();announce("ENEMY TURN");sound("turn");await wait(850);
  for(const e of alive(run.enemies)){
    if(e.poison&&!(e.boss&&intent(e)[2]==="shed")){const before=snapshot();const rot=e.poison;e.poison=0;const guard=e.block;e.block=0;dealDamage(e,rot);e.block=guard;renderCombat();feedback(before,"rot");await wait(450);if(!e.alive)continue;}
    const targets=alive(run.party);if(!targets.length)break;
    const target=targets.find(u=>u.unitId===e.targetId)||targets[0];
    log(e.boss?`${e.name}: ${intent(e)[0]}!`:ordinaryAction(e,run.turn)==="attack"?`${e.name} attacks ${target.name}!`:`${e.name}: ${ordinaryAction(e,run.turn)}!`,"hit");unitEl(e)?.classList.add("lunge-left");sound(e.boss?intent(e)[3]:e.id==="crossbow_weasel"?"crossbow":"swing");await wait(350);
    const before=snapshot();const kind=e.boss?intent(e)[2]:null;if(e.boss){execute(e,run.party,run,dealDamage);}else{executeOrdinary(e,target,run.enemies,run.turn,dealDamage,log);e.weakened=false;}renderCombat();feedback(before,kind==="poison"||kind==="fang"?"rot":kind==="dread"?"dust":"damage");await wait(850);
  }
  for(const u of alive(run.party)){if(u.poison){const before=snapshot();u.poison--;log(`${u.name} suffers 3 rot damage.`,"hit");dealDamage(u,3);renderCombat();feedback(before,"rot");await wait(850);}}
  enemyBusy=false;lockControls();if(!alive(run.party).length||!alive(run.enemies).length){checkBattleEnd();renderCombat();return;}
  run.party.forEach(u=>{u.ap=u.maxAp;u.block=0;u.weakened=false;});run.attackBuff=0;run.dread=run.nextDread||0;run.nextDread=0;run.turn++;planTargets();run.enemies.filter(e=>e.boss&&e.alive).forEach(e=>chooseIntent(e));run.maxEnergy=energyCapacity();run.energy=Math.max(0,run.maxEnergy-(run.energyDrain||0));run.energyDrain=0;drawCards(Math.max(0,stats().draw-run.hand.length));renderCombat();announce("YOUR TURN");sound("turn");log("Your gang regroups. Your turn.");
}
function endTurn(){if(run.battleOver||enemyBusy||finishing)return;pendingCard=null;choosingAttackTarget=false;run.selectedCardId=null;enemyTurn();}
function showChronicle() {
  const entries=meta.chronicle;
  $("chronicle-content").innerHTML=entries.length?entries.map(e=>`<article class="chronicle-entry"><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.text)}</p><small>${escapeHtml(e.date||"")}</small></article>`).join(""):"<p class='muted'>The Chronicle is empty. A rare moment of peace.</p>";
  showScreen("chronicle");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

$("new-game-button").addEventListener("click",startNewGame);
$("continue-button").addEventListener("click",()=>{if(!loadGame())showScreen("menu");});
$("back-menu-button").addEventListener("click",()=>showScreen("menu"));
$("confirm-leader-button").addEventListener("click",()=>{if(!selectedLeader)return;selectedRecruits=[];renderRecruit();showScreen("recruit");});
$("start-combat-button").addEventListener("click",beginExpedition);
$("save-button").addEventListener("click",saveGame);
$("load-button").addEventListener("click",()=>{if(!loadGame())log("No saved expedition found.");});
$("restart-button").addEventListener("click",()=>{if(confirm(window.rkTranslate?.("Abandon this expedition and begin again?") || "Abandon this expedition and begin again?"))startNewGame();});
$("end-turn-button").addEventListener("click",endTurn);
function confirmBlessing(r){if(!r?.boss||!r.won||r.blessingConfirmed)return true;const choice=r.choices.find(x=>x[0]===r.chosen);if(!choice)return false;const [k,v]=choice;run.blessings??={};run.blessings[k]=(run.blessings[k]||0)+v;r.blessingConfirmed=true;return true;}
$("continue-results-button").addEventListener("click",()=>{if(!alive(run.party).length){showChronicle();return;}if(!run.map?.pending||run.party.some(u=>canPromote(u)&&!run.result?.promotionChoices?.[u.unitId])||!confirmBlessing(run.result))return;for(const u of run.party)if(canPromote(u)&&promote(u,run.result.promotionChoices[u.unitId]))sound("promotion");completeRoom();});
let forgeSelected=null;
function marketTab(evolution){$("market-rest").hidden=evolution;$("market-stock").hidden=evolution;$("market-evolutions").hidden=!evolution;$("market-tab-wares").setAttribute("aria-pressed",String(!evolution));$("market-tab-evolution").setAttribute("aria-pressed",String(evolution));}
$("market-tab-wares").onclick=()=>{sound("guard");marketTab(false);};$("market-tab-evolution").onclick=()=>{sound("guard");marketTab(true);};
function openMarket(){forgeSelected=null;marketTab(false);run.map.phase="market";showScreen("market");renderMarket();}
function renderMarket(){
 $("boss-warning").textContent=run.map?.pending&&reachable({...run.map,current:run.map.pending}).includes("boss")?"BOSS ENCOUNTER AHEAD · Prepare your gang":"";
 const migrateLabel=l=>l.replace(/(Recruit .* · 🧀 )10$/,(_,a)=>a+"12").replace(/(maximum HP · ⚙ )5$/,(_,a)=>a+"6").replace(/(Upgrade .* · ⚙ )4$/,(_,a)=>a+"5");if(run.marketOffers)run.marketOffers=run.marketOffers.map(migrateLabel);if(run.marketSold)run.marketSold=run.marketSold.map(migrateLabel);const r=run.resources; $("market-stats").innerHTML=statsMarkup(); $("market-wallet").innerHTML=`<span>🧀 <b>${r.cheese}</b><small>Cheese</small></span><span>⚙ <b>${r.scrap}</b><small>Scrap</small></span><span>☘ <b>${r.spores}</b><small>Spores</small></span>`;
 const stock=$("market-stock");stock.replaceChildren();
 const party=$("market-party");party.replaceChildren();
 for(const u of run.party){const el=document.createElement("div");el.className="market-rat";el.innerHTML=`${portraitMarkup(u)}<strong>${escapeHtml(u.name)}</strong><div class="market-hp"><i style="width:${Math.max(0,u.hp/u.maxHp*100)}%"></i></div><span>${u.hp}/${u.maxHp} HP</span>`;party.append(el);}
 const offers=[];function offer(label,key,cost,action,allowed,art,detail,valid=()=>allowed){offers.push({label,key,cost,action,allowed,art,detail,valid});}
 const hp=(u,n)=>`${u.name}: ${u.hp}/${u.maxHp} → ${Math.min(u.maxHp,u.hp+n)}/${u.maxHp} HP`;
 for(const u of alive(run.party)){
 offer(`${u.name}: Heal 10 HP · 🧀 3`,"cheese",3,()=>u.hp=Math.min(u.maxHp,u.hp+10),u.hp<u.maxHp,"healing_potion",hp(u,10),()=>u.alive&&u.hp<u.maxHp);
 offer(`${u.name}: +5 maximum HP · ⚙ 6`,"scrap",6,()=>{u.maxHp+=5;u.hp+=5;},true,"health_upgrade",`${u.hp}/${u.maxHp} → ${u.hp+5}/${u.maxHp+5} HP`);
 offer(`${u.name}: Cleanse · ☘ 2`,"spores",2,()=>{u.poison=0;u.weakened=false;u.marked=0;},!!(u.poison||u.weakened||u.marked),"mystic_spores",[u.poison?`Poison: ${u.poison} → 0`:"",u.weakened?"Weakened → cleared":"",u.marked?"Marked → cleared":""].filter(Boolean).join(" · "),()=>u.alive&&!!(u.poison||u.weakened||u.marked));}
 for(const t of recruits.filter(t=>!run.party.some(u=>u.id===t.id)&&!run.fallenIds?.includes(t.id)))offer(`Recruit ${t.name} · 🧀 12`,"cheese",12,()=>{const u=createUnit(t,"player");u.unitId=unitId();run.party=run.party.filter(r=>r.alive);run.party.push(u);},alive(run.party).length<5,`cards/${portraits[t.id]}`,`${t.title} · +${t.hp} gang HP\n${perkText(t.id)}${t.id==='nibs'?' · +2 scrap after victory':''}`);
 const deck=[...run.hand,...run.drawPile,...run.discardPile];
 for(const c of deck.filter((c,i)=>deck.findIndex(d=>d.id===c.id)===i&&["damage","block","heal","sweep","random_damage","crumb"].includes(c.effect)))offer(`Upgrade ${c.name} (+2) · ⚙ 5`,"scrap",5,()=>{for(const d of deck.filter(d=>d.id===c.id)){d.value+=2;d.text=d.text.replace(/\d+/,String(d.value));}},true,"weapon_upgrade",`${cardText(c)} → ${cardText(c,2)} · Energy ${c.cost}`);
 offer("Buy Rot & Plague · ☘ 4","spores",4,()=>run.drawPile.push(run.evolved?.plague_bite!==undefined?evolve(cards.plague_bite,run.evolved.plague_bite):clone(cards.plague_bite)),true,"magic_card",`${cardText(cards.plague_bite)} · Energy ${cards.plague_bite.cost}`);
 offer("Campfire: recover 15% HP",null,0,()=>{run.marketRested=true;alive(run.party).forEach(u=>u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*.15)));},!run.marketRested&&alive(run.party).some(u=>u.hp<u.maxHp),"campfire",alive(run.party).map(u=>hp(u,Math.ceil(u.maxHp*.15))).join(" · "));
 const camp=offers.pop();if(!run.marketOffers){const available=offers.filter(o=>o.allowed);const recruit=shuffle(available.filter(o=>o.label.startsWith("Recruit ")))[0];run.marketOffers=[...(recruit?[recruit]:[]),...shuffle(available.filter(o=>o!==recruit)).slice(0,recruit?3:4)].map(o=>o.label);run.marketSold=[];}
 for(const label of run.marketOffers){const o=[...offers,camp].find(x=>x.label===label);const sold=run.marketSold.includes(label);const tile=document.createElement("article");tile.className="market-tile";const art=document.createElement("img");const recruit=recruits.find(t=>label.startsWith("Recruit "+t.name));const fallback=recruit?`cards/${portraits[recruit.id]}`:label.includes("Heal")?"healing_potion":label.includes("maximum")?"health_upgrade":label.includes("Cleanse")?"mystic_spores":label.includes("Upgrade")?"weapon_upgrade":"magic_card";const path=o?.art||fallback;tile.dataset.kind=recruit?"recruit":path;art.src="assets/"+(path.startsWith("cards/")?path:`shop/shop_${path}.png`);art.alt="";const title=document.createElement("h3");title.textContent=label.split(" · ")[0];const detail=document.createElement("p");detail.textContent=sold?"SOLD":o?.detail||"Unavailable";const btn=document.createElement("button");btn.className="button";btn.textContent=sold?"SOLD":o&&!o.allowed&&path==="healing_potion"?"FULL HEALTH":o&&!o.allowed&&path==="mystic_spores"?"NO NEGATIVE EFFECTS":o?`${recruit?"Recruit":"Purchase"} · ${o.cost} ${o.key}`:"Unavailable";btn.disabled=sold||!o||!o.allowed||(o.key&&r[o.key]<o.cost);btn.onclick=()=>{if(btn.disabled||run.marketSold.includes(label)||!o.valid()||(o.key&&r[o.key]<o.cost))return;if(o.key)r[o.key]-=o.cost;o.action();sound(recruit?"victory":"heal");run.marketSold.push(label);renderMarket();};const tag=document.createElement("div");tag.className="market-tag";tag.textContent=recruit?"NEW RECRUIT":({healing_potion:"HEALING",health_upgrade:"VITALITY",weapon_upgrade:"CARD UPGRADE",mystic_spores:"CLEANSING",magic_card:"ARCANE CARD"}[path]||"OFFER");tile.append(tag,art,title,detail,btn);stock.append(tile);}
 renderEvolutions(deck);
 const rest=$("market-rest");rest.innerHTML=`<img src="assets/shop/shop_campfire.png" alt="Campfire"><div><h3>Rest Area</h3><p>${run.marketRested?"Your gang is rested.":"Recover 15% maximum HP per surviving rat. Free, once per visit."}</p><p class="rest-values">${run.marketRested?"":escapeHtml(camp.detail)}</p></div><button class="button" ${!camp.allowed?"disabled":""}>${run.marketRested?"Rested":!camp.allowed?"FULL HEALTH":"Rest by the Fire · Free"}</button>`;rest.querySelector("button").onclick=()=>{if(run.marketRested||!alive(run.party).some(u=>u.hp<u.maxHp))return;camp.action();sound("heal");renderMarket();};
}

async function startMapBattle(){if(finishing)return;run.map.phase="combat";finishing=true;lockControls();run.chapter=(run.map.region-1)*3+(run.map.pending==="boss"?3:run.map.columns.findIndex(col=>col.some(n=>n.id===run.map.pending))===1?1:2);run.battleOver=false;run.result=null;run.energyDrain=0;run.dread=0;run.nextDread=0;const region=Math.min(4,run.map.region), boss=currentBoss(), elite=run.map.columns.flat().find(n=>n.id===run.map.pending)?.type==='elite';run.elite=elite;const first=run.map.pending==='1-0';run.enemies=encounterRoster(region,first,elite,boss,enemies).map(t=>{const u=createUnit(t,"enemy");u.unitId=unitId();if(u.boss)chooseIntent(u);return u;});run.drawPile=shuffle([...run.hand,...run.drawPile,...run.discardPile]);run.hand=[];run.discardPile=[];run.turn=1;planTargets();run.attackBuff=0;run.firstAttackBonus=false;run.royalDecreeUsed=false;run.selectedUnitId=null;run.selectedCardId=null;pendingCard=null;choosingAttackTarget=false;run.maxEnergy=energyCapacity();run.energy=run.maxEnergy;run.party.forEach(u=>{u.ap=u.maxAp;u.block=0;u.bonusAttack=0;});drawCards(stats().draw);battleEvents=[];const names=["A toll in blood and cheese","The Forgotten Tunnels","The Iron Gate","The Hollow Cistern","The Drowned Passage"];const title=currentBoss()?.name||names[(run.chapter-1)%names.length];$("encounter-title").textContent=title;$("encounter-eyebrow").textContent=`The Dripping Warrens · Encounter ${run.chapter}`;renderCombat();if(currentBoss()){const b=currentBoss();run.map.phase="boss-intro";await presentBoss(b);finishing=false;lockControls();return;}showScreen("combat");setMusic("silent");const overlay=$("encounter-transition");overlay.querySelector("h2").textContent=`Encounter ${run.chapter}: ${title}`;overlay.hidden=false;playEntrance("battle");await wait(2300);overlay.hidden=true;setMusic("battle",true);finishing=false;lockControls();renderCombat();announce("YOUR TURN");}

$("chronicle-back-button").addEventListener("click",()=>showScreen("menu"));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("art-preview").open&&pendingCard){pendingCard=null;run.selectedCardId=null;renderCombat();log("Card selection cancelled.");}});

$("face-boss").onclick=async()=>{if(finishing)return;finishing=true;lockControls();run.map.phase="combat";showScreen("combat");setMusic("silent");renderCombat();const overlay=$("encounter-transition");overlay.querySelector("h2").textContent=currentBoss().name;overlay.hidden=false;playEntrance("boss");await wait(2500);overlay.hidden=true;setMusic(currentBoss().id);finishing=false;lockControls();renderCombat();announce("BOSS BATTLE");};
showScreen("menu");
window.ratKingdomReady = true;

// Inspect artwork before any gameplay click handler can run.
const artDialog = $("art-preview");
document.addEventListener("click", e => {
  const trigger = e.target.closest(".inspect-art");
  if (!trigger) return;
  const img = trigger.closest(".inspect-wrap, .unit")?.querySelector(".full-portrait, .card-art-image");
  if (!img) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const card = img.closest(".playing-card");
  const name = img.alt || card?.querySelector(".card-name")?.textContent || "Card artwork";
  $("preview-image").src = img.src;
  $("preview-image").alt = name;
  $("preview-name").textContent = name;
  artDialog.showModal();
}, true);
$("close-art-preview").addEventListener("click", () => artDialog.close());
artDialog.addEventListener("click", e => { if (e.target === artDialog) artDialog.close(); });

function openMap(){run.map.phase='map';showScreen('map');renderMap();}
function renderMap(){const m=run.map, next=reachable(m);$('map-region').textContent=`Region ${m.region}`;$('map-stats').innerHTML=statsMarkup();$('map-wallet').textContent=`🧀 ${run.resources.cheese}   ⚙ ${run.resources.scrap}   ☘ ${run.resources.spores}`;$('map-curse').textContent=run.curse?'Curse: -1 card damage until the boss falls.':'No active curse.';const pos={};m.columns.forEach((col,c)=>col.forEach((n,i)=>pos[n.id]=[100+c*200,col.length===1?230:80+i*150]));$('map-board').innerHTML=`<svg viewBox="0 0 1200 460" aria-hidden="true">${m.edges.map(([a,b])=>`<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" class="${m.visited.includes(a)&&m.visited.includes(b)?'travelled':next.includes(b)&&a===m.current?'available':''}"/>`).join('')}</svg>`+m.columns.flat().map(n=>{const r=rooms[n.type]||['🐀','Start',''];return `<button class="map-node ${m.visited.includes(n.id)?'visited':''} ${n.id===m.current?'current':''}" style="left:${pos[n.id][0]/12}%;top:${pos[n.id][1]/4.6}%" data-room="${n.id}" ${next.includes(n.id)?'':'disabled'} title="${r[2]}"><b>${r[0]}</b><span>${r[1]}</span><small>${r[2]}</small></button>`}).join('');$('map-board').querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>chooseRoom(b.dataset.room));}
function chooseRoom(id){const m=run.map;if(m.pending||!reachable(m).includes(id))return;m.pending=id;const n=m.columns.flat().find(n=>n.id===id);if(n.type==='battle'||n.type==='elite'||n.type==='boss'){startMapBattle();return;}if(n.type==='merchant'){run.marketOffers=null;run.marketSold=[];run.marketRested=false;openMarket();return;}renderRoom();}
// Presentation only: use the existing outcome strings, including those in older saves.
const roomArt={treasure:'treasure_vault',shrine:'shrine',camp:'campfire',mushroom:'mushroom_grove',mystery:'mystery_encounter'};
const roomRewards={
 'You gain 8 cheese.':['Reward received','treasure_vault_alt',[['+8','Cheese']]],
 'You gain 8 cheese, but each rat loses 4 HP.':['Reward with a penalty','lost_supplies',[['+8','Cheese'],['−4','HP per rat (up to)']]],
 'Blessing: +2 card damage permanently.':['Blessing received','shrine_blessing',[['+2','Card damage']]],
 'Curse: -1 card damage until the boss falls.':['Curse received','shrine_curse',[['−1','Card damage']]],
 'Your gang recovers 20% maximum HP.':['Rest completed','campfire',[['20%','Maximum HP recovered']]],
 'You gain 3 spores.':['Reward received','mushroom_grove',[['+3','Spores']]],
 'You gain 3 spores, but each rat loses 3 HP.':['Reward with a penalty','poisonous_spores',[['+3','Spores'],['−3','HP per rat']]],
 'You leave the room untouched.':['Room left untouched',null,[]]
};
Object.assign(roomRewards,{"You gain 4 cheese.": ["Reward received", "treasure_vault", [["+4", "Cheese"]]], "Royal treasure: 8 cheese and +1 permanent card damage.": ["Reward received", "treasure_vault_alt", [["+8", "Cheese"], ["+1", "Card damage"]]], "Medicinal mushrooms: 8 spores and 10% maximum HP recovered.": ["Reward received", "mushroom_grove_alt", [["+8", "Spores"], ["10%", "Maximum HP recovered"]]], "Poisonous spores: lose up to 3 HP per rat and suffer -1 card damage until the boss falls.": ["Curse received", "poisonous_spores", [["−3", "HP per rat (up to)"], ["−1", "Card damage"]]], "You gain 2 scrap.": ["Reward received", "mystery_encounter", [["+2", "Scrap"]]], "You gain 6 scrap.": ["Reward received", "mystery_encounter", [["+6", "Scrap"]]]});
roomRewards["You lose 0 cheese."]=["Reward with a penalty","lost_supplies",[["−0","Cheese"]]];
roomRewards["You lose 1 cheese."]=["Reward with a penalty","lost_supplies",[["−1","Cheese"]]];
roomRewards["You lose 2 cheese."]=["Reward with a penalty","lost_supplies",[["−2","Cheese"]]];
roomRewards["You lose 3 cheese."]=["Reward with a penalty","lost_supplies",[["−3","Cheese"]]];
roomRewards["You gain 3 scrap."]=["Reward received","treasure_vault_alt",[["+3","Scrap"]]];
Object.assign(roomRewards,{"Your gang recovers 15% maximum HP.":["Reward received","mushroom_grove_alt",[["15%","Maximum HP recovered"]]],"You gain 2 cheese.":["Reward received","lost_supplies",[["+2","Cheese"]]]});
const roomChoices={"treasure": [["Take a small cache: +4 cheese, safe.", "safe"], ["Salvage the ancient weapons: +3 scrap, safe.", "salvage"], ["Open the royal chest: 65% +8 cheese and +1 permanent card damage; 35% +8 cheese and lose up to 4 HP per rat.", "risk"]], "shrine": [["Pray: 65% +2 permanent card damage; 35% curse until the boss falls.", "risk"]], "camp": [["Rest safely: recover 20% maximum HP.", "safe"]], "mushroom": [["Harvest carefully: +3 spores, safe.", "safe"], ["Gather medicinal mushrooms: recover 15% maximum HP, safe.", "medicinal"], ["Gather glowing mushrooms: 70% +8 spores and recover 10% maximum HP; 30% lose up to 3 HP per rat and receive a curse.", "risk"]], "mystery": [["Search the entrance: +2 scrap, safe.", "safe"], ["Collect abandoned provisions: +2 cheese, safe.", "provisions"], ["Explore deeper: 65% +6 scrap; 35% lose up to 3 cheese.", "risk"]]};
function renderRoom(){const m=run.map,n=m.columns.flat().find(n=>n.id===m.pending);if(!n){openMap();return;}m.phase='room';showScreen('room');const r=rooms[n.type], reward=roomRewards[m.outcome];const art=$('room-art'), panel=$('room-panel');const file=reward?.[1]||roomArt[n.type];swapArt(art,file?`assets/encounters/${file}.png`:null);panel.dataset.roomType=n.type;panel.dataset.roomResolved=String(!!m.outcome);panel.dataset.tone=!m.outcome||!reward?.[2].length?'neutral':reward[2].some(([v])=>v.startsWith('−'))?'negative':'positive';$('room-title').textContent=r[1];$('room-icon').textContent=r[0];$('room-copy').textContent=r[2];$('room-copy').hidden=!!m.outcome;$('room-reward').hidden=!m.outcome;$('room-reward-title').textContent=reward?.[0]||'';$('room-values').innerHTML=(reward?.[2]||[]).map(([v,label])=>`<div class="room-value ${v.startsWith('−')?'penalty':''}"><b>${v}</b><span>${label}</span></div>`).join('');$('room-outcome').textContent=m.outcome||'';$('room-action').hidden=true;const options=$('room-options');options.replaceChildren();options.hidden=!!m.outcome;if(!m.outcome)for(const [label,mode] of roomChoices[n.type]||[]){const button=document.createElement('button');button.className='button room-choice';button.textContent=mode==='risk'?riskLabel(label,n.type,stats().cunning):label;button.onclick=()=>resolveRoom(n.type,mode);options.append(button);}$('room-skip').hidden=!!m.outcome||n.type!=='shrine';$('room-continue').hidden=!m.outcome;$('room-skip').onclick=()=>{if(m.outcome||n.type!=='shrine')return;m.outcome='You leave the room untouched.';renderRoom();};}
function riskLabel(label,type,rating){const success=riskSuccess(type,rating);return label.replace(/\d+%/,success+'%').replace(/; \d+%/,'; '+(100-success)+'%');}
function resolveRoom(type,mode){const m=run.map;if(m.outcome||m.phase!=='room'||!roomChoices[type]?.some(([,key])=>key===mode))return;const bad=Math.random()>=riskSuccess(type,stats().cunning)/100;const hurt=n=>alive(run.party).forEach(u=>u.hp=Math.max(1,u.hp-n));const heal=p=>alive(run.party).forEach(u=>u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*p)));const bless=n=>{run.blessings??={};run.blessings.attack=(run.blessings.attack||0)+n;};
if(type==='treasure'){if(mode==='salvage'){run.resources.scrap+=3;m.outcome="You gain 3 scrap.";}else if(mode==='safe'){run.resources.cheese+=4;m.outcome="You gain 4 cheese.";}else{run.resources.cheese+=8;if(bad){hurt(4);m.outcome='You gain 8 cheese, but each rat loses 4 HP.';}else{bless(1);m.outcome="Royal treasure: 8 cheese and +1 permanent card damage.";}}}
if(type==='shrine'){if(bad){run.curse=1;m.outcome='Curse: -1 card damage until the boss falls.';}else{bless(2);m.outcome='Blessing: +2 card damage permanently.';}}
if(type==='camp'){heal(.2);m.outcome='Your gang recovers 20% maximum HP.';}
if(type==='mushroom'){if(mode==='medicinal'){heal(.15);m.outcome='Your gang recovers 15% maximum HP.';}else if(mode==='safe'){run.resources.spores+=3;m.outcome='You gain 3 spores.';}else if(bad){hurt(3);run.curse=1;m.outcome="Poisonous spores: lose up to 3 HP per rat and suffer -1 card damage until the boss falls.";}else{run.resources.spores+=8;heal(.1);m.outcome="Medicinal mushrooms: 8 spores and 10% maximum HP recovered.";}}
if(type==='mystery'){if(mode==='provisions'){run.resources.cheese+=2;m.outcome='You gain 2 cheese.';}else if(mode==='safe'){run.resources.scrap+=2;m.outcome="You gain 2 scrap.";}else if(!bad){run.resources.scrap+=6;m.outcome="You gain 6 scrap.";}else{const loss=Math.min(3,run.resources.cheese);run.resources.cheese-=loss;m.outcome='You lose '+loss+' cheese.';}}renderRoom();}
function completeRoom(){const m=run.map;if(!m.pending)return;m.current=m.pending;m.visited.push(m.pending);m.pending=null;m.outcome=null;const nextRegion=m.current==='boss';if(nextRegion)run.map=generateMap(m.region+1);openMap();if(nextRegion)regionTransition();}
$('room-continue').onclick=completeRoom;$('market-next').onclick=completeRoom;

function regionTransition(){const el=$("region-transition"),region=run.map.region;el.querySelector("h2").textContent=["I","II","III","IV"][region-1]||String(region);el.querySelector("h3").textContent=`Region ${region}`;el.querySelector("p").textContent=["Every kingdom begins beneath the dirt.","Deeper into the darkness.","Not all shadows are empty.","The crown awaits the worthy."][(region-1)%4];el.showModal();if(region===1){setMusic("silent");playEntrance("expedition");}else sound("turn");const timer=setTimeout(()=>{if(el.open)el.close();},3000);el.onclose=()=>{clearTimeout(timer);if(region===1){stopEntrance("expedition");setMusic("menu");}};el.onclick=()=>el.close();}
function renderPromotions(){
 if(!run.result?.won)return;
 const live=run.party.filter(u=>u.alive), eligible=live.filter(canPromote), choices=run.result.promotionChoices||{}, selected=eligible.filter(u=>choices[u.unitId]).length;
 const panel=document.createElement("section");panel.className="progression-panel promotion-panel";
 panel.innerHTML=eligible.length?`<h3>✦ Promotion earned ✦</h3><p class="promotion-instruction">Choose one upgrade for each eligible rat. <strong>${selected} / ${eligible.length} selected</strong></p>`:'<h3>Rat experience</h3>';
 const grid=document.createElement('div');grid.className='promotion-grid';
 for(const u of live){const row=document.createElement('div'), ready=canPromote(u), rank=u.rank||0, xp=u.xp||0, goal=Math.min(15,5*(rank+1));row.className='promotion-rat'+(ready?' promotion-ready':'')+(ready&&choices[u.unitId]?' promotion-selected':'');
 row.innerHTML=`<div class="promotion-name"><strong>${escapeHtml(u.name)}</strong><span>${ranks[rank]}${ready?' → '+ranks[rank+1]:''}</span></div>`;
 if(ready){const options=document.createElement('div');options.className='promotion-options';for(const [choice,name,detail,icon] of [['block','Iron Hide','+2 gang block','▣'],['health','Hard to Kill','+5 maximum HP','♥']]){const btn=document.createElement('button');btn.type='button';btn.className='button promotion-option promotion-'+choice;const picked=choices[u.unitId]===choice;btn.innerHTML=`<strong>${icon} ${name}${picked?' ✓':''}</strong><span>${detail}</span>`;btn.setAttribute('aria-pressed',String(picked));btn.onclick=()=>{run.result.promotionChoices??={};run.result.promotionChoices[u.unitId]=choice;renderResults();};options.append(btn);}row.append(options);}else{row.insertAdjacentHTML('beforeend',`<div class="promotion-xp">XP ${xp} / ${goal}</div><div class="health-track"><div class="health-fill" style="width:${Math.min(100,xp/goal*100)}%"></div></div>`);}grid.append(row);}
 panel.append(grid);$("result-details").append(panel);if(selected<eligible.length)$("continue-results-button").disabled=true;
}
function evolutionChanges(c,next){const out=[];const add=(label,a,b,lower=false)=>{if(a!==b)out.push([`${label}: ${a} → ${b}`, (lower?b<a:b>a)?'gain':'loss']);};const block=['block','scramble'].includes(c.effect);add(block?'Block':'Damage',effective(c),effective(next));add('Energy',c.cost,next.cost,true);const rot=x=>x.effect==='plague'?3+(x.extraRot||0)+stats().poison:0;add('Rot damage',rot(c),rot(next));add('Block to every ally',c.extraGuard||0,next.extraGuard||0);if(c.effect==='random_damage'&&next.effect==='damage')out.push(['Choose your target instead of a random enemy','gain']);if(next.effect==='scramble'&&c.effect!=='scramble')out.push(['Draw a card at half health or below','gain']);return out;}
function renderEvolutions(deck){
 const panel=$("market-evolutions");panel.replaceChildren();
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const list=deck.filter((c,i)=>evolutions[c.id]&&deck.findIndex(d=>d.id===c.id)===i);
 const head=make("div","forge-heading");head.append(make("h3","","The Rat Forge"),make("p","","Choose a card to transform. Each evolution costs 8 scrap."));panel.append(head);
 if(!list.length){panel.append(make("p","","No eligible cards"));return;}
 const c=list.find(d=>d.id===forgeSelected)||list.find(d=>run.evolved?.[d.id]===undefined)||list[0];forgeSelected=c.id;
 const picker=make("div","forge-picker");for(const d of list){const btn=make("button","forge-select",d.name);btn.type="button";btn.setAttribute("aria-pressed",String(d.id===c.id));btn.onclick=()=>{forgeSelected=d.id;renderEvolutions(deck);};picker.append(btn);}panel.append(picker);
 const base=make("div","forge-base");base.append(make("strong","",c.name),make("span","",cardText(c)),make("small","",`Energy ${c.cost}`));panel.append(base);
 if(c.evolution!==undefined||run.evolved?.[c.id]!==undefined){panel.append(make("p","forge-done","Evolved"));return;}
 const options=make("div","forge-options");for(let i=0;i<2;i++){const next=evolve(c,i),tile=make("article",`forge-option forge-option-${i}`);tile.append(make("h4","",next.name),make("p","",cardText(next)),make("small","",`Energy ${next.cost}`));for(const [label,tone] of evolutionChanges(c,next))tile.append(make("div",`forge-change ${tone}`,label));const btn=make("button","forge-buy",run.resources.scrap<evolutionCost?"Not enough scrap":"Forge card · 8 scrap");btn.disabled=run.resources.scrap<evolutionCost;btn.onclick=()=>{if(run.resources.scrap<evolutionCost||run.evolved?.[c.id]!==undefined)return;run.resources.scrap-=evolutionCost;run.evolved??={};run.evolved[c.id]=i;for(const d of deck.filter(d=>d.id===c.id))Object.assign(d,evolve(d,i));renderMarket();forgeCelebration(next.name);};tile.append(btn);options.append(tile);}panel.append(options);
}
function forgeCelebration(name){
 const dialog=document.createElement("dialog");dialog.className="forge-celebration";let img=document.createElement("img");img.src="assets/encounters/card_forging.png";img.alt="";const title=document.createElement("h3");title.textContent="Forging your card";const detail=document.createElement("p");detail.textContent=name;const btn=document.createElement("button");btn.textContent="Continue";btn.className="forge-buy";btn.disabled=true;btn.hidden=true;dialog.append(img,title,detail,btn);document.body.append(dialog);const timers=[];const later=(fn,ms)=>timers.push(setTimeout(fn,ms));const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;const completion=new Image();completion.src="assets/encounters/evolution_complete.png";const finish=async()=>{await swapArt(img,completion.src);if(!dialog.open)return;img=dialog.querySelector("img");img.classList.remove("forge-fade");title.textContent="Evolution complete";dialog.classList.remove("striking");btn.disabled=false;btn.hidden=false;btn.focus();sound("promotion");};btn.onclick=()=>dialog.close();dialog.addEventListener("cancel",e=>{if(btn.disabled)e.preventDefault();});dialog.addEventListener("close",()=>{timers.forEach(clearTimeout);stopEntrance("forge");setForgeDucking(false);dialog.remove();},{once:true});dialog.showModal();setForgeDucking(true);playEntrance("forge");for(const ms of [1000,1800,2600,3400,4200])later(()=>{if(!reduced){dialog.classList.remove("striking");void img.offsetWidth;dialog.classList.add("striking");}},ms);later(()=>{dialog.classList.remove("striking");img.classList.add("forge-fade");},4600);later(finish,6000);
}
