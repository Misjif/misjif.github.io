// Her iPhone's copy of the app: the same screens as a Home Screen web app (full screen, no address bar). sw.js keeps its files for quick starts.
window.FE_WEB = true;
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.log('sw: ' + e.message)));
// no zooming or text selection by accident: it should feel like an app
document.addEventListener('gesturestart', e => e.preventDefault());
