export function freshMeta() {
  return { unlockedLeaders:["pretender","scrapper","tinkerer"], chronicle:[], runsCompleted:0, deaths:0 };
}

export function createUnit(template, team, leader = false) {
  return {
    ...structuredClone(template),
    team, leader,
    maxHp: template.hp, block:0, ap:2, maxAp:2,
    alive:true, selected:false, bonusAttack:0, weakened:false,
    relationships:{}, memories:[]
  };
}

export function freshRun() {
  return {
    active:false, leaderId:null, party:[], enemies:[],
    resources:{cheese:10,scrap:3,spores:0},
    energy:3,maxEnergy:3, hand:[], drawPile:[], discardPile:[],
    turn:1, selectedUnitId:null, selectedCardId:null,
    battleOver:false, rewardClaimed:false, firstAttackBonus:false,
    royalDecreeUsed:false, log:"The tunnel smells of wet stone and unpaid taxes."
  };
}
