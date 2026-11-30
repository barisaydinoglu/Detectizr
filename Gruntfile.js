module.exports = function(grunt) {
	"use strict";

	function readOptionalJSON(filepath) {
		var data = {};
		try {
			data = JSON.parse(stripJSONComments(fs.readFileSync(filepath, {
				encoding: "utf8"
			})));
		} catch (e) {
		}
		return data;
	}

	var fs = require("fs"),
		stripJSONComments = require("strip-json-comments"),
		gzip = require("gzip-js"),
		srcHintOptions = readOptionalJSON("src/.jshintrc");

	grunt.initConfig({
		dst: readOptionalJSON("dist/.destination.json"),
		pkg: grunt.file.readJSON("package.json"),
		"compare_size": {
			files: ["dist/detectizr.js", "dist/detectizr.min.js"],
			options: {
				compress: {
					gz: function(contents) {
						return gzip.zip(contents, {}).length;
					}
				},
				cache: "dist/.sizecache.json"
			}
		},
		build: {
			all: {
				dest: "dist/detectizr.js",
				src: "src/detectizr.js"
			}
		},
		jshint: {
			all: {
				src: [
					"src/**/*.js", "Gruntfile.js", "test/**/*.js", "!test/vendor/**", "build/**/*.js"
				],
				options: {
					jshintrc: true
				}
			},
			dist: {
				src: "dist/detectizr.js",
				options: srcHintOptions
			}
		},
		jsonlint: {
			pkg: {
				src: ["package.json"]
			}
		},
		qunit: {
			files: ["test/index.html"]
		},
		watch: {
			files: ["<%= jshint.all.src %>"],
			tasks: ["dev"]
		},
		uglify: {
			all: {
				files: {
					"dist/detectizr.min.js": ["dist/detectizr.js"]
				},
				options: {
					output: {
						comments: false,
						"ascii_only": true
					},
					sourceMap: true,
					sourceMapName: "dist/detectizr.min.map",
					report: "min",
					banner: "/*! <%= pkg.title %> v<%= pkg.version %> | (c) 2012 <%= pkg.author.name %> | Licensed <%= pkg.license %> */",
					compress: {
						// keep the output ES5: uglify-js 3.x turns functions into arrows by default
						arrows: false,
						"hoist_funs": false,
						loops: false,
						unused: false
					}
				}
			}
		}
	});

	// Load grunt tasks from NPM packages
	require("load-grunt-tasks")(grunt);

	// Integrate Detectizr specific tasks
	grunt.loadTasks("build/tasks");

	grunt.registerTask("lint", ["jsonlint", "jshint"]);

	// Build the Modernizr used by the browser tests (test/vendor is not committed)
	grunt.registerTask("modernizr", "Build Modernizr for the browser tests", function() {
		var done = this.async();
		require("modernizr").build(grunt.file.readJSON("test/modernizr-config.json"), function(result) {
			grunt.file.write("test/vendor/modernizr.js", result);
			grunt.log.ok("File 'test/vendor/modernizr.js' created.");
			done();
		});
	});

	grunt.registerTask("test", ["lint", "modernizr", "qunit"]);

	// Short list as a high frequency watch task
	grunt.registerTask("dev", ["build:*:*", "lint", "uglify", "dist:*"]);

	grunt.registerTask("default", ["dev", "test", "compare_size"]);
};
