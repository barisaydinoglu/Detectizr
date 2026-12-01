/*!
 * Detectizr v2.5.1
 * http://barisaydinoglu.github.com/Detectizr/
 *
 * Written by Baris Aydinoglu (http://baris.aydinoglu.info) - Copyright 2012
 * Released under the MIT license
 *
 * Date: 2026-12-01T10:28Z
 */
(function(root, factory) {
	var Detectizr = factory(root, root.navigator, root.document);
	// CommonJS (webpack, Vite, Browserify, Node) or AMD; the global stays for <script> users
	if (typeof module === "object" && module && module.exports) {
		module.exports = Detectizr;
	} else if (typeof define === "function" && define.amd) {
		define("detectizr", [], function() {
			return Detectizr;
		});
	}
	if (root.document) {
		root.Detectizr = Detectizr;
	}
}(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this, function(window, navigator, document, undefined) {
	var Detectizr = {},
		Modernizr = window.Modernizr,
		deviceTypes = ["tv", "tablet", "mobile", "desktop"],
		defaults = {
			// option for enabling HTML classes of all features (not only the true features) to be added
			addAllFeaturesAsClass: false,
			// option for enabling detection of device
			detectDevice: true,
			// option for enabling detection of device model
			detectDeviceModel: true,
			// option for enabling detection of screen size
			detectScreen: true,
			// option for enabling detection of operating system type and version
			detectOS: true,
			// option for enabling detection of browser type and version
			detectBrowser: true,
			// option for enabling detection of common browser plugins
			detectPlugins: true,
			// option for refining the result with User-Agent Client Hints (Chromium browsers)
			detectClientHints: true
		},
		// browsers built into social apps, detected by the tokens these apps add
		inAppBrowsers = [{
			name: "instagram",
			pattern: /\binstagram\b/
		}, {
			name: "facebook",
			pattern: /fban\/|fbav\/|fb_iab\//
		}, {
			name: "tiktok",
			pattern: /tiktok|bytedancewebview|musical_ly/
		}],
		plugins2detect = [{
			name: "adobereader",
			substrs: ["Adobe", "Acrobat"],
			// AcroPDF.PDF is used by version 7 and later
			// PDF.PdfCtrl is used by version 6 and earlier
			progIds: ["AcroPDF.PDF", "PDF.PDFCtrl.5"]
		}, {
			name: "flash",
			substrs: ["Shockwave Flash"],
			progIds: ["ShockwaveFlash.ShockwaveFlash", "ShockwaveFlash.ShockwaveFlash.1"]
		}, {
			name: "wmplayer",
			substrs: ["Windows Media"],
			progIds: ["wmplayer.ocx"]
		}, {
			name: "silverlight",
			substrs: ["Silverlight"],
			progIds: ["AgControl.AgControl"]
		}, {
			name: "quicktime",
			substrs: ["QuickTime"],
			progIds: ["QuickTime.QuickTime"]
		}],
		options = defaults,
		rclass = /[\t\r\n]/g,
		// no document when the module is loaded on a server
		docElement = document && document.documentElement,
		resizeTimeoutId,
		oldOrientation,
		listeningToResize = false,
		// features this detection added, so a later detect() can remove stale ones
		currentFeatures = [],
		// User-Agent Client Hints: the high entropy values, once they have arrived
		clientHints = null,
		clientHintsRequested = false,
		lastSettings,
		changeListeners = [];

	// Create Global "extend" method, so Detectizr does not need jQuery.extend
	function extend(obj, extObj) {
		var a, b, i;
		if (arguments.length > 2) {
			for (a = 1, b = arguments.length; a < b; a += 1) {
				extend(obj, arguments[a]);
			}
		} else {
			for (i in extObj) {
				if (extObj.hasOwnProperty(i)) {
					obj[i] = extObj[i];
				}
			}
		}
		return obj;
	}

	// simplified and localized indexOf method as one parameter fixed as useragent
	function is(key) {
		return Detectizr.browser.userAgent.indexOf(key) > -1;
	}

	// simplified and localized regex test method as one parameter fixed as useragent
	function test(regex) {
		return regex.test(Detectizr.browser.userAgent);
	}

	// simplified and localized regex exec method as one parameter fixed as useragent
	function exec(regex) {
		return regex.exec(Detectizr.browser.userAgent);
	}

	// Array.prototype.indexOf is missing in IE8
	function contains(list, value) {
		var i;
		for (i = list.length - 1; i >= 0; i--) {
			if (list[i] === value) {
				return true;
			}
		}
		return false;
	}

	// localized string trim method
	function trim(value) {
		return value.replace(/^\s+|\s+$/g, "");
	}

	// convert string to camelcase
	function toCamel(string) {
		return String(string).replace(/((\s|\-|\.)+[a-z0-9])/g, function($1) {
			return $1.toUpperCase().replace(/(\s|\-|\.)/g, "");
		});
	}

	// removeClass function inspired from jQuery.removeClass
	function removeClass(element, value) {
		var class2remove = value,
			cur = element.nodeType === 1 && (element.className ? (" " + element.className + " ").replace(rclass, " ") : "");
		if (cur) {
			while (cur.indexOf(" " + class2remove + " ") >= 0) {
				cur = cur.replace(" " + class2remove + " ", " ");
			}
			element.className = trim(cur);
		}
	}

	// add version test to Modernizr
	// add version test to Modernizr; callers guarantee version and major are set
	function addVersionTest(version, major, minor) {
		version = toCamel(version);
		major = toCamel(major);
		addConditionalTest(version + major, true);
		if (!!minor) {
			addConditionalTest(version + major + "_" + minor, true);
		}
	}

	// add test to Modernizr based on a condition
	// remove a feature from Modernizr and <html>; Modernizr 3 lowercases names
	function removeFeature(feature) {
		delete Modernizr[feature];
		delete Modernizr[feature.toLowerCase()];
		removeClass(docElement, feature);
		removeClass(docElement, feature.toLowerCase());
	}

	// add test to Modernizr based on a condition
	function addConditionalTest(feature, test) {
		if (!!feature && !!Modernizr) {
			if (test) {
				currentFeatures.push(feature);
			}
			if (options.addAllFeaturesAsClass) {
				Modernizr.addTest(feature, test);
			} else {
				if (test) {
					Modernizr.addTest(feature, true);
				} else {
					removeFeature(feature);
				}
			}
		}
	}

	// set version based on versionFull
	function setVersion(versionType, versionFull) {
		// String.split always returns at least one element
		var versionArray = versionFull.split(".");
		versionType.version = versionFull;
		versionType.major = versionArray[0];
		if (versionArray.length > 1) {
			versionType.minor = versionArray[1];
			versionType.patch = versionArray.length > 2 ? versionArray.slice(2).join(".") : "0";
		} else {
			versionType.minor = "0";
		}
	}

	function updateOrientation() {
		oldOrientation = Detectizr.device.orientation;
		//wrapper for height/width check
		if (window.innerHeight > window.innerWidth) {
			Detectizr.device.orientation = "portrait";
		} else {
			Detectizr.device.orientation = "landscape";
		}
		addConditionalTest(Detectizr.device.orientation, true);
		if (oldOrientation !== Detectizr.device.orientation) {
			addConditionalTest(oldOrientation, false);
		}
	}

	function notifyChange() {
		var i;
		for (i = 0; i < changeListeners.length; i += 1) {
			changeListeners[i](Detectizr);
		}
	}

	function checkOrientation() {
		//timeout wrapper points with doResizeCode as callback
		window.clearTimeout(resizeTimeoutId);
		resizeTimeoutId = window.setTimeout(function() {
			var before = Detectizr.device.orientation;
			updateOrientation();
			if (before !== Detectizr.device.orientation) {
				notifyChange();
			}
		}, 10);
	}

	// the user agent this page really runs in, as init() reads it
	function realUserAgent() {
		return (navigator.userAgent || navigator.vendor || window.opera || "").toLowerCase();
	}

	// Client Hints describe the real browser: use them only when detecting its own user agent
	function canUseClientHints() {
		return options.detectClientHints && !!navigator.userAgentData &&
			Detectizr.browser.userAgent === realUserAgent();
	}

	// ask once for the high entropy hints, and detect again when they arrive
	function requestClientHints() {
		clientHintsRequested = true;
		try {
			navigator.userAgentData.getHighEntropyValues(["platformVersion", "bitness"]).then(function(values) {
				clientHints = values;
				detect(lastSettings);
				notifyChange();
			}, function() {
				// refused (Permissions-Policy) or failed: the user agent result stays
			});
		} catch (e) {
			// not available: the user agent result stays
		}
	}

	// refine the operating system with the high entropy hints (versions frozen in the user agent)
	function refineOS(os) {
		var hints = clientHints,
			platform = navigator.userAgentData.platform,
			major;
		if (!hints) {
			if (!clientHintsRequested) {
				requestClientHints();
			}
			return;
		}
		major = parseInt(hints.platformVersion, 10);
		if (os.name === "windows" && platform === "Windows" && major > 0) {
			// platformVersion 13 and up is Windows 11, 1 to 12 is Windows 10, 0 is older
			setVersion(os, major >= 13 ? "11" : "10");
		} else if (((os.name === "android" && platform === "Android") || (os.name === "mac os" && platform === "macOS")) && !!hints.platformVersion) {
			setVersion(os, hints.platformVersion);
		}
		if (!!hints.bitness) {
			os.addressRegisterSize = hints.bitness + "bit";
		}
	}

	function detectPlugin(substrs) {
		var plugins = navigator.plugins,
			plugin, haystack, pluginFoundText, j, k;
		for (j = plugins.length - 1; j >= 0; j--) {
			plugin = plugins[j];
			haystack = plugin.name + plugin.description;
			pluginFoundText = 0;
			for (k = substrs.length - 1; k >= 0; k--) {
				if (haystack.indexOf(substrs[k]) !== -1) {
					pluginFoundText += 1;
				}
			}
			if (pluginFoundText === substrs.length) {
				return true;
			}
		}
		return false;
	}

	function detectObject(progIds) {
		var j;
		for (j = progIds.length - 1; j >= 0; j--) {
			try {
				new ActiveXObject(progIds[j]);
				return true;
			} catch (e) {
				// Ignore
			}
		}
		return false;
	}

	function detect(opt) {
		var i, j, device, os, browser, plugin2detect, pluginFound,
			previousFeatures = currentFeatures;

		if (!document) {
			return;
		}
		// read Modernizr on every call: a bundler may load it after Detectizr
		Modernizr = window.Modernizr;
		currentFeatures = [];

		// settings apply to this call only
		lastSettings = opt;
		options = extend({}, defaults, opt || {});

		// Screen and OS detection read the device, plugin detection writes to the
		// browser: keep both defined even when their own detection is disabled.
		device = Detectizr.device || {
			type: "",
			model: "",
			orientation: ""
		};
		Detectizr.device = device;
		browser = Detectizr.browser;

		/** Device detection **/
		if (options.detectDevice) {
			Detectizr.device = {
				type: "",
				model: "",
				orientation: ""
			};
			device = Detectizr.device;
			if (test(/googletv|smarttv|smart-tv|internet.tv|netcast|nettv|appletv|boxee|kylo|roku|dlnadoc|roku|pov_tv|hbbtv|ce\-html/)) {
				// Check if user agent is a smart tv
				device.type = deviceTypes[0];
				device.model = "smartTv";
			} else if (test(/xbox|playstation(?!\svita)|nintendo\sswitch|wii/)) {
				// Check if user agent is a game console
				device.type = deviceTypes[0];
				device.model = "gameConsole";
			} else if (test(/\bcros\b/)) {
				// Check if user agent is a Chromebook (ChromeOS), before any mobile token
				device.type = deviceTypes[3];
			} else if (test(/ip(a|ro)d/)) {
				// Check if user agent is a iPad
				device.type = deviceTypes[1];
				device.model = "ipad";
			} else if ((test(/tablet/) && !test(/rx-34/) && !test(/shield/)) || test(/folio/)) {
				// Check if user agent is a Tablet
				device.type = deviceTypes[1];
				device.model = String(exec(/playbook/) || "");
			} else if (test(/kindle|silk|\bkf[a-z]{2,4}\b/) && !test(/playstation/)) {
				// Check if user agent is a Kindle or a Fire tablet: Silk browser or a KF... model code
				device.type = deviceTypes[1];
				device.model = "kindle";
			} else if (test(/linux/) && test(/android/) && !test(/fennec|mobi|htc.magic|htcX06ht|nexus.one|sc-02b|fone.945/)) {
				// Check if user agent is an Android Tablet
				device.type = deviceTypes[1];
				device.model = "android";
			} else if (test(/gt-p10|sc-01c|shw-m180s|sgh-t849|sch-i800|shw-m180l|sph-p100|sgh-i987|zt180|htc(.flyer|\_flyer)|sprint.atp51|viewpad7|pandigital(sprnova|nova)|ideos.s7|dell.streak.7|advent.vega|a101it|a70bht|mid7015|next2|nook/) || (test(/mb511/) && test(/rutem/))) {
				// Check if user agent is a pre Android 3.0 Tablet
				device.type = deviceTypes[1];
				device.model = "android";
			} else if (test(/bb10/)) {
				// Check if user agent is a BB10 device
				device.type = deviceTypes[2];
				device.model = "blackberry";
			} else {
				// Check if user agent is one of common mobile types
				device.model = exec(/iphone|ipod|android|blackberry|opera mini|opera mobi|skyfire|maemo|windows phone|palm|iemobile|symbian|symbianos|fennec|j2me/);
				if (device.model !== null) {
					device.type = deviceTypes[2];
					device.model = String(device.model);
				} else {
					device.model = "";
					if (test(/bolt|fennec|iris|maemo|minimo|mobi|mowser|netfront|novarra|prism|rx-34|skyfire|tear|xv6875|xv6975|google.wireless.transcoder/)) {
						// Check if user agent is unique Mobile User Agent
						device.type = deviceTypes[2];
					} else if (test(/opera/) && test(/windows.nt.5/) && test(/htc|xda|mini|vario|samsung\-gt\-i8000|samsung\-sgh\-i9/)) {
						// Check if user agent is an odd Opera User Agent - http://goo.gl/nK90K
						device.type = deviceTypes[2];
					} else if ((test(/windows.(nt|xp|me|9)/) && !test(/phone/)) || test(/win(9|.9|nt)/) || test(/\(windows 8\)/)) {
						// Check if user agent is Windows Desktop, "(Windows 8)" Chrome extra exception
						device.type = deviceTypes[3];
					} else if (test(/macintosh/) && navigator.maxTouchPoints > 1) {
						// iPadOS 13+ sends a Mac user agent; only the touch screen tells them apart
						device.type = deviceTypes[1];
						device.model = "ipad";
					} else if (test(/macintosh|powerpc/)) {
						// Check if agent is Mac Desktop
						device.type = deviceTypes[3];
						device.model = "mac";
					} else if (test(/linux/) && test(/x11/)) {
						// Check if user agent is a Linux Desktop
						device.type = deviceTypes[3];
					} else if (test(/solaris|sunos|bsd/)) {
						// Check if user agent is a Solaris, SunOS, BSD Desktop
						device.type = deviceTypes[3];
					} else if (test(/bot|crawler|spider|yahoo|ia_archiver|covario-ids|findlinks|dataparksearch|larbin|mediapartners-google|ng-search|snappy|teoma|jeeves|tineye/) && !test(/mobile/)) {
						// Check if user agent is a Desktop BOT/Crawler/Spider
						device.type = deviceTypes[3];
						device.model = "crawler";
					} else {
						// Otherwise assume it is a Mobile Device
						device.type = deviceTypes[2];
					}
				}
			}
			if (device.model === "android" && canUseClientHints() && navigator.userAgentData.platform === "Android") {
				// Android phone or tablet, from the "mobile" client hint
				device.type = navigator.userAgentData.mobile ? deviceTypes[2] : deviceTypes[1];
			}
			for (i = 0, j = deviceTypes.length; i < j; i += 1) {
				addConditionalTest(deviceTypes[i], (device.type === deviceTypes[i]));
			}
			if (options.detectDeviceModel) {
				addConditionalTest(toCamel(device.model), true);
			}
		}

		/** Screen detection **/
		if (options.detectScreen) {
			device.screen = {};
			if (!!Modernizr && !!Modernizr.mq) {
				if (Modernizr.mq("only screen and (max-width: 240px)")) {
					device.screen.size = "veryVerySmall";
					addConditionalTest("veryVerySmallScreen", true);
				} else if (Modernizr.mq("only screen and (max-width: 320px)")) {
					device.screen.size = "verySmall";
					addConditionalTest("verySmallScreen", true);
				} else if (Modernizr.mq("only screen and (max-width: 480px)")) {
					device.screen.size = "small";
					addConditionalTest("smallScreen", true);
				}
				if (device.type === deviceTypes[1] || device.type === deviceTypes[2]) {
					if (Modernizr.mq("only screen and (-moz-min-device-pixel-ratio: 1.3), only screen and (-o-min-device-pixel-ratio: 2.6/2), only screen and (-webkit-min-device-pixel-ratio: 1.3), only screen  and (min-device-pixel-ratio: 1.3), only screen and (min-resolution: 1.3dppx)")) {
						device.screen.resolution = "high";
						addConditionalTest("highresolution", true);
					}
				}
			}
			if (device.type === deviceTypes[1] || device.type === deviceTypes[2]) {
				// listen once, without replacing the page's own window.onresize
				if (!listeningToResize) {
					listeningToResize = true;
					if (window.addEventListener) {
						window.addEventListener("resize", checkOrientation, false);
					} else if (window.attachEvent) {
						window.attachEvent("onresize", checkOrientation);
					}
				}
				updateOrientation();
			} else {
				device.orientation = "landscape";
				addConditionalTest(device.orientation, true);
			}
		}

		/** OS detection **/
		if (options.detectOS) {
			Detectizr.os = {};
			os = Detectizr.os;
			if (device.model !== "") {
				if (device.model === "ipad" || device.model === "iphone" || device.model === "ipod") {
					os.name = "ios";
					if (test(/macintosh/)) {
						// iPadOS 13+ in its Mac disguise: Safari's version follows the iPadOS version
						setVersion(os, test(/version\/([\d\.]+)/) ? RegExp.$1 : "");
					} else {
						setVersion(os, (test(/os\s([\d_]+)/) ? RegExp.$1 : "").replace(/_/g, "."));
					}
				} else if (device.model === "android" || (device.model === "kindle" && is("android"))) {
					// Fire tablets run Fire OS, which is Android
					os.name = "android";
					setVersion(os, (test(/android\s([\d\.]+)/) ? RegExp.$1 : ""));
				} else if (device.model === "blackberry") {
					os.name = "blackberry";
					setVersion(os, (test(/version\/([^\s]+)/) ? RegExp.$1 : ""));
				} else if (device.model === "playbook") {
					os.name = "blackberry";
					setVersion(os, (test(/os ([^\s]+)/) ? RegExp.$1.replace(";", "") : ""));
				}
			}
			if (!os.name) {
				if ((is("win") && !is("darwin")) || is("16bit")) {
					os.name = "windows";
					if (is("windows nt 10")) {
						setVersion(os, "10");
					} else if (is("windows nt 6.3")) {
						setVersion(os, "8.1");
					} else if (is("windows nt 6.2") || test(/\(windows 8\)/)) { //windows 8 chrome mac fix
						setVersion(os, "8");
					} else if (is("windows nt 6.1")) {
						setVersion(os, "7");
					} else if (is("windows nt 6.0")) {
						setVersion(os, "vista");
					} else if (is("windows nt 5.2") || is("windows nt 5.1") || is("windows xp")) {
						setVersion(os, "xp");
					} else if (is("windows nt 5.0") || is("windows 2000")) {
						setVersion(os, "2k");
					} else if (is("winnt") || is("windows nt")) {
						setVersion(os, "nt");
					} else if (is("win98") || is("windows 98")) {
						setVersion(os, "98");
					} else if (is("win95") || is("windows 95")) {
						setVersion(os, "95");
					}
				} else if (is("mac") || is("darwin")) {
					os.name = "mac os";
					if (is("68k") || is("68000")) {
						setVersion(os, "68k");
					} else if (is("ppc") || is("powerpc")) {
						setVersion(os, "ppc");
					} else if (is("os x")) {
						setVersion(os, (test(/os\sx\s([\d_]+)/) ? RegExp.$1 : "os x").replace(/_/g, "."));
					}
				} else if (is("webtv")) {
					os.name = "webtv";
				} else if (test(/\bcros\b/)) {
					os.name = "chromeos";
				} else if (is("x11") || is("inux")) {
					os.name = "linux";
				} else if (is("sunos")) {
					os.name = "sun";
				} else if (is("irix")) {
					os.name = "irix";
				} else if (is("freebsd")) {
					os.name = "freebsd";
				} else if (is("bsd")) {
					os.name = "bsd";
				}
			}
			// macOS has been 64-bit only since 10.15, and its user agent never says so
			if (test(/\sx64|\sx86|\swin64|\swow64|\samd64/) || (os.name === "mac os" && !test(/ppc|powerpc/))) {
				os.addressRegisterSize = "64bit";
			} else {
				os.addressRegisterSize = "32bit";
			}
			if (canUseClientHints()) {
				refineOS(os);
			}
			if (!!os.name) {
				// "mac os" becomes "macOs", like its version classes, not "mac" and "os"
				addConditionalTest(toCamel(os.name), true);
				if (!!os.major) {
					addVersionTest(os.name, os.major);
					if (!!os.minor) {
						addVersionTest(os.name, os.major, os.minor);
					}
				}
			}
			addConditionalTest(os.addressRegisterSize, true);
		}

		/** Browser detection **/
		if (options.detectBrowser) {
			// start from a clean object so no value of an earlier detection remains
			browser = Detectizr.browser = {
				userAgent: browser.userAgent
			};
			if (!test(/opera|webtv/) && (test(/msie\s([\d\w\.]+)/) || is("trident"))) {
				browser.engine = "trident";
				browser.name = "ie";
				if (!window.addEventListener && document.documentMode && document.documentMode === 7) {
					setVersion(browser, "8.compat");
				} else if (test(/trident.*rv[ :](\d+)\./)) {
					setVersion(browser, RegExp.$1);
				} else {
					setVersion(browser, (test(/trident\/4\.0/) ? "8" : RegExp.$1));
				}
			} else if (is("firefox")) {
				browser.engine = "gecko";
				browser.name = "firefox";
				setVersion(browser, (test(/firefox\/([\d\w\.]+)/) ? RegExp.$1 : ""));
			} else if (is("gecko/")) {
				browser.engine = "gecko";
			} else if (is("opera")) {
				browser.name = "opera";
				browser.engine = "presto";
				setVersion(browser, (test(/version\/([\d\.]+)/) ? RegExp.$1 : (test(/opera(\s|\/)([\d\.]+)/) ? RegExp.$2 : "")));
			} else if (is("konqueror")) {
				browser.name = "konqueror";
			} else if (test(/silk\/([\d\.]+)/)) {
				// Amazon Silk on Fire tablets
				browser.engine = "webkit";
				browser.name = "silk";
				setVersion(browser, RegExp.$1);
			} else if (test(/samsungbrowser\/([\d\.]+)/)) {
				// Samsung Internet
				browser.engine = "webkit";
				browser.name = "samsung";
				setVersion(browser, RegExp.$1);
			} else if (test(/\sop(?:r|t)\/([\d\.]+)/)) {
				// Opera on Chromium: OPR/ on desktop and Android, OPT/ on iOS
				browser.engine = "webkit";
				browser.name = "opera";
				setVersion(browser, RegExp.$1);
			} else if (test(/\sedg(?:a|ios)?\/([\d\.]+)/)) {
				// Chromium based Microsoft Edge: Edg/ on desktop, EdgA/ on Android, EdgiOS/ on iOS
				browser.engine = "webkit";
				browser.name = "edge";
				setVersion(browser, RegExp.$1);
			} else if (is("edge")) {
				browser.engine = "webkit";
				browser.name = "edge";
				setVersion(browser, (test(/edge\/([\d\.]+)/) ? RegExp.$1 : ""));
			} else if (is("chrome")) {
				browser.engine = "webkit";
				browser.name = "chrome";
				setVersion(browser, (test(/chrome\/([\d\.]+)/) ? RegExp.$1 : ""));
			} else if (is("iron")) {
				browser.engine = "webkit";
				browser.name = "iron";
			} else if (is("crios")) {
				browser.name = "chrome";
				browser.engine = "webkit";
				setVersion(browser, (test(/crios\/([\d\.]+)/) ? RegExp.$1 : ""));
			} else if (is("fxios")) {
				browser.name = "firefox";
				browser.engine = "webkit";
				setVersion(browser, (test(/fxios\/([\d\.]+)/) ? RegExp.$1 : ""));
			} else if (is("applewebkit/")) {
				browser.name = "safari";
				browser.engine = "webkit";
				setVersion(browser, (test(/version\/([\d\.]+)/) ? RegExp.$1 : ""));
			} else if (is("mozilla/")) {
				browser.engine = "gecko";
			}
			// in-app browser of a social app, and Android WebView ("wv")
			for (i = 0, j = inAppBrowsers.length; i < j; i += 1) {
				if (test(inAppBrowsers[i].pattern)) {
					browser.app = inAppBrowsers[i].name;
					addConditionalTest("inapp", true);
					addConditionalTest(browser.app + "App", true);
					break;
				}
			}
			browser.webview = test(/;\s?wv\)/);
			addConditionalTest("webview", browser.webview);

			if (!!browser.name) {
				addConditionalTest(browser.name, true);
				if (!!browser.major) {
					addVersionTest(browser.name, browser.major);
					if (!!browser.minor) {
						addVersionTest(browser.name, browser.major, browser.minor);
					}
				}
			}
			addConditionalTest(browser.engine, true);

			// Browser Language
			browser.language = navigator.userLanguage || navigator.language;
			addConditionalTest(browser.language, true);
		}

		/** Plugin detection **/
		if (options.detectPlugins) {
			browser.plugins = [];
			for (i = plugins2detect.length - 1; i >= 0; i--) {
				plugin2detect = plugins2detect[i];
				pluginFound = false;
				if (window.ActiveXObject) {
					pluginFound = detectObject(plugin2detect.progIds);
				} else if (navigator.plugins) {
					pluginFound = detectPlugin(plugin2detect.substrs);
				}
				if (pluginFound) {
					browser.plugins.push(plugin2detect.name);
					addConditionalTest(plugin2detect.name, true);
				}
			}
			if (typeof navigator.javaEnabled === "function" && navigator.javaEnabled()) {
				browser.plugins.push("java");
				addConditionalTest("java", true);
			}
		}

		// remove what an earlier detection added and this one did not
		for (i = 0, j = previousFeatures.length; i < j; i += 1) {
			if (!contains(currentFeatures, previousFeatures[i])) {
				removeFeature(previousFeatures[i]);
			}
		}
	}
	// replaced with the release version when dist/ is built
	Detectizr.version = "2.5.1";
	Detectizr.detect = function(settings) {
		return detect(settings);
	};
	// called with Detectizr whenever the result changes after detect(): when Client Hints
	// arrive, or when the orientation of a phone or tablet changes
	Detectizr.onChange = function(listener) {
		if (typeof listener === "function") {
			changeListeners.push(listener);
		}
	};
	Detectizr.init = function() {
		if (!document) {
			return;
		}
		Detectizr.browser = {
			userAgent: realUserAgent()
		};
		Detectizr.detect();
	};
	Detectizr.init();

	return Detectizr;
}));

