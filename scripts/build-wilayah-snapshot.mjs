import { readFile, writeFile } from "node:fs/promises";

const SOURCE = "https://github.com/prodhokter/dataset-wilayah-indonesia/tree/6c3b0fab94d4600cf33a428753d8df5cbe592b75/clean";
const CSV_BASE = SOURCE.replace("github.com", "raw.githubusercontent.com").replace("/tree/", "/");
const legacyPath = new URL("../data/wilayah-snapshot.json", import.meta.url);
const outputPath = new URL("../data/wilayah-nasional.json", import.meta.url);

async function fetchRows(level) {
  const response = await fetch(`${CSV_BASE}/${level}.csv`, {
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    throw new Error(`Gagal mengambil data ${level}: HTTP ${response.status}`);
  }

  const [, ...lines] = (await response.text()).trimEnd().split(/\r?\n/);
  return lines.map((line) => {
    const match = line.match(/^(\d+),(?:(\d+),)?(.+)$/);
    if (!match) throw new Error(`Data ${level} tidak valid: ${line}`);

    const [, id, parentId, name] = match;
    return {
      id,
      parentId,
      name: name.startsWith('"') ? name.slice(1, -1).replaceAll('""', '"') : name,
    };
  });
}

function formatCode(id) {
  const administrativeCode = id.slice(0, 6).match(/../g).join(".");
  return id.length > 6 ? `${administrativeCode}.${id.slice(6)}` : administrativeCode;
}

function groupByParent(rows, parentIds) {
  const groups = new Map();
  for (const { id, parentId, name } of rows) {
    if (!parentIds.has(parentId)) continue;

    const parentCode = formatCode(parentId);
    const row = `${formatCode(id)},${name}`;
    const group = groups.get(parentCode) ?? [];
    group.push(row);
    groups.set(parentCode, group);
  }

  return Object.fromEntries(
    Array.from(groups, ([parentCode, group]) => [parentCode, group.join("\n")])
  );
}

const legacy = JSON.parse(await readFile(legacyPath, "utf8"));
const legacyProvinceIds = new Set(legacy.provinces.map(({ id }) => id));
const [provinces, regencies, districts, villages] = await Promise.all(
  ["provinces", "regencies", "districts", "villages"].map(fetchRows)
);

const additionalProvinces = provinces.filter(({ id }) => !legacyProvinceIds.has(id));
const provinceIds = new Set(additionalProvinces.map(({ id }) => id));
const regencyIds = new Set(
  regencies.filter(({ parentId }) => provinceIds.has(parentId)).map(({ id }) => id)
);
const districtIds = new Set(
  districts.filter(({ parentId }) => regencyIds.has(parentId)).map(({ id }) => id)
);

const snapshot = {
  source: SOURCE,
  provinces: additionalProvinces.map(({ id, name }) => ({ id, name })),
  regencies: groupByParent(regencies, provinceIds),
  districts: groupByParent(districts, regencyIds),
  villages: groupByParent(villages, districtIds),
};

if (
  snapshot.provinces.length + legacy.provinces.length !== 38 ||
  Object.keys(snapshot.regencies).length !== provinceIds.size ||
  Object.keys(snapshot.districts).length !== regencyIds.size ||
  Object.keys(snapshot.villages).length !== districtIds.size
) {
  throw new Error("Referensi wilayah nasional tidak lengkap.");
}

await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`Wilayah snapshot tersimpan: ${snapshot.provinces.length + legacy.provinces.length} provinsi.`);
