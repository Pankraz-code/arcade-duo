import test from 'node:test';
import assert from 'node:assert/strict';
import { isPhoneDevice, isPhoneViewport, requestLandscapeOrientation } from '../src/core/orientation.js';

test('phone viewport detection separates phones from PC and large tablets', () => {
  assert.equal(isPhoneViewport(false, 390, 844), false);
  assert.equal(isPhoneViewport(true, 390, 844), true);
  assert.equal(isPhoneViewport(true, 844, 390), true);
  assert.equal(isPhoneViewport(true, 1024, 1366), false);
  assert.equal(isPhoneViewport(true, 0, 844), false);
  assert.equal(isPhoneViewport(true, Number.NaN, 844), false);
});

test('phone detection does not treat a touch-enabled PC as a phone', () => {
  assert.equal(isPhoneDevice(true, false, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), false);
  assert.equal(isPhoneDevice(true, false, 'Mozilla/5.0 (X11; Linux x86_64)'), false);
  assert.equal(isPhoneDevice(true, true, 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile'), true);
  assert.equal(isPhoneDevice(true, true, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), true);
  assert.equal(isPhoneDevice(false, true, 'Mozilla/5.0 (Linux; Android 14) Mobile'), false);
});

test('landscape request enters fullscreen and locks orientation', async () => {
  const calls = [];
  const documentRef = {
    fullscreenElement: null,
    documentElement: {
      requestFullscreen: async () => {
        calls.push('fullscreen');
        documentRef.fullscreenElement = {};
      },
    },
  };
  const screenRef = {
    orientation: {
      lock: async (mode) => calls.push(mode),
    },
  };
  const result = await requestLandscapeOrientation(documentRef, screenRef);
  assert.deepEqual(result, { fullscreen: true, locked: true });
  assert.deepEqual(calls, ['fullscreen', 'landscape']);
});

test('existing fullscreen is reused and only orientation is locked', async () => {
  let fullscreenRequests = 0;
  let lockedMode = null;
  const documentRef = {
    fullscreenElement: {},
    documentElement: {
      requestFullscreen: async () => { fullscreenRequests += 1; },
    },
  };
  const screenRef = {
    orientation: {
      lock: async (mode) => { lockedMode = mode; },
    },
  };
  const result = await requestLandscapeOrientation(documentRef, screenRef);
  assert.deepEqual(result, { fullscreen: true, locked: true });
  assert.equal(fullscreenRequests, 0);
  assert.equal(lockedMode, 'landscape');
});

test('orientation lock is still attempted when fullscreen fails', async () => {
  let lockAttempts = 0;
  const documentRef = {
    fullscreenElement: null,
    documentElement: {
      requestFullscreen: async () => { throw new Error('denied'); },
    },
  };
  const screenRef = {
    orientation: {
      lock: async () => { lockAttempts += 1; },
    },
  };
  const result = await requestLandscapeOrientation(documentRef, screenRef);
  assert.deepEqual(result, { fullscreen: false, locked: true });
  assert.equal(lockAttempts, 1);
});

test('orientation lock rejection is contained and fullscreen result is preserved', async () => {
  const documentRef = {
    fullscreenElement: {},
    documentElement: {},
  };
  const screenRef = {
    orientation: {
      lock: async () => { throw new Error('unsupported'); },
    },
  };
  const result = await requestLandscapeOrientation(documentRef, screenRef);
  assert.deepEqual(result, { fullscreen: true, locked: false });
});

test('browsers without fullscreen or orientation APIs fail safely', async () => {
  const result = await requestLandscapeOrientation({ fullscreenElement: null, documentElement: {} }, {});
  assert.deepEqual(result, { fullscreen: false, locked: false });
});
