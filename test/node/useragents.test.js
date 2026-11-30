/* eslint-env node */
"use strict";

var env = require("./env");
var fixtures = require("../fixtures/useragents");

QUnit.module("user agent fixtures", function() {
	fixtures.forEach(function(f) {
		QUnit.test(f.ua, function(assert) {
			var D = env.detectUA(env.load(), f.ua);
			function eq(actual, expected, name) {
				if (expected !== undefined) {
					assert.strictEqual(actual, expected, name);
				}
			}
			eq(D.device.type, f.dt, "device type");
			eq(D.device.model, f.dm, "device model");
			eq(D.os.name, f.os, "os name");
			eq(D.os.major, f.osv, "os major");
			eq(D.browser.name, f.b, "browser name");
			eq(D.browser.major, f.bv, "browser major");
		});
	});
});
