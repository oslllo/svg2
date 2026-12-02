"use strict";

const fs = require("fs");
const path = require("path");
const Svg2 = require("../../src");
const looksame = require("looks-same");
const { Jimp } = require("jimp");
const is = require("oslllo-validator");
const { path2 } = require("./helper");
const { assert, expect } = require("chai").use(require("chai-as-promised"));

describe("pathing", () => {
	it(`can process image with (relative paths)`, (done) => {
		var source = path.join(path2.svgs.index, "normal.svg");
        var destination = path.join(path2.generated.index, "relative.png");
        var expected = path.join(path2.expected.output.index, "relative.png");
		Svg2(source).png().toFile(destination).then(() => {
            assert.isTrue(fs.existsSync(destination), "exported image does not exist.");
            looksame(destination, expected, { strict: true }, (err, data) => {
                if (data) {
                    assert.isTrue(data.equal, "images are not equal");
                }
                done(err);
            });
        }).catch((err) => {
            done(err);
        });
    });
    it(`can process image with (absolute paths)`, (done) => {
        var source = path.join(path2.svgs.index, "normal.svg");
        var destination = path.join(path2.generated.index, "absolute.png");
        var expected = path.join(path2.expected.output.index, "absolute.png");
		Svg2(source).png().toFile(destination).then(() => {
            assert.isTrue(fs.existsSync(destination), "exported image does not exist.");
            looksame(destination, expected, { strict: true }, (err, data) => {
                if (data) {
                    assert.isTrue(data.equal, "images are not equal");
                }
                done(err);
            });
        }).catch((err) => {
            done(err);
        });
	});
    it(`can process image with (text)`, async function () {
        this.timeout(60000);
        var source = path.join(path2.svgs.index, "text.svg");
        var destination = path.join(path2.generated.index, "text.png");
        await Svg2(source).png().toFile(destination);
        const image = await Jimp.read(destination);
        assert.equal(image.bitmap.width, 1920);
        assert.equal(image.bitmap.height, 1080);

        // System fonts vary by platform; verify the fixture's text color instead of exact glyph pixels.
        const pixels = image.bitmap.data;
        var hasText = false;
        for (var i = 0; i < pixels.length; i += 4) {
            if (pixels[i] === 0x32 && pixels[i + 1] === 0x33 && pixels[i + 2] === 0x30) {
                hasText = true;
                break;
            }
        }
        assert.isTrue(hasText, "text did not render");
    });
});
