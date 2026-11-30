# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.3.0] - 2026-11-30

The first release since 2.2.0 (December 2015). It ships the community fixes that
were merged into `master` in 2016–2017 but never published to npm, and brings the
tooling and test suite up to date.

> **Note:** `dist/` on `master` has contained these changes since November 2016
> while still being labelled 2.2.0. If you load Detectizr from
> `cdn.jsdelivr.net/gh/barisaydinoglu/Detectizr@master`, you already run this
> detection code; pin to `@2.3.0` instead.

### Added
- Firefox for iOS (`FxiOS`) is detected as `firefox` (was reported as Safari).
  Thanks [@Splact](https://github.com/Splact) (Dario Carella) — #51.

### Changed
- BlackBerry 10 phones are detected as `mobile` instead of `tablet`.
  Thanks [@lquinn](https://github.com/lquinn) (Liam Quinn) — #41, fixes #40.
- NVIDIA SHIELD is detected as an Android `tablet`.
  Thanks [@axelhodler](https://github.com/axelhodler) (Axel Hodler) — #43, fixes #42.

These change the `device.type` value and the `<html>` classes for those devices.

### Fixed
- No error in old browsers where `navigator.javaEnabled` is not a function.
  Thanks [@anagami](https://github.com/anagami) — #46.
- Detection falls back to an empty string when no user agent, vendor or
  `window.opera` is available. Thanks [@anagami](https://github.com/anagami) — #48.
- The minified file's banner now shows the license (`Licensed MIT`).

### Internal
- All dev dependencies updated to their current major versions; `npm audit` is clean.
  Removed the unmaintained `grunt-jscs`, `grunt-release-it`, `grunt-git-authors` and `q`.
- QUnit 1 → QUnit 3; browser tests run in headless Chrome (Puppeteer) instead of PhantomJS,
  now against a real Modernizr 3 build (`external/modernizr/`).
- New Node test suite (QUnit + jsdom + istanbul) with 100% statement, branch, function
  and line coverage enforced in CI. The same suite also runs against the built `dist` files.
  Known detection bugs are recorded as `QUnit.test.todo` tests.
- Removed unreachable defensive code from `src/detectizr.js`; behaviour is unchanged
  (the full suite passes against both the old and the new source).
- Travis CI replaced by GitHub Actions (Node 22).
- Documentation: Modernizr 3.x note ([@bichotll](https://github.com/bichotll), #50),
  Markdown heading fixes ([@bryant1410](https://github.com/bryant1410), #52),
  jsDelivr badge ([@LukasDrgon](https://github.com/LukasDrgon), #55).

## [2.2.0] - 2015-12-07

Last release before this changelog was introduced. See the
[git history](https://github.com/barisaydinoglu/Detectizr/commits/v2.2.0) for earlier changes.

[2.3.0]: https://github.com/barisaydinoglu/Detectizr/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/barisaydinoglu/Detectizr/releases/tag/v2.2.0
