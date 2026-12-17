// Expedition-only progression. Evolutions apply to all copies of a card family.
export const evolutions={
 cheap_shot:[['Butcher’s Strike','damage',3,0],['Festering Blade','plague',0,0]],
 tunnel_rush:[['Relentless Assault','sweep',4,0],['Ambush','sweep',0,-1]],
 plague_bite:[['Black Rot','plague',0,0,3],['Spore Infestation','plague',3,0]],
 dirty_trick:[['Blinding Dust','weaken',0,0,0,3],['Cruel Trick','weaken',3,0]],
 brace:[['Iron Resolve','block',4,0],['Last Stand','scramble',2,0]],
 contraption:[['Overcharged','random_damage',5,0],['Refined Machinery','damage',2,0]]
};
export const evolutionCost=8;
export function evolve(c,choice){const [name,effect,bonus,cost,rot=0,guard=0]=evolutions[c.id][choice];const value=c.value+bonus;const texts={damage:`Deal ${value} damage to an enemy.`,plague:`Deal ${value} damage. Target suffers ${3+rot} rot damage next turn.`,sweep:`Deal ${value} damage to every enemy.`,weaken:`Deal ${value} damage and weaken an enemy.`,block:`Give one ally ${value} block.`,scramble:`Give an ally ${value} block. Draw a card at half health or below.`,random_damage:`Deal ${value} damage to a random enemy.`};return {...c,name,effect,value,cost:Math.max(0,c.cost+cost),target:['sweep','random_damage'].includes(effect)?'none':['block','scramble'].includes(effect)?'ally':'enemy',text:texts[effect]+(guard?' Every ally gains 3 block.':''),evolution:choice,extraRot:rot,extraGuard:guard};}
export const ranks=['Recruit','Veteran','Elite','Legend'];
export function earnExperience(party){for(const u of party)if(u.alive&&u.hp>0)u.xp=(u.xp||0)+1;}
export function canPromote(u){return u.alive&&u.hp>0&&(u.rank||0)<3&&(u.xp||0)>=5*((u.rank||0)+1);}
export function promote(u,choice){if(!canPromote(u)||!['block','health'].includes(choice))return false;u.rank=(u.rank||0)+1;if(choice==='health'){u.maxHp+=5;u.hp+=5;}else u.promotionBlock=(u.promotionBlock||0)+2;return true;}
