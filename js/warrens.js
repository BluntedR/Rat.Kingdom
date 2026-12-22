export const rooms={elite:["⚔","Elite battle","Dangerous enemies, extra rewards."],mystery:['?','Mystery Passage','Explore for scrap or risk losing supplies.'],battle:['⚔','Battle','Fight for ordinary battle rewards.'],treasure:['◆','Treasure Vault','Choose how to search the vault.'],shrine:['✦','Forgotten Shrine','Gain +2 card damage permanently, or suffer -1 card damage until the boss falls.'],camp:['♨','Campfire','Recover 20% maximum HP. No loot.'],merchant:['⚖','Merchant','Trade resources for upgrades and recruits.'],mushroom:['☘','Mushroom Grove','Choose how to harvest mushrooms.'],boss:['♛','Boss','Mandatory boss battle and permanent blessing.']};
export function generateMap(region,random=Math.random){
 const pick=a=>a[Math.floor(random()*a.length)];
 const columns=[[{id:'start',type:'start'}], [{id:'1-0',type:'battle'}], [], [{id:'3-0',type:region>=2?'elite':'battle'}], [{id:'4-0',type:'merchant'}], [{id:'boss',type:'boss'}]];
 const pool=['treasure','shrine','mushroom','camp','mystery'];
 for(let i=0;i<3;i++){const type=pick(pool);pool.splice(pool.indexOf(type),1);columns[2].push({id:`2-${i}`,type});}
 const edges=[];for(let c=0;c<columns.length-1;c++)for(const a of columns[c])for(const b of columns[c+1])edges.push([a.id,b.id]);
 return {region,columns,edges,current:'start',visited:['start'],pending:null};
}
export const reachable=m=>m.edges.filter(e=>e[0]===m.current).map(e=>e[1]);
