import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let FileImpl = globalThis.File;
if (typeof FileImpl !== 'function') {
  try {
    ({ File: FileImpl } = await import('node:buffer'));
  } catch {
    FileImpl = undefined;
  }
}

const shareSupported = typeof FileImpl === 'function';
if (!shareSupported) {
  test('Web Share helpers require File', { skip: 'File is not available in this Node runtime' }, () => {});
} else {
  if (typeof globalThis.File !== 'function') globalThis.File = FileImpl;
  if (typeof globalThis.navigator !== 'object' || globalThis.navigator === null) {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      writable: true,
      value: {},
    });
  }

  const server = await createServer({
    configFile: false,
    appType: 'custom',
    cacheDir: '.vite/tests-share',
    esbuild: { jsx: 'automatic' },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  after(() => server.close());

  const { canShareFiles, isAbortError, shareDataForFiles } = await server.ssrLoadModule(
    '/src/utils/share.ts'
  );

  const png = new FileImpl([new Uint8Array([1, 2, 3])], 'probe.png', { type: 'image/png' });

  function withNavigator(partial, run) {
    const previous = {
      share: Object.getOwnPropertyDescriptor(navigator, 'share'),
      canShare: Object.getOwnPropertyDescriptor(navigator, 'canShare'),
    };
    const secure = Object.getOwnPropertyDescriptor(globalThis, 'isSecureContext');
    Object.defineProperty(globalThis, 'isSecureContext', {
      configurable: true,
      value: true,
    });
    for (const key of ['share', 'canShare']) {
      if (key in partial) {
        Object.defineProperty(navigator, key, {
          configurable: true,
          writable: true,
          value: partial[key],
        });
      } else {
        Reflect.deleteProperty(navigator, key);
      }
    }
    try {
      return run();
    } finally {
      for (const key of ['share', 'canShare']) {
        if (previous[key]) Object.defineProperty(navigator, key, previous[key]);
        else Reflect.deleteProperty(navigator, key);
      }
      if (secure) Object.defineProperty(globalThis, 'isSecureContext', secure);
      else Reflect.deleteProperty(globalThis, 'isSecureContext');
    }
  }

  test('isAbortError accepts AbortError-shaped objects that are not Error', () => {
    assert.equal(isAbortError({ name: 'AbortError' }), true);
    assert.equal(isAbortError(Object.assign(Object.create(null), { name: 'AbortError' })), true);
    assert.equal(isAbortError(new Error('AbortError')), false);
    assert.equal(isAbortError(null), false);
  });

  test('canShareFiles is false without share/canShare', () => {
    withNavigator({}, () => {
      assert.equal(canShareFiles([png]), false);
    });
  });

  test('canShareFiles is false when the browser rejects files', () => {
    withNavigator(
      {
        share() {},
        canShare() {
          return false;
        },
      },
      () => {
        assert.equal(canShareFiles([png]), false);
      }
    );
  });

  test('canShareFiles is true when the browser accepts the PNG', () => {
    withNavigator(
      {
        share() {},
        canShare({ files }) {
          return Array.isArray(files) && files[0]?.type === 'image/png';
        },
      },
      () => {
        assert.equal(canShareFiles([png]), true);
      }
    );
  });

  test('shareDataForFiles keeps text when the full payload is accepted', () => {
    withNavigator(
      {
        share() {},
        canShare(data) {
          return !!data.files && (!!data.text || !('text' in data));
        },
      },
      () => {
        const data = shareDataForFiles([png], { title: 'T', text: 'hola' });
        assert.equal(data.text, 'hola');
        assert.equal(data.files?.[0], png);
      }
    );
  });

  test('shareDataForFiles falls back to files-only when meta is rejected', () => {
    withNavigator(
      {
        share() {},
        canShare(data) {
          return !!data.files && data.text === undefined;
        },
      },
      () => {
        const data = shareDataForFiles([png], { title: 'T', text: 'hola' });
        assert.deepEqual(Object.keys(data), ['files']);
        assert.equal(data.files?.[0], png);
      }
    );
  });
}
