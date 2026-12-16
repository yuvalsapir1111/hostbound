// PARAXITICAL 3D — the sculpted look is the game's look (docs/25d-remake-plan.md); ?look=classic brings back the
// old block-and-paint bodies, the painted town and the flat renderer.
export const LOOK25 = !(typeof location !== 'undefined' && /[?&]look=classic\b/.test(location.search));
// the battle camera: closer with the sculpted bodies, which hold up near the lens
export const BATTLE_ZOOM = LOOK25 ? 1.55 : 1.12;
