/* eslint-env node */
"use strict";

/**
 * Loads Detectizr into a fresh jsdom window so every test starts from a clean
 * global state. The source is instrumented once with istanbul; every window's
 * coverage counters are collected and merged by the runner.
 */
var fs = require("fs");
var path = require("path");
var vm = require("vm");
var JSDOM = require("jsdom").JSDOM;
var createInstrumenter = require("istanbul-lib-instrument").createInstrumenter;

var SRC = path.resolve(process.env.DETECTIZR_SRC || path.join(__dirname, "../../src/detectizr.js"));
var instrumented = null;
var windows = [];

function getCode() {
	if (instrumented === null) {
		var instrumenter = createInstrumenter({
			esModules: false,
			compact: false,
			produceSourceMap: false
		});
		instrumented = instrumenter.instrumentSync(fs.readFileSync(SRC, "utf8"), SRC);
	}
	return instrumented;
}

/**
 * Minimal stand-in for Modernizr: records tests on itself and as classes on <html>,
 * which is what Detectizr relies on.
 */
function createModernizr(win, mqMatches) {
	var M = {
		addTest: function(feature, test) {
			var value = typeof test === "function" ? test() : test;
			M[feature] = !!value;
			// Like Modernizr 2/3: plain string append, so "mac os" becomes two classes.
			win.document.documentElement.className += " " + (value ? "" : "no-") + feature;
			return M;
		}
	};
	if (mqMatches) {
		M.mq = function(query) {
			return mqMatches.some(function(q) {
				return query.indexOf(q) !== -1;
			});
		};
	}
	return M;
}

function defineValue(obj, name, value) {
	Object.defineProperty(obj, name, {
		value: value,
		configurable: true,
		writable: true
	});
}

/**
 * @param {Object} [opts]
 * @param {string} [opts.ua] navigator.userAgent ("" allowed)
 * @param {string} [opts.vendor] navigator.vendor
 * @param {*} [opts.opera] window.opera
 * @param {string} [opts.module] load it like a bundler would: "cjs" (module and exports, this is
 *   module.exports), "amd" (a define() that records calls in window.__amd) or "strict" (this is undefined)
 * @param {boolean|Object} [opts.modernizr] false = no Modernizr, true = fake one, {mq: [...]} = fake with mq()
 * @param {string} [opts.className] initial class attribute of <html>
 * @param {Array|null} [opts.plugins] navigator.plugins; null removes it
 * @param {Array} [opts.activeX] ProgIDs that new ActiveXObject() accepts; enables window.ActiveXObject
 * @param {*} [opts.javaEnabled] value for navigator.javaEnabled
 * @param {number} [opts.maxTouchPoints] navigator.maxTouchPoints
 * @param {string} [opts.language] navigator.language
 * @param {string} [opts.userLanguage] navigator.userLanguage
 * @param {number} [opts.width] window.innerWidth
 * @param {number} [opts.height] window.innerHeight
 * @param {boolean} [opts.noAddEventListener] simulate IE8 (no window.addEventListener)
 * @param {number} [opts.documentMode] document.documentMode
 * @param {Object} [opts.uaData] navigator.userAgentData: {mobile, platform, hints}; hints is the
 *   object getHighEntropyValues() resolves with, "reject" rejects, "throw" throws.
 *   The calls are counted in uaData.calls.
 * @returns {Window}
 */
function load(opts) {
	opts = opts || {};
	var dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
		runScripts: "outside-only",
		pretendToBeVisual: true
	});
	var win = dom.window;
	var nav = win.navigator;

	if ("ua" in opts) {
		defineValue(nav, "userAgent", opts.ua);
	}
	if ("vendor" in opts) {
		defineValue(nav, "vendor", opts.vendor);
	}
	if ("opera" in opts) {
		win.opera = opts.opera;
	}
	if ("language" in opts) {
		defineValue(nav, "language", opts.language);
	}
	if ("userLanguage" in opts) {
		defineValue(nav, "userLanguage", opts.userLanguage);
	}
	if ("plugins" in opts) {
		defineValue(nav, "plugins", opts.plugins);
	}
	if (opts.uaData) {
		opts.uaData.calls = 0;
		defineValue(nav, "userAgentData", {
			mobile: !!opts.uaData.mobile,
			platform: opts.uaData.platform,
			getHighEntropyValues: function() {
				opts.uaData.calls += 1;
				if (opts.uaData.hints === "throw") {
					throw new Error("not allowed");
				}
				return opts.uaData.hints === "reject" ?
					win.Promise.reject(new Error("blocked")) :
					win.Promise.resolve(opts.uaData.hints);
			}
		});
	}
	if ("maxTouchPoints" in opts) {
		defineValue(nav, "maxTouchPoints", opts.maxTouchPoints);
	}
	if ("javaEnabled" in opts) {
		defineValue(nav, "javaEnabled", opts.javaEnabled);
	}
	if (opts.activeX) {
		win.ActiveXObject = function(progId) {
			if (opts.activeX.indexOf(progId) === -1) {
				throw new Error("Automation server can't create object");
			}
		};
	}
	if (opts.noAddEventListener) {
		win.addEventListener = undefined;
	}
	if ("documentMode" in opts) {
		win.document.documentMode = opts.documentMode;
	}
	if ("width" in opts) {
		defineValue(win, "innerWidth", opts.width);
	}
	if ("height" in opts) {
		defineValue(win, "innerHeight", opts.height);
	}
	if ("className" in opts) {
		win.document.documentElement.className = opts.className;
	}
	if (opts.modernizr !== false) {
		win.Modernizr = createModernizr(win, opts.modernizr && opts.modernizr.mq);
	}

	if (opts.module === "cjs") {
		win.__module = { exports: {} };
		win.eval("(function(module, exports) {\n" + getCode() + "\n}).call(__module.exports, __module, __module.exports);");
	} else if (opts.module === "amd") {
		win.__amd = [];
		win.eval("(function(define) {\n" + getCode() + "\n})((function() {\n" +
			"function define(name, deps, factory) { __amd.push({ name: name, deps: deps, value: factory() }); }\n" +
			"define.amd = {};\nreturn define;\n})());");
	} else if (opts.module === "strict") {
		win.eval("(function() {\n\"use strict\";\n" + getCode() + "\n}).call(undefined);");
	} else {
		win.eval(getCode());
	}
	windows.push(win);
	return win;
}

/**
 * Loads Detectizr where there is no window or document, like require() during server
 * rendering. With noGlobalThis it runs as an old engine would, through `this`.
 * Returns the context with its module object.
 */
function loadServer(noGlobalThis) {
	var ctx = vm.createContext({});
	ctx.module = { exports: {} };
	if (noGlobalThis) {
		vm.runInContext("(function(globalThis) {\n" + getCode() + "\n}).call(this, undefined);", ctx);
	} else {
		vm.runInContext(getCode(), ctx);
	}
	ctx.close = function() {};
	windows.push(ctx);
	return ctx;
}

/**
 * Re-runs detection on an existing window for a given user agent, the same way
 * the browser test suite does.
 */
function detectUA(win, ua, settings) {
	win.Detectizr.browser = {
		userAgent: ua.toLowerCase()
	};
	win.Detectizr.detect(settings);
	return win.Detectizr;
}

function htmlClasses(win) {
	return win.document.documentElement.className.split(/\s+/).filter(Boolean);
}

function wait(win, ms) {
	return new Promise(function(resolve) {
		win.setTimeout(resolve, ms);
	});
}

function collectCoverage() {
	return windows.map(function(win) {
		var cov = win.__coverage__;
		win.close();
		return cov;
	}).filter(Boolean);
}

module.exports = {
	SRC: SRC,
	load: load,
	loadServer: loadServer,
	detectUA: detectUA,
	htmlClasses: htmlClasses,
	wait: wait,
	collectCoverage: collectCoverage
};
