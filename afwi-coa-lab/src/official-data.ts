/* Transcribed from user-supplied Card Reference tables. Card images / SOS guide take precedence over summaries. */
export type Side="US"|"PRC";
export type Attack={range:number;hit:number;exploding:boolean};
export type UnitSpec={id:string;name:string;faction:Side;generate:number;move:number;acquire:number;bonus:number;acquireRolls:number;air:Attack|null;surface:Attack|null;md:boolean;winchester:number|null;airSalvos:number|null;surfaceSalvos:number|null;av:number;kind:"air"|"ground"|"ship";vp:number};
export type OfficialCard={id:number;name:string;faction:Side;kind:string;unit?:string;use:string;category?:string;description:string};
export const units:UnitSpec[]=[
  {
    "id": "US:F-22",
    "name": "F-22",
    "faction": "US",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": null,
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 4,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:F-35A",
    "name": "F-35A",
    "faction": "US",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 4,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:F-15C",
    "name": "F-15C",
    "faction": "US",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": null,
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:F-15E",
    "name": "F-15E",
    "faction": "US",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:F-16C",
    "name": "F-16C",
    "faction": "US",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 3,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:B-52",
    "name": "B-52",
    "faction": "US",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": null,
    "surface": {
      "range": 6,
      "hit": 2,
      "exploding": true
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 3
  },
  {
    "id": "US:AEW",
    "name": "AEW",
    "faction": "US",
    "generate": 1,
    "move": 1,
    "acquire": 3,
    "bonus": 2,
    "acquireRolls": 2,
    "air": null,
    "surface": null,
    "md": false,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 3
  },
  {
    "id": "US:EC-130",
    "name": "EC-130",
    "faction": "US",
    "generate": 1,
    "move": 1,
    "acquire": 0,
    "bonus": 0,
    "acquireRolls": 1,
    "air": null,
    "surface": null,
    "md": false,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 3,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:ADA",
    "name": "ADA",
    "faction": "US",
    "generate": 1,
    "move": 0,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": null,
    "md": true,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "ground",
    "vp": 3
  },
  {
    "id": "US:Attack UAS",
    "name": "Attack UAS",
    "faction": "US",
    "generate": 4,
    "move": 1,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": null,
    "surface": {
      "range": 1,
      "hit": 3,
      "exploding": false
    },
    "md": false,
    "winchester": 3,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 3,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:Recon UAS",
    "name": "Recon UAS",
    "faction": "US",
    "generate": 2,
    "move": 1,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 2,
    "air": null,
    "surface": null,
    "md": false,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 3,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "US:DDG 115",
    "name": "DDG 115",
    "faction": "US",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 3,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 3,
      "hit": 2,
      "exploding": true
    },
    "md": true,
    "winchester": null,
    "airSalvos": 4,
    "surfaceSalvos": 1,
    "av": 2,
    "kind": "ship",
    "vp": 3
  },
  {
    "id": "US:DDG 81",
    "name": "DDG 81",
    "faction": "US",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 3,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 3,
      "hit": 2,
      "exploding": true
    },
    "md": true,
    "winchester": null,
    "airSalvos": 4,
    "surfaceSalvos": 1,
    "av": 2,
    "kind": "ship",
    "vp": 3
  },
  {
    "id": "PRC:J-20B",
    "name": "J-20B",
    "faction": "PRC",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": null,
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 4,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:J-16",
    "name": "J-16",
    "faction": "PRC",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:J-15",
    "name": "J-15",
    "faction": "PRC",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:J-10",
    "name": "J-10",
    "faction": "PRC",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 3,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:JH-7",
    "name": "JH-7",
    "faction": "PRC",
    "generate": 4,
    "move": 2,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 3,
      "exploding": false
    },
    "surface": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:H-6K",
    "name": "H-6K",
    "faction": "PRC",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": null,
    "surface": {
      "range": 6,
      "hit": 2,
      "exploding": true
    },
    "md": false,
    "winchester": 4,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 3
  },
  {
    "id": "PRC:AEW",
    "name": "AEW",
    "faction": "PRC",
    "generate": 1,
    "move": 1,
    "acquire": 3,
    "bonus": 2,
    "acquireRolls": 2,
    "air": null,
    "surface": null,
    "md": false,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "air",
    "vp": 3
  },
  {
    "id": "PRC:Long-Range ADA",
    "name": "Long-Range ADA",
    "faction": "PRC",
    "generate": 1,
    "move": 0,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 3,
      "hit": 2,
      "exploding": false
    },
    "surface": null,
    "md": true,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "ground",
    "vp": 3
  },
  {
    "id": "PRC:Mid-Range ADA",
    "name": "Mid-Range ADA",
    "faction": "PRC",
    "generate": 1,
    "move": 0,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 1,
      "hit": 2,
      "exploding": false
    },
    "surface": null,
    "md": true,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 2,
    "kind": "ground",
    "vp": 3
  },
  {
    "id": "PRC:Attack UAS",
    "name": "Attack UAS",
    "faction": "PRC",
    "generate": 4,
    "move": 1,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": null,
    "surface": {
      "range": 1,
      "hit": 3,
      "exploding": false
    },
    "md": false,
    "winchester": 3,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 3,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:Recon UAS",
    "name": "Recon UAS",
    "faction": "PRC",
    "generate": 2,
    "move": 1,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 2,
    "air": null,
    "surface": null,
    "md": false,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": null,
    "av": 3,
    "kind": "air",
    "vp": 1
  },
  {
    "id": "PRC:Nanning #162",
    "name": "Nanning #162",
    "faction": "PRC",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 3,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 3,
      "hit": 2,
      "exploding": true
    },
    "md": true,
    "winchester": null,
    "airSalvos": 4,
    "surfaceSalvos": 1,
    "av": 2,
    "kind": "ship",
    "vp": 3
  },
  {
    "id": "PRC:Dalian #105",
    "name": "Dalian #105",
    "faction": "PRC",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 1,
    "acquireRolls": 1,
    "air": {
      "range": 3,
      "hit": 2,
      "exploding": false
    },
    "surface": {
      "range": 3,
      "hit": 2,
      "exploding": true
    },
    "md": true,
    "winchester": null,
    "airSalvos": 4,
    "surfaceSalvos": 1,
    "av": 2,
    "kind": "ship",
    "vp": 3
  },
  {
    "id": "PRC:Missile Boat Flotilla",
    "name": "Missile Boat Flotilla",
    "faction": "PRC",
    "generate": 1,
    "move": 1,
    "acquire": 2,
    "bonus": 0,
    "acquireRolls": 1,
    "air": null,
    "surface": {
      "range": 2,
      "hit": 3,
      "exploding": true
    },
    "md": false,
    "winchester": null,
    "airSalvos": null,
    "surfaceSalvos": 1,
    "av": 3,
    "kind": "ship",
    "vp": 3
  }
];
export const officialCards:OfficialCard[]=[
  {
    "id": 1,
    "name": "124th Attack Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:Attack UAS",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 2,
    "name": "69th Bomb Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:B-52",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 3,
    "name": "99th Recon Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:Recon UAS",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 4,
    "name": "960th AEW Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:AEW",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 5,
    "name": "90th Fighter Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:F-22",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 6,
    "name": "44th Fighter Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:F-15C",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 7,
    "name": "23rd Bomb Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:B-52",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 8,
    "name": "34th Fighter Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:F-35A",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 9,
    "name": "391st Fighter Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:F-15E",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 10,
    "name": "480th Fighter Squadron",
    "faction": "US",
    "kind": "Squadron",
    "unit": "US:F-16C",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 11,
    "name": "AC-130 Gunship Attack",
    "faction": "US",
    "kind": "Enabler",
    "category": "SOF",
    "use": "1U Resp",
    "description": "Cancel a PRC SOF card."
  },
  {
    "id": 12,
    "name": "Personnel Recovery",
    "faction": "US",
    "kind": "Enabler",
    "category": "SOF",
    "use": "1U Resp",
    "description": "Recover a just-lost US aircraft to Band 1 (not destroyed); it re-enters fresh and  face-down  — the enemy must re-acquire it."
  },
  {
    "id": 13,
    "name": "Forward Observers",
    "faction": "US",
    "kind": "Enabler",
    "category": "SOF",
    "use": "1U Resp",
    "description": "Play immediately after US declares an air-to-surface strike. The strike automatically hits (no to-hit roll, so the aircraft does not go Winchester)."
  },
  {
    "id": 14,
    "name": "SOF Reconnaissance",
    "faction": "US",
    "kind": "Enabler",
    "category": "SOF",
    "use": "1U",
    "description": "Roll D4, acquire that many PRC tokens; on a 4, +1 Cyber."
  },
  {
    "id": 15,
    "name": "SOF Cyber Infiltration",
    "faction": "US",
    "kind": "Enabler",
    "category": "SOF",
    "use": "1U",
    "description": "Roll to raise your Cyber Rate."
  },
  {
    "id": 16,
    "name": "Aerial Refueling",
    "faction": "US",
    "kind": "Enabler",
    "category": "Mobility/ MX",
    "use": "MU",
    "description": "Place one extra Squadron beyond the posture limit."
  },
  {
    "id": 17,
    "name": "Quick-Turn Mobility",
    "faction": "US",
    "kind": "Enabler",
    "category": "Mobility/ MX",
    "use": "1U Resp",
    "description": "Recover a just-lost US aircraft (like Personnel Recovery; returns face-down)."
  },
  {
    "id": 18,
    "name": "Rapid Resupply",
    "faction": "US",
    "kind": "Enabler",
    "category": "Mobility/ MX",
    "use": "1U",
    "description": "Recover any discarded Squadron/Enabler card; usable immediately."
  },
  {
    "id": 19,
    "name": "Improved Munitions",
    "faction": "US",
    "kind": "Enabler",
    "category": "Mobility/ MX",
    "use": "1U End",
    "description": "US air-to-air rolls at advantage this ATO."
  },
  {
    "id": 20,
    "name": "Flying Crew Chief",
    "faction": "US",
    "kind": "Enabler",
    "category": "Mobility/ MX",
    "use": "MU End",
    "description": "One CL squadron generates max aircraft (no roll) this ATO."
  },
  {
    "id": 21,
    "name": "Cyber Reconnaissance",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "MU",
    "description": "Acquire PRC tokens equal to your Cyber Rate."
  },
  {
    "id": 22,
    "name": "Cyber Infiltration",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "MU",
    "description": "Roll to raise your Cyber Rate."
  },
  {
    "id": 23,
    "name": "Defensive Cyber",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "MU Resp",
    "description": "Cancel a PRC cyber card (as response) OR degrade PRC Cyber by 1."
  },
  {
    "id": 24,
    "name": "Offensive Cyber",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "1U",
    "description": "Remove  (destroy)  PRC tokens = Cyber Rate, OR force that many enabler discards."
  },
  {
    "id": 25,
    "name": "Cyber Counter-UAS",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "1U",
    "description": "Destroy PRC UAS tokens = your Cyber Rate."
  },
  {
    "id": 26,
    "name": "EW Spoofing",
    "faction": "US",
    "kind": "Enabler",
    "category": "EW",
    "use": "1U End",
    "description": "All PRC  acquisition  rolls at disadvantage this ATO."
  },
  {
    "id": 27,
    "name": "Defensive EW",
    "faction": "US",
    "kind": "Enabler",
    "category": "EW",
    "use": "1U End",
    "description": "All PRC  attack  rolls at disadvantage this ATO."
  },
  {
    "id": 28,
    "name": "Offensive EW",
    "faction": "US",
    "kind": "Enabler",
    "category": "EW",
    "use": "1U End",
    "description": "All US  attack  rolls at advantage this ATO."
  },
  {
    "id": 29,
    "name": "Air Launched Decoy",
    "faction": "US",
    "kind": "Enabler",
    "category": "EW",
    "use": "1U Resp",
    "description": "Cancel a PRC hit, or a PRC missile-defense attempt."
  },
  {
    "id": 30,
    "name": "EC-130 Compass Call",
    "faction": "US",
    "kind": "Enabler",
    "category": "EW",
    "use": "1U",
    "description": "Generate EC-130; PRC attacks in its band at disadvantage."
  },
  {
    "id": 31,
    "name": "Space Reconnaissance",
    "faction": "US",
    "kind": "Enabler",
    "category": "Space",
    "use": "MU",
    "description": "Roll D4, acquire that many PRC tokens."
  },
  {
    "id": 32,
    "name": "Counter Space",
    "faction": "US",
    "kind": "Enabler",
    "category": "Space",
    "use": "1U Resp",
    "description": "Cancel a PRC space card."
  },
  {
    "id": 33,
    "name": "Joint Defensive Cyber",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "1U",
    "description": "Degrade PRC Cyber Rate by 2."
  },
  {
    "id": 34,
    "name": "Joint Offensive Cyber",
    "faction": "US",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "1U",
    "description": "Remove  (destroy)  PRC tokens = 2× your Cyber Rate."
  },
  {
    "id": 35,
    "name": "Space-Based EW",
    "faction": "US",
    "kind": "Enabler",
    "category": "Space",
    "use": "1U End",
    "description": "PRC  base  (or squadron) -attack rolls at disadvantage this ATO."
  },
  {
    "id": 36,
    "name": "Land-Based Missile Defense",
    "faction": "US",
    "kind": "Enabler",
    "category": "Land",
    "use": "1U",
    "description": "Generate 1 ADA on the US Airbase/CL."
  },
  {
    "id": 37,
    "name": "Maritime Missile Defense",
    "faction": "US",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "1U",
    "description": "Generate DDG 81 in any band."
  },
  {
    "id": 38,
    "name": "Red Horse Squadron",
    "faction": "US",
    "kind": "Enabler",
    "category": "Land",
    "use": "1U Resp",
    "description": "Cancel all damage from a PRC attack on your base  (or squadron) ."
  },
  {
    "id": 39,
    "name": "Resilient Bases",
    "faction": "US",
    "kind": "Enabler",
    "category": "Land",
    "use": "1U Resp",
    "description": "Cancel all damage from a PRC attack on your base  (or squadron) ."
  },
  {
    "id": 40,
    "name": "Infantry Battalion",
    "faction": "US",
    "kind": "Enabler",
    "category": "Land",
    "use": "1U",
    "description": "Place on a base /CL ; shields squadrons  on base/CL  from SOF."
  },
  {
    "id": 41,
    "name": "HIMARS",
    "faction": "US",
    "kind": "Enabler",
    "category": "Land",
    "use": "1U",
    "description": "Roll 2+, then D4 damage to the PRC  airbase /squadron  ."
  },
  {
    "id": 42,
    "name": "Tomahawk Strike",
    "faction": "US",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "1U",
    "description": "Generate DDG 115; roll 2+, D4 to the PRC  airbase /squadron ."
  },
  {
    "id": 43,
    "name": "Submarine Strike",
    "faction": "US",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "MU",
    "description": "Auto-kill a PRC surface  (boat)  combatant, OR (response) cancel a PRC sub card."
  },
  {
    "id": 44,
    "name": "Marine Littoral Regiment",
    "faction": "US",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "1U",
    "description": "Auto-kill a PRC surface  (boat)  combatant."
  },
  {
    "id": 45,
    "name": "ACE",
    "faction": "US",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 46,
    "name": "Surge",
    "faction": "US",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 47,
    "name": "Hedgehog",
    "faction": "US",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 48,
    "name": "Standoff",
    "faction": "US",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 49,
    "name": "Standard",
    "faction": "US",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 50,
    "name": "Economy of Force",
    "faction": "US",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 51,
    "name": "Attrition",
    "faction": "US",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 52,
    "name": "Interdiction",
    "faction": "US",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 53,
    "name": "N-K Dominance",
    "faction": "US",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 54,
    "name": "Enforce Rule of Law",
    "faction": "US",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 55,
    "name": "UAS Air Regiment",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:Attack UAS",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 56,
    "name": "3rd Air Defense Brigade",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:Mid-Range ADA",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 57,
    "name": "UAS Air Brigade",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:Recon UAS",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 58,
    "name": "AEW Regiment",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:AEW",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 59,
    "name": "5th Air Defense Regiment",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:Long-Range ADA",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 60,
    "name": "124th Air Brigade",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:J-10",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 61,
    "name": "8th Bomber Division",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:H-6K",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 62,
    "name": "5th Air Brigade",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:J-20B",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 63,
    "name": "26th Air Brigade",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:J-16",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 64,
    "name": "126th Air Brigade",
    "faction": "PRC",
    "kind": "Squadron",
    "unit": "PRC:JH-7",
    "use": "Squadron",
    "description": "Generate associated tokens; 2 damage capacity. See source card for deployment locations."
  },
  {
    "id": 65,
    "name": "Anti-Access/Area Denial",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U Resp",
    "description": "Cancel a US mobility/maintenance card."
  },
  {
    "id": 66,
    "name": "Aerial Refueling",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U",
    "description": "Place one extra Squadron beyond the posture limit."
  },
  {
    "id": 67,
    "name": "Reserves",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U Resp",
    "description": "Fully regenerate a squadron that lost all its tokens  (must still have squadron  card  active/not destroyed) ."
  },
  {
    "id": 68,
    "name": "UAS Proliferation",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U Resp",
    "description": "After a UAS acquire roll: an extra acquisition attempt."
  },
  {
    "id": 69,
    "name": "Elite Pilots",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U",
    "description": "Next PRC air-to-air attack at advantage."
  },
  {
    "id": 70,
    "name": "Ground-Based Radar",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U",
    "description": "Roll D4, acquire that many US tokens."
  },
  {
    "id": 71,
    "name": "Badger Surge",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U End",
    "description": "H-6K rolls at advantage this ATO."
  },
  {
    "id": 72,
    "name": "Special Mission Aircraft",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U",
    "description": "Roll D4 & acquire that many, OR next air-to-air at advantage."
  },
  {
    "id": 73,
    "name": "SOF Reconnaissance",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "SOF",
    "use": "1U",
    "description": "Roll D4, acquire that many US tokens."
  },
  {
    "id": 74,
    "name": "Munitions Upgrade",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Mx/Muns",
    "use": "1U End",
    "description": "One PRC fighter squadron shoots air-to-air at range 4 this ATO."
  },
  {
    "id": 75,
    "name": "Ballistic Missile Strike",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Missile",
    "use": "1U",
    "description": "Roll 2+, D4 damage to the US base  / squadron ."
  },
  {
    "id": 76,
    "name": "Land Attack Cruise Missile",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Missile",
    "use": "1U",
    "description": "Roll 2+, D4 damage to the US base  / squadron ."
  },
  {
    "id": 77,
    "name": "Maritime Strike Cruise Missile",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Missile",
    "use": "1U",
    "description": "Unblockable : destroy one US surface  (boat)  combatant."
  },
  {
    "id": 78,
    "name": "Hypersonic Missile",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Missile",
    "use": "1U",
    "description": "Unblockable : roll D4, US base  / squadron  takes that damage."
  },
  {
    "id": 79,
    "name": "Decoy Warheads",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Missile",
    "use": "1U Resp",
    "description": "Cancel a declared US missile-defense attempt."
  },
  {
    "id": 80,
    "name": "Cyber Infiltration",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "MU",
    "description": "Roll to raise your Cyber Rate."
  },
  {
    "id": 81,
    "name": "Offensive Cyber Operations",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "1U",
    "description": "Remove  (destroy)  US tokens = Cyber Rate, OR force that many discards."
  },
  {
    "id": 82,
    "name": "Defensive Cyber Operations",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "MU Resp",
    "description": "Cancel a US cyber card (response) OR degrade US Cyber by 1."
  },
  {
    "id": 83,
    "name": "Cyber Reconnaissance",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "MU",
    "description": "Acquire US tokens equal to your Cyber Rate."
  },
  {
    "id": 84,
    "name": "Cyber Counter-UAS",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Cyber",
    "use": "1U",
    "description": "Destroy US UAS tokens = your Cyber Rate."
  },
  {
    "id": 85,
    "name": "Shandong J-15 Squadron",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "J-15",
    "use": "1U",
    "description": "Generate 4× J-15 (carrier) in any band."
  },
  {
    "id": 86,
    "name": "Guided Missile Cruiser",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "1U",
    "description": "Generate the Dalian #105 (CG) in any band."
  },
  {
    "id": 87,
    "name": "Guided Missile Destroyer",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "1U",
    "description": "Generate the Nanning #162 (DDG) in any band."
  },
  {
    "id": 88,
    "name": "Missile Boat Flotilla",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Maritime",
    "use": "1U",
    "description": "Generate the Flotilla in any band."
  },
  {
    "id": 89,
    "name": "Diesel-Submarine Strike",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Maritme",
    "use": "1U",
    "description": "Auto-kill a US surface  (boat)  combatant, OR (response) cancel a US sub card."
  },
  {
    "id": 90,
    "name": "Space-Based EW",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Space",
    "use": "1U End",
    "description": "All US attack rolls (bases /squadron  & tokens) at disadvantage this ATO."
  },
  {
    "id": 91,
    "name": "Constellation Reconstitution",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Space",
    "use": "1U",
    "description": "Return a spent PLASSF  (Space)  card to the deck for next ATO."
  },
  {
    "id": 92,
    "name": "Counter Space",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Space",
    "use": "1U Resp",
    "description": "Cancel a US space card."
  },
  {
    "id": 93,
    "name": "Anti-Satellite Strike",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Space",
    "use": "1U Resp",
    "description": "Cancel a US space card."
  },
  {
    "id": 94,
    "name": "Space Reconnaissance",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Space",
    "use": "MU",
    "description": "Roll D4, acquire that many US tokens."
  },
  {
    "id": 95,
    "name": "Sea Dragons Strike",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Infantry/ SOF",
    "use": "1U",
    "description": "R oll D4 damage to the US airbase  / squadron ."
  },
  {
    "id": 96,
    "name": "PLANMC Raid",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Infantry/ SOF",
    "use": "1U",
    "description": "R oll D4 damage to the US airbase  / squadron ."
  },
  {
    "id": 97,
    "name": "SOF Cyber Infiltration",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Infantry/ SOF",
    "use": "MU",
    "description": "Roll to raise your Cyber Rate."
  },
  {
    "id": 98,
    "name": "SOF Reconnaissance",
    "faction": "PRC",
    "kind": "Enabler",
    "category": "Infantry/ SOF",
    "use": "1U",
    "description": "Roll D4, acquire that many US tokens; on a 4, +1 Cyber."
  },
  {
    "id": 99,
    "name": "PLAAF",
    "faction": "PRC",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 100,
    "name": "Joint Operations",
    "faction": "PRC",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 101,
    "name": "ADA",
    "faction": "PRC",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 102,
    "name": "Standoff",
    "faction": "PRC",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 103,
    "name": "Standard",
    "faction": "PRC",
    "kind": "Posture",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 104,
    "name": "Economy of Force",
    "faction": "PRC",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 105,
    "name": "Attrition",
    "faction": "PRC",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 106,
    "name": "Interdiction",
    "faction": "PRC",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 107,
    "name": "Three Dominances",
    "faction": "PRC",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  },
  {
    "id": 108,
    "name": "Counter-Intervention",
    "faction": "PRC",
    "kind": "Mission",
    "use": "Reference",
    "description": "SOS uses Standard posture and Attrition mission only; other missions/postures are reference-only."
  }
];
export const automatedCards=new Set(officialCards.filter(c=>c.kind==='Enabler').map(c=>c.id));
