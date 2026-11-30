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
