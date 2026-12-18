import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readMeta, detectFormat } from '../src/lib/meta';
import { hasC2paMarker, summarize, type C2paResult } from '../src/lib/c2pa';
import { judge } from '../src/lib/verdict';

const dir = new URL('./fixtures/', import.meta.url);
const bytes = (n: string) => new Uint8Array(readFileSync(new URL(n, dir)));
const store = (n: string) => JSON.parse(readFileSync(new URL(`${n}.store.json`, dir), 'utf8'));
const NONE: C2paResult = { found: false, actions: [], sources: [], tampered: false, tamperCodes: [], trusted: false, trustChecked: false, ingredients: [] };

describe('metadati', () => {
  it('riconosce i formati', () => {
    expect(detectFormat(bytes('nuda.jpg'))).toBe('jpeg');
    expect(detectFormat(bytes('sd.png'))).toBe('png');
  });

  it('legge fotocamera, data e GPS', async () => {
    const m = await readMeta(bytes('exif_gps.jpg'), 'IMG_1234.JPG');
    expect(m.camera).toContain('iPhone 15');
    expect(m.gps?.lat).toBeCloseTo(45.46, 1);
    expect(m.gps?.lon).toBeCloseTo(9.19, 1);
    expect(m.takenAt).toBeTruthy();
    expect(m.empty).toBe(false);
  });

  it('trova le impostazioni di Stable Diffusion nei PNG', async () => {
    const m = await readMeta(bytes('sd.png'), 'out.png');
    expect(m.aiHints.some((h) => h.strong)).toBe(true);
    expect(m.prompt).toBeTruthy();
  });

  it('legge il Digital Source Type IPTC nell’XMP', async () => {
    const m = await readMeta(bytes('xmp_ia.jpg'), 'x.jpg');
    expect(m.sources).toContain('ai');
  });

  it('foto senza metadati, nome da WhatsApp', async () => {
    const m = await readMeta(bytes('nuda.jpg'), 'IMG-20261201-WA0003.jpg');
    expect(m.empty).toBe(true);
    expect(m.originHints[0].label).toMatch(/WhatsApp/);
  });
});

describe('Content Credentials', () => {
  it('trova il marcatore solo dove c’è', () => {
    expect(hasC2paMarker(bytes('ia.jpg'))).toBe(true);
    expect(hasC2paMarker(bytes('nuda.jpg'))).toBe(false);
  });

  it('immagine IA dichiarata', () => {
    const c = summarize(store('ia'));
    expect(c.sources).toContain('ai');
    expect(c.tampered).toBe(false);
    expect(c.generator).toMatch(/ImmaginaAI/);
  });

  it('foto modificata: storia e immagine di partenza', () => {
    const c = summarize(store('modificata'));
    expect(c.actions.map((a) => a.code)).toContain('c2pa.color_adjustments');
    expect(c.ingredients.length).toBe(1);
    expect(c.ingredients[0].sources).toContain('camera');
  });

  it('manomessa dopo la firma', () => {
    const c = summarize(store('manomessa'));
    expect(c.tampered).toBe(true);
    expect(c.tamperCodes.join()).toMatch(/dataHash/);
  });

  it('un certificato non in elenco non è manomissione', () => {
    const c = summarize(store('foto'));
    expect(c.tampered).toBe(false);
    expect(c.trusted).toBe(false);
  });
});

describe('giudizio', () => {
  const empty = async (f = 'nuda.jpg') => readMeta(bytes(f), f);
  it('rosso se manomessa', async () => expect(judge(summarize(store('manomessa')), await empty()).tone).toBe('red'));
  it('IA se dichiarato', async () => expect(judge(summarize(store('ia')), await empty()).tone).toBe('ai'));
  it('verde per foto certificata', async () => expect(judge(summarize(store('foto')), await empty()).tone).toBe('green'));
  it('ambra se modificata', async () => expect(judge(summarize(store('modificata')), await empty()).tone).toBe('amber'));
  it('IA dai metadati', async () => expect(judge(NONE, await empty('sd.png')).tone).toBe('ai'));
  it('grigio se non c’è niente, senza dire che è falsa', async () => {
    const v = judge(NONE, await empty());
    expect(v.tone).toBe('grey');
    expect(v.summary).toMatch(/non vuol dire/);
  });
});
