const cardModules = import.meta.glob('./assets/cards/*.jpg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const tokenModules = import.meta.glob('./assets/tokens/*.jpg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

export function bundledCardArtwork(id: number) {
  return cardModules[`./assets/cards/${id}.jpg`];
}

const tokenFilenames: Record<string, string> = {
  'US:F-22': 'f-22.jpg',
  'US:F-35A': 'f-35a.jpg',
  'US:F-15C': 'f-15c.jpg',
  'US:F-15E': 'f-15e.jpg',
  'US:F-16C': 'f-16c.jpg',
  'US:B-52': 'b-52.jpg',
  'US:AEW': 'aew-us.jpg',
  'US:EC-130': 'ec-130.jpg',
  'US:ADA': 'ada-us.jpg',
  'US:Attack UAS': 'attack-uas-us.jpg',
  'US:Recon UAS': 'recon-uas-us.jpg',
  'US:DDG 115': 'ddg-115.jpg',
  'US:DDG 81': 'ddg-81.jpg',
  'PRC:J-20B': 'j-20b.jpg',
  'PRC:J-16': 'j-16.jpg',
  'PRC:J-15': 'j-15.jpg',
  'PRC:J-10': 'j-10.jpg',
  'PRC:JH-7': 'jh-7.jpg',
  'PRC:H-6K': 'h-6k.jpg',
  'PRC:AEW': 'aew-prc.jpg',
  'PRC:Long-Range ADA': 'long-range-ada-prc.jpg',
  'PRC:Mid-Range ADA': 'mid-range-ada-prc.jpg',
  'PRC:Attack UAS': 'attack-uas-prc.jpg',
  'PRC:Recon UAS': 'recon-uas-prc.jpg',
  'PRC:Nanning #162': 'nanning-162.jpg',
  'PRC:Dalian #105': 'dalian-105.jpg',
  'PRC:Missile Boat Flotilla': 'flotilla.jpg',
};

export function bundledTokenArtwork(unitId: string) {
  const filename = tokenFilenames[unitId];
  return filename ? tokenModules[`./assets/tokens/${filename}`] : undefined;
}

export const bundledArtworkCounts = {
  cards: Object.keys(cardModules).length,
  tokens: Object.keys(tokenModules).length,
};
