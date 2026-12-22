// Encounter budgets increase gradually; support actions replace attacks, not add to them.
export function encounterRoster(region,first,elite,boss,templates){
 const r=Math.max(1,Math.min(4,region));
 const make=(role,i=0)=>{const base=templates[role==='guard'||role==='healer'?0:1];const hp=({guard:30,assassin:24,healer:25,bruiser:35})[role]+(r-1)*12;return {...base,name:role==='healer'?'Sporecaller':role==='assassin'?'Gutcutter':base.name,title:({guard:'Sentinel',assassin:'Assassin',healer:'Support',bruiser:'Bruiser'})[role],role,hp,maxHp:hp,attack:({guard:4,assassin:4,healer:3,bruiser:5})[role]+(r-1)*2};};
 if(boss)return [{...boss,boss:true,hp:boss.hp+(r-1)*15},...Array.from({length:r===1?0:r===2?1:2},(_,i)=>make(i?'assassin':'guard'))];
 if(r===1&&first&&!elite)return [{...templates[0],role:'bruiser'}];
 const roles=elite?['guard','assassin','healer','bruiser'].slice(0,r===1?2:r===4?4:3):r===1?['bruiser','assassin']:r===2?['guard','assassin']:r===3?['guard','assassin','healer']:['guard','assassin','healer','bruiser'];return roles.map(make);
}
export function ordinaryAction(e,turn){return e.role==='guard'&&turn%2===0?'guard':e.role==='healer'&&turn%2===0?'heal':'attack';}
export function ordinaryDamage(e,turn){return Math.max(0,e.attack+(e.role==='assassin'?Math.min(4,turn-1):0)-(e.weakened?2:0));}
export function executeOrdinary(e,target,enemies,turn,hit,log){const action=ordinaryAction(e,turn);if(action==='guard'){for(const u of enemies.filter(x=>x.alive))u.block=Math.max(u.block,Math.ceil(e.attack/2)+2);log(e.name+' protects allies.');}else if(action==='heal'){for(const u of enemies.filter(x=>x.alive))u.hp=Math.min(u.maxHp,u.hp+e.attack);log(e.name+' heals allies.');}else hit(target,ordinaryDamage(e,turn));}
