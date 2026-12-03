export type Faction='US'|'PRC';
export type Card={id:string;name:string;faction:Faction;kind:'Squadron'|'Enabler';copies:number;description:string};
export const catalog:Card[]=(['US','PRC'] as const).flatMap(faction=>['Aurora','Prism','Echo','Orbit'].map((name,i)=>({id:`${faction}-${i}`,name:`${name} ${i<2?'squadron':'enabler'}`,faction,kind:i<2?'Squadron':'Enabler',copies:4,description:'Original placeholder. No automatic effect; agree on tabletop outcome.'})));
export const zones=['Band 0 / US','Band 1','Band 2','Band 3','Band 4','Band 5','Band 6 / PRC','US Standoff','PRC Standoff','US Contingency','Graveyard'];
export const notice='Guide-informed sandbox · Official cards & token stats missing · Original placeholder assets';
