import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
	DESKTOP_BUILD_OUTPUTS,
	DESKTOP_REQUIRED_SOURCE_FILES,
	VETTA_PLUGIN_FILE_ASSOCIATION,
} from "./desktop-packaging-layout.mjs";
import { LINUX_ARTIFACT_NAME, LINUX_PACKAGE_METADATA, linuxArtifactFileNames } from "./linux-packaging-contract.mjs";

const desktopRoot = join(import.meta.dirname, "..");

test("production build outputs have stable staging destinations", () => {
	assert.deepEqual(
		DESKTOP_BUILD_OUTPUTS,
		[
			{ source: "dist/main", target: "main" },
			{ source: "dist/preload", target: "preload" },
			{ source: "dist/renderer", target: "renderer" },
			{ source: "dist/ocr-preload", target: "ocr-preload" },
			{ source: "dist/ocr-runner", target: "ocr-runner" },
		],
	);
});

test("required source entry points exist", () => {
	for (const relativePath of DESKTOP_REQUIRED_SOURCE_FILES) {
		assert.ok(existsSync(join(desktopRoot, relativePath)), `missing Desktop source entry: ${relativePath}`);
	}
});

test("packaged Desktop registers the dedicated Vetta plugin package type", () => {
	assert.deepEqual(VETTA_PLUGIN_FILE_ASSOCIATION, {
		ext: "vettapkg",
		name: "Vetta Plugin Package",
		description: "Installable Vetta plugin package",
		mimeType: "application/vnd.vetta.plugin+zip",
		role: "Editor",
	});
});

test("Linux deb and rpm artifacts carry the Atrix product name", () => {
	assert.equal(LINUX_ARTIFACT_NAME, "${productName}-${version}-linux-${arch}.${ext}");
	assert.deepEqual(linuxArtifactFileNames("1.2.3"), {
		deb: "Atrix-1.2.3-linux-amd64.deb",
		rpm: "Atrix-1.2.3-linux-x86_64.rpm",
	});
	assert.equal(LINUX_PACKAGE_METADATA.author.name, "Atrix");
	assert.equal(LINUX_PACKAGE_METADATA.vendor, "Atrix");
	assert.ok(LINUX_PACKAGE_METADATA.maintainer.startsWith("Atrix <"));
});
