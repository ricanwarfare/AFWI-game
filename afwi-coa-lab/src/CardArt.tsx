import React, { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useCardArt } from './ArtworkLibrary';
import { automatedCards, units, type OfficialCard, type Side, type UnitSpec } from './official-data';
import { bundledCardArtwork, bundledTokenArtwork } from './artwork-assets';

type PreviewSubject =
  | { kind: 'card'; card: OfficialCard }
  | { kind: 'unit'; unit: UnitSpec };

type PreviewState = {
  subject: PreviewSubject;
  rect: DOMRect;
  pinned: boolean;
};

type MagnifierContextValue = {
  openHover: (subject: PreviewSubject, element: HTMLElement) => void;
  scheduleClose: () => void;
  togglePin: (subject: PreviewSubject, element: HTMLElement) => void;
  closeNow: () => void;
};

const MagnifierContext = createContext<MagnifierContextValue | null>(null);

export function CardMagnifierProvider({ children }: { children: ReactNode }) {
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const clearTimers = () => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const closeNow = () => {
    clearTimers();
    setPreview(null);
  };

  const openHover = (subject: PreviewSubject, element: HTMLElement) => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    const delay = preview ? 0 : 130;
    if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      setPreview(current => (current?.pinned ? current : { subject, rect, pinned: false }));
    }, delay);
  };

  const scheduleClose = () => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setPreview(current => (current?.pinned ? current : null));
    }, 110);
  };

  const togglePin = (subject: PreviewSubject, element: HTMLElement) => {
    clearTimers();
    const rect = element.getBoundingClientRect();
    setPreview(current => {
      const same =
        current?.pinned &&
        current.subject.kind === subject.kind &&
        (subject.kind === 'card'
          ? current.subject.kind === 'card' && current.subject.card.id === subject.card.id
          : current.subject.kind === 'unit' && current.subject.unit.id === subject.unit.id);
      return same ? null : { subject, rect, pinned: true };
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNow();
    };
    const onDragStart = () => closeNow();
    const onPointerDown = (e: PointerEvent) => {
      setPreview(current => {
        if (!current) return null;
        if (previewRef.current?.contains(e.target as Node)) return current;
        if ((e.target as HTMLElement | null)?.closest?.('.card-zoom-btn')) return current;
        return null;
      });
    };
    const onScrollOrResize = () => {
      setPreview(current => (current && !current.pinned ? null : current));
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('dragstart', onDragStart, true);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      clearTimers();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('dragstart', onDragStart, true);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  return (
    <MagnifierContext.Provider value={{ openHover, scheduleClose, togglePin, closeNow }}>
      {children}
      {preview && (
        <MagnifierOverlay
          refObj={previewRef}
          preview={preview}
          onKeepOpen={() => {
            if (closeTimer.current !== null) {
              window.clearTimeout(closeTimer.current);
              closeTimer.current = null;
            }
          }}
          onLeave={scheduleClose}
          onClose={closeNow}
        />
      )}
    </MagnifierContext.Provider>
  );
}

function MagnifierOverlay({
  refObj,
  preview,
  onKeepOpen,
  onLeave,
  onClose,
}: {
  refObj: React.RefObject<HTMLDivElement | null>;
  preview: PreviewState;
  onKeepOpen: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const cardId = preview.subject.kind === 'card' ? preview.subject.card.id : undefined;
  const customCardImg = useCardArt(cardId);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardWidth = Math.min(370, vw - 24);
  const estimatedHeight = preview.subject.kind === 'card' ? Math.min(590, vh - 24) : Math.min(360, vh - 24);

  let left = preview.rect.right + 14;
  if (left + cardWidth > vw - 12) {
    left = preview.rect.left - cardWidth - 14;
  }
  if (left < 12) {
    left = Math.max(12, Math.min(vw - cardWidth - 12, (vw - cardWidth) / 2));
  }
  const idealTop = preview.rect.top + preview.rect.height / 2 - estimatedHeight / 2;
  const top = Math.max(12, Math.min(vh - estimatedHeight - 12, idealTop));

  if (preview.subject.kind === 'card') {
    const c = preview.subject.card;
    const image = customCardImg || bundledCardArtwork(c.id);
    const unit = c.unit ? units.find(u => u.id === c.unit) : undefined;
    return (
      <div
        ref={refObj}
        role="tooltip"
        className={`card-magnifier ${c.faction}`}
        style={{ left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${Math.round(cardWidth)}px` }}
        onPointerEnter={onKeepOpen}
        onPointerLeave={onLeave}
      >
        <div className="magnifier-header">
          <span>
            #{c.id} · {c.faction} · {c.kind}
            {c.use && c.use !== c.kind ? ` · ${c.use}` : ''}
          </span>
          {preview.pinned && (
            <button type="button" className="magnifier-close" onClick={onClose} aria-label="Close card preview">
              ×
            </button>
          )}
        </div>
        {image && (
          <div className="magnifier-image-frame">
            <img src={image} alt={`Card #${c.id} ${c.name}`} decoding="async" draggable={false} />
          </div>
        )}
        <div className="magnifier-meta">
          <strong>{c.name}</strong>
          <p>{c.description}</p>
          {unit && (
            <small>
              Generates {unit.generate} × {unit.name} · Move {unit.move} · Acquire {unit.acquire} (+{unit.bonus}) · AV{' '}
              {unit.av} · {unit.vp} VP
            </small>
          )}
          {c.kind === 'Enabler' && (
            <small>{automatedCards.has(c.id) ? 'Automated effect in SOS tabletop' : 'Instructor-adjudicated effect'}</small>
          )}
        </div>
      </div>
    );
  }

  const u = preview.subject.unit;
  const tokenImg = bundledTokenArtwork(u.id);
  return (
    <div
      ref={refObj}
      role="tooltip"
      className={`card-magnifier ${u.faction}`}
      style={{ left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${Math.round(Math.min(320, cardWidth))}px` }}
      onPointerEnter={onKeepOpen}
      onPointerLeave={onLeave}
    >
      <div className="magnifier-header">
        <span>
          {u.faction} Token · {u.kind.toUpperCase()} · {u.vp} VP
        </span>
        {preview.pinned && (
          <button type="button" className="magnifier-close" onClick={onClose} aria-label="Close token preview">
            ×
          </button>
        )}
      </div>
      {tokenImg && (
        <div className="magnifier-image-frame token-frame">
          <img src={tokenImg} alt={`${u.faction} ${u.name} token`} decoding="async" draggable={false} />
        </div>
      )}
      <div className="magnifier-meta">
        <strong>{u.name}</strong>
        <p>
          Move {u.move} · Acquire rng {u.acquire} (+{u.bonus}, {u.acquireRolls}×) · Concealed AV {u.av}
        </p>
        <small>
          Air: {u.air ? `rng ${u.air.range}, hit ${u.air.hit}+` : '—'} · Surface:{' '}
          {u.surface ? `rng ${u.surface.range}, hit ${u.surface.hit}+${u.surface.exploding ? ' (D4 dmg)' : ''}` : '—'}
          {u.md ? ' · Missile Defense' : ''}
        </small>
      </div>
    </div>
  );
}

export function CardPreviewChip({ card }: { card: OfficialCard }) {
  const ctx = useContext(MagnifierContext);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      className={`intel-card-chip ${card.faction}`}
      onPointerEnter={e => {
        if (e.pointerType !== 'touch' && ref.current) ctx?.openHover({ kind: 'card', card }, ref.current);
      }}
      onPointerLeave={() => ctx?.scheduleClose()}
      onFocus={() => {
        if (ref.current) ctx?.openHover({ kind: 'card', card }, ref.current);
      }}
      onBlur={() => ctx?.scheduleClose()}
      onClick={() => {
        if (ref.current) ctx?.togglePin({ kind: 'card', card }, ref.current);
      }}
    >
      #{card.id} {card.name}
    </button>
  );
}

export function CardArt({ card, concealed, lazy }: { card: OfficialCard; concealed?: boolean; lazy?: boolean }) {
  const ctx = useContext(MagnifierContext);
  const custom = useCardArt(concealed ? undefined : card.id);
  const image = concealed ? undefined : custom || bundledCardArtwork(card.id);
  const wrapRef = useRef<HTMLSpanElement>(null);

  if (!concealed && image) {
    return (
      <span
        ref={wrapRef}
        className="coa-card-art custom-card-art magnifiable-art"
        onPointerEnter={e => {
          if (e.pointerType !== 'touch' && wrapRef.current) {
            ctx?.openHover({ kind: 'card', card }, wrapRef.current);
          }
        }}
        onPointerLeave={() => ctx?.scheduleClose()}
      >
        <img src={image} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" draggable={false} aria-hidden="true" />
        {ctx && (
          <button
            type="button"
            className="card-zoom-btn"
            aria-label={`Magnify card #${card.id} ${card.name}`}
            onFocus={() => {
              if (wrapRef.current) ctx.openHover({ kind: 'card', card }, wrapRef.current);
            }}
            onBlur={() => ctx.scheduleClose()}
            onClick={e => {
              e.preventDefault();
              e.stopPropagation();
              if (wrapRef.current) ctx.togglePin({ kind: 'card', card }, wrapRef.current);
            }}
          >
            🔍
          </button>
        )}
      </span>
    );
  }

  return (
    <span className="coa-card-art" data-side={card.faction} data-kind={concealed ? 'back' : card.kind} aria-hidden="true">
      <span className="art-symbol" />
      <span className="art-caption">{concealed ? card.faction : `#${String(card.id).padStart(3, '0')}`}</span>
    </span>
  );
}

export function TokenArt({ unit, concealed }: { unit: string; concealed?: boolean }) {
  const ctx = useContext(MagnifierContext);
  const image = concealed ? undefined : bundledTokenArtwork(unit);
  const specObj = concealed ? undefined : units.find(u => u.id === unit);
  const imgRef = useRef<HTMLImageElement>(null);

  if (image && specObj) {
    return (
      <img
        ref={imgRef}
        className="token-art"
        src={image}
        alt=""
        decoding="async"
        draggable={false}
        aria-hidden="true"
        onPointerEnter={e => {
          if (e.pointerType !== 'touch' && imgRef.current) {
            ctx?.openHover({ kind: 'unit', unit: specObj }, imgRef.current);
          }
        }}
        onPointerLeave={() => ctx?.scheduleClose()}
      />
    );
  }
  return <span className="token-placeholder" aria-hidden="true">◇</span>;
}

export function SquadBack({ side }: { side: Side }) {
  return (
    <span className="coa-card-art" data-side={side} data-kind="back" aria-hidden="true">
      <span className="art-symbol" />
      <span className="art-caption">{side}</span>
    </span>
  );
}
