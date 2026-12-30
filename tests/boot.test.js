// Boot smoke test — constructs the Game with a mocked WebGLRenderer to
// verify the main menu and early-game path don't throw (headless DOM).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

class MockRenderer {
  constructor(opts = {}) {
    this.domElement = document.createElement('canvas');
    this.shadowMap = { enabled: false, type: null };
    this.outputColorSpace = null;
    this.toneMapping = null;
    this.toneMappingExposure = 1;
  }
  setPixelRatio() {}
  setSize() {}
  render() {}
}

async function makeEnv() {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="app"></div><div id="ui"></div></body></html>', { pretendToBeVisual: true, url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  try { Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true }); } catch (e) {}
  try { Object.defineProperty(globalThis, 'location', { value: dom.window.location, configurable: true, writable: true }); } catch (e) {}
  // jsdom lacks matchMedia — polyfill (the code guards matchMedia with a screen check)
  dom.window.matchMedia = dom.window.matchMedia ?? (() => ({ matches: false, media: '', addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 16);
  globalThis.cancelAnimationFrame = clearTimeout;
  globalThis.self = dom.window;
  globalThis.HTMLCanvasElement = dom.window.HTMLCanvasElement;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.Element = dom.window.Element;
  globalThis.Node = dom.window.Node;
  globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
}

describe('Game boot (headless)', () => {
  beforeEach(async () => { await makeEnv(); });
  afterEach(() => { vi.resetModules(); vi.unmock('three'); });

  it('constructs the Game and shows the main menu without throwing', async () => {
    vi.doMock('three', async (importOriginal) => {
      const actual = await importOriginal();
      return { ...actual, WebGLRenderer: MockRenderer };
    });
    const { Game } = await import('../src/core/Game.js');
    const game = new Game();
    expect(game.ui).toBeDefined();
    const menu = document.getElementById('main-menu');
    expect(menu).toBeTruthy();
    expect(menu.classList.contains('hidden')).toBe(false);
    expect(game.saveManager).toBeDefined();
  });

  it('starts a new world and wires all systems without throwing', async () => {
    vi.doMock('three', async (importOriginal) => {
      const actual = await importOriginal();
      return { ...actual, WebGLRenderer: MockRenderer };
    });
    const { Game } = await import('../src/core/Game.js');
    const game = new Game();
    await game.newWorld(1, 'test-seed-boot');
    expect(game.world).toBeTruthy();
    expect(game.player).toBeTruthy();
    expect(game.inventory).toBeTruthy();
    expect(game.animals).toBeTruthy();
    expect(game.tribes).toBeTruthy();
    expect(game.buildings).toBeTruthy();
    expect(game.environment).toBeTruthy();
    // drive ~30 fixed-step frames through the full game loop
    for (let i = 0; i < 30; i++) game._fixedStep(1 / 60);
    expect(game.time).toBeGreaterThan(0);
  });
});
