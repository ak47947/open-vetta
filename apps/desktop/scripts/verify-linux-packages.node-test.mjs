import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
	parseDebContents,
	parseDebFields,
	parseRpmFields,
	readExpectedVersion,
	verifyLinuxArtifactNames,
	verifyLinuxPackageInspection,
} from "./verify-linux-packages.mjs";

const paths = [
	"/opt/Atrix/Atrix",
	"/opt/Atrix/resources/package-type",
	"/usr/share/applications/vetta.desktop",
	"/usr/share/icons/hicolor/512x512/apps/Atrix.png",
	"/usr/share/mime/packages/Atrix.xml",
];
const expectedVersion = "1.2.3";
const deb = { name: "vetta", version: expectedVersion, arch: "amd64", paths };
const rpm = { name: "vetta", version: expectedVersion, arch: "x86_64", paths };

test("Linux package inspection accepts matching Debian and RPM packages", () => {
	assert.doesNotThrow(() => verifyLinuxPackageInspection({ expectedVersion, deb, rpm }));
});

test("Linux package inspection rejects a wrong Debian version", () => {
	assert.throws(
		() => verifyLinuxPackageInspection({ expectedVersion, deb: { ...deb, version: "1.2.2" }, rpm }),
		/Debian version 1\.2\.2 does not match 1\.2\.3/,
	);
});

test("Linux package inspection rejects a Debian package without its MIME definition", () => {
	const mimePath = "/usr/share/mime/packages/Atrix.xml";
	const incompleteDeb = { ...deb, paths: paths.filter((path) => path !== mimePath) };
	assert.throws(() => verifyLinuxPackageInspection({ expectedVersion, deb: incompleteDeb, rpm }), {
		message: `[verify-linux-packages] Debian package is missing ${mimePath}`,
	});
});

test("Linux package file names carry the Atrix product name", () => {
	assert.doesNotThrow(() =>
		verifyLinuxArtifactNames(
			expectedVersion,
			"/release/Atrix-1.2.3-linux-amd64.deb",
			"/release/Atrix-1.2.3-linux-x86_64.rpm",
		),
	);
	assert.throws(
		() =>
			verifyLinuxArtifactNames(
				expectedVersion,
				"/release/vetta_1.2.3_amd64.deb",
				"/release/vetta-1.2.3.x86_64.rpm",
			),
		/deb package is named vetta_1\.2\.3_amd64\.deb, expected Atrix-1\.2\.3-linux-amd64\.deb/,
	);
});

for (const [requiredName, wrongCase, expectedError] of [
	["vetta.desktop", "Atrix.desktop", /RPM package is missing \/usr\/share\/applications\/vetta\.desktop/],
	["Atrix.png", "vetta.png", /RPM package has no Atrix hicolor icon/],
]) {
	test(`Linux package inspection rejects an RPM with ${wrongCase} instead of ${requiredName}`, () => {
		const renamedRpm = { ...rpm, paths: paths.map((path) => path.replace(requiredName, wrongCase)) };
		assert.throws(() => verifyLinuxPackageInspection({ expectedVersion, deb, rpm: renamedRpm }), expectedError);
	});
}

test("package command output parsers normalize Debian and RPM metadata", () => {
	assert.deepEqual(
		parseDebFields("Package: vetta\nVersion: 1.2.3\nArchitecture: amd64\nDescription: Atrix\n"),
		{ name: "vetta", version: "1.2.3", arch: "amd64" },
	);
	assert.deepEqual(parseRpmFields("vetta\n1.2.3\nx86_64\n"), {
		name: "vetta",
		version: "1.2.3",
		arch: "x86_64",
	});
	assert.deepEqual(
		parseDebContents(
			"-rwxr-xr-x root/root 123 2026-01-01 00:00 ./opt/Atrix/Atrix\n" +
				"lrwxrwxrwx root/root 0 2026-01-01 00:00 ./usr/bin/Atrix -> /opt/Atrix/Atrix\n",
		),
		["/opt/Atrix/Atrix", "/usr/bin/Atrix"],
	);
});

test("native package verification uses the release manifest version", async () => {
	const releaseDir = await mkdtemp(join(tmpdir(), "vetta-linux-packages-"));
	try {
		await writeFile(join(releaseDir, "latest-linux.yml"), "version: 9.8.7\n");
		assert.equal(await readExpectedVersion(releaseDir), "9.8.7");
	} finally {
		await rm(releaseDir, { recursive: true, force: true });
	}
});
