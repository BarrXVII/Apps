// Quali effetti servono a Furia. I tempi di taglio di quelli già usati in Cripta sono gli stessi.
// Vedi ../../cripta/pixelfx/elenco.mjs per il significato dei campi.
import cripta from '../../cripta/pixelfx/elenco.mjs';
const presi = `
fire/fireball fire/meteor fire/fire-tornado fire/flame-pillar fire/spirit-flame fire/fire-breath explosions/big-explosion explosions/plasma-explosion
explosions/dirt-explosion explosions/implosion explosions/smoke-bomb explosions/firework-burst explosions/nuke ice/frost-nova ice/ice-shatter
ice/icicle-fall ice/snowflake-burst ice/ice-lance ice/ice-crystal ice/blizzard-vortex ice/frost-breath lightning/lightning-strike lightning/thunderclap
lightning/zap-hit lightning/ball-lightning lightning/charge-up lightning/storm-cloud holy/smite holy/holy-pillar holy/sunburst holy/divine-shield
shadow/black-hole shadow/eclipse shadow/void-orb shadow/dark-explosion shadow/grasping-hands shadow/shadow-tendrils shadow/shadow-flames shadow/necro-skulls
arcane/star-fall arcane/mana-burst arcane/magic-circle-cast arcane/portal nature/tornado nature/leaf-storm nature/thorns nature/root-snare
nature/vine-whip nature/acid-splash nature/spore-burst nature/poison-cloud nature/earth-spike nature/quake nature/boulder water/geyser water/splash
water/wave-crash water/water-orb water/water-jet impacts/crit-hit impacts/blunt-hit impacts/hit-spark impacts/parry impacts/shield-block
impacts/heavy-landing impacts/ground-slam melee/claw-swipe melee/dagger-flurry melee/double-slash melee/heavy-cleave melee/scythe-reap melee/spin-slash
melee/thrust projectiles/energy-disc spawn/poof spawn/disintegrate spawn/soul-rise pickups/power-star`.trim().split(/\s+/);
const out = {};
for (const n of presi) { if (!cripta[n]) throw new Error(n); out[n] = { ...cripta[n] }; delete out[n].alto; }
// qui la scena è vista di lato: niente decalcomanie a terra
out['status/rage'] = { gruppo: 'aure', fps: 12 };
out['status/haste'] = { gruppo: 'aure', fps: 12 };
out['scifi/force-field'] = { gruppo: 'aure', fps: 10 };
out['scifi/emp-blast'] = { gruppo: 'aure', fps: 12 };
out['ice/ice-spikes'] = { gruppo: 'ghiaccio4', fps: 12 };
out['fire/fire-ring'] = { gruppo: 'fuoco4', fps: 12 };
out['lightning/chain-lightning'] = { gruppo: 'fulmine4', fps: 15 };
export default out;
