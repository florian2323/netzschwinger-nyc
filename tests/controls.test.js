// Seil lösen ohne Rechtsklick (Task 211): E und Ctrl+Klick, mit nachgebauten Ereignissen
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createControls } from '../src/player/controls.js';

function setup({ locked = true } = {}) {
  const element = () => Object.assign(new EventTarget(), { style: {} });
  const doc = Object.assign(element(), { createElement: element, body: { appendChild() {} }, exitPointerLock() {} });
  const win = new EventTarget();
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', win);
  const canvas = Object.assign(element(), { ownerDocument: doc, requestPointerLock() {} });
  const calls = { onShoot: vi.fn(), onRelease: vi.fn(), onReel: vi.fn() };
  createControls(new THREE.PerspectiveCamera(), canvas, calls);
  if (locked) {
    doc.pointerLockElement = canvas;
    doc.dispatchEvent(new Event('pointerlockchange'));
  }
  const send = (target, type, props) => target.dispatchEvent(Object.assign(new Event(type), props));
  return {
    ...calls,
    click: (button, ctrlKey = false) => send(canvas, 'mousedown', { button, ctrlKey }),
    key: (code, repeat = false) => send(win, 'keydown', { code, repeat }),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('Seil lösen', () => {
  it('E löst genau einmal, gehalten nicht noch einmal', () => {
    const c = setup();
    c.key('KeyE');
    c.key('KeyE', true);
    c.key('KeyE', true);
    expect(c.onRelease).toHaveBeenCalledTimes(1);
    expect(c.onShoot).not.toHaveBeenCalled();
  });

  it('Ctrl+Linksklick löst und schießt nicht', () => {
    const c = setup();
    c.click(0, true);
    expect(c.onRelease).toHaveBeenCalledTimes(1);
    expect(c.onShoot).not.toHaveBeenCalled();
  });

  it('Linksklick schießt, Rechtsklick löst', () => {
    const c = setup();
    c.click(0);
    expect(c.onShoot).toHaveBeenCalledTimes(1);
    expect(c.onRelease).not.toHaveBeenCalled();
    c.click(2);
    expect(c.onRelease).toHaveBeenCalledTimes(1);
    expect(c.onShoot).toHaveBeenCalledTimes(1);
  });

  it('bei freier Maus passiert nichts', () => {
    const c = setup({ locked: false });
    c.key('KeyE');
    c.click(0, true);
    c.click(2);
    expect(c.onRelease).not.toHaveBeenCalled();
    expect(c.onShoot).not.toHaveBeenCalled();
  });
});
