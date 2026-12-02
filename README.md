![SVG2 cover](docs/images/cover.png)

# SVG2

Convert SVGs to **PNG, JPEG, TIFF, and BMP** in Node.js, without Puppeteer, a headless browser, Canvas, or JSDOM.

[![CI/Test](https://github.com/oslllo/svg2/actions/workflows/ci.test.yml/badge.svg)](https://github.com/oslllo/svg2/actions/workflows/ci.test.yml)
[![npm](https://img.shields.io/npm/v/oslllo-svg2)](https://www.npmjs.com/package/oslllo-svg2)
[![Coverage](https://img.shields.io/coveralls/github/oslllo/svg2)](https://coveralls.io/github/oslllo/svg2?branch=master)

Accept a file path, SVG string, or Buffer; resize the SVG, choose a background, add padding, and export a file, Buffer, or data URI. SVG2 uses resvg for rendering, Jimp for image encoding, and Domino for SVG element access. System fonts load only when the SVG contains a `<text>` element, avoiding font discovery overhead for icons.

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Input](#input)
- [Output](#output)
- [Background and padding](#background-and-padding)
- [Working with SVG elements](#working-with-svg-elements)
- [Compatibility](#compatibility)
- [Development](#development)
- [Changelog and license](#changelog-and-license)

## Installation

**Requires Node.js 22.12 or later.**

```sh
npm install oslllo-svg2
# Or:
yarn add oslllo-svg2
```

This README describes the current source on `master`. Check the release's requirements when using an older package version.

## Quick start

```js
const Svg2 = require("oslllo-svg2");

async function main() {
  await Svg2("example.svg").png().toFile("example.png");
  console.log("Saved example.png");
}

main().catch(console.error);
```

Create the destination directory before calling `toFile()`.

Callbacks are also supported:

```js
const Svg2 = require("oslllo-svg2");

Svg2("example.svg").png().toFile("example.png", (err) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log("Saved example.png");
});
```

The following examples use the same `Svg2` import. Examples containing `await` belong inside an async function.

## Input

`Svg2(input)` creates an instance, with or without `new`. Input can be:

| Input | Example |
| --- | --- |
| File path | `Svg2("example.svg")` |
| SVG string | `Svg2('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10"/></svg>')` |
| Buffer containing SVG markup | `Svg2(require("node:fs").readFileSync("example.svg"))` |

Invalid input throws synchronously. Supply explicit `width` and `height`, or a `viewBox` from which dimensions can be determined. Percentage and viewport dimensions use the `viewBox` dimensions.

## Output

### Image formats

Select an image format before calling `toFile()` or `toBuffer()`:

| Method | Format | MIME constant |
| --- | --- | --- |
| `.png({ transparent: false })` | PNG; white background by default | `Svg2.PNG` |
| `.jpeg()` | JPEG | `Svg2.JPEG` |
| `.tiff()` | TIFF | `Svg2.TIFF` |
| `.bmp()` | BMP | `Svg2.BMP` |

These methods return the instance for chaining. The selected method determines the encoding; the destination filename does not select a format.

```js
await Svg2("example.svg").jpeg().toFile("example.jpg");
await Svg2("example.svg").tiff().toFile("example.tiff");
await Svg2("example.svg").bmp().toFile("example.bmp");

// Keep transparent areas in a PNG.
const png = await Svg2("example.svg")
  .png({ transparent: true })
  .toBuffer();
```

### Files and Buffers

| Method | Without a callback | With a callback |
| --- | --- | --- |
| `.toFile(destination, callback?)` | Promise resolving when the file is written | `callback(err)` |
| `.toBuffer(callback?)` | Promise resolving to an encoded image Buffer | `callback(err, buffer)` |

No Promise is returned when a callback is supplied. Handle Promise rejections or callback errors. Argument validation can also throw synchronously.

```js
const buffer = await Svg2("example.svg").png().toBuffer();

Svg2("example.svg").png().toBuffer((err, buffer) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log(buffer.length);
});
```

### Data URIs and Base64

`.toUri(options?, callback?)` renders the SVG and returns an encoded image data URI. It does not require a preceding format method.

| Option | Default | Meaning |
| --- | --- | --- |
| `mime` | `Svg2.PNG` | Image MIME type; use the format constants above |
| `base64` | `false` | Return only the Base64 payload, without the data URI prefix |

```js
const uri = await Svg2("example.svg").toUri();
// data:image/png;base64,...

const base64 = await Svg2("example.svg").toUri({
  mime: Svg2.JPEG,
  base64: true,
});

Svg2("example.svg").toUri((err, uri) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log(uri);
});
```

`toUri()` uses its own rendering path: it respects SVG changes such as `svg.resize()`, but does not apply `.background()`, `.extend()`, or `.png()` options. Use `toBuffer()` or `toFile()` for those operations.

## Background and padding

### Background

`.background(color)` or `.background({ color })` sets a hexadecimal background color. The default is `"#ffffff"`.

```js
await Svg2("example.svg")
  .png()
  .background("#0252AB")
  .toFile("blue-background.png");
```

### Padding

`.extend(number)` adds the same number of pixels to all four sides. An object can set each side and the padding color independently:

```js
await Svg2("example.svg").png().extend(20).toFile("padded.png");

await Svg2("example.svg")
  .png()
  .extend({ top: 10, right: 20, bottom: 10, left: 20, background: "#FF0000" })
  .toFile("red-padding.png");
```

Each side defaults to `0`; padding color defaults to `"#ffffff"`. Background and padding are applied for PNGs with `transparent: false` and for all JPEG, TIFF, and BMP output. A PNG with `transparent: true` skips both operations.

## Working with SVG elements

### Resize

`instance.svg.resize(input)` changes the SVG's width and height before rendering and returns the SVG2 instance for chaining.

```js
// Set both dimensions.
await Svg2("example.svg")
  .svg.resize({ width: 128, height: 128 })
  .png()
  .toFile("128x128.png");

// Preserve the aspect ratio by calculating the other dimension.
await Svg2("example.svg")
  .svg.resize({ width: 256, height: Svg2.AUTO })
  .png()
  .toFile("256-wide.png");

// Scale both dimensions by a factor of two.
await Svg2("example.svg").svg.resize(2).png().toFile("double-size.png");
```

When only `width` or `height` is provided, the other dimension stays unchanged. Use `Svg2.AUTO` explicitly to preserve the aspect ratio. Resizing updates width and height attributes; it leaves the SVG's `viewBox` and `preserveAspectRatio` behavior in place.

Fractional dimensions are accepted. When creating background or padding canvases, dimensions are truncated to integers to preserve the behavior of earlier Jimp versions.

### Inspect and update

| Method | Result |
| --- | --- |
| `instance.svg.dimensions()` | `{ width, height }` in pixels |
| `instance.svg.html()` | Current SVG markup as a string |
| `instance.svg.element()` | Current Domino SVG element |
| `instance.toElement(input?)` | Parsed SVG element from optional input, or current markup |
| `instance.svg.update(input, isElement = false)` | Replace the SVG; return the SVG2 instance |

`update()` accepts the same path, string, and Buffer inputs as the constructor. When passing an SVG element, set the second argument to `true`.

```js
const image = Svg2("example.svg");
console.log(image.svg.dimensions());
console.log(image.svg.html());

const element = image.toElement();
element.setAttribute("width", "96");
element.setAttribute("height", "96");
image.svg.update(element, true);
await image.png().toFile("updated.png");

// Replace the input entirely.
image.svg.update("another.svg");
```

After editing an element directly, call `svg.update(element, true)` to synchronize the markup used for rendering. Domino provides server-side element access; it is not a browser layout engine.

## Compatibility

The current source upgrades Jimp from 0.22 to 2.2.2 and requires Node.js 22.12+. CI tests Node.js 22 and 24 on Linux, macOS, and Windows.

SVG2's chainable conversion methods and callback/Promise interfaces remain available. Code that directly uses the exposed `instance.jimp` module must account for Jimp's newer exports and Promise-based encoding methods. SVG2 does not require Potrace; applications such as SVG Fixer use it separately to trace rendered images back into SVG paths.

## Development

CI runs on pull requests targeting `master`, pushes to `master`, and manual dispatch. Tests cover Node.js 22 and 24 on Linux, macOS, and Windows, plus Node.js 22.12.0 on Linux to verify the minimum supported version.

The dependency overrides select patched `glob` and `minimatch` versions for the test tooling. Keep these overrides until upstream dependencies adopt the patched versions.

```sh
npm ci
npm test
```

The test suite covers input validation, output formats, callbacks and Promises, SVG dimensions, resizing, colors, padding, and image comparisons. `npm test` also collects coverage; generate an LCOV report afterward with:

```sh
npm run coverage
```

### Releases

Releases run from `master` through Release Please. Conventional commits update the release PR; merging it creates the GitHub release and starts npm publishing. The workflow checks out that exact release tag, installs locked dependencies, runs tests on Node.js 24, checks package contents, and publishes with provenance.

Repository settings must allow GitHub Actions to create pull requests. If bot-created release PRs need to trigger CI, set the optional `RELEASE_PLEASE_TOKEN` secret; otherwise the workflow uses `GITHUB_TOKEN`. For npm trusted publishing, configure this package's trusted publisher as GitHub Actions with owner `oslllo`, repository `svg2`, and workflow filename `cd.release.yml`, and allow direct `npm publish`. The workflow supports OIDC authentication without an npm token. The existing `NPM_AUTH_TOKEN` secret remains a fallback when trusted publishing is not configured; it must be a valid token with publish permission and the appropriate 2FA bypass setting for automation. Prefer trusted publishing for future releases.

If npm publishing fails after the GitHub release was created, run **CD/Release** manually from `master` and provide the existing release tag, such as `v6.0.0`. Only published, stable GitHub releases with matching package versions can be retried. Publishing an already published npm version will fail; this does not create or bump a version.

## Changelog and license

See [CHANGELOG.md](CHANGELOG.md) for release history and [LICENSE](LICENSE) for the MIT license.

Created by [oslllo](https://github.com/oslllo). Rendering uses [resvg-js](https://github.com/thx/resvg-js), image processing uses [Jimp](https://github.com/jimp-dev/jimp), and element parsing uses [Domino](https://github.com/fgnass/domino).
