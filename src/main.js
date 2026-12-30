// Bootstrap: the static menu in index.html shows the moment the page loads.
// The heavy 3D engine is dynamically imported behind it and warms up in the
// background, so the first click on "New World" is instant.
let gamePromise = null;

function setStaticNote(text) {
  const n = document.getElementById('boot-note');
  if (n) n.textContent = text;
}

function createGame() {
  if (gamePromise) return gamePromise;
  gamePromise = import('./core/Game.js')
    .then(({ Game }) => {
      const game = new Game({ showMenu: false });
      window.__game = game; // debug handle
      return game;
    })
    .catch((err) => {
      console.error('[Survival Gaem] boot failed:', err);
      setStaticNote('The world wouldn’t weave — check your connection or WebGL.');
      throw err;
    });
  return gamePromise;
}

window.__bootGame = async (action = 'new') => {
  try {
    const game = await createGame();
    const staticMenu = document.getElementById('boot-static');
    if (staticMenu) staticMenu.remove();
    if (action === 'continue') game.showSaveSlots();
    else game.showNewWorld();
  } catch (err) {
    // The static menu stays up with the error note — no silent failure.
  }
};

// Warm the engine in the background so the first click is instant.
createGame().catch(() => {});
