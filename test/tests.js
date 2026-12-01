/* global userAgentsToTest */
function assertEqual(assert, val1, val2, name) {
	if (val2 !== undefined) {
		assert.equal(val1, val2, "expected " + name + " is '" + val2 + "'");
	}
}

QUnit.test("is Detectizr ready", function(assert) {
	assert.notEqual(Detectizr.device, undefined);
});

QUnit.module("real browser + Modernizr");

QUnit.test("Modernizr is loaded", function(assert) {
	assert.strictEqual(typeof window.Modernizr, "object");
	assert.strictEqual(typeof window.Modernizr.addTest, "function");
	assert.strictEqual(typeof window.Modernizr.mq, "function");
});

QUnit.test("detection results are written to <html> classes", function(assert) {
	var classes = " " + document.documentElement.className + " ";
	function hasClass(name) {
		return classes.indexOf(" " + name + " ") !== -1;
	}
	Detectizr.browser = {
		userAgent: "mozilla/5.0 (windows nt 10.0; win64; x64) applewebkit/537.36 chrome/131.0.0.0 safari/537.36"
	};
	Detectizr.detect();
	classes = " " + document.documentElement.className + " ";
	["desktop", "windows", "windows10", "chrome", "chrome131", "webkit", "64bit", "landscape"].forEach(function(name) {
		assert.ok(hasClass(name), "has class " + name);
	});
	assert.strictEqual(window.Modernizr.desktop, true, "Modernizr.desktop");
	assert.notOk(hasClass("mobile"), "no mobile class");
	assert.strictEqual(window.Modernizr.mobile, undefined, "Modernizr.mobile removed");
});

QUnit.test("a second detect() removes the classes of the first", function(assert) {
	var classes;
	function hasClass(name) {
		return (" " + document.documentElement.className + " ").indexOf(" " + name + " ") !== -1;
	}
	Detectizr.browser = {
		userAgent: "mozilla/5.0 (smart-tv; x11; linux i686) applewebkit/534.7 (khtml, like gecko) version/5.0 safari/534.7"
	};
	Detectizr.detect();
	assert.ok(hasClass("smarttv"), "first detection applied");
	Detectizr.browser = {
		userAgent: "mozilla/5.0 (windows nt 10.0; win64; x64) applewebkit/537.36 chrome/131.0.0.0 safari/537.36"
	};
	Detectizr.detect();
	classes = ["tv", "smarttv", "linux", "safari", "safari5", "safari5_0", "32bit"];
	classes.forEach(function(name) {
		assert.notOk(hasClass(name), "removed " + name);
	});
	assert.strictEqual(window.Modernizr.smarttv, undefined, "Modernizr.smarttv removed");
	assert.ok(hasClass("chrome131") && hasClass("desktop"), "second detection applied");
});

QUnit.test("switching between macOS and another system does not pile up classes", function(assert) {
	var mac = "mozilla/5.0 (macintosh; intel mac os x 10_15_7) chrome/131.0.0.0 safari/537.36",
		iphone = "mozilla/5.0 (iphone; cpu iphone os 17_1 like mac os x) version/17.1 mobile/15e148 safari/604.1",
		first, i;
	function detectAs(ua) {
		Detectizr.browser = { userAgent: ua };
		Detectizr.detect();
	}
	detectAs(mac);
	assert.ok(/(^|\s)macos(\s|$)/.test(document.documentElement.className), "macos class");
	detectAs(iphone);
	first = document.documentElement.className;
	for (i = 0; i < 5; i += 1) {
		detectAs(mac);
		detectAs(iphone);
	}
	assert.strictEqual(document.documentElement.className, first, "same classes after 5 round trips");
	assert.notOk(/(^|\s)os(\s|$)/.test(first), "no stray os class");
});

QUnit.test("User-Agent Client Hints refine the real browser", function(assert) {
	if (!navigator.userAgentData) {
		assert.expect(0);
		return;
	}
	return navigator.userAgentData.getHighEntropyValues(["bitness"]).then(function(hints) {
		// the hints asked for at page load have arrived by now
		Detectizr.init();
		assert.strictEqual(Detectizr.os.architecture, undefined, "no new fields");
		if (hints.bitness) {
			assert.strictEqual(Detectizr.os.addressRegisterSize, hints.bitness + "bit", "bitness");
			assert.ok((" " + document.documentElement.className + " ").indexOf(" " + hints.bitness + "bit ") !== -1, "bitness class");
		}
	});
});

QUnit.module("useragent");

userAgentsToTest.forEach(function(useragent2test) {
	QUnit.test(useragent2test.ua, function(assert) {
		Detectizr.browser = {
			userAgent: useragent2test.ua.toLowerCase()
		};
		Detectizr.detect();
		assertEqual(assert, Detectizr.device.type, useragent2test.dt, "device type");
		assertEqual(assert, Detectizr.device.model, useragent2test.dm, "device model");
		assertEqual(assert, Detectizr.os.name, useragent2test.os, "operating system name");
		assertEqual(assert, Detectizr.os.major, useragent2test.osv, "operating system version");
		assertEqual(assert, Detectizr.browser.name, useragent2test.b, "browser name");
		assertEqual(assert, Detectizr.browser.major, useragent2test.bv, "browser version");
	});
});
