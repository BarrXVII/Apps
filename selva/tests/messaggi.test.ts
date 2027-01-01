import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
const SRC = new URL('../src/', import.meta.url), leggi = (f: string) => readFileSync(new URL(f, SRC), 'utf8');
/** I messaggi fra i due giocatori: due con lo stesso nome, e il secondo non arriva mai. */
const gestiti = [...leggi('rete.ts').split('private evento(')[1].split('\n  }')[0].matchAll(/case '(\w+)'/g)].map((m) => m[1]);
test('ogni messaggio ha un nome solo suo', () => { expect(gestiti.length).toBeGreaterThan(30); expect(gestiti.filter((k, i) => gestiti.indexOf(k) !== i)).toEqual([]); });
test('ogni messaggio mandato ha chi lo riceve', () => { const mandati = new Set(readdirSync(SRC).filter((f) => f.endsWith('.ts')).flatMap((f) => [...leggi(f).matchAll(/\.ev\('(\w+)'/g)].map((m) => m[1]))); expect([...mandati].filter((k) => !gestiti.includes(k))).toEqual([]); });
