/* Folegando · polyfills para navegadores antigos de smart TV (Chromium 56 a 79), só do que faltar.
   Carregado antes dos pacotes do site (scripts/rebaixar-js.js). A sintaxe já vem rebaixada para ES2017;
   aqui ficam as APIs que o código usa e que esses navegadores não têm. ES5 de propósito. */
(function () {
  'use strict';
  var g = typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : this;
  function def(obj, nome, valor) {
    if (obj && !(nome in obj)) Object.defineProperty(obj, nome, { value: valor, writable: true, configurable: true });
  }
  if (typeof globalThis === 'undefined') def(g, 'globalThis', g);

  var AP = Array.prototype;
  def(AP, 'flat', function flat(prof) {
    var d = prof === undefined ? 1 : Number(prof);
    var saida = [];
    (function vai(arr, n) {
      for (var i = 0; i < arr.length; i++) {
        if (!(i in arr)) continue;
        if (Array.isArray(arr[i]) && n > 0) vai(arr[i], n - 1);
        else saida.push(arr[i]);
      }
    })(this, d);
    return saida;
  });
  def(AP, 'flatMap', function flatMap(fn, este) {
    return AP.map.call(this, fn, este).flat(1);
  });
  function at(i) {
    var n = Math.trunc(i) || 0;
    if (n < 0) n += this.length;
    return n < 0 || n >= this.length ? undefined : this[n];
  }
  def(AP, 'at', at);
  def(String.prototype, 'at', function (i) {
    return at.call(String(this), i);
  });
  def(AP, 'findLast', function findLast(fn, este) {
    for (var i = this.length - 1; i >= 0; i--) if (fn.call(este, this[i], i, this)) return this[i];
    return undefined;
  });
  def(AP, 'findLastIndex', function findLastIndex(fn, este) {
    for (var i = this.length - 1; i >= 0; i--) if (fn.call(este, this[i], i, this)) return i;
    return -1;
  });

  def(Object, 'fromEntries', function fromEntries(it) {
    var o = {};
    Array.from(it).forEach(function (par) {
      o[par[0]] = par[1];
    });
    return o;
  });
  def(Object, 'hasOwn', function hasOwn(o, k) {
    return Object.prototype.hasOwnProperty.call(o, k);
  });

  if (typeof Symbol !== 'undefined' && !Symbol.asyncIterator) def(Symbol, 'asyncIterator', Symbol('Symbol.asyncIterator'));
  def(String.prototype, 'matchAll', function matchAll(re) {
    var s = String(this);
    var flags = re.flags.indexOf('g') >= 0 ? re.flags : re.flags + 'g';
    var r = new RegExp(re.source, flags);
    var lista = [];
    var m;
    while ((m = r.exec(s)) !== null) {
      lista.push(m);
      if (m[0] === '') r.lastIndex++;
    }
    return lista[Symbol.iterator]();
  });

  if (typeof Promise !== 'undefined') {
    def(Promise, 'allSettled', function allSettled(ps) {
      return Promise.all(
        Array.from(ps).map(function (p) {
          return Promise.resolve(p).then(
            function (value) {
              return { status: 'fulfilled', value: value };
            },
            function (reason) {
              return { status: 'rejected', reason: reason };
            }
          );
        })
      );
    });
  }
  if (typeof g.queueMicrotask !== 'function') {
    g.queueMicrotask = function (fn) {
      Promise.resolve()
        .then(fn)
        .catch(function (e) {
          setTimeout(function () {
            throw e;
          });
        });
    };
  }

  // Cópia de dados simples (o uso do site: estilos de animação). Sem Map/Set/Date/ciclos.
  if (typeof g.structuredClone !== 'function') {
    g.structuredClone = function (v) {
      return v === undefined ? v : JSON.parse(JSON.stringify(v));
    };
  }

  // AbortController mínimo (Chromium < 66): o fetch antigo ignora o sinal, mas o código não quebra.
  if (typeof g.AbortController === 'undefined') {
    var Sinal = function () {
      this.aborted = false;
      this.reason = undefined;
      this.onabort = null;
      this._ouvintes = [];
    };
    Sinal.prototype.addEventListener = function (t, fn) {
      if (t === 'abort') this._ouvintes.push(fn);
    };
    Sinal.prototype.removeEventListener = function (t, fn) {
      this._ouvintes = this._ouvintes.filter(function (x) {
        return x !== fn;
      });
    };
    Sinal.prototype.throwIfAborted = function () {
      if (this.aborted) throw this.reason;
    };
    g.AbortSignal = Sinal;
    g.AbortController = function () {
      this.signal = new Sinal();
    };
    g.AbortController.prototype.abort = function (motivo) {
      var s = this.signal;
      if (s.aborted) return;
      s.aborted = true;
      s.reason = motivo === undefined ? new Error('AbortError') : motivo;
      var ev = { type: 'abort', target: s };
      if (typeof s.onabort === 'function') s.onabort(ev);
      s._ouvintes.slice().forEach(function (fn) {
        fn(ev);
      });
    };
  }

  // ResizeObserver mínimo (Chromium < 64): mede no início e quando a janela muda de tamanho.
  if (typeof g.ResizeObserver === 'undefined' && typeof window !== 'undefined') {
    g.ResizeObserver = function (cb) {
      var alvos = [];
      var eu = this;
      function medir() {
        var entradas = alvos.map(function (el) {
          var r = el.getBoundingClientRect();
          return { target: el, contentRect: { x: 0, y: 0, top: 0, left: 0, width: r.width, height: r.height, right: r.width, bottom: r.height } };
        });
        if (entradas.length) cb(entradas, eu);
      }
      this.observe = function (el) {
        if (alvos.indexOf(el) < 0) alvos.push(el);
        setTimeout(medir, 0);
      };
      this.unobserve = function (el) {
        alvos = alvos.filter(function (x) {
          return x !== el;
        });
      };
      this.disconnect = function () {
        alvos = [];
        window.removeEventListener('resize', medir);
      };
      window.addEventListener('resize', medir);
    };
  }
})();
