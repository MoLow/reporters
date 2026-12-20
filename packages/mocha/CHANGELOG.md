# Changelog

## [2.0.4](https://github.com/MoLow/reporters/compare/mocha-v2.0.3...mocha-v2.0.4) (2026-12-20)


### Miscellaneous Chores

* update snapshots ([#324](https://github.com/MoLow/reporters/issues/324)) ([8012a83](https://github.com/MoLow/reporters/commit/8012a8393225697fad5d6b7e8037d79f832b1039))

## [2.0.3](https://github.com/MoLow/reporters/compare/mocha-v2.0.2...mocha-v2.0.3) (2026-09-02)


### Bug Fixes

* **mocha:** report suite hook failures ([#301](https://github.com/MoLow/reporters/issues/301)) ([22df3b9](https://github.com/MoLow/reporters/commit/22df3b9a2e8fefbf0284dc3c0f87eae262325748))

## [2.0.2](https://github.com/MoLow/reporters/compare/mocha-v2.0.1...mocha-v2.0.2) (2026-07-02)


### Documentation

* flag-order fixes and the gh collapsible actions log ([#216](https://github.com/MoLow/reporters/issues/216)) ([131f410](https://github.com/MoLow/reporters/commit/131f4107712d6d0b899d3b8ca7a39496b6e05276))
* rewrite package READMEs with demos and clearer positioning ([#209](https://github.com/MoLow/reporters/issues/209)) ([e1265e5](https://github.com/MoLow/reporters/commit/e1265e5f6b8a0f34b80ef7ee725cede4ed16b6da))


### Miscellaneous Chores

* route this repo's tests through @reporters/mux ([#207](https://github.com/MoLow/reporters/issues/207)) ([85a5973](https://github.com/MoLow/reporters/commit/85a59737bc3d631b0293edf343b77fd82e0c459d))
* run the whole test suite through one root node --test invocation ([#213](https://github.com/MoLow/reporters/issues/213)) ([a144243](https://github.com/MoLow/reporters/commit/a1442430f005ae9638cab04b1801be944a693c36))

## [2.0.1](https://github.com/MoLow/reporters/compare/mocha-v2.0.0...mocha-v2.0.1) (2026-06-02)


### Miscellaneous Chores

* update snapshots ([#184](https://github.com/MoLow/reporters/issues/184)) ([7717fde](https://github.com/MoLow/reporters/commit/7717fde479f6dd41bb2a11efb75e9d7c3a9712ee))


### Tests

* bring overall coverage to 100% ([#186](https://github.com/MoLow/reporters/issues/186)) ([d69194a](https://github.com/MoLow/reporters/commit/d69194a1193e76f370ac4b466648a6ccf23ecca8))

## [2.0.0](https://github.com/MoLow/reporters/compare/mocha-v1.3.0...mocha-v2.0.0) (2026-05-24)


### ⚠ BREAKING CHANGES

* packages are now ESM-only. CommonJS consumers require Node.js >=22 (for require(esm)); reporters loaded via Node's --test-reporter flag continue to work on all supported versions.

### Features

* convert packages to ESM, upgrade Node and Yarn ([d4cd2eb](https://github.com/MoLow/reporters/commit/d4cd2ebcd9d1f700d297768f937519079da17ec0))


### Miscellaneous Chores

* update snapshots ([69a3595](https://github.com/MoLow/reporters/commit/69a359567fe61a0cd218b636640abdec8d276257))

## [1.3.0](https://github.com/MoLow/reporters/compare/mocha-v1.2.0...mocha-v1.3.0) (2026-05-13)


### Features

* **mocha:** stream test output progressively ([#178](https://github.com/MoLow/reporters/issues/178)) ([71a123e](https://github.com/MoLow/reporters/commit/71a123ed7da67547bc399463c33020d5a1d65fca))

## [1.2.0](https://github.com/MoLow/reporters/compare/mocha-v1.1.1...mocha-v1.2.0) (2026-01-28)


### Features

* **gh:** style todo diffrently ([#167](https://github.com/MoLow/reporters/issues/167)) ([de565dd](https://github.com/MoLow/reporters/commit/de565dd74d9a788880277112475a78dcb47338b2))

## [1.1.1](https://github.com/MoLow/reporters/compare/mocha-v1.1.0...mocha-v1.1.1) (2025-08-06)


### Miscellaneous Chores

* **gh:** rename github-spec to gh ([#140](https://github.com/MoLow/reporters/issues/140)) ([0c50f28](https://github.com/MoLow/reporters/commit/0c50f2893236a5e841683c99ca61269c19f56d5e))

## [1.1.0](https://github.com/MoLow/reporters/compare/mocha-v1.0.4...mocha-v1.1.0) (2025-08-06)


### Features

* **github-spec:** new combined reporter ([#136](https://github.com/MoLow/reporters/issues/136)) ([17a051f](https://github.com/MoLow/reporters/commit/17a051f4b4a23ad5f2e19aae58c3803970f7ba47))

## [1.0.4](https://github.com/MoLow/reporters/compare/mocha-v1.0.3...mocha-v1.0.4) (2025-07-31)


### Miscellaneous Chores

* update snapshots ([#133](https://github.com/MoLow/reporters/issues/133)) ([8a689d2](https://github.com/MoLow/reporters/commit/8a689d2fd4f1d389aceb1825c9ce82c1069f1dc1))

## [1.0.3](https://github.com/MoLow/reporters/compare/mocha-v1.0.2...mocha-v1.0.3) (2024-12-10)


### Miscellaneous Chores

* fix typos ([a421b9a](https://github.com/MoLow/reporters/commit/a421b9a8b2c78d9df6816994160e5b8d25914b77))

## [1.0.2](https://github.com/MoLow/reporters/compare/mocha-v1.0.1...mocha-v1.0.2) (2024-09-10)


### Bug Fixes

* **mocha:** unwrap errors ([#128](https://github.com/MoLow/reporters/issues/128)) ([214c6b6](https://github.com/MoLow/reporters/commit/214c6b6a2d7bb811f65f1b0d7b7352ab3226193f))


### Tests

* update tests to reflect latest node updates ([#125](https://github.com/MoLow/reporters/issues/125)) ([2849c0f](https://github.com/MoLow/reporters/commit/2849c0f9b57375eb4dc704539fdb331b0b4cd572))
* use human readable snapshots ([#127](https://github.com/MoLow/reporters/issues/127)) ([cc7d3ba](https://github.com/MoLow/reporters/commit/cc7d3baa7b054f82a5580dfe4151d4eb3c9e8dd5))

## [1.0.1](https://github.com/MoLow/reporters/compare/mocha-v1.0.0...mocha-v1.0.1) (2024-03-14)


### Bug Fixes

* mochaawsome broken ([#122](https://github.com/MoLow/reporters/issues/122)) ([6b9dced](https://github.com/MoLow/reporters/commit/6b9dced7219fd24af5d3fe2e810806b265ac1007))


### Documentation

* fix .mocharc example ([#119](https://github.com/MoLow/reporters/issues/119)) ([348e806](https://github.com/MoLow/reporters/commit/348e8060be26632dbdd2df824f92815039cbce75))

## 1.0.0 (2024-03-14)


### Features

* add mocha reporter ([#116](https://github.com/MoLow/reporters/issues/116)) ([90ef449](https://github.com/MoLow/reporters/commit/90ef4490665e19cab1ceebf8a77e78b54e38f668))
