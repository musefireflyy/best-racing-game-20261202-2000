// Keyboard and mouse: arrows or WASD to drive, Shift to boost, Space or a click to
// confirm, P to pause, R to restart, M to mute, 1-3 to pick a car on the title screen.
// Actions are consumed once (takeActions), steering and boost are read live every frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export function createControls(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (e.code === 'KeyP' || e.code === 'Escape') actions |= ACTION_PAUSE;
    else if (e.code === 'KeyR') actions |= ACTION_RESTART;
    else if (e.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointer(e) {
    const rect = canvas.getBoundingClientRect();
    click = { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function down(...codes) {
    return codes.some((c) => keys.has(c));
  }

  return {
    /** Steering, pedals and boost right now: { steer, throttle, brake, boost }. */
    drive() {
      const steer = (down('ArrowLeft', 'KeyA') ? -1 : 0) + (down('ArrowRight', 'KeyD') ? 1 : 0);
      const throttle = down('ArrowUp', 'KeyW') ? 1 : 0;
      const brake = down('ArrowDown', 'KeyS');
      const boost = down('ShiftLeft', 'ShiftRight');
      return { steer, throttle, brake, boost };
    },
    /** Which car key (1-3) is held, or 0. */
    carKey() {
      if (keys.has('Digit1')) return 1;
      if (keys.has('Digit2')) return 2;
      if (keys.has('Digit3')) return 3;
      return 0;
    },
    /** Actions since the last call, then cleared. */
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    /** The last click in canvas pixels, then cleared. */
    takeClick() {
      const out = click;
      click = null;
      return out;
    },
  };
}
