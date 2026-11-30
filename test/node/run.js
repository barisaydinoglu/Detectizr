/* eslint-env node */
"use strict";

/**
 * Node test runner: QUnit + jsdom + istanbul.
 * Runs every test/node/*.test.js file, prints TAP, writes coverage reports to
 * ./coverage and fails when tests fail or coverage drops below the thresholds.
 *
 * Usage: node test/node/run.js
 *        DETECTIZR_SRC=dist/detectizr.min.js node test/node/run.js
 */
var fs = require("fs");
var path = require("path");
var QUnit = require("qunit");
var libCoverage = require("istanbul-lib-coverage");
var libReport = require("istanbul-lib-report");
var reports = require("istanbul-reports");
var env = require("./env");

var ROOT = path.resolve(__dirname, "../..");
var THRESHOLDS = {
	statements: 100,
	branches: 100,
	functions: 100,
	lines: 100
};

global.QUnit = QUnit;
QUnit.config.autostart = false;
QUnit.reporters.tap.init(QUnit);

fs.readdirSync(__dirname).filter(function(file) {
	return /\.test\.js$/.test(file);
}).sort().forEach(function(file) {
	require(path.join(__dirname, file));
});

QUnit.on("runEnd", function(run) {
	var map = libCoverage.createCoverageMap({});
	env.collectCoverage().forEach(function(cov) {
		map.merge(cov);
	});

	var context = libReport.createContext({
		dir: path.join(ROOT, "coverage"),
		coverageMap: map,
		watermarks: libReport.getDefaultWatermarks()
	});
	// A run against a built file (DETECTIZR_SRC) only prints its summary, so it does
	// not overwrite the source coverage in ./coverage that CI uploads to Codecov.
	(process.env.DETECTIZR_SRC ? ["text"] : ["text", "lcov", "json-summary"]).forEach(function(name) {
		reports.create(name).execute(context);
	});

	var summary = map.getCoverageSummary().toJSON();
	// Thresholds apply to the source only; a built file (DETECTIZR_SRC) is just tested.
	var failed = process.env.DETECTIZR_SRC ? [] : Object.keys(THRESHOLDS).filter(function(key) {
		return summary[key].pct < THRESHOLDS[key];
	});
	failed.forEach(function(key) {
		console.error("Coverage for " + key + " (" + summary[key].pct + "%) is below " + THRESHOLDS[key] + "%");
	});

	process.exitCode = run.status === "failed" || failed.length ? 1 : 0;
});

QUnit.start();
