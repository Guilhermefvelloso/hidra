import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME_STORAGE_KEY, resolveTheme, initializeTheme } from '../src/lib/theme.js';

function element() {
  const handlers = new Map();
  return {
    attributes: {}, style: {}, textContent: '', title: '',
    setAttribute(name,value) {this.attributes[name] = String(value);},
    addEventListener(type,handler) {
      if (!handlers.has(type)) handlers.set(type,new Set());
      handlers.get(type).add(handler);
    },
    removeEventListener(type,handler) {handlers.get(type)?.delete(handler);},
    emit(type,event = {}) {for (const handler of handlers.get(type) || []) handler(event);},
    listenerCount(type) {return handlers.get(type)?.size || 0;},
  };
}

function environment({saved = null,prefersDark = false,storageBlocked = false} = {}) {
  const values = new Map(saved === null ? [] : [[THEME_STORAGE_KEY,saved]]);
  const storage = {
    getItem(key) {if (storageBlocked) throw new Error('Storage unavailable');return values.get(key) ?? null;},
    setItem(key,value) {if (storageBlocked) throw new Error('Storage unavailable');values.set(key,String(value));},
  };
  const media = Object.assign(element(),{matches:prefersDark});
  const emitMedia = media.emit;
  media.emit = (type,event = {}) => {
    if (type === 'change' && typeof event.matches === 'boolean') media.matches = event.matches;
    emitMedia(type,event);
  };
  const setup = {root:element(),button:element(),label:element(),meta:element(),storage,media};
  return {...setup,values,controller:initializeTheme(setup)};
}

test('valid saved theme overrides the system and invalid preferences follow the system', () => {
  assert.equal(resolveTheme('light',true),'light');
  assert.equal(resolveTheme('dark',false),'dark');
  for (const saved of [null,undefined,'','system','DARK','unexpected']) {
    assert.equal(resolveTheme(saved,true),'dark');
    assert.equal(resolveTheme(saved,false),'light');
  }
});

test('restoring dark mode updates the document and accessible toggle action', () => {
  const setup = environment({saved:'dark',prefersDark:false});
  assert.equal(setup.controller.getTheme(),'dark');
  assert.equal(setup.root.attributes['data-theme'],'dark');
  assert.equal(setup.root.style.colorScheme,'dark');
  assert.equal(setup.button.attributes['aria-pressed'],'true');
  assert.equal(setup.button.attributes['aria-label'],'Ativar modo claro');
  assert.equal(setup.label.textContent,'Modo claro');
  setup.controller.destroy();
});

test('the system preference updates the theme until the user makes a manual choice', () => {
  const setup = environment({prefersDark:false});
  assert.equal(setup.controller.getTheme(),'light');
  setup.media.emit('change',{matches:true});
  assert.equal(setup.controller.getTheme(),'dark');
  assert.equal(setup.values.has(THEME_STORAGE_KEY),false);
  setup.button.emit('click');
  assert.equal(setup.controller.getTheme(),'light');
  assert.equal(setup.values.get(THEME_STORAGE_KEY),'light');
  setup.media.emit('change',{matches:true});
  assert.equal(setup.controller.getTheme(),'light');
  setup.controller.destroy();
});

test('manual toggles persist and a new instance restores the chosen theme', () => {
  const setup = environment({prefersDark:true});
  const darkMeta = setup.meta.attributes.content;
  setup.controller.toggle();
  assert.equal(setup.controller.getTheme(),'light');
  assert.equal(setup.root.style.colorScheme,'light');
  assert.equal(setup.button.attributes['aria-pressed'],'false');
  assert.equal(setup.button.attributes['aria-label'],'Ativar modo escuro');
  assert.equal(setup.label.textContent,'Modo escuro');
  assert.notEqual(setup.meta.attributes.content,darkMeta);
  const restored = environment({saved:setup.values.get(THEME_STORAGE_KEY),prefersDark:true});
  assert.equal(restored.controller.getTheme(),'light');
  restored.controller.toggle();
  assert.equal(restored.values.get(THEME_STORAGE_KEY),'dark');
  setup.controller.destroy();
  restored.controller.destroy();
});

test('blocked storage keeps toggling functional and the manual choice survives system changes in the session', () => {
  const setup = environment({prefersDark:false,storageBlocked:true});
  assert.equal(setup.controller.getTheme(),'light');
  assert.doesNotThrow(() => setup.controller.toggle());
  assert.equal(setup.controller.getTheme(),'dark');
  assert.equal(setup.root.attributes['data-theme'],'dark');
  setup.media.emit('change',{matches:false});
  assert.equal(setup.controller.getTheme(),'dark');
  setup.controller.destroy();
});

test('destroy removes button and system listeners without changing the current theme', () => {
  const setup = environment({prefersDark:false});
  assert.equal(setup.button.listenerCount('click'),1);
  assert.equal(setup.media.listenerCount('change'),1);
  setup.controller.destroy();
  assert.equal(setup.button.listenerCount('click'),0);
  assert.equal(setup.media.listenerCount('change'),0);
  setup.button.emit('click');
  setup.media.emit('change',{matches:true});
  assert.equal(setup.controller.getTheme(),'light');
});
