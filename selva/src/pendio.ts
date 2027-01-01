/** Le cose posate su un pendio: si inclinano con lui e poggiano su tutta la base, senza affondare né restare per aria. */
import * as T from 'three';
import { quota } from './terreno';
const N = new T.Vector3(), SU = new T.Vector3(0, 1, 0), QP = new T.Quaternion(), QG = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3();
export interface Appoggio { y: number; nx: number; nz: number }
/** Il piano che approssima il terreno sotto un oggetto largo r: inclinazione media e altezza giusta al centro. */
export function appoggio(x: number, z: number, r: number): Appoggio { const e = Math.max(0.25, r), a = quota(x + e, z), b = quota(x - e, z), c = quota(x, z + e), d = quota(x, z - e), o = quota(x, z); return { y: Math.max(o - 0.04, (a + b + c + d) * 0.125 + o * 0.5), nx: (b - a) / (2 * e), nz: (d - c) / (2 * e) }; }
/** Rotazione: prima g attorno alla verticale, poi inclinato come il terreno. quanto: 0 resta dritto, 1 segue del tutto. lim: pendenza massima. */
export function inclina(q: T.Quaternion, g: number, a: Appoggio, quanto = 1, lim = 0.9) { let x = a.nx * quanto, z = a.nz * quanto; const l = Math.hypot(x, z); if (l > lim) { x *= lim / l; z *= lim / l; } N.set(x, 1, z).normalize(); return q.setFromUnitVectors(SU, N).multiply(QG.setFromAxisAngle(SU, g)); }
export function matriceInclinata(x: number, y: number, z: number, g: number, k: number, r: number, quanto: number, m = new T.Matrix4()) { const a = appoggio(x, z, r); return m.compose(P.set(x, y + (a.y - quota(x, z)) * quanto, z), inclina(QP, g, a, quanto), S.setScalar(k)); }
/** Come sta un oggetto messo lì: inclinato se è sulla terra nuda, dritto su un pavimento. */
export function adagia(m: T.Object3D, x: number, y: number, z: number, g: number, r: number, quanto = 1, lim = 0.55) { const t = quota(x, z), a = appoggio(x, z, r), terra = Math.abs(y - t) < 0.12 && quanto > 0; m.rotation.order = 'YXZ'; /* così rotation.y resta la direzione anche da inclinato */ if (terra) { m.position.set(x, y + (a.y - t) * quanto, z); inclina(m.quaternion, g, a, quanto, lim); } else { m.position.set(x, y, z); m.rotation.set(0, g, 0); } return terra; }
