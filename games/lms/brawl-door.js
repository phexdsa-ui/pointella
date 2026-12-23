// Last Man Standing: Brawl from the Aerie (docs/lms/wings.md, docs/brawl.md "In the Aerie"). Phex: "seperate mode page and put it
// in the game in the aerie". The fighting game's own page (games/brawl.html) in a full-screen frame over the game: you stay
// online, nothing of the map is drawn under it (ui.js loop), and closing it takes the frame away with all it loaded.
//   const door = createBrawlDoor({ me, onClose })
//     me() -> { who, outfit }   your commander and what they own of what they wear; who null: none picked yet
//   door.open() / door.close() / door.isOpen / door.frame
export function brawlUrl({ who = null, outfit = null } = {}) {
  const q = new URLSearchParams({ in: 'lms' }); if (who) { q.set('me', who); if (outfit) q.set('wear', JSON.stringify({ gear: outfit.gear, scheme: outfit.scheme, glow: outfit.glow })); }
  return `${new URL('../brawl.html', import.meta.url).href.split('?')[0]}?${q}`;
}
export function createBrawlDoor({ me = () => ({}), onClose = () => {}, doc = document } = {}) {
  let frame = null;
  const told = (e) => { if (frame && e.source === frame.contentWindow && e.data?.brawl === 'leave') door.close(); };
  const door = {
    open() {
      if (frame) return; frame = doc.createElement('iframe'); frame.id = 'brawl'; frame.title = 'Brawl'; frame.allow = 'autoplay; vibrate'; frame.src = brawlUrl(me());
      doc.defaultView.addEventListener('message', told); doc.body.append(frame); frame.addEventListener('load', () => frame?.contentWindow.focus());
    },
    close() { if (!frame) return; doc.defaultView.removeEventListener('message', told); frame.remove(); frame = null; onClose(); },
    get isOpen() { return !!frame; }, get frame() { return frame; },
  };
  return door;
}
