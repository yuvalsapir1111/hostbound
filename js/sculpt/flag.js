// HOSTBOUND 2.5D — the switch for the sculpted look while it is being built (docs/25d-remake-plan.md).
export const LOOK25 = typeof location !== 'undefined' && /[?&]look=25d\b/.test(location.search);
// the battle camera: closer with the sculpted bodies, which hold up near the lens
export const BATTLE_ZOOM = LOOK25 ? 1.55 : 1.12;
