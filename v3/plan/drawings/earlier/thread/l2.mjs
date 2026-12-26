// the second pass in the light look
import { as } from './light.mjs'; import { H2 } from './h2.mjs'; import { F2 } from './f2.mjs'; import { E2, O2 } from './e2.mjs'; import { W2 } from './w2.mjs';
const lt = h => h.replace(/class="ph (h2 ?|h2 )?"/, (m, a) => `class="ph ${a ? 'h2 ' : ''}light"`).replace('background:#0B0F22', 'background:#F4F6FC');
export const L2 = { home: lt(H2.sat), plan: lt(H2.plan), best: lt(F2.best), day: lt(F2.day), near: lt(F2.near), party: lt(E2.party), puppet: lt(E2.puppet), week: lt(W2.week), ideas: lt(W2.ideas), ready: lt(O2.ready), dial: lt(H2.dial), story: lt(E2.story), lights: lt(E2.lights), plans: lt(W2.plans), one: lt(H2.one1), what: lt(F2.what) };
