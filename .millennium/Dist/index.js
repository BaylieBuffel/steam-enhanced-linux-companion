// Steam Enhanced Linux Companion.
// The theme ships the styles for a see-through window but only switches them on under Windows
// (client/shared/window-blur.js). This does that job on Linux, from Steam's shared context:
//   1. asks Steam for an alpha channel (the Composited flag) as a window is created;
//   2. sets the theme's own data-se-blur attributes on windows that really got one.
// The blur itself comes from the compositor. Windows without an alpha channel stay solid.
(() => {
  const KEY = '__seLinuxCompanion';
  const COMPOSITED = 256;
  const SETTINGS = 'se-settings';
  const ALL = ['main', 'friends', 'dialogs', 'menus'];
  const log = (...a) => console.warn('[SE Linux Companion]', ...a);

  window[KEY]?.destroy?.();
  if (!/\bLinux\b/.test(navigator.userAgent)) return;

  // Same window kinds as the theme. Toasts are left alone: the theme's toast code drives those itself.
  const kindOf = (name) =>
    /^SP Desktop_/.test(name) ? 'main'
    : /^(?:friendslist|chat_|SteamEnhancedChat$)/.test(name) ? 'friends'
    : /^contextmenu/.test(name) ? 'menus'
    : /^(?:SP |notificationtoasts_|desktopoverlay)/.test(name) ? ''
    : 'dialogs';

  const wanted = () => {
    let v = {};
    try { v = JSON.parse(localStorage.getItem(SETTINGS))?.values || {}; } catch {}
    const backdrop = v.backdrop;
    if ((backdrop !== 'clear' && backdrop !== 'both') || v.glass === 'off') return [];
    const kinds = Array.isArray(v['blur-windows']) ? v['blur-windows'].filter((k) => ALL.includes(k)) : ALL;
    return backdrop === 'both' ? kinds.filter((k) => k !== 'main') : kinds;
  };

  // Windows drawn for a game's overlay belong to another process
  const inOverlay = (params) => Number(params?.target_browser?.m_unPID) > 0;
  const kindFor = (name, params) => {
    const kind = inOverlay(params) ? '' : kindOf(String(name));
    return kind && wanted().includes(kind) ? kind : '';
  };

  const attr = (el, name, value) => {
    if (value === null) el.removeAttribute(name);
    else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };

  function start(manager) {
    const Manager = manager.constructor;
    const original = Manager.CreatePopup;
    if (typeof original !== 'function') return log('no CreatePopup: Steam has changed, windows stay solid');

    const alpha = new WeakSet();
    // The main window opens before this script: backend/main.lua patches the flag into Steam's own params
    const hasAlpha = (popup) => alpha.has(popup.window) || (Number(popup.params?.eCreationFlags) & COMPOSITED) !== 0;
    const create = function (name, params, ...rest) {
      let next = params;
      try {
        if (kindFor(name, params)) next = { ...params, eCreationFlags: (Number(params?.eCreationFlags) || 0) | COMPOSITED };
      } catch (e) { log('flag', e); }
      const made = original.call(this, name, next, ...rest);
      if (made?.popup && Number(next?.eCreationFlags) & COMPOSITED) alpha.add(made.popup);
      return made;
    };
    Manager.CreatePopup = create;

    const paint = (popup) => {
      try {
        const root = popup.window?.document?.documentElement;
        if (!root) return;
        const name = popup.GetName();
        const kinds = wanted();
        const kind = hasAlpha(popup) ? kindFor(name, popup.params) : '';
        attr(root, 'data-se-blur', kind || null);
        if (!inOverlay(popup.params) && ['main', 'friends', 'dialogs'].includes(kindOf(name))) {
          attr(root, 'data-se-blur-menus', kinds.includes('menus') ? '' : null);
          attr(root, 'data-se-glass', kinds.filter((k) => k === 'friends' || k === 'dialogs').join(' ') || null);
        }
        if (kindOf(name) === 'main') log(`main window: alpha=${hasAlpha(popup)} see-through=${kind === 'main'}`);
      } catch (e) { log('paint', e); }
    };
    const paintAll = () => { for (const popup of [...manager.GetPopups()]) paint(popup); };

    const created = manager.AddPopupCreatedCallback(paint);
    const onStorage = (e) => { if (e.key === SETTINGS || e.key === null) paintAll(); };
    addEventListener('storage', onStorage);
    log(`started, windows already open: ${[...manager.GetPopups()].map((p) => p.GetName()).join(', ') || 'none'}; wanted: ${wanted().join(', ') || 'none'}`);
    paintAll();

    window[KEY] = {
      destroy() {
        removeEventListener('storage', onStorage);
        created?.Unregister?.();
        if (Manager.CreatePopup === create) Manager.CreatePopup = original;
        delete window[KEY];
      },
    };
  }

  let tries = 0;
  const wait = () => {
    if (window.g_PopupManager) return start(window.g_PopupManager);
    if (++tries > 2000) return log('no popup manager: Steam has changed, windows stay solid');
    setTimeout(wait, 5);
  };
  wait();
})();
export default {};
