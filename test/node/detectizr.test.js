/* eslint-env node */
"use strict";

var env = require("./env");
var load = env.load;
var detectUA = env.detectUA;
var htmlClasses = env.htmlClasses;
var wait = env.wait;

/**
 * Runs detection for a user agent in a fresh window and returns Detectizr.
 */
function run(ua, settings, opts) {
	return detectUA(load(opts), ua, settings);
}

QUnit.module("initialisation", function() {
	QUnit.test("reads navigator.userAgent and lowercases it", function(assert) {
		var w = load({
			ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1"
		});
		assert.strictEqual(w.Detectizr.browser.userAgent.indexOf("iphone") !== -1, true);
		assert.strictEqual(w.Detectizr.device.model, "iphone");
	});

	QUnit.test("falls back to navigator.vendor, then window.opera, then empty string", function(assert) {
		assert.strictEqual(load({ ua: "", vendor: "Apple Computer, Inc." }).Detectizr.browser.userAgent, "apple computer, inc.");
		assert.strictEqual(load({ ua: "", vendor: "", opera: "Opera-Fallback" }).Detectizr.browser.userAgent, "opera-fallback");
		assert.strictEqual(load({ ua: "", vendor: "" }).Detectizr.browser.userAgent, "");
	});

	QUnit.test("exposes detect() and init() and returns the global", function(assert) {
		var w = load();
		assert.strictEqual(typeof w.Detectizr.detect, "function");
		assert.strictEqual(typeof w.Detectizr.init, "function");
		w.Detectizr.init();
		assert.ok(w.Detectizr.device, "init re-runs detection");
	});

	QUnit.test("exposes its version", function(assert) {
		var version = load().Detectizr.version;
		assert.strictEqual(typeof version, "string");
		assert.ok(/^(@VERSION|\d+\.\d+\.\d+)/.test(version), "version placeholder in src, release version in dist: " + version);
	});

	QUnit.test("ignores inherited properties in settings", function(assert) {
		var w = load();
		var settings = Object.create({ detectOS: false });
		settings.detectPlugins = true;
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36", settings);
		assert.strictEqual(w.Detectizr.os.name, "windows", "inherited detectOS:false was not applied");
	});
});

QUnit.module("device type", function() {
	var cases = [
		["smart tv", "Mozilla/5.0 (SMART-TV; X11; Linux i686) AppleWebKit/534.7 Safari/534.7", "tv", "smartTv"],
		["game console", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) Edge/44.18363.8131", "tv", "gameConsole"],
		["ipad", "Mozilla/5.0 (iPad; CPU OS 9_3 like Mac OS X) AppleWebKit/601.1 Mobile/13E234 Safari/601.1", "tablet", "ipad"],
		["generic tablet", "Mozilla/5.0 (Tablet; rv:26.0) Gecko/26.0 Firefox/26.0", "tablet", ""],
		["blackberry playbook", "Mozilla/5.0 (PlayBook; U; RIM Tablet OS 2.1.0; en-US) AppleWebKit/536.2 Version/7.2.1.0 Safari/536.2", "tablet", "playbook"],
		["tablet + rx-34 is not a tablet", "Mozilla/5.0 (tablet rx-34) Something", "mobile", ""],
		["folio", "Mozilla/5.0 (Linux; U; Android 2.2; Toshiba Folio 100) AppleWebKit/533.1", "tablet", ""],
		["android tablet", "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "tablet", "android"],
		["kindle", "Mozilla/5.0 (Linux; U; en-US) AppleWebKit/528.5+ (KHTML, like Gecko) Version/4.0 Kindle/3.0", "tablet", "kindle"],
		["kindle fire silk", "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_3; en-us; Silk/1.0) AppleWebKit/533.16 Safari/533.16", "tablet", "kindle"],
		["pre android 3 tablet", "Mozilla/5.0 (Linux; U; Android 2.2; GT-P1000 Build/FROYO) AppleWebKit/533.1 Mobile Safari/533.1", "tablet", "android"],
		["mb511 rutem", "Mozilla/5.0 (Linux; U; Android 2.1; MB511 RUTEM) AppleWebKit/530.17 Mobile Safari", "tablet", "android"],
		["bb10", "Mozilla/5.0 (BB10; Touch) AppleWebKit/537.10+ (KHTML, like Gecko) Version/10.0.9.2372 Mobile Safari/537.10+", "mobile", "blackberry"],
		["iphone", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1", "mobile", "iphone"],
		["unique mobile ua", "Mozilla/5.0 (Series40; Nokia) Profile/MIDP-2.1 Gecko/20100401 S40OviBrowser/2.0 Mobi", "mobile", ""],
		["odd opera ua", "Opera/9.5 (Windows NT 5.1; U; HTC Touch)", "mobile", ""],
		["windows desktop", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36", "desktop", ""],
		["windows 9x", "Mozilla/4.0 (compatible; MSIE 5.0; Win98)", "desktop", ""],
		["chrome '(windows 8)'", "Mozilla/5.0 (Windows 8) AppleWebKit/537.36 Chrome/30.0", "desktop", ""],
		["windows phone keyword is not desktop", "Mozilla/5.0 (compatible; Windows NT 6.2; Phone)", "mobile", ""],
		["mac desktop", "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1) AppleWebKit/605.1.15 Version/17.1 Safari/605.1.15", "desktop", "mac"],
		["powerpc desktop", "Mozilla/5.0 (PowerPC) AppleWebKit/125.2", "desktop", "mac"],
		["linux desktop", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "desktop", ""],
		["solaris desktop", "Mozilla/5.0 (X11; SunOS i86pc; rv:45.0) Gecko/20100101", "desktop", ""],
		["chromebook", "Mozilla/5.0 (CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/120.0 Safari/537.36", "desktop", ""],
		["crawler", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "desktop", "crawler"],
		["mobile crawler is not desktop", "Googlebot Mobile", "mobile", ""],
		["unknown falls back to mobile", "SomethingCompletelyUnknown/1.0", "mobile", ""]
	];
	cases.forEach(function(c) {
		QUnit.test(c[0], function(assert) {
			var D = run(c[1]);
			assert.strictEqual(D.device.type, c[2], "type");
			assert.strictEqual(D.device.model, c[3], "model");
		});
	});

	QUnit.test("iPadOS 13+ with a Mac user agent is an iPad (#24)", function(assert) {
		var UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15";
		var w = load({ maxTouchPoints: 5 });
		var D = detectUA(w, UA);
		assert.strictEqual(D.device.type, "tablet");
		assert.strictEqual(D.device.model, "ipad");
		assert.strictEqual(D.os.name, "ios");
		assert.strictEqual(D.os.version, "17.1", "iPadOS version from Safari's version");
		assert.strictEqual(D.browser.name, "safari");
		["tablet", "ipad", "ios", "ios17", "ios17_1"].forEach(function(cls) {
			assert.ok(htmlClasses(w).indexOf(cls) !== -1, cls);
		});

		D = run("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Safari/605.1.15", null, { maxTouchPoints: 5 });
		assert.strictEqual(D.os.version, "", "no Version/ token");

		D = run(UA, null, { maxTouchPoints: 0 });
		assert.strictEqual(D.device.type, "desktop", "a Mac has no touch points");
		assert.strictEqual(D.device.model, "mac");
	});

	QUnit.test("iPad with Chrome on iOS 7.1, as reported in #24", function(assert) {
		var D = run("Mozilla/5.0 (iPad; CPU OS 7_1 like Mac OS X) AppleWebKit/537.51.1 (KHTML, like Gecko) CriOS/33.0.1750.21 Mobile/11D167 Safari/9537.53 (B04270E9-B13E-4776-8A73-7209A1256F2F)");
		assert.strictEqual(D.device.type, "tablet");
		assert.strictEqual(D.os.version, "7.1");
		assert.strictEqual(D.browser.name, "chrome");
		assert.strictEqual(D.browser.major, "33");
	});

	QUnit.test("Chromebooks are desktops, also on ARM and with Android apps (#44)", function(assert) {
		[
			"Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
			"Mozilla/5.0 (X11; CrOS armv7l 13597.84.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/88.0.4324.186 Safari/537.36",
			"Mozilla/5.0 (X11; CrOS aarch64 15359.58.0; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36"
		].forEach(function(ua) {
			var w = load();
			var D = detectUA(w, ua);
			assert.strictEqual(D.device.type, "desktop", ua);
			assert.strictEqual(D.os.name, "chromeos", ua);
			assert.ok(htmlClasses(w).indexOf("mobile") === -1, "no mobile class");
		});
	});

	QUnit.test("\"Microsoft\" in a user agent is not ChromeOS", function(assert) {
		var D = run("Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1; Microsoft; Lumia 950) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/52.0.2743.116 Mobile Safari/537.36 Edge/15.14977");
		assert.strictEqual(D.device.type, "mobile");
		assert.notStrictEqual(D.os.name, "chromeos");
	});

	QUnit.test("Fire tablets are Kindle tablets running Android (#23)", function(assert) {
		[
			// Silk, from Amazon's developer guide
			["Mozilla/5.0 (Linux; Android 4.4.3; KFTHWI Build/KTU84M) AppleWebKit/537.36 (KHTML, like Gecko) Silk/44.1.54 like Chrome/44.0.2403.63 Safari/537.36", "4.4.3", "silk"],
			["Mozilla/5.0 (Linux; Android 9; KFTRWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/131.3.1 like Chrome/131.0.6778.260 Safari/537.36", "9", "silk"],
			// an app's WebView on a Fire tablet: no Silk, only the KF model code
			["Mozilla/5.0 (Linux; Android 9; KFMAWI Build/PS7326; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Safari/537.36", "9", "chrome"]
		].forEach(function(c) {
			var D = run(c[0]);
			assert.strictEqual(D.device.type, "tablet", c[0]);
			assert.strictEqual(D.device.model, "kindle");
			assert.strictEqual(D.os.name, "android");
			assert.strictEqual(D.os.version, c[1]);
			assert.strictEqual(D.browser.name, c[2]);
		});
		var Kindle = run("Mozilla/5.0 (Linux; U; en-US) AppleWebKit/528.5+ (KHTML, like Gecko) Version/4.0 Kindle/3.0 (screen 600x800; rotate)");
		assert.strictEqual(Kindle.device.model, "kindle", "e-ink Kindle");
		assert.strictEqual(Kindle.os.name, "linux", "e-ink Kindles are not Android");
	});

	QUnit.test("current game consoles are TVs, handhelds are not", function(assert) {
		[
			"Mozilla/5.0 (PlayStation; PlayStation 5/11.00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
			"Mozilla/5.0 (PlayStation; PlayStation 4/12.50) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
			"Mozilla/5.0 (PlayStation 4 2.57) AppleWebKit/537.73 (KHTML, like Gecko)",
			"Mozilla/5.0 (Nintendo Switch; ) AppleWebKit/601.6 (KHTML, like Gecko) NF/4.0.0.5.10 NintendoBrowser/5.1.0.13343",
			"Mozilla/5.0 (Nintendo WiiU) AppleWebKit/536.30 (KHTML, like Gecko) NX/3.0.4.2.12 NintendoBrowser/4.3.1.11264.US"
		].forEach(function(ua) {
			var D = run(ua);
			assert.strictEqual(D.device.type, "tv", ua);
			assert.strictEqual(D.device.model, "gameConsole", ua);
		});
		var vita = run("Mozilla/5.0 (PlayStation Vita 3.61) AppleWebKit/537.73 (KHTML, like Gecko) Silk/3.2");
		assert.strictEqual(vita.device.type, "mobile", "PlayStation Vita is a handheld, not a Kindle");
		assert.strictEqual(vita.device.model, "");
	});

	QUnit.test("adds the device type and model as classes and removes the others", function(assert) {
		var w = load({ className: "no-js tv tablet" });
		detectUA(w, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Mobile Safari");
		var classes = htmlClasses(w);
		assert.ok(classes.indexOf("mobile") !== -1, "mobile");
		assert.ok(classes.indexOf("iphone") !== -1, "iphone");
		assert.ok(classes.indexOf("tv") === -1, "stale tv class removed");
		assert.ok(classes.indexOf("tablet") === -1, "stale tablet class removed");
		assert.ok(classes.indexOf("no-js") !== -1, "unrelated classes kept");
		assert.strictEqual(w.Modernizr.tablet, undefined, "false tests are deleted from Modernizr");
	});

	QUnit.test("detectDevice:false does not crash", function(assert) {
		var w = load();
		var error = null;
		try {
			detectUA(w, "Mozilla/5.0 (Windows NT 10.0)", { detectDevice: false });
		} catch (e) {
			error = e;
		}
		assert.strictEqual(error, null);
		assert.strictEqual(w.Detectizr.os.name, "windows", "the os is still detected");
		assert.strictEqual(w.Detectizr.browser.userAgent, "mozilla/5.0 (windows nt 10.0)");
	});

	QUnit.test("a second detect() removes the classes of the first", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Version/17.1 Mobile/15E148 Safari/604.1");
		assert.ok(htmlClasses(w).indexOf("ios17_1") !== -1, "first detection applied");
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36");
		var classes = htmlClasses(w);
		["mobile", "iphone", "ios", "ios17", "ios17_1", "32bit", "safari", "safari17", "safari17_1", "portrait"].forEach(function(cls) {
			assert.ok(classes.indexOf(cls) === -1, "removed " + cls);
		});
		["desktop", "windows", "windows10", "64bit", "chrome", "chrome131", "webkit", "landscape"].forEach(function(cls) {
			assert.ok(classes.indexOf(cls) !== -1, "has " + cls);
		});
		assert.strictEqual(w.Modernizr.iphone, undefined, "Modernizr.iphone removed");
		assert.strictEqual(w.Modernizr.webkit, true, "unchanged features stay");
	});

	QUnit.test("stale classes are removed in addAllFeaturesAsClass mode too", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/17.1 Safari/605.1.15", { addAllFeaturesAsClass: true });
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36", { addAllFeaturesAsClass: true });
		var classes = htmlClasses(w);
		["mac", "safari17"].forEach(function(cls) {
			assert.ok(classes.indexOf(cls) === -1, "removed " + cls);
		});
		assert.ok(classes.indexOf("chrome131") !== -1);
	});

	QUnit.test("an operating system name with a space becomes one class", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/17.1 Safari/605.1.15");
		var classes = htmlClasses(w);
		assert.strictEqual(w.Detectizr.os.name, "mac os", "the object keeps the name");
		assert.ok(classes.indexOf("macOs") !== -1, "macOs class, like macOs10");
		assert.ok(classes.indexOf("macOs10_15") !== -1, "version class unchanged");
		assert.ok(classes.indexOf("os") === -1, "no stray os class");
		assert.ok(classes.indexOf("mac os") === -1, "no name with a space");
	});

	QUnit.test("features are removed whatever case Modernizr stored them in", function(assert) {
		var w = load();
		w.Modernizr.addTest = function(feature, test) {
			// like Modernizr 3: lowercase names
			var name = feature.toLowerCase();
			w.Modernizr[name] = !!test;
			w.document.documentElement.className += " " + name;
		};
		w.Detectizr.browser = { userAgent: "mozilla/5.0 (smart-tv; x11; linux i686) applewebkit/534.7 version/5.0 safari/534.7" };
		w.Detectizr.detect();
		assert.strictEqual(w.Modernizr.smarttv, true, "stored lowercase");
		w.Detectizr.browser = { userAgent: "mozilla/5.0 (windows nt 10.0) chrome/131.0 safari/537.36" };
		w.Detectizr.detect();
		assert.strictEqual(w.Modernizr.smarttv, undefined, "smartTv removed");
		assert.ok(htmlClasses(w).indexOf("smarttv") === -1, "smarttv class removed");
	});

	QUnit.test("detectDeviceModel:false skips the model class", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Mobile Safari", { detectDeviceModel: false });
		assert.ok(htmlClasses(w).indexOf("iphone") === -1);
		assert.strictEqual(w.Detectizr.device.model, "iphone", "model is still detected");
	});

	QUnit.test("addAllFeaturesAsClass:true hands every test to Modernizr", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36", { addAllFeaturesAsClass: true });
		assert.strictEqual(w.Modernizr.tv, false);
		assert.strictEqual(w.Modernizr.desktop, true);
		assert.ok(htmlClasses(w).indexOf("no-mobile") !== -1);
	});

	QUnit.test("works without Modernizr", function(assert) {
		var w = load({ modernizr: false });
		var D = detectUA(w, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36");
		assert.strictEqual(D.device.type, "desktop");
		assert.strictEqual(htmlClasses(w).length, 0);
	});

	QUnit.test("works when <html> has no class attribute", function(assert) {
		var w = load();
		w.document.documentElement.removeAttribute("class");
		w.Modernizr.addTest = function() {};
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36");
		assert.strictEqual(w.document.documentElement.className, "");
	});
});

QUnit.module("screen", function() {
	var MOBILE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Mobile Safari";
	var DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36";

	[
		["240px", "veryVerySmall"],
		["320px", "verySmall"],
		["480px", "small"]
	].forEach(function(c) {
		QUnit.test("max-width " + c[0] + " is " + c[1], function(assert) {
			var w = load({ modernizr: { mq: ["max-width: " + c[0]] } });
			detectUA(w, DESKTOP);
			assert.strictEqual(w.Detectizr.device.screen.size, c[1]);
			assert.ok(htmlClasses(w).indexOf(c[1] + "Screen") !== -1);
		});
	});

	QUnit.test("large screen has no size", function(assert) {
		var w = load({ modernizr: { mq: [] } });
		detectUA(w, DESKTOP);
		assert.strictEqual(w.Detectizr.device.screen.size, undefined);
	});

	QUnit.test("high resolution on mobile/tablet only", function(assert) {
		var w = load({ modernizr: { mq: ["min-resolution: 1.3dppx"] } });
		detectUA(w, MOBILE);
		assert.strictEqual(w.Detectizr.device.screen.resolution, "high");
		assert.ok(htmlClasses(w).indexOf("highresolution") !== -1);

		w = load({ modernizr: { mq: ["min-resolution: 1.3dppx"] } });
		detectUA(w, "Mozilla/5.0 (iPad; CPU OS 9_3 like Mac OS X) Mobile");
		assert.strictEqual(w.Detectizr.device.screen.resolution, "high", "tablet");

		w = load({ modernizr: { mq: ["min-resolution: 1.3dppx"] } });
		detectUA(w, DESKTOP);
		assert.strictEqual(w.Detectizr.device.screen.resolution, undefined, "desktop is never flagged");
	});

	QUnit.test("normal resolution mobile", function(assert) {
		var w = load({ modernizr: { mq: [] } });
		detectUA(w, MOBILE);
		assert.strictEqual(w.Detectizr.device.screen.resolution, undefined);
	});

	QUnit.test("skips media queries without Modernizr.mq or Modernizr", function(assert) {
		assert.deepEqual(Object.keys(run(DESKTOP).device.screen), [], "Modernizr without mq");
		assert.deepEqual(Object.keys(run(DESKTOP, null, { modernizr: false }).device.screen), [], "no Modernizr");
	});

	QUnit.test("desktop is always landscape", function(assert) {
		var w = load({ width: 500, height: 1000 });
		detectUA(w, DESKTOP);
		assert.strictEqual(w.Detectizr.device.orientation, "landscape");
		assert.ok(htmlClasses(w).indexOf("landscape") !== -1);
	});

	QUnit.test("mobile orientation follows the viewport and updates on resize", async function(assert) {
		var w = load({ width: 400, height: 800 });
		detectUA(w, MOBILE);
		await env.wait(w, 30);
		assert.strictEqual(w.Detectizr.device.orientation, "portrait");
		assert.ok(htmlClasses(w).indexOf("portrait") !== -1);

		Object.defineProperty(w, "innerWidth", { value: 800, configurable: true });
		Object.defineProperty(w, "innerHeight", { value: 400, configurable: true });
		w.dispatchEvent(new w.Event("resize"));
		await env.wait(w, 30);
		assert.strictEqual(w.Detectizr.device.orientation, "landscape");
		assert.ok(htmlClasses(w).indexOf("landscape") !== -1, "new class added");
		assert.ok(htmlClasses(w).indexOf("portrait") === -1, "old class removed");

		w.dispatchEvent(new w.Event("resize"));
		await env.wait(w, 30);
		assert.strictEqual(w.Detectizr.device.orientation, "landscape", "unchanged orientation");
	});

	QUnit.test("listens to resize once, however often detect() runs", function(assert) {
		var w = load({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Mobile" });
		var calls = 0;
		var original = w.addEventListener;
		w.addEventListener = function(type) {
			if (type === "resize") {
				calls++;
			}
			return original.apply(this, arguments);
		};
		detectUA(w, MOBILE);
		detectUA(w, MOBILE);
		assert.strictEqual(calls, 0, "already listening since the page loaded");
	});

	QUnit.test("falls back to attachEvent, and copes without either", function(assert) {
		var w = load({ noAddEventListener: true, ua: DESKTOP });
		var attached = [];
		w.attachEvent = function(type, fn) {
			attached.push([type, typeof fn]);
		};
		detectUA(w, MOBILE);
		assert.deepEqual(attached, [["onresize", "function"]]);

		w = load({ noAddEventListener: true, ua: DESKTOP });
		detectUA(w, MOBILE);
		assert.strictEqual(w.Detectizr.device.type, "mobile", "no error without any event API");
	});

	QUnit.test("mobile/tablet resize does not overwrite an existing window.onresize", function(assert) {
		var w = load();
		var mine = function() {};
		w.onresize = mine;
		detectUA(w, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Mobile");
		assert.ok(w.onresize === mine);
	});

	QUnit.test("detectScreen:false skips screen and orientation", function(assert) {
		var D = run(DESKTOP, { detectScreen: false });
		assert.strictEqual(D.device.screen, undefined);
		assert.strictEqual(D.device.orientation, "");
	});
});

QUnit.module("operating system", function() {
	var cases = [
		["ios with version", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1_2 like Mac OS X) Mobile", "ios", "17.1.2", "17", "1", "2"],
		["ipod", "Mozilla/5.0 (iPod touch; CPU iPhone OS 12_5 like Mac OS X) Mobile", "ios", "12.5", "12", "5", "0"],
		["ipad without version", "Mozilla/5.0 (iPad) Mobile", "ios", "", "", "0"],
		["android with version", "Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari", "android", "14", "14", "0"],
		["android without version", "Mozilla/5.0 (Linux; Android) Mobile Safari", "android", "", "", "0"],
		["blackberry with version", "BlackBerry9700/5.0.0.351 Profile/MIDP-2.1 Version/5.0.0.351", "blackberry", "5.0.0.351", "5", "0", "0.351"],
		["blackberry without version", "BlackBerry8520/4.6.1.314", "blackberry", "", "", "0"],
		["playbook with version", "Mozilla/5.0 (PlayBook; U; RIM Tablet OS 2.1.0; en-US) Version/7.2.1.0 Safari", "blackberry", "2.1.0", "2", "1", "0"],
		["playbook without version", "Mozilla/5.0 (PlayBook; U; RIM Tablet OS) Safari", "blackberry", "", "", "0"],
		["windows 10", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "windows", "10", "10", "0"],
		["windows 8.1", "Mozilla/5.0 (Windows NT 6.3; WOW64)", "windows", "8.1", "8", "1", "0"],
		["windows 8", "Mozilla/5.0 (Windows NT 6.2)", "windows", "8", "8", "0"],
		["windows 8 (chrome)", "Mozilla/5.0 (Windows 8) Chrome/30.0", "windows", "8", "8", "0"],
		["windows 7", "Mozilla/5.0 (Windows NT 6.1)", "windows", "7", "7", "0"],
		["windows vista", "Mozilla/5.0 (Windows NT 6.0)", "windows", "vista", "vista", "0"],
		["windows xp (nt 5.1)", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1)", "windows", "xp", "xp", "0"],
		["windows xp (nt 5.2)", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.2)", "windows", "xp", "xp", "0"],
		["windows xp (literal)", "Mozilla/4.0 (compatible; Windows XP)", "windows", "xp", "xp", "0"],
		["windows 2000 (nt 5.0)", "Mozilla/4.0 (compatible; MSIE 5.0; Windows NT 5.0)", "windows", "2k", "2k", "0"],
		["windows 2000 (literal)", "Mozilla/4.0 (compatible; Windows 2000)", "windows", "2k", "2k", "0"],
		["windows nt (winnt)", "Mozilla/4.0 (compatible; MSIE 4.0; WinNT)", "windows", "nt", "nt", "0"],
		["windows nt (literal)", "Mozilla/4.0 (compatible; Windows NT)", "windows", "nt", "nt", "0"],
		["windows 98 (win98)", "Mozilla/4.0 (compatible; MSIE 5.0; Win98)", "windows", "98", "98", "0"],
		["windows 98 (literal)", "Mozilla/4.0 (compatible; Windows 98)", "windows", "98", "98", "0"],
		["windows 95 (win95)", "Mozilla/4.0 (compatible; MSIE 4.0; Win95)", "windows", "95", "95", "0"],
		["windows 95 (literal)", "Mozilla/4.0 (compatible; Windows 95)", "windows", "95", "95", "0"],
		["windows unknown version", "Mozilla/4.0 (compatible; Windows CE)", "windows", undefined],
		["windows 16bit", "Mozilla/2.0 (compatible; 16bit)", "windows", undefined],
		["mac 68k", "Mozilla/3.0 (Macintosh; 68K)", "mac os", "68k", "68k", "0"],
		["mac 68000", "Mozilla/3.0 (Mac; 68000)", "mac os", "68k", "68k", "0"],
		["mac ppc", "Mozilla/5.0 (Macintosh; U; PPC Mac OS X)", "mac os", "ppc", "ppc", "0"],
		["mac powerpc", "Mozilla/4.0 (Macintosh; PowerPC)", "mac os", "ppc", "ppc", "0"],
		["mac os x with version", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "mac os", "10.15.7", "10", "15", "7"],
		["mac os x without version", "Mozilla/5.0 (Macintosh; Intel Mac OS X)", "mac os", "os x", "os x", "0"],
		["mac without version info", "Mozilla/5.0 (Macintosh)", "mac os", undefined],
		["webtv", "Mozilla/4.0 WebTV/2.6 (compatible; MSIE 4.0)", "webtv", undefined],
		["chromeos", "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", "chromeos", undefined],
		["linux (x11)", "Mozilla/5.0 (X11; U; Linux i686)", "linux", undefined],
		["linux (inux)", "Mozilla/5.0 (Linux) Mobile", "linux", undefined],
		["sunos", "Mozilla/5.0 (SunOS 5.8 sun4u)", "sun", undefined],
		["irix", "Mozilla/4.7 (IRIX 6.5 IP32)", "irix", undefined],
		["freebsd", "Mozilla/5.0 (FreeBSD amd64)", "freebsd", undefined],
		["other bsd", "Mozilla/5.0 (OpenBSD amd64)", "bsd", undefined],
		["unknown", "SomethingCompletelyUnknown/1.0", undefined, undefined]
	];
	cases.forEach(function(c) {
		QUnit.test(c[0], function(assert) {
			var w = load();
			var D = detectUA(w, c[1]);
			assert.strictEqual(D.os.name, c[2], "name");
			assert.strictEqual(D.os.version, c[3], "version");
			if (c.length > 4) {
				assert.strictEqual(D.os.major, c[4], "major");
				assert.strictEqual(D.os.minor, c[5], "minor");
				assert.strictEqual(D.os.patch, c[6], "patch");
			}
		});
	});

	QUnit.test("darwin is mac os, not windows", function(assert) {
		assert.strictEqual(run("CFNetwork/1410 Darwin/22.6.0").os.name, "mac os");
	});

	QUnit.test("adds os name and version classes", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Windows NT 6.3; WOW64)");
		var classes = htmlClasses(w);
		["windows", "windows8", "windows8_1"].forEach(function(cls) {
			assert.ok(classes.indexOf(cls) !== -1, cls);
		});
	});

	QUnit.test("trailing dot: empty minor adds no minor class", function(assert) {
		var w = load();
		var D = detectUA(w, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_)");
		assert.strictEqual(D.os.major, "10");
		assert.strictEqual(D.os.minor, "");
		var classes = htmlClasses(w);
		assert.ok(classes.indexOf("macOs10") !== -1, "major class");
		assert.strictEqual(classes.filter(function(c) {
			return c.indexOf("macOs10_") === 0;
		}).length, 0, "no minor class");
	});

	QUnit.test("a non-mobile device model does not decide the os", function(assert) {
		var D = run("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)");
		assert.strictEqual(D.device.model, "mac");
		assert.strictEqual(D.os.name, "mac os");
	});

	QUnit.test("address register size", function(assert) {
		["Win64; x64", "WOW64", "Linux x86_64", "Linux amd64", "x86 build"].forEach(function(token) {
			assert.strictEqual(run("Mozilla/5.0 (Windows NT 10.0; " + token + ")").os.addressRegisterSize, "64bit", token);
		});
		var w = load();
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0)");
		assert.strictEqual(w.Detectizr.os.addressRegisterSize, "32bit");
		assert.ok(htmlClasses(w).indexOf("32bit") !== -1);
	});

	QUnit.test("macOS is 64 bit, PowerPC Macs are not", function(assert) {
		assert.strictEqual(run("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15").os.addressRegisterSize, "64bit", "Safari");
		assert.strictEqual(run("Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0").os.addressRegisterSize, "64bit", "Firefox");
		assert.strictEqual(run("Mozilla/5.0 (Macintosh; U; PPC Mac OS X 10_5_8; en-us) AppleWebKit/531.22.7 (KHTML, like Gecko) Version/4.0.5 Safari/531.22.7").os.addressRegisterSize, "32bit", "PowerPC");
	});

	QUnit.test("settings do not leak into the next detect() call", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0)", { detectOS: false });
		var D = detectUA(w, "Mozilla/5.0 (Windows NT 10.0)");
		assert.ok(D.os && D.os.name === "windows");
	});

	QUnit.test("detectOS:false", function(assert) {
		var w = load();
		var before = w.Detectizr.os;
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0)", { detectOS: false });
		assert.strictEqual(w.Detectizr.os, before, "os is not recomputed");
	});
});

QUnit.module("browser", function() {
	var cases = [
		["ie 11", "Mozilla/5.0 (Windows NT 6.3; Trident/7.0; rv:11.0) like Gecko", "ie", "trident", "11"],
		["ie 10", "Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.2; Trident/6.0)", "ie", "trident", "10"],
		["ie 8", "Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 6.1; Trident/4.0)", "ie", "trident", "8"],
		["ie 6", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1)", "ie", "trident", "6"],
		["opera masquerading as ie", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1) Opera 7.54", "opera", "presto", "7"],
		["firefox", "Mozilla/5.0 (Windows NT 10.0; rv:132.0) Gecko/20100101 Firefox/132.0", "firefox", "gecko", "132"],
		["firefox without version", "Mozilla/5.0 Firefox", "firefox", "gecko", ""],
		["other gecko", "Mozilla/5.0 (X11; Linux) Gecko/20100101 SeaMonkey", undefined, "gecko", undefined],
		["opera with version/", "Opera/9.80 (Windows NT 6.1) Presto/2.12.388 Version/12.16", "opera", "presto", "12"],
		["opera with opera/", "Opera/9.64 (Windows NT 6.1; U)", "opera", "presto", "9"],
		["opera without version", "Opera", "opera", "presto", ""],
		["konqueror", "Mozilla/5.0 (compatible; Konqueror/4.5; Linux) KHTML/4.5.4", "konqueror", undefined, undefined],
		["edge (legacy)", "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/42.0 Safari/537.36 Edge/12.10240", "edge", "webkit", "12"],
		["edge without version", "Mozilla/5.0 Edge", "edge", "webkit", ""],
		["edge (chromium)", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.70", "edge", "webkit", "131"],
		["edge android", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 EdgA/120.0.0.0", "edge", "webkit", "120"],
		["edge ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 10_3_2 like Mac OS X) AppleWebKit/603.2.4 (KHTML, like Gecko) Mobile/14F89 Safari/603.2.4 EdgiOS/41.1.35.1", "edge", "webkit", "41"],
		["opera (chromium)", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0", "opera", "webkit", "116"],
		["opera android", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 OPR/92.0.0.0", "opera", "webkit", "92"],
		["opera ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1 OPT/4.5.0", "opera", "webkit", "4"],
		["samsung internet", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36", "samsung", "webkit", "24"],
		["samsung internet (dex)", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Safari/537.36", "samsung", "webkit", "24"],
		["chrome", "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36", "chrome", "webkit", "131"],
		["chrome without version", "Mozilla/5.0 Chrome", "chrome", "webkit", ""],
		["iron", "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Iron Safari/537.36", "iron", "webkit", undefined],
		["chrome ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1", "chrome", "webkit", "120"],
		["chrome ios without version", "Mozilla/5.0 (iPhone) CriOS", "chrome", "webkit", ""],
		["firefox ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 FxiOS/120.0 Mobile/15E148 Safari/605.1.15", "firefox", "webkit", "120"],
		["firefox ios without version", "Mozilla/5.0 (iPhone) FxiOS", "firefox", "webkit", ""],
		["safari", "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1) AppleWebKit/605.1.15 Version/17.1 Safari/605.1.15", "safari", "webkit", "17"],
		["webkit without version", "Mozilla/5.0 (X11) AppleWebKit/537.36", "safari", "webkit", ""],
		["plain mozilla", "Mozilla/5.0 (compatible; Googlebot/2.1)", undefined, "gecko", undefined],
		["unknown", "SomethingCompletelyUnknown/1.0", undefined, undefined, undefined]
	];
	cases.forEach(function(c) {
		QUnit.test(c[0], function(assert) {
			var D = run(c[1]);
			assert.strictEqual(D.browser.name, c[2], "name");
			assert.strictEqual(D.browser.engine, c[3], "engine");
			assert.strictEqual(D.browser.major, c[4], "major");
		});
	});

	QUnit.test("ie 8 in compatibility view", function(assert) {
		var D = run("Mozilla/4.0 (compatible; MSIE 7.0; Windows NT 6.1; Trident/4.0)", null, {
			noAddEventListener: true,
			documentMode: 7
		});
		assert.strictEqual(D.browser.version, "8.compat");
	});

	QUnit.test("documentMode other than 7 is not compat view", function(assert) {
		var D = run("Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 6.1; Trident/4.0)", null, {
			noAddEventListener: true,
			documentMode: 8
		});
		assert.strictEqual(D.browser.version, "8");
		D = run("Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 6.1; Trident/4.0)", null, {
			noAddEventListener: true
		});
		assert.strictEqual(D.browser.version, "8", "no documentMode");
	});

	QUnit.test("adds browser, version and engine classes", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.2.0.0 Safari/537.36");
		var classes = htmlClasses(w);
		["chrome", "chrome131", "chrome131_2", "webkit"].forEach(function(cls) {
			assert.ok(classes.indexOf(cls) !== -1, cls);
		});
	});

	QUnit.test("trailing dot: empty minor adds no minor class", function(assert) {
		var w = load();
		var D = detectUA(w, "Mozilla/5.0 (Windows NT 10.0) Chrome/131.");
		assert.strictEqual(D.browser.major, "131");
		assert.strictEqual(D.browser.minor, "");
		assert.ok(htmlClasses(w).indexOf("chrome131") !== -1);
		assert.strictEqual(htmlClasses(w).filter(function(c) {
			return c.indexOf("chrome131_") === 0;
		}).length, 0);
	});

	QUnit.test("browser values of an earlier detect() do not remain", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 Chrome/131.2.3");
		w.Detectizr.browser.userAgent = "mozilla/5.0 firefox/132";
		w.Detectizr.detect();
		assert.strictEqual(w.Detectizr.browser.name, "firefox");
		assert.strictEqual(w.Detectizr.browser.minor, "0");
		assert.strictEqual(w.Detectizr.browser.patch, undefined, "no patch left from chrome 131.2.3");

		w.Detectizr.browser.userAgent = "somethingcompletelyunknown/1.0";
		w.Detectizr.detect();
		assert.strictEqual(w.Detectizr.browser.name, undefined, "no name left from firefox");
		assert.strictEqual(w.Detectizr.browser.userAgent, "somethingcompletelyunknown/1.0");
	});

	QUnit.test("Samsung Internet adds its classes (#57)", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Linux; Android 10; SAMSUNG SM-G988F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/13.0 Chrome/83.0.4103.106 Mobile Safari/537.36");
		["samsung", "samsung13", "samsung13_0", "mobile", "android"].forEach(function(cls) {
			assert.ok(htmlClasses(w).indexOf(cls) !== -1, cls);
		});
	});

	QUnit.test("in-app browsers of social apps (#22)", function(assert) {
		[
			["Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/451.0.0.34.108;FBBV/123;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/17.1]", "facebook", false],
			["Mozilla/5.0 (Linux; Android 14; SM-A146U Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/122.0.6261.88 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/453.0.0.40.107;]", "facebook", true],
			["Mozilla/5.0 (iPhone; CPU iPhone OS 17_5_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 332.0.0.16.110 (iPhone16,2; iOS 17_5_1; en_US; en; scale=3.00; 1179x2556; 606067347)", "instagram", false],
			["Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 TikTok/34.6.0", "tiktok", false]
		].forEach(function(c) {
			var w = load();
			var D = detectUA(w, c[0]);
			assert.strictEqual(D.browser.app, c[1], c[1]);
			assert.strictEqual(D.browser.webview, c[2], c[1] + " webview");
			assert.ok(htmlClasses(w).indexOf("inapp") !== -1, "inapp class");
			assert.ok(htmlClasses(w).indexOf(c[1] + "App") !== -1, c[1] + "App class");
		});
	});

	QUnit.test("Android WebView without a known app", function(assert) {
		var w = load();
		var D = detectUA(w, "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0.0.0 Mobile Safari/537.36");
		assert.strictEqual(D.browser.webview, true);
		assert.strictEqual(D.browser.app, undefined);
		assert.ok(htmlClasses(w).indexOf("webview") !== -1);
		assert.ok(htmlClasses(w).indexOf("inapp") === -1);
	});

	QUnit.test("a regular browser is neither in-app nor a WebView", function(assert) {
		var w = load();
		detectUA(w, "Mozilla/5.0 (Linux; Android 14; FBX Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36");
		assert.strictEqual(w.Detectizr.browser.webview, false);
		assert.strictEqual(w.Detectizr.browser.app, undefined);
		detectUA(w, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/451.0]");
		detectUA(w, "Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36");
		["inapp", "facebookApp", "webview"].forEach(function(cls) {
			assert.ok(htmlClasses(w).indexOf(cls) === -1, "no " + cls + " after detecting again");
		});
	});

	QUnit.test("language prefers navigator.userLanguage", function(assert) {
		assert.strictEqual(run("Mozilla/5.0", null, { userLanguage: "tr-TR", language: "en-US" }).browser.language, "tr-TR");
		assert.strictEqual(run("Mozilla/5.0", null, { language: "nl-NL" }).browser.language, "nl-NL");
	});
});

QUnit.module("plugins", function() {
	var UA = "Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36";

	QUnit.test("detects plugins from navigator.plugins", function(assert) {
		var w = load({
			plugins: [
				{ name: "Shockwave Flash", description: "Shockwave Flash 32.0 r0" },
				{ name: "QuickTime Plug-in 7.7", description: "The QuickTime Plugin" },
				{ name: "Chrome PDF Viewer", description: "Portable Document Format" }
			]
		});
		var D = detectUA(w, UA);
		assert.deepEqual(Array.from(D.browser.plugins).slice().sort(), ["flash", "quicktime"]);
		assert.ok(htmlClasses(w).indexOf("flash") !== -1);
	});

	QUnit.test("needs every substring to match", function(assert) {
		var D = run(UA, null, {
			plugins: [{ name: "Adobe Something", description: "no reader here" }]
		});
		assert.deepEqual(Array.from(D.browser.plugins), []);
	});

	QUnit.test("no navigator.plugins and no ActiveX", function(assert) {
		assert.deepEqual(run(UA, null, { plugins: null }).browser.plugins.length, 0);
	});

	QUnit.test("ActiveX path is used when window.ActiveXObject exists", function(assert) {
		var D = run("Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 6.1)", null, {
			activeX: ["NoMatch.Control"],
			plugins: [{ name: "Shockwave Flash", description: "" }]
		});
		assert.deepEqual(Array.from(D.browser.plugins), [], "navigator.plugins is ignored on IE");
	});

	QUnit.test("a plugin whose text contains 'undefined' is still detected", function(assert) {
		var D = run("Mozilla/5.0 Chrome/131.0", null, {
			plugins: [{ name: "Shockwave Flash", description: "version undefined" }]
		});
		assert.deepEqual(Array.from(D.browser.plugins), ["flash"]);
	});

	QUnit.test("ActiveX plugins are detected on Internet Explorer (#36)", function(assert) {
		var IE = "Mozilla/4.0 (compatible; MSIE 9.0; Windows NT 6.1; Trident/5.0)";
		var D = run(IE, null, { activeX: ["ShockwaveFlash.ShockwaveFlash"] });
		assert.deepEqual(Array.from(D.browser.plugins), ["flash"], "version-independent ProgID");

		D = run(IE, null, { activeX: ["ShockwaveFlash.ShockwaveFlash.1", "AgControl.AgControl"] });
		assert.deepEqual(Array.from(D.browser.plugins).sort(), ["flash", "silverlight"], "versioned ProgID");

		var w = load({ activeX: ["AcroPDF.PDF"] });
		detectUA(w, IE);
		assert.ok(htmlClasses(w).indexOf("adobereader") !== -1, "class added");
	});

	QUnit.test("java via navigator.javaEnabled()", function(assert) {
		var w = load({ javaEnabled: function() {
			return true;
		} });
		var D = detectUA(w, UA);
		assert.deepEqual(Array.from(D.browser.plugins), ["java"]);
		assert.ok(htmlClasses(w).indexOf("java") !== -1);

		assert.deepEqual(run(UA, null, { javaEnabled: function() {
			return false;
		} }).browser.plugins.length, 0, "disabled");
		assert.deepEqual(run(UA, null, { javaEnabled: true }).browser.plugins.length, 0, "not a function");
	});

	QUnit.test("detectBrowser:false with detectPlugins does not crash", function(assert) {
		var w = load();
		var error = null;
		try {
			w.Detectizr.browser = { userAgent: "mozilla/5.0 (windows nt 10.0)" };
			w.Detectizr.detect({ detectBrowser: false });
		} catch (e) {
			error = e;
		}
		assert.strictEqual(error, null);
		assert.strictEqual(w.Detectizr.browser.plugins.length, 0, "plugins are still detected");
		assert.strictEqual(w.Detectizr.os.name, "windows");
	});

	QUnit.test("detectPlugins:false", function(assert) {
		assert.strictEqual(run(UA, { detectPlugins: false }).browser.plugins, undefined);
	});
});

QUnit.module("User-Agent Client Hints", function() {
	var WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
	var ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
	var MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

	function hinted(ua, uaData, settings) {
		var w = load({ ua: ua, uaData: uaData, modernizr: true });
		if (settings) {
			w.Detectizr.detect(settings);
		}
		return wait(w, 5).then(function() {
			return w;
		});
	}

	QUnit.test("Windows 11 from platformVersion 13+", function(assert) {
		var data = { platform: "Windows", hints: { platformVersion: "15.0.0", bitness: "64" } };
		return hinted(WIN, data).then(function(w) {
			var classes = htmlClasses(w);
			assert.strictEqual(w.Detectizr.os.version, "11");
			assert.ok(classes.indexOf("windows11") !== -1, "windows11 class");
			assert.ok(classes.indexOf("windows10") === -1, "windows10 class removed");
			assert.strictEqual(w.Detectizr.os.addressRegisterSize, "64bit");
			assert.strictEqual(data.calls, 1, "asked once");
		});
	});

	QUnit.test("Windows 10 from platformVersion 1-12, older Windows keeps the UA version", function(assert) {
		return hinted(WIN, { platform: "Windows", hints: { platformVersion: "10.0.0" } }).then(function(w) {
			assert.strictEqual(w.Detectizr.os.version, "10");
			return hinted("Mozilla/5.0 (Windows NT 6.1; WOW64) Chrome/109.0.0.0 Safari/537.36",
				{ platform: "Windows", hints: { platformVersion: "0.1.0" } });
		}).then(function(w) {
			assert.strictEqual(w.Detectizr.os.version, "7");
			return hinted("Mozilla/5.0 (Windows NT 6.3; Win64; x64) Chrome/109.0.0.0 Safari/537.36",
				{ platform: "Windows", hints: { platformVersion: "0.0.0" } });
		}).then(function(w) {
			assert.strictEqual(w.Detectizr.os.version, "8.1", "Windows 8.1 is not touched");
			return hinted(WIN, { platform: "Windows", hints: {} });
		}).then(function(w) {
			assert.strictEqual(w.Detectizr.os.version, "10", "no platformVersion");
		});
	});

	QUnit.test("Android version and 32 bit from the hints", function(assert) {
		return hinted(ANDROID, { platform: "Android", mobile: true, hints: { platformVersion: "14.0.0", bitness: "32" } }).then(function(w) {
			assert.strictEqual(w.Detectizr.os.major, "14");
			assert.ok(htmlClasses(w).indexOf("android14") !== -1, "android14 class");
			assert.ok(htmlClasses(w).indexOf("android10") === -1, "frozen android10 class removed");
			assert.strictEqual(w.Detectizr.os.addressRegisterSize, "32bit");
		});
	});

	QUnit.test("Android phone or tablet from the mobile hint", function(assert) {
		var phone = load({ ua: ANDROID, uaData: { platform: "Android", mobile: true, hints: {} } });
		var tablet = load({ ua: ANDROID + " Mobile", uaData: { platform: "Android", mobile: false, hints: {} } });
		assert.strictEqual(phone.Detectizr.device.type, "mobile", "phone without Mobile token");
		assert.strictEqual(tablet.Detectizr.device.type, "tablet", "tablet with Mobile token");
		var emulated = load({ ua: ANDROID + " Mobile", uaData: { platform: "", mobile: false, hints: {} } });
		assert.strictEqual(emulated.Detectizr.device.type, "mobile", "hints of another platform (emulation) ignored");
	});

	QUnit.test("macOS version from the hints", function(assert) {
		return hinted(MAC, { platform: "macOS", hints: { platformVersion: "14.5.0" } }).then(function(w) {
			assert.strictEqual(w.Detectizr.os.major, "14");
			assert.strictEqual(w.Detectizr.os.minor, "5");
			assert.strictEqual(w.Detectizr.os.patch, "0");
			assert.deepEqual(Object.keys(w.Detectizr.os).sort(),
				["addressRegisterSize", "major", "minor", "name", "patch", "version"], "same fields as before");
		});
	});

	QUnit.test("hints for another platform, or empty, are ignored", function(assert) {
		return hinted(MAC, { platform: "Windows", hints: { platformVersion: "15.0.0" } }).then(function(w) {
			assert.strictEqual(w.Detectizr.os.major, "10");
			return hinted(ANDROID, { platform: "Android", mobile: true, hints: { platformVersion: "" } });
		}).then(function(w) {
			assert.strictEqual(w.Detectizr.os.major, "10");
		});
	});

	QUnit.test("a refused or failing request keeps the user agent result", function(assert) {
		var rejected = { platform: "Windows", hints: "reject" };
		var thrown = { platform: "Windows", hints: "throw" };
		return hinted(WIN, rejected).then(function(w) {
			assert.strictEqual(w.Detectizr.os.version, "10");
			w.Detectizr.detect();
			assert.strictEqual(rejected.calls, 1, "not asked again");
			return hinted(WIN, thrown);
		}).then(function(w) {
			assert.strictEqual(w.Detectizr.os.version, "10");
		});
	});

	QUnit.test("not used for another user agent, or with detectClientHints:false", function(assert) {
		var w = load({ ua: WIN, uaData: { platform: "Windows", mobile: true, hints: { platformVersion: "15.0.0" } } });
		return wait(w, 5).then(function() {
			w.Detectizr.browser = { userAgent: ANDROID.toLowerCase() };
			w.Detectizr.detect();
			assert.strictEqual(w.Detectizr.os.major, "10", "android from the UA");
			assert.strictEqual(w.Detectizr.device.type, "tablet", "mobile hint not applied");
			w.Detectizr.init();
			assert.strictEqual(w.Detectizr.os.version, "11", "cached hints for the real UA");
			w.Detectizr.detect({ detectClientHints: false });
			assert.strictEqual(w.Detectizr.os.version, "10", "disabled");
		});
	});

	QUnit.test("onChange listeners run when the hints arrive, with the same settings", function(assert) {
		var w = load({ ua: WIN, uaData: { platform: "Windows", hints: { platformVersion: "15.0.0" } }, modernizr: true });
		var calls = [];
		w.Detectizr.onChange(function(d) {
			calls.push(d.os.version);
		});
		w.Detectizr.onChange("not a function");
		w.Detectizr.detect({ detectPlugins: false });
		return wait(w, 5).then(function() {
			assert.deepEqual(calls, ["11"]);
			assert.strictEqual(w.Detectizr.browser.plugins, undefined, "last settings reused");
		});
	});

	QUnit.test("without userAgentData nothing is requested", function(assert) {
		var w = load({ ua: WIN });
		assert.strictEqual(w.Detectizr.os.version, "10");
		assert.strictEqual(w.Detectizr.os.addressRegisterSize, "64bit", "from the user agent");
	});
});

QUnit.module("onChange", function() {
	QUnit.test("runs when the orientation changes, not on every resize", function(assert) {
		var w = load({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) Mobile/15E148", width: 400, height: 800 });
		var count = 0;
		w.Detectizr.onChange(function() {
			count += 1;
		});
		w.dispatchEvent(new w.Event("resize"));
		return wait(w, 30).then(function() {
			assert.strictEqual(count, 0, "same orientation");
			Object.defineProperty(w, "innerWidth", { value: 900, configurable: true });
			w.dispatchEvent(new w.Event("resize"));
			return wait(w, 30);
		}).then(function() {
			assert.strictEqual(count, 1, "landscape");
			assert.strictEqual(w.Detectizr.device.orientation, "landscape");
		});
	});
});

QUnit.module("module loading", function() {
	var MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36";

	QUnit.test("CommonJS, as in webpack, Vite or Browserify (#54)", function(assert) {
		var w = load({ ua: MAC, module: "cjs" });
		assert.strictEqual(w.__module.exports, w.Detectizr, "module.exports is Detectizr, and the global stays");
		assert.strictEqual(w.Detectizr.os.name, "mac os", "detected on load");
		assert.ok(htmlClasses(w).indexOf("macOs") !== -1, "classes written");
	});

	QUnit.test("strict mode, where this is undefined", function(assert) {
		var w = load({ ua: MAC, module: "strict" });
		assert.strictEqual(w.Detectizr.os.name, "mac os");
	});

	QUnit.test("AMD, as a named module so a plain <script> next to RequireJS still works", function(assert) {
		var w = load({ ua: MAC, module: "amd" });
		assert.strictEqual(w.__amd.length, 1);
		assert.strictEqual(w.__amd[0].name, "detectizr");
		assert.strictEqual(w.__amd[0].value, w.Detectizr);
	});

	QUnit.test("Modernizr loaded after Detectizr", function(assert) {
		var w = load({ ua: MAC, modernizr: false });
		assert.strictEqual(w.Detectizr.os.name, "mac os", "objects without Modernizr");
		assert.strictEqual(htmlClasses(w).indexOf("macos"), -1, "no classes yet");
		w.eval("window.Modernizr = { addTest: function(name) { document.documentElement.className += ' ' + name.toLowerCase(); } };");
		w.Detectizr.detect();
		assert.ok(htmlClasses(w).indexOf("macos") !== -1, "classes after detect()");
	});

	QUnit.test("server rendering: no window or document", function(assert) {
		var ctx = env.loadServer();
		var D = ctx.module.exports;
		assert.strictEqual(typeof D.detect, "function", "exported");
		assert.strictEqual(ctx.Detectizr, undefined, "no global on the server");
		assert.strictEqual(D.device, undefined, "nothing detected");
		D.detect();
		D.init();
		assert.strictEqual(D.device, undefined, "detect() and init() do nothing");
	});

	QUnit.test("an engine without globalThis falls back to this", function(assert) {
		var ctx = env.loadServer(true);
		assert.strictEqual(typeof ctx.module.exports.detect, "function");
	});
});

/*
 * Known bugs. These tests describe the CORRECT behaviour and are expected to
 * fail today; QUnit reports them as "todo". When a bug gets fixed QUnit fails
 * the run, so the test has to be promoted to a normal QUnit.test.
 */
QUnit.module("known bugs (todo)", function() {
});
