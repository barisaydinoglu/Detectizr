# Detectizr
[![CI](https://github.com/barisaydinoglu/Detectizr/actions/workflows/ci.yml/badge.svg)](https://github.com/barisaydinoglu/Detectizr/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/barisaydinoglu/Detectizr/branch/master/graph/badge.svg)](https://codecov.io/gh/barisaydinoglu/Detectizr)
[![jsDelivr Hits](https://data.jsdelivr.com/v1/package/npm/detectizr/badge?style=rounded)](https://www.jsdelivr.com/package/npm/detectizr)


Detectizr is a Modernizr extension to detect
* device
* device model
* device orientation
* screen size
* operating system
* operating system version
* operating system version full
* browser
* browser version
* browser engine
* browser plugins

Detection of these sets are optional and can be disabled.

Detectable device types are: tv (includes smart tv and game console), mobile, tablet, and desktop.
Device models of tv, mobile and tablet are being detected.

Code quality of Detectizr is validated via [JSHint](https://jshint.com "JSHint") and a test suite with 100% code coverage, run in Node and in headless Chrome.

## Installation

Load Detectizr after Modernizr.

**CDN (jsDelivr)**

<!-- x-release-please-start-version -->
```html
<script src="https://cdn.jsdelivr.net/gh/barisaydinoglu/Detectizr@2.4.0/dist/detectizr.min.js"></script>
```
<!-- x-release-please-end -->

The version above is updated with every release. To always get the newest 2.x release instead, use `@2`; it can take a few days to update because of CDN caching.

**npm**

```sh
npm install detectizr
```

> The npm package is currently at 2.2.0 (2015) while its ownership is being transferred. Use the CDN link above, or download the files from the [latest release](https://github.com/barisaydinoglu/Detectizr/releases/latest), to get the latest version.

**Download**

Every [GitHub release](https://github.com/barisaydinoglu/Detectizr/releases) has `detectizr.js`, `detectizr.min.js` and its source map attached.

## Sample Usage

This is a library that uses your trusty little Modernizr to give you the possibility of specifying required features for a certain stylesheet.
Using it is a simple matter, illustrated in the following excerpt:

```html
<html>
  <head>
    <script src="modernizr.js"></script>
    <script src="detectizr.js"></script>
  </head>
  <body>
    <script>
      Detectizr.detect({detectScreen:false});
    </script>
  </body>
</html>
```
Just remember to include Modernizr before Detectizr, and you're good to go!

Licensed under MIT license.

## Note for Modernizr 3.x

You will need to have a build of Modernizr with the addTest (Modernizr.addTest()) option.
If done from the website, you can find it 

## Development

```sh
npm install
npm test           # lint + browser tests (headless Chrome) + Node tests with coverage
npm run test:node  # Node tests only; coverage report in ./coverage
```

`dist/` is generated: do not edit or commit it in pull requests.

### Releasing

Releases are automated with [release-please](https://github.com/googleapis/release-please). Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat: ...`, `fix: ...`); release-please keeps a release pull request up to date with the next version, the changelog and a fresh `dist/`. Merging that pull request tags the release, publishes the GitHub release and attaches the dist files.

## Other interesting projects

* [Modernizr](https://github.com/Modernizr/Modernizr "Modernizr") is required for Detectizer. Remember to put Modernizr before Detectizr.
* [Categorizr](https://github.com/bjankord/Categorizr "Categorizr") is a server side device and OS detection script wirtten in PHP. Detectizr inspired by its device detection.
* [CSS Browser Selector] (http://rafael.adm.br/css_browser_selector/ "CSS Browser Selector") is a client side browser detection script. Detectizr inspired by its browser detection.
