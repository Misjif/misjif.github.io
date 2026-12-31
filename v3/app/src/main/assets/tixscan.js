// 3.16: the reader (qr.js), off to the side, so looking for a ticket's codes never holds up the page (tickets.js asks, one picture at a time)
importScripts('qr.js');
onmessage = e => { const { n, w, h, px } = e.data; let r = null; try { r = QR.jsQR(new Uint8ClampedArray(px), w, h, { inversionAttempts: 'attemptBoth' }); } catch { } postMessage({ n, r: r && (r.data || r.binaryData?.length) ? { version: r.version, location: r.location } : null }); };
