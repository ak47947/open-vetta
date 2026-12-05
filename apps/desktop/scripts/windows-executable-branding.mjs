import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Data, NtExecutable, NtExecutableResource, Resource } from "resedit";
import { WINDOWS_LEGACY_PRODUCT_NAMES, WINDOWS_PRODUCT_NAME } from "./windows-packaging-contract.mjs";

const defaultIconPath = join(import.meta.dirname, "..", "build", "icon.ico");
const expectedProductName = WINDOWS_PRODUCT_NAME;

function iconBytes(item) {
	return Buffer.from(item.isIcon() ? item.generate() : item.bin);
}

/** 改名过渡期：先找当前产品名的可执行文件，再回落到历史产品名。 */
function resolveExecutable(root) {
	const candidate = [WINDOWS_PRODUCT_NAME, ...WINDOWS_LEGACY_PRODUCT_NAMES]
		.map((name) => join(root, `${name}.exe`))
		.find((path) => existsSync(path));
	if (!candidate) {
		throw new Error(`[windows-executable-branding] no ${WINDOWS_PRODUCT_NAME}.exe in ${root}`);
	}
	return candidate;
}

export async function verifyWindowsExecutableBranding(executablePath, iconPath = defaultIconPath) {
	const executable = NtExecutable.from(await readFile(executablePath), { ignoreCert: true });
	const { entries } = NtExecutableResource.from(executable);
	// electron-builder leaves a second, version-only string table in the launcher.
	const productNames = Resource.VersionInfo.fromEntries(entries)
		.flatMap((info) =>
			info.getAllLanguagesForStringValues().map((language) => info.getStringValues(language).ProductName),
		)
		.filter(Boolean);
	if (productNames.length === 0 || productNames.some((name) => name !== expectedProductName)) {
		throw new Error(
			`[windows-executable-branding] ${executablePath} has product name ${productNames.join(", ") || "(none)"}, expected ${expectedProductName}`,
		);
	}

	const expectedIcons = Data.IconFile.from(await readFile(iconPath)).icons.map(({ data }) => iconBytes(data));
	// Windows shows the first icon group of an executable.
	const [iconGroup] = Resource.IconGroupEntry.fromEntries(entries);
	const actualIcons = iconGroup ? iconGroup.getIconItemsFromEntries(entries).map(iconBytes) : [];
	if (
		actualIcons.length !== expectedIcons.length ||
		actualIcons.some((icon, index) => !icon.equals(expectedIcons[index]))
	) {
		throw new Error(`[windows-executable-branding] ${executablePath} does not use the ${WINDOWS_PRODUCT_NAME} icon`);
	}
}

// The launcher and the versioned application are both visible to users: shortcuts use
// the former, the taskbar and Task Manager use the latter.
export async function verifyWindowsLayoutBranding(layoutRoot, version) {
	await verifyWindowsExecutableBranding(resolveExecutable(layoutRoot));
	await verifyWindowsExecutableBranding(resolveExecutable(join(layoutRoot, "versions", version)));
}
