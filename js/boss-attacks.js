// Intent is stored on the enemy, so rendering and saving never reroll it.
export const attacks={
 tollkeeper:[['Iron Cleaver',1,'single','blade'],['Bone Crusher',1.5,'single','heavy'],['Pay the Toll',.5,'all','guard']],
 sewer_king:[['Filthy Tongue',1,'single','blade'],['Toxic Belch',0,'poison','rot-rich'],['Devour',1,'drain','heavy']],
 hollow_owl:[['Razor Talons',1,'single','blade'],['Hollow Screech',.5,'energy','screech'],['Wings of Dread',.5,'dread','dust']],
 pale_serpent:[['Venomous Fang',1,'fang','rot-rich'],['Constrict',1.5,'single','heavy'],['Shedding Skin',0,'shed','guard']]
};
export function chooseIntent(e,random=Math.random){const r=random();let i=r<.5?0:r<.75?1:2;if(e.lastIntent>0&&i>0)i=0;e.intentIndex=i;return attacks[e.id][i];}
export function intent(e){return attacks[e.id][e.intentIndex]||chooseIntent(e);}
export function damage(e){return Math.max(0,Math.ceil(e.attack*intent(e)[1])-(e.weakened?2:0));}
export function describe(e){const [name,,kind]=intent(e),d=damage(e);return [name,({single:`${d} damage to one rat`,all:`${d} damage to every rat`,poison:'1 rot on every rat',drain:`${d} damage; heals for HP lost`,energy:`${d} damage; -1 energy next turn`,dread:`${d} damage; -2 card damage next turn`,fang:`${d} damage; 1 rot on target`,shed:`Clears rot, mark and weakness; gains ${Math.ceil(e.attack/2)} block`})[kind]];}
export function execute(e,party,run,hit,random=Math.random){const [name,,kind]=intent(e),d=damage(e),live=party.filter(u=>u.alive);if(!live.length)return;const target=live[Math.floor(random()*live.length)];if(kind==='all')live.forEach(u=>hit(u,d));else if(kind==='poison')live.forEach(u=>u.poison=(u.poison||0)+1);else if(kind==='shed'){e.poison=0;e.marked=0;e.block+=Math.ceil(e.attack/2);}else{const hp=target.hp;hit(target,d);if(kind==='drain')e.hp=Math.min(e.maxHp,e.hp+hp-target.hp);if(kind==='energy')run.energyDrain=1;if(kind==='dread')run.nextDread=2;if(kind==='fang'&&target.alive)target.poison=(target.poison||0)+1;}e.weakened=false;e.lastIntent=e.intentIndex;return name;}
