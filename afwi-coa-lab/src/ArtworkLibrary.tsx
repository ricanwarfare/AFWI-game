import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { officialCards } from './official-data';
import { loadArtwork, matchArtworkFile, removeArtwork, saveArtwork, type Artwork } from './card-art-store';

type Library = {
  images: ReadonlyMap<number, Blob>;
  ready: boolean;
  storageError: string;
  apply: (images: Artwork[]) => Promise<void>;
  remove: (id: number) => Promise<void>;
};

const ArtworkContext = createContext<Library | null>(null);

export function ArtworkProvider({ children }: { children: ReactNode }) {
  const [images, setImages] = useState(new Map<number, Blob>());
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    let mounted = true;
    loadArtwork().then(entries => {
      if (mounted) setImages(new Map(entries.map(entry => [entry.id, entry.image])));
    }).catch(() => {
      if (mounted) setStorageError('This browser could not open local artwork storage.');
    }).finally(() => {
      if (mounted) setReady(true);
    });
    return () => { mounted = false; };
  }, []);

  async function apply(entries: Artwork[]) {
    await saveArtwork(entries);
    setImages(previous => {
      const next = new Map(previous);
      entries.forEach(entry => next.set(entry.id, entry.image));
      return next;
    });
  }

  async function remove(id: number) {
    await removeArtwork(id);
    setImages(previous => {
      const next = new Map(previous);
      next.delete(id);
      return next;
    });
  }

  return <ArtworkContext.Provider value={{ images, ready, storageError, apply, remove }}>{children}</ArtworkContext.Provider>;
}

function useImageUrl(image?: Blob) {
  const [preview, setPreview] = useState<{ image: Blob; url: string }>();
  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview({ image, url });
    return () => URL.revokeObjectURL(url);
  }, [image]);
  return preview && preview.image === image ? preview.url : undefined;
}

export function useCardArt(id?: number) {
  const library = useContext(ArtworkContext);
  return useImageUrl(id === undefined ? undefined : library?.images.get(id));
}

function ArtworkPreview({ image }: { image: Blob }) {
  const url = useImageUrl(image);
  return url ? <img src={url} alt="" /> : null;
}

async function readable(image: Blob) {
  const url = URL.createObjectURL(image);
  try {
    const element = new Image();
    element.src = url;
    await element.decode();
    return element.naturalWidth > 0 && element.naturalHeight > 0;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ArtworkManager() {
  const library = useContext(ArtworkContext)!;
  const [draft, setDraft] = useState<Artwork[]>([]);
  const [issues, setIssues] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function previewFiles(files: File[]) {
    setBusy(true);
    setStatus('');
    setDraft([]);
    setIssues([]);
    const matches = files.map(file => ({ file, match: matchArtworkFile(file.name) }));
    const counts = new Map<number, number>();
    for (const { match } of matches) {
      if (match) counts.set(match.id, (counts.get(match.id) ?? 0) + 1);
    }

    const accepted: Artwork[] = [];
    const problems: string[] = [];
    for (const { file, match } of matches) {
      if (!match) {
        problems.push(`${file.name} · Use a valid card number and a supported extension.`);
      } else if (counts.get(match.id)! > 1) {
        problems.push(`${file.name} · More than one image matches card #${match.id}.`);
      } else if (file.size > 8 * 1024 * 1024) {
        problems.push(`${file.name} · Larger than 8 MB.`);
      } else {
        const image = file.slice(0, file.size, match.type);
        if (await readable(image)) accepted.push({ id: match.id, image });
        else problems.push(`${file.name} · This image could not be opened.`);
      }
    }
    setDraft(accepted.sort((left, right) => left.id - right.id));
    setIssues(problems);
    setStatus(`${accepted.length} matched · ${problems.length} skipped`);
    setBusy(false);
  }

  async function apply() {
    setBusy(true);
    try {
      await library.apply(draft);
      setStatus(`Artwork applied to ${draft.length} ${draft.length === 1 ? 'card' : 'cards'}.`);
      setDraft([]);
      setIssues([]);
    } catch {
      setStatus('The batch could not be saved. Your preview is ready to retry.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      await library.remove(id);
      setStatus(`Card #${id} is using its built-in artwork again.`);
    } catch {
      setStatus(`Could not remove artwork for card #${id}.`);
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel artwork-manager" aria-labelledby="artwork-title">
    <h3 id="artwork-title">Custom card artwork</h3>
    <p>Choose your own PNG, JPEG, or WebP images, one image per card. Name each file after its card number, such as <code>005.png</code>. Images stay in this browser.</p>
    <label>Choose card images
      <input type="file" multiple accept=".png,.jpg,.jpeg,.webp" disabled={busy || !library.ready || !!library.storageError}
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (files.length) void previewFiles(files);
        }} />
    </label>
    <p role="status">{library.storageError || (busy ? 'Working with selected artwork…' : status)}</p>
    {!!issues.length && <details open><summary>Skipped images</summary><ul>{issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul></details>}
    {!!draft.length && <>
      <h4>Preview matches</h4>
      <ul className="artwork-grid">{draft.map(entry => <li key={entry.id}>
        <ArtworkPreview image={entry.image} />
        <span>#{entry.id} {officialCards.find(card => card.id === entry.id)?.name}</span>
        {library.images.has(entry.id) && <small>Replaces current custom art</small>}
      </li>)}</ul>
      <div className="row">
        <button className="primary" disabled={busy} onClick={apply}>Apply matched images</button>
        <button disabled={busy} onClick={() => { setDraft([]); setIssues([]); setStatus('Preview discarded.'); }}>Discard preview</button>
      </div>
    </>}
    {!!library.images.size && <details>
      <summary>Installed artwork ({library.images.size})</summary>
      <ul className="artwork-grid">{Array.from(library.images).sort(([left], [right]) => left - right).map(([id, image]) => <li key={id}>
        <ArtworkPreview image={image} />
        <span>#{id} {officialCards.find(card => card.id === id)?.name}</span>
        <button disabled={busy} onClick={() => remove(id)}>Restore built-in art for #{id}</button>
      </li>)}</ul>
    </details>}
  </section>;
}
