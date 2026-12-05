import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { resources } from "../../shared/i18n/resources.js";

// 主进程菜单/通知的 key 是字符串字面量，拼错时 i18next 会把 key 原样显示给用户。
// 这里扫描 src/main 下所有 mainT("...") 字面量，要求中英文 catalog 都能解析。
const mainDir = fileURLToPath(new URL("..", import.meta.url));
const callPattern = /mainT\(\s*"([^"]+)"/g;

function listTsFiles(dir: string): string[] {
	const entries = readdirSync(dir, { withFileTypes: true });
	const files: string[] = [];
	for (const entry of entries) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...listTsFiles(path));
		} else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
			files.push(path);
		}
	}
	return files;
}

function resolveKey(catalog: unknown, key: string): boolean {
	let node: unknown = catalog;
	for (const segment of key.split(".")) {
		if (typeof node !== "object" || node === null) return false;
		node = (node as Record<string, unknown>)[segment];
	}
	return typeof node === "string";
}

function collectKeys(): Array<{ file: string; key: string }> {
	const keys: Array<{ file: string; key: string }> = [];
	for (const file of listTsFiles(mainDir)) {
		const source = readFileSync(file, "utf8");
		for (const match of source.matchAll(callPattern)) {
			keys.push({ file, key: match[1] });
		}
	}
	return keys;
}

describe("main process i18n keys", () => {
	it("resolves every literal mainT key in both locales", () => {
		const catalogs = resources as Record<string, Record<string, unknown>>;
		const missing = collectKeys().flatMap(({ file, key }) => {
			const separator = key.indexOf(":");
			const namespace = separator === -1 ? "main" : key.slice(0, separator);
			const path = separator === -1 ? key : key.slice(separator + 1);
			return (["zh", "en"] as const)
				.filter((language) => !resolveKey(catalogs[language]?.[namespace], path))
				.map((language) => `${file}: mainT("${key}") missing in ${language}`);
		});

		expect(missing).toEqual([]);
	});
});
