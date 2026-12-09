export const LINUX_RELEASE_TARGETS = Object.freeze(["AppImage", "deb", "rpm"]);

export const LINUX_RELEASE_EXTENSIONS = Object.freeze([".AppImage", ".deb", ".rpm"]);

/** 与 mac/win 产物保持同一套命名；electron-builder 默认用包名（vetta）拼 deb/rpm 文件名。 */
export const LINUX_ARTIFACT_NAME = "${productName}-${version}-linux-${arch}.${ext}";

/** deb 用 amd64、rpm 用 x86_64，与两种打包器各自的架构名一致。 */
export function linuxArtifactFileNames(version) {
	return {
		deb: `Atrix-${version}-linux-amd64.deb`,
		rpm: `Atrix-${version}-linux-x86_64.rpm`,
	};
}

export const LINUX_PACKAGE_METADATA = Object.freeze({
	author: Object.freeze({
		name: "Atrix",
		email: "ak47947@users.noreply.github.com",
	}),
	homepage: "https://github.com/openvetta/open-vetta",
	license: "Apache-2.0",
	maintainer: "Atrix <ak47947@users.noreply.github.com>",
	vendor: "Atrix",
});
