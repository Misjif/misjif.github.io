'use strict';
// The app's own pictures: line icons, the sky's glyphs, and the hill scene at the top of Today.
(function (root) {
const P = {
  today: '<path d="M3 18.5h18M6.2 18.5a5.8 5.8 0 0 1 11.6 0M12 4.5v3M5.5 8.4l1.9 1.9M18.5 8.4l-1.9 1.9M2.8 14h2.2M19 14h2.2"/>',
  explore: '<circle cx="12" cy="12" r="8.8"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
  saved: '<path d="M6.5 4.2h11v16.3L12 16.8l-5.5 3.7z"/>',
  plan: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6"/><path d="M3.6 9.8h16.8M8 3.2v3.6M16 3.2v3.6M7 15.2h10"/><circle cx="9.6" cy="15.2" r="1.7" class="f"/><circle cx="14.4" cy="15.2" r="1.7" class="f"/>',
  adjust: '<path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="2.3" class="f"/><circle cx="15" cy="16" r="2.3" class="f"/>',
  ideas: '<path d="M9.3 17.4h5.4M10.2 20.4h3.6"/><path d="M12 3.6a6 6 0 0 0-3.7 10.7c.6.5 1 1.2 1 2v1.1h5.4v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.6z"/>',
  slide: '<path d="M5 20.4V7.6M9.6 20.4V7.6M5 7.6h4.6M5 11.4h4.6M5 15.2h4.6"/><path d="M9.6 7.6c3.4 0 4.6 2.8 5.9 6.4 1.2 3.4 2.6 6.4 5 6.4"/>',
  leaf: '<path d="M5.4 18.6C4.8 10.6 9.6 5 19.2 4.8c.4 9.6-5 14.6-13.8 13.8z"/><path d="M5.4 18.6 12.8 11.2M3.8 20.2l1.6-1.6"/>',
  balloon: '<path d="M12 3.6c-3.3 0-5.8 2.6-5.8 5.9 0 3.7 2.9 6.9 5.8 6.9s5.8-3.2 5.8-6.9c0-3.3-2.5-5.9-5.8-5.9z"/><path d="m10.9 16.3-.7 1.5h3.6l-.7-1.5M12 17.8c0 1.4-1.8 1.6-1.8 3"/>',
  museum: '<path d="M3.8 9.2 12 4.4l8.2 4.8zM5.8 9.4v8M9.9 9.4v8M14.1 9.4v8M18.2 9.4v8M4 17.6h16M3.2 20.2h17.6"/>',
  horse: '<path d="M7 19.6a7.6 7.6 0 1 1 10 0"/><path d="M9.4 17.2a4.6 4.6 0 1 1 5.2 0"/><path d="M7 19.6l2.4-2.4M17 19.6l-2.4-2.4"/><circle cx="5.9" cy="13.6" r=".8" class="f"/><circle cx="18.1" cy="13.6" r=".8" class="f"/><circle cx="12" cy="7.5" r=".8" class="f"/>',
  bag: '<path d="M5.4 8.6h13.2l-1.1 11.8H6.5z"/><path d="M9 10.8V7.6a3 3 0 0 1 6 0v3.2"/>',
  umbrella: '<path d="M3.4 12.4a8.6 8.6 0 0 1 17.2 0z"/><path d="M12 12.4v6.2a1.8 1.8 0 0 1-3.6 0M12 3.8v-.8"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.6 4.4 12 6.2l2.4-1.8M9.6 19.6 12 17.8l2.4 1.8"/>',
  book: '<path d="M4 5.6c2.6-1.3 5.4-1.3 8 .5 2.6-1.8 5.4-1.8 8-.5v13.5c-2.6-1.2-5.4-1.2-8 .5-2.6-1.7-5.4-1.7-8-.5z"/><path d="M12 6.1v13.5"/>',
  ticket: '<path d="M4 7.6A1.6 1.6 0 0 1 5.6 6h12.8A1.6 1.6 0 0 1 20 7.6V10a2 2 0 0 0 0 4v2.4a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 16.4V14a2 2 0 0 0 0-4z"/><path d="M14.5 6.5v2M14.5 11v2M14.5 15.5v2"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4.2" rx="1.2"/><path d="M5.2 12.2v7.6h13.6v-7.6M12 8v11.8M12 8c-1.6-3-5-3.4-5-1.4C7 8 9.6 8 12 8zm0 0c1.6-3 5-3.4 5-1.4C17 8 14.4 8 12 8z"/>',
  palette: '<path d="M12 3.6a8.4 8.4 0 1 0 0 16.8c1.3 0 1.9-.8 1.9-1.7 0-1.3-1.2-1.6-1.2-2.8 0-1 .8-1.6 1.8-1.6h2.1a3.9 3.9 0 0 0 3.8-3.9c0-3.9-3.8-6.8-8.4-6.8z"/><circle cx="7.9" cy="11.2" r=".9" class="f"/><circle cx="10.4" cy="7.6" r=".9" class="f"/><circle cx="14.8" cy="7.8" r=".9" class="f"/>',
  bolt: '<path d="M13.2 2.8 5.2 13.3h6.1l-1 7.9 8.1-10.6h-6.2z"/>',
  users: '<circle cx="9" cy="8.4" r="3.3"/><path d="M3.2 19.6c.6-3.4 3-5.3 5.8-5.3s5.2 1.9 5.8 5.3"/><path d="M15.6 5.4a3 3 0 0 1 0 6M17.6 14.6c1.7.6 2.8 2.3 3.2 4.9"/>',
  calendar: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6"/><path d="M3.6 9.8h16.8M8 3.2v3.6M16 3.2v3.6"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  calplus: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6"/><path d="M3.6 9.8h16.8M8 3.2v3.6M16 3.2v3.6M12 12.6v5M9.5 15.1h5"/>',
  calx: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6"/><path d="M3.6 9.8h16.8M8 3.2v3.6M16 3.2v3.6M10 13l4 4M14 13l-4 4"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 2"/>',
  pin: '<path d="M12 21s-6.4-5.6-6.4-11a6.4 6.4 0 0 1 12.8 0c0 5.4-6.4 11-6.4 11z"/><circle cx="12" cy="10" r="2.3"/>',
  star: '<path d="m12 3.7 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  share: '<circle cx="17.4" cy="5.6" r="2.5"/><circle cx="6.6" cy="12" r="2.5"/><circle cx="17.4" cy="18.4" r="2.5"/><path d="m8.8 10.8 6.4-3.9M8.8 13.2l6.4 3.9"/>',
  web: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.3 2.4 3.4 5.3 3.4 8.6s-1.1 6.2-3.4 8.6c-2.3-2.4-3.4-5.3-3.4-8.6s1.1-6.2 3.4-8.6z"/>',
  go: '<path d="M20.6 3.4 3.6 10.5l7.1 2.8 2.8 7.1z"/>',
  search: '<circle cx="10.6" cy="10.6" r="6.2"/><path d="m15.3 15.3 5 5"/>',
  x: '<path d="M6.2 6.2l11.6 11.6M17.8 6.2 6.2 17.8"/>',
  // 2.12: the widget's email and its cover, and a ticket kept in another app (a wallet, Ticketmaster)
  mail: '<rect x="3.6" y="5.6" width="16.8" height="12.8" rx="2.4"/><path d="M4.4 7.2 12 12.6l7.6-5.4"/>',
  eye: '<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeoff: '<path d="M9.9 6.1A8.9 8.9 0 0 1 12 5.8c6 0 9.4 6.2 9.4 6.2a15.7 15.7 0 0 1-2.6 3.3M6.4 7.6C3.9 9.3 2.6 12 2.6 12s3.4 6.2 9.4 6.2a8.6 8.6 0 0 0 4.3-1.1M9.9 9.9a2.8 2.8 0 0 0 4.2 4.2M4 4l16 16"/>',
  wallet: '<path d="M4.2 8.2V7a2.2 2.2 0 0 1 2.2-2.2h10.4V8"/><rect x="4.2" y="8" width="16" height="11.2" rx="2.4"/><path d="M15.8 13.6h.1"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M10.8 17.8h2.4"/>',
  left: '<path d="M14.8 5.2 8 12l6.8 6.8"/>',
  right: '<path d="m9.2 5.2 6.8 6.8-6.8 6.8"/>',
  down: '<path d="m5.2 9.2 6.8 6.8 6.8-6.8"/>',
  up: '<path d="m5.2 14.8 6.8-6.8 6.8 6.8"/>',
  check: '<circle cx="12" cy="12" r="8.6"/><path d="m8.3 12.3 2.5 2.5 5-5.2"/>',
  alert: '<path d="M12 4.2 2.9 19.6h18.2z"/><path d="M12 10v4.4M12 17v.2"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4M12 7.8v.2"/>',
  refresh: '<path d="M19.4 12a7.4 7.4 0 1 1-2.2-5.2M19.4 4.6v4.2h-4.2"/>',
  tag: '<path d="M3.6 12.6V4.6a1 1 0 0 1 1-1h8l8 8a1.4 1.4 0 0 1 0 2l-6 6a1.4 1.4 0 0 1-2 0z"/><circle cx="8" cy="8" r="1.3"/>',
  smile: '<circle cx="12" cy="12" r="8.6"/><path d="M8.9 14.2c1.7 1.6 4.5 1.6 6.2 0M9.2 10h.1M14.8 10h.1"/>',
  tree: '<path d="M12 3.2 6.2 11h2.9l-3.9 5.8h13.6L14.9 11h2.9z"/><path d="M12 16.8v4"/>',
  house: '<path d="M4 11.2 12 4.4l8 6.8M6 9.6v10.6h12V9.6"/><path d="M10 20.2v-5h4v5"/>',
  car: '<path d="M5.2 16.6v-4.4l1.7-4.5A2 2 0 0 1 8.8 6.4h6.4a2 2 0 0 1 1.9 1.3l1.7 4.5v4.4"/><path d="M4 12.2h16v4.4H4zM6 16.6v2.2M18 16.6v2.2"/><path d="M7.5 14.4h.1M16.5 14.4h.1"/>',
  school: '<path d="M7 9.2a5 5 0 0 1 10 0v10.2a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.4z"/><path d="M10 4.6v-.4a2 2 0 0 1 4 0v.4M9.6 13.8h4.8v3.6H9.6z"/>',
  sunset: '<path d="M3 18.6h18M6.2 18.6a5.8 5.8 0 0 1 11.6 0M12 3.4v6M9.2 6.8 12 9.6l2.8-2.8"/>',
  temp: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a3.8 3.8 0 1 0 4 0z"/><path d="M12 9.5v6.3"/>',
  drop: '<path d="M12 3.6s-6 6.5-6 10.7a6 6 0 0 0 12 0C18 10.1 12 3.6 12 3.6z"/>',
  sparkle: '<path d="M12 3.2c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7z"/><path d="M19 15.8v4M17 17.8h4"/>',
  signup: '<rect x="5.4" y="4.4" width="13.2" height="16.2" rx="2"/><path d="M9.2 4.4V3.4h5.6v1M8.6 10h6.8M8.6 13.5h6.8M8.6 17h4"/>',
  repeat: '<path d="m17 3.6 3 3-3 3M4 11.4V10a3.4 3.4 0 0 1 3.4-3.4H20M7 20.4l-3-3 3-3M20 12.6V14a3.4 3.4 0 0 1-3.4 3.4H4"/>',
  up2: '<path d="M4 16.4 9.6 10.8l3.6 3.6L20 7.6M14.6 7.6H20V13"/>',
  down2: '<path d="M4 7.6l5.6 5.6 3.6-3.6 6.8 6.8M14.6 16.4H20V11"/>',
  dot: '<circle cx="12" cy="12" r="2.6" class="f"/>',
  people: '<circle cx="12" cy="7.6" r="3"/><circle cx="5.4" cy="10.4" r="2.2"/><circle cx="18.6" cy="10.4" r="2.2"/><path d="M6.8 19.8c.6-3.6 2.5-5.6 5.2-5.6s4.6 2 5.2 5.6M1.8 18.8c.4-2.6 1.6-4 3.6-4.2M22.2 18.8c-.4-2.6-1.6-4-3.6-4.2"/>',
  map: '<path d="M3.6 6.4 9 4.2l6 2.2 5.4-2.2v13.4L15 19.8l-6-2.2-5.4 2.2zM9 4.2v13.4M15 6.4v13.4"/>',
  widget: '<rect x="3.5" y="4.5" width="17" height="15" rx="3.5"/><path d="M7 9h5M7 13h10M7 16h7"/><circle cx="16.5" cy="9" r="1.2"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.1"/><circle cx="4.8" cy="12" r="1.1"/><circle cx="4.8" cy="17.5" r="1.1"/>',
  shirt: '<path d="M8.4 4 4 6.6l1.8 3.8 2.2-1v10.4h8V9.4l2.2 1L20 6.6 15.6 4a3.6 3.6 0 0 1-7.2 0z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5 7 7M17 17l1.5 1.5M5.5 18.5 7 17M17 7l1.5-1.5"/>',
  moon: '<path d="M19.4 14.6A8 8 0 0 1 9.4 4.6a8 8 0 1 0 10 10z"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" class="f"/><circle cx="12" cy="12" r="1.3" class="f"/><circle cx="18.5" cy="12" r="1.3" class="f"/>',
  chat: '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7.2l-4.3 3.4v-3.4H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/>',
  copy: '<rect x="8.6" y="8.6" width="11.4" height="11.4" rx="2.4"/><path d="M15.4 8.6V6.2a2.2 2.2 0 0 0-2.2-2.2H6.2A2.2 2.2 0 0 0 4 6.2v7a2.2 2.2 0 0 0 2.2 2.2h2.4"/>',
  userplus: '<circle cx="9.4" cy="8.4" r="3.6"/><path d="M3.4 19.8c.6-3.5 3-5.6 6-5.6s5.4 2.1 6 5.6M18.6 8.2v6.2M15.5 11.3h6.2"/>',
  stroller: '<path d="M4.6 6.2h2.6l2.4 7.8h8.8"/><path d="M11 4.2c4.2 0 7.6 3.2 7.6 7.4v2.4H10.4"/><circle cx="9.8" cy="18.2" r="1.9"/><circle cx="16.8" cy="18.2" r="1.9"/>',
  baby: '<circle cx="12" cy="12" r="8.4"/><path d="M9.2 14.4c.8.9 1.7 1.3 2.8 1.3s2-.4 2.8-1.3M12 3.6c-1.4 1.6-1 3.4.8 3.6"/><circle cx="9.2" cy="10.8" r=".9" class="f"/><circle cx="14.8" cy="10.8" r=".9" class="f"/>',
  parking: '<rect x="4" y="4" width="16" height="16" rx="3.6"/><path d="M10 16.8V7.4h3.3a2.8 2.8 0 0 1 0 5.6H10"/>',
  send: '<path d="M20.3 3.7 10.4 13.6"/><path d="m20.3 3.7-6.2 16.6-3.7-6.7-6.7-3.7z"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 18.5V20M20 14v1.5"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.4"/>',
  walk: '<circle cx="13.6" cy="4.6" r="1.9"/><path d="M12.6 8l-1.4 5.4M12.4 9.2 9.4 10.8l-1.2 2.9M12.7 9.6l2 2.6 2.6.9M11.2 13.4l2.4 3 .8 4.2M11.2 13.4l-1 3.8-2.6 3.2"/>',
  filter: '<path d="M4 7h9.5M17.5 7H20M4 17h2.5M10.5 17H20"/><circle cx="15.5" cy="7" r="2"/><circle cx="8.5" cy="17" r="2"/>',
};
const ic = (name, cls = '', label = '') => '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24"' + (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + '>' + (P[name] ?? P.dot) + '</svg>';

// THE SKY'S GLYPHS, in color
const SUN = '#FFC75A', MOON = '#FFE3A3', CLOUD = '#EAF1FC', CLOUD2 = '#B8C7E0', WET = '#8ED8FF';
const cloud = (dy = 0, c = CLOUD) => '<path fill="' + c + '" d="M6.8 ' + (18.6 + dy).toFixed(1) + 'h10.6a3.9 3.9 0 0 0 .5-7.8 5.6 5.6 0 0 0-10.7-.9 4.4 4.4 0 0 0-.4 8.7z"/>';
const rays = (x, y, r, c) => { let s = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c1 = Math.cos(a), s1 = Math.sin(a); s += 'M' + (x + c1 * (r + 1.6)).toFixed(1) + ' ' + (y + s1 * (r + 1.6)).toFixed(1) + 'L' + (x + c1 * (r + 3.3)).toFixed(1) + ' ' + (y + s1 * (r + 3.3)).toFixed(1); } return '<path stroke="' + c + '" stroke-width="1.7" stroke-linecap="round" fill="none" d="' + s + '"/>'; };
const SKYG = {
  clear: n => n ? '<path fill="' + MOON + '" d="M17.6 15.2A7 7 0 0 1 9 6.6a7 7 0 1 0 8.6 8.6z"/>' : '<circle cx="12" cy="12" r="4.6" fill="' + SUN + '"/>' + rays(12, 12, 4.6, SUN),
  partly: n => (n ? '<path fill="' + MOON + '" d="M13 9.4A4.6 4.6 0 0 1 7.4 3.8a4.6 4.6 0 1 0 5.6 5.6z"/>' : '<circle cx="9" cy="8.6" r="3.6" fill="' + SUN + '"/>' + rays(9, 8.6, 3.6, SUN)) + '<g transform="translate(3 2) scale(.85)">' + cloud() + '</g>',
  cloud: () => '<g transform="translate(-1.6 -3) scale(.8)">' + cloud(0, CLOUD2) + '</g>' + cloud(0.4),
  fog: () => cloud(-2.6) + '<path stroke="' + CLOUD + '" stroke-width="1.7" stroke-linecap="round" d="M5 18.8h11M8 21.4h11"/>',
  drizzle: () => cloud(-3.4) + '<path stroke="' + WET + '" stroke-width="1.9" stroke-linecap="round" d="M8.6 18.2v.6M12.6 19.6v.6M16.6 18.2v.6"/>',
  rain: () => cloud(-3.4) + '<path stroke="' + WET + '" stroke-width="1.8" stroke-linecap="round" d="m8.8 17.6-1 3M12.8 17.6l-1 3M16.8 17.6l-1 3"/>',
  snow: () => cloud(-3.4) + '<g fill="#fff"><circle cx="8.4" cy="18.4" r="1.1"/><circle cx="12.4" cy="20.4" r="1.1"/><circle cx="16.4" cy="18.4" r="1.1"/></g>',
  storm: () => cloud(-3.4, CLOUD2) + '<path fill="' + SUN + '" d="m12.8 14.4-3 4h2.3l-1 3.6 3.8-4.8h-2.3z"/>',
};
const sky = (kind, cls = '', night = false, label = '') => '<svg class="sky' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24"' + (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + '>' + (SKYG[kind] ?? SKYG.cloud)(night) + '</svg>';

// THE HILLS: the Bluegrass under a sky that follows the hour and the weather, with a horse fence on the near hill
const TONES = {
  day: ['#3C7BC3', '#9AD2F4', '#4A7FA3', '#33688D', '#24507A'], grey: ['#4C5F82', '#93A7C3', '#4D6684', '#3B5472', '#2A4363'],
  dawn: ['#33427E', '#F2A86F', '#4C568C', '#384276', '#283363'], dusk: ['#2D2B6C', '#EE8C5F', '#433D7A', '#322E66', '#232A5A'], night: ['#0B1431', '#24386E', '#1E2E5C', '#16244C', '#121D40'],
};
const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };
const NEAR = [[[0, 244], [90, 224], [170, 232], [250, 240]], [[250, 240], [330, 248], [360, 230], [400, 236]]];
const nearY = x => { const seg = x <= 250 ? NEAR[0] : NEAR[1]; let best = seg[0][1], bd = 1e9; for (let i = 0; i <= 60; i++) { const p = bez(...seg, i / 60); const d = Math.abs(p[0] - x); if (d < bd) { bd = d; best = p[1]; } } return best; };
const FENCE = (() => { let rails = '', posts = ''; const ys = []; for (let x = 0; x <= 400; x += 8) ys.push([x, nearY(x)]); for (const off of [12, 6]) rails += 'M' + ys.map(([x, y]) => x + ' ' + (y - off).toFixed(1)).join(' L'); for (let x = 14; x < 400; x += 26) { const y = nearY(x); posts += 'M' + x + ' ' + (y - 15).toFixed(1) + 'V' + (y + 1).toFixed(1); } return '<path d="' + rails + '" stroke="rgba(255,255,255,.34)" stroke-width="1.2" fill="none"/><path d="' + posts + '" stroke="rgba(255,255,255,.4)" stroke-width="1.8" fill="none"/>'; })();
const STARS = (() => { let s = '', seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 26; i++) s += '<circle cx="' + (rnd() * 400).toFixed(0) + '" cy="' + (8 + rnd() * 120).toFixed(0) + '" r="' + (0.5 + rnd() * 1).toFixed(1) + '" fill="#fff" opacity="' + (0.35 + rnd() * 0.55).toFixed(2) + '"/>'; return s; })();
// phase: day, dawn, dusk or night; sky: the glyph's kind; at: 0 (rise) to 1 (set) for the sun's place on its arc
const scene = ({ phase = 'day', kind = 'clear', at = 0.5 } = {}) => {
  const grey = ['cloud', 'fog', 'drizzle', 'rain', 'snow', 'storm'].includes(kind), t = phase === 'day' && grey ? TONES.grey : TONES[phase] ?? TONES.day, night = phase === 'night';
  const x = 40 + Math.max(0, Math.min(1, at)) * 320, y = 150 - Math.sin(Math.max(0, Math.min(1, at)) * Math.PI) * 105;
  let s = '<svg class="scene" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="skg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/></linearGradient>' +
    '<radialGradient id="glow"><stop offset="0" stop-color="' + (night ? '#FFE9B3' : '#FFE08A') + '" stop-opacity=".55"/><stop offset="1" stop-color="' + (night ? '#FFE9B3' : '#FFE08A') + '" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="400" height="260" fill="url(#skg)"/>' + (night ? STARS : '');
  if (!grey || night) s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="46" fill="url(#glow)"/>' + (night ? '<path fill="#FFE9B3" d="M' + (x + 9) + ' ' + (y - 13) + 'a15 15 0 1 0 6 22a12 12 0 0 1-6-22z"/>' : '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="15" fill="#FFE29A"/>');
  if (grey || kind === 'partly') { const op = grey ? 0.55 : 0.4; s += '<g fill="#F2F6FF" opacity="' + op + '"><path d="M52 70h70a18 18 0 0 0 2-36 26 26 0 0 0-49-6 20 20 0 0 0-23 42z"/><path d="M250 52h86a20 20 0 0 0 2-40 30 30 0 0 0-56-6 22 22 0 0 0-32 46z"/>' + (grey ? '<path d="M150 104h64a15 15 0 0 0 1-30 22 22 0 0 0-41-5 17 17 0 0 0-24 35z"/>' : '') + '</g>'; }
  if (kind === 'rain' || kind === 'drizzle' || kind === 'storm') { let r = ''; for (let i = 0; i < 46; i++) { const rx = (i * 37) % 400, ry = 60 + ((i * 53) % 150); r += 'M' + rx + ' ' + ry + 'l-4 12'; } s += '<path d="' + r + '" stroke="#CFE9FF" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>'; }
  if (kind === 'snow') { let r = ''; for (let i = 0; i < 40; i++) r += '<circle cx="' + ((i * 41) % 400) + '" cy="' + (50 + ((i * 59) % 160)) + '" r="' + (1 + (i % 3) * 0.5) + '"/>'; s += '<g fill="#fff" opacity=".7">' + r + '</g>'; }
  s += '<path fill="' + t[2] + '" d="M0 202C60 178 120 186 180 196S300 174 400 190V260H0Z"/><path fill="' + t[3] + '" d="M0 222C70 202 140 208 210 218S330 204 400 214V260H0Z"/>' +
    '<path fill="' + t[4] + '" d="M0 244C90 224 170 232 250 240S360 230 400 236V260H0Z"/>' + FENCE + '</svg>';
  return s;
};
root.ICONS = { ic, sky, scene, has: n => n in P };
})(typeof window !== 'undefined' ? window : globalThis);
