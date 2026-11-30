module.exports = function(grunt) {

	"use strict";

	grunt.registerMultiTask("build", "Copy detectizr.js to the dist directory, embed date/version", function() {
		var name = this.data.dest,
			version = grunt.config("pkg.version"),
			compiled;

		// append commit id to version
		if (process.env.COMMIT) {
			version += " " + process.env.COMMIT;
		}

		compiled = grunt.file.read(this.data.src)
			// Embed Version
			.replace(/@VERSION/g, version)
			// Embed Date
			// yyyy-mm-ddThh:mmZ
			.replace(/@DATE/g, (new Date()).toISOString().replace(/:\d+\.\d+Z$/, "Z"));

		// keep the trailing blank line the former r.js build added, so dist stays byte-identical
		grunt.file.write(name, compiled + "\n");
		grunt.log.ok("File '" + name + "' created.");
	});
};
