import { describe, expect, test } from "bun:test";
import { countRecordsWithArchivedSource } from "@/components/archive-coverage-link";
import { normalizeSourceUrl } from "./archive-links";

const archivedSource = "https://example.com/fees";
const archived = "https://web.archive.org/web/20261201000000/https://example.com/fees";
const links = { [normalizeSourceUrl(archivedSource)]: archived };

describe("main-source archive coverage", () => {
  test("counts each record whose primary source has an archived copy", () => {
    const records = [
      { source_url: `${archivedSource}#main` },
      { source_url: `${archivedSource}/` },
      { source_url: "https://example.com/missing" },
    ];
    expect(countRecordsWithArchivedSource(records, links)).toBe(2);
  });

  test("does not qualify a record through an additional reference or corroborating source", () => {
    const records = [{
      source_url: "https://example.com/missing",
      public_corroborating_source_url: archivedSource,
      pricing_details: { references: [{ url: archivedSource }] },
    }];
    expect(countRecordsWithArchivedSource(records, links)).toBe(0);
  });

  test("empty records and missing archive maps produce zero without inventing coverage", () => {
    expect(countRecordsWithArchivedSource([], links)).toBe(0);
    expect(countRecordsWithArchivedSource([{ source_url: "https://example.com/missing" }], {})).toBe(0);
  });
});
