# Changelog

## [2.1.4](https://github.com/MoLow/reporters/compare/junit-v2.1.3...junit-v2.1.4) (2026-12-20)


### Miscellaneous Chores

* update snapshots ([#324](https://github.com/MoLow/reporters/issues/324)) ([8012a83](https://github.com/MoLow/reporters/commit/8012a8393225697fad5d6b7e8037d79f832b1039))

## [2.1.3](https://github.com/MoLow/reporters/compare/junit-v2.1.2...junit-v2.1.3) (2026-09-09)


### Miscellaneous Chores

* update snapshots ([#304](https://github.com/MoLow/reporters/issues/304)) ([6200e7a](https://github.com/MoLow/reporters/commit/6200e7a7d4646db90c6a4ff70e64026767d55709))

## [2.1.2](https://github.com/MoLow/reporters/compare/junit-v2.1.1...junit-v2.1.2) (2026-08-30)


### Miscellaneous Chores

* update snapshots ([#290](https://github.com/MoLow/reporters/issues/290)) ([87d47cd](https://github.com/MoLow/reporters/commit/87d47cdbb275c474c62c38e31caa283a70a16355))

## [2.1.1](https://github.com/MoLow/reporters/compare/junit-v2.1.0...junit-v2.1.1) (2026-08-03)


### Bug Fixes

* **gh,github,junit:** attach test:log to the test that emitted it ([#275](https://github.com/MoLow/reporters/issues/275)) ([4ae4b04](https://github.com/MoLow/reporters/commit/4ae4b0415cf5c6aa7de66443e45586f34c6dd77a))

## [2.1.0](https://github.com/MoLow/reporters/compare/junit-v2.0.2...junit-v2.1.0) (2026-08-03)


### Features

* support test:log for real-time per-test logging ([#272](https://github.com/MoLow/reporters/issues/272)) ([e1c91a4](https://github.com/MoLow/reporters/commit/e1c91a42ff8900402c75290f4a869281b5cc998f))

## [2.0.2](https://github.com/MoLow/reporters/compare/junit-v2.0.1...junit-v2.0.2) (2026-07-02)


### Documentation

* flag-order fixes and the gh collapsible actions log ([#216](https://github.com/MoLow/reporters/issues/216)) ([131f410](https://github.com/MoLow/reporters/commit/131f4107712d6d0b899d3b8ca7a39496b6e05276))
* rewrite package READMEs with demos and clearer positioning ([#209](https://github.com/MoLow/reporters/issues/209)) ([e1265e5](https://github.com/MoLow/reporters/commit/e1265e5f6b8a0f34b80ef7ee725cede4ed16b6da))


### Miscellaneous Chores

* route this repo's tests through @reporters/mux ([#207](https://github.com/MoLow/reporters/issues/207)) ([85a5973](https://github.com/MoLow/reporters/commit/85a59737bc3d631b0293edf343b77fd82e0c459d))
* run the whole test suite through one root node --test invocation ([#213](https://github.com/MoLow/reporters/issues/213)) ([a144243](https://github.com/MoLow/reporters/commit/a1442430f005ae9638cab04b1801be944a693c36))

## [2.0.1](https://github.com/MoLow/reporters/compare/junit-v2.0.0...junit-v2.0.1) (2026-06-02)


### Miscellaneous Chores

* update snapshots ([#184](https://github.com/MoLow/reporters/issues/184)) ([7717fde](https://github.com/MoLow/reporters/commit/7717fde479f6dd41bb2a11efb75e9d7c3a9712ee))

## [2.0.0](https://github.com/MoLow/reporters/compare/junit-v1.6.0...junit-v2.0.0) (2026-05-24)


### ⚠ BREAKING CHANGES

* packages are now ESM-only. CommonJS consumers require Node.js >=22 (for require(esm)); reporters loaded via Node's --test-reporter flag continue to work on all supported versions.

### Features

* convert packages to ESM, upgrade Node and Yarn ([d4cd2eb](https://github.com/MoLow/reporters/commit/d4cd2ebcd9d1f700d297768f937519079da17ec0))


### Miscellaneous Chores

* update snapshots ([69a3595](https://github.com/MoLow/reporters/commit/69a359567fe61a0cd218b636640abdec8d276257))

## [1.6.0](https://github.com/MoLow/reporters/compare/junit-v1.5.0...junit-v1.6.0) (2026-01-28)


### Features

* **gh:** style todo diffrently ([#167](https://github.com/MoLow/reporters/issues/167)) ([de565dd](https://github.com/MoLow/reporters/commit/de565dd74d9a788880277112475a78dcb47338b2))

## [1.5.0](https://github.com/MoLow/reporters/compare/junit-v1.4.2...junit-v1.5.0) (2025-09-02)


### Features

* **gh:** nicer output for duration in summary ([#154](https://github.com/MoLow/reporters/issues/154)) ([f03c0dd](https://github.com/MoLow/reporters/commit/f03c0dd6d3c90fffab4fcf06b1d631cdf275de08))

## [1.4.2](https://github.com/MoLow/reporters/compare/junit-v1.4.1...junit-v1.4.2) (2025-08-26)


### Bug Fixes

* **gh:** fix error grouping issues ([#144](https://github.com/MoLow/reporters/issues/144)) ([13bf329](https://github.com/MoLow/reporters/commit/13bf3296621a1d2cf3131a7b33e9c2cf9d661e76))

## [1.4.1](https://github.com/MoLow/reporters/compare/junit-v1.4.0...junit-v1.4.1) (2025-08-06)


### Miscellaneous Chores

* **gh:** rename github-spec to gh ([#140](https://github.com/MoLow/reporters/issues/140)) ([0c50f28](https://github.com/MoLow/reporters/commit/0c50f2893236a5e841683c99ca61269c19f56d5e))

## [1.4.0](https://github.com/MoLow/reporters/compare/junit-v1.3.4...junit-v1.4.0) (2025-08-06)


### Features

* **github-spec:** new combined reporter ([#136](https://github.com/MoLow/reporters/issues/136)) ([17a051f](https://github.com/MoLow/reporters/commit/17a051f4b4a23ad5f2e19aae58c3803970f7ba47))

## [1.3.4](https://github.com/MoLow/reporters/compare/junit-v1.3.3...junit-v1.3.4) (2025-07-31)


### Miscellaneous Chores

* update snapshots ([#133](https://github.com/MoLow/reporters/issues/133)) ([8a689d2](https://github.com/MoLow/reporters/commit/8a689d2fd4f1d389aceb1825c9ce82c1069f1dc1))

## [1.3.3](https://github.com/MoLow/reporters/compare/junit-v1.3.2...junit-v1.3.3) (2024-12-10)


### Miscellaneous Chores

* fix typos ([a421b9a](https://github.com/MoLow/reporters/commit/a421b9a8b2c78d9df6816994160e5b8d25914b77))

## [1.3.2](https://github.com/MoLow/reporters/compare/junit-v1.3.1...junit-v1.3.2) (2024-09-10)


### Tests

* update tests to reflect latest node updates ([#125](https://github.com/MoLow/reporters/issues/125)) ([2849c0f](https://github.com/MoLow/reporters/commit/2849c0f9b57375eb4dc704539fdb331b0b4cd572))
* use human readable snapshots ([#127](https://github.com/MoLow/reporters/issues/127)) ([cc7d3ba](https://github.com/MoLow/reporters/commit/cc7d3baa7b054f82a5580dfe4151d4eb3c9e8dd5))

## [1.3.1](https://github.com/MoLow/reporters/compare/junit-v1.3.0...junit-v1.3.1) (2024-03-14)


### Tests

* migrate snapshots to snap ([#114](https://github.com/MoLow/reporters/issues/114)) ([1d3ca6a](https://github.com/MoLow/reporters/commit/1d3ca6ad12b4abb5c47adc775b47c205a4214e0a))

## [1.3.0](https://github.com/MoLow/reporters/compare/junit-v1.2.6...junit-v1.3.0) (2024-02-01)


### Features

* add location to notify ([#111](https://github.com/MoLow/reporters/issues/111)) ([e63d34a](https://github.com/MoLow/reporters/commit/e63d34a5b4fb040a4cb63d4db15c87d4128e7c4c))


### Bug Fixes

* remove diagnostics from summary ([#113](https://github.com/MoLow/reporters/issues/113)) ([1e95cf0](https://github.com/MoLow/reporters/commit/1e95cf0bab16785073715238b42b9fb8baebbc43))

## [1.2.6](https://github.com/MoLow/reporters/compare/junit-v1.2.5...junit-v1.2.6) (2024-01-04)


### Bug Fixes

* **test:** update tests ([#106](https://github.com/MoLow/reporters/issues/106)) ([8c09454](https://github.com/MoLow/reporters/commit/8c09454aeefe41e10f9466fc593ff80408d06c8a))

## [1.2.5](https://github.com/MoLow/reporters/compare/junit-v1.2.4...junit-v1.2.5) (2023-09-26)


### Miscellaneous Chores

* add "type" to package.json ([d8567bd](https://github.com/MoLow/reporters/commit/d8567bdd2a415919dba6ba652d2e33dc233426ce))

## [1.2.4](https://github.com/MoLow/reporters/compare/junit-v1.2.3...junit-v1.2.4) (2023-08-13)


### Miscellaneous Chores

* eslint fixes ([3100c40](https://github.com/MoLow/reporters/commit/3100c40ffe3a3e63afb05991f07bf8dbc23efbc9))

## [1.2.3](https://github.com/MoLow/reporters/compare/junit-v1.2.2...junit-v1.2.3) (2023-07-23)


### Bug Fixes

* add support for esm ([e31f5d5](https://github.com/MoLow/reporters/commit/e31f5d598e44c8e167a33cc3e97571d4402d09dd))

## [1.2.2](https://github.com/MoLow/reporters/compare/junit-v1.2.1...junit-v1.2.2) (2023-07-20)


### Bug Fixes

* line reporting for ERR_TEST_FAILURE ([4fb29f3](https://github.com/MoLow/reporters/commit/4fb29f3fb8a470af8d1a9549adc7d91f465cad91))
* remove newline from XML properties ([999a1c3](https://github.com/MoLow/reporters/commit/999a1c30528059537c98a2a2801a6f5d34d29db7))


### Build System

* exclude redundant files ([032eb2f](https://github.com/MoLow/reporters/commit/032eb2fbb1520b3c259e2a80eb38280826e206ef))

## [1.2.1](https://github.com/MoLow/reporters/compare/junit-v1.2.0...junit-v1.2.1) (2023-07-19)


### Bug Fixes

* more accurate counting ([1949140](https://github.com/MoLow/reporters/commit/19491406b769f03555b3ae352ed9838e2154c855))

## [1.2.0](https://github.com/MoLow/reporters/compare/junit-v1.1.0...junit-v1.2.0) (2023-07-05)


### Features

* publish with provenance ([6ee1e46](https://github.com/MoLow/reporters/commit/6ee1e46040329edeb0f40f753093b6952984f001))

## [1.1.0](https://github.com/MoLow/reporters/compare/junit-v1.0.4...junit-v1.1.0) (2023-05-30)


### Features

* report node 20 features ([c99a76c](https://github.com/MoLow/reporters/commit/c99a76c0f6bef75abb2c053c82c88448b0c82690))

## [1.0.4](https://github.com/MoLow/reporters/compare/junit-v1.0.3...junit-v1.0.4) (2023-04-03)


### Bug Fixes

* allow multiple roots ([590df94](https://github.com/MoLow/reporters/commit/590df948f8a4626fc29e8ce185e08d2226a307ba))

## [1.0.3](https://github.com/MoLow/reporters/compare/junit-v1.0.2...junit-v1.0.3) (2023-03-12)


### Bug Fixes

* **junit:** support more usecases ([72359c3](https://github.com/MoLow/reporters/commit/72359c3983334d7712c4d404a0ae297b9ef9e859))

## [1.0.2](https://github.com/MoLow/reporters/compare/junit-v1.0.1...junit-v1.0.2) (2022-12-25)


### Bug Fixes

* some package.json links ([c51a616](https://github.com/MoLow/reporters/commit/c51a61648e29f5baca539ded1b09c2af3f5e0a4a))

## [1.0.1](https://github.com/MoLow/reporters/compare/junit-v1.0.0...junit-v1.0.1) (2022-12-20)


### Bug Fixes

* fix monorepos release ([8386ef0](https://github.com/MoLow/reporters/commit/8386ef0ea7bfe0c0325e171aa7122eeccb17bad3))
* fix monorepos release ([3c5ee61](https://github.com/MoLow/reporters/commit/3c5ee6126fe961363b3feccf1ba6594a0849855b))
* fix monorepos release ([7eebffb](https://github.com/MoLow/reporters/commit/7eebffb46ab627beaa2b10023a08dd3271f819e9))
* fix monorepos release ([9c66f37](https://github.com/MoLow/reporters/commit/9c66f37b010f782e70c3cdf2bf827d30c4aa71c2))
* fix monorepos release ([d844919](https://github.com/MoLow/reporters/commit/d844919c8684216155b8f1c0acc98d907b3a5cdb))
* fix monorepos release ([d5610e2](https://github.com/MoLow/reporters/commit/d5610e29db730dc4ffa3f9721a85d5f3c7749b2c))
* reset changelogs ([1e114ce](https://github.com/MoLow/reporters/commit/1e114ced7201cf9897f2cf79b5a4fb46f1b085fb))

## 1.0.0 (2022-12-19)

Initial release
