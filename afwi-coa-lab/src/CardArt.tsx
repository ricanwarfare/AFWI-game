import { useCardArt } from './ArtworkLibrary';
import type { OfficialCard, Side } from './official-data';
import { bundledCardArtwork, bundledTokenArtwork } from './artwork-assets';

export function CardArt({ card, concealed, lazy }: { card: OfficialCard; concealed?: boolean; lazy?: boolean }) {
  const custom = useCardArt(concealed ? undefined : card.id);
  const image = concealed ? undefined : custom || bundledCardArtwork(card.id);
  if (image) return <span className="coa-card-art custom-card-art" aria-hidden="true"><img src={image} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" /></span>;
  return (
    <span className="coa-card-art" data-side={card.faction} data-kind={concealed ? 'back' : card.kind} aria-hidden="true">
      <span className="art-symbol" />
      <span className="art-caption">{concealed ? card.faction : `#${String(card.id).padStart(3, '0')}`}</span>
    </span>
  );
}

export function TokenArt({ unit, concealed }: { unit: string; concealed?: boolean }) {
  const image = concealed ? undefined : bundledTokenArtwork(unit);
  return image
    ? <img className="token-art" src={image} alt="" decoding="async" aria-hidden="true" />
    : <span className="token-placeholder" aria-hidden="true">◇</span>;
}

export function SquadBack({ side }: { side: Side }) {
  return (
    <span className="coa-card-art" data-side={side} data-kind="back" aria-hidden="true">
      <span className="art-symbol" /><span className="art-caption">{side}</span>
    </span>
  );
}
