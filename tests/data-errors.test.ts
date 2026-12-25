import { expect, it } from "vitest";
import { parseDataFile } from "../core/data";

const error = (path: string, text: string) => {
  const r = parseDataFile(path, text);
  return r.ok ? "" : r.error;
};

it("says where a data file broke and never quotes what it holds", () => {
  expect(error("prod.json", 'DB_PASSWORD=hunter2')).toBe("prod.json is not valid JSON");
  expect(error("a.json", '{\n  "a": 1,\n}')).toBe("a.json is not valid JSON: something is off at line 3, column 1");
  expect(error("a.json", '{"a": [1, 2')).toMatch(/^a\.json is not valid JSON: (it ends too early|something is off at line 1, column 12)$/);
  expect(error("runs.jsonl", '{"a":1}\n\n{"key": hunter2}')).toBe("runs.jsonl is not valid JSONL: line 3 can't be read");
  expect(error("a.json", '{"token": hunter2}')).not.toContain("hunter");
});
