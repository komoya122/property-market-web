import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAustraliaTopoJson } from "@/lib/geo/topojsonLoader";

describe("Australia TopoJSON map loader", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("projects residential SAL shapes against complete boundaries for eight states", async () => {
    const [suburbTopology, stateTopology] = await Promise.all([
      fs.readFile(
        path.join(
          process.cwd(),
          "public",
          "data",
          "geo",
          "australia_suburbs.topojson",
        ),
        "utf8",
      ),
      fs.readFile(
        path.join(
          process.cwd(),
          "public",
          "data",
          "geo",
          "australia_states.topojson",
        ),
        "utf8",
      ),
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) =>
        new Response(
          String(input).includes("australia_states")
            ? stateTopology
            : suburbTopology,
          { status: 200 },
        ),
      ),
    );

    const map = await loadAustraliaTopoJson();

    expect(map.suburbs).toHaveLength(10_376);
    expect(map.states.map((state) => state.id).sort()).toEqual([
      "ACT",
      "NSW",
      "NT",
      "QLD",
      "SA",
      "TAS",
      "VIC",
      "WA",
    ]);
    expect(map.capitals).toHaveLength(8);
    expect(map.suburbs.find((suburb) => suburb.id === "13167")).toMatchObject({
      name: "Parramatta",
      stateCode: "NSW",
    });
    expect(map.suburbs.every((suburb) => suburb.path.length > 0)).toBe(true);
    expect(map.states.every((state) => state.path.length > 0)).toBe(true);
    expect(map.suburbs.every((suburb) => (
      Number.isFinite(suburb.bounds[0][0]) &&
      Number.isFinite(suburb.bounds[0][1]) &&
      Number.isFinite(suburb.bounds[1][0]) &&
      Number.isFinite(suburb.bounds[1][1])
    ))).toBe(true);
    expect(map.states.every((state) => (
      Number.isFinite(state.bounds[0][0]) &&
      Number.isFinite(state.bounds[0][1]) &&
      Number.isFinite(state.bounds[1][0]) &&
      Number.isFinite(state.bounds[1][1])
    ))).toBe(true);
  }, 15_000);

  it("surfaces boundary loading failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    );

    await expect(loadAustraliaTopoJson()).rejects.toThrow(
      "Could not load Australia boundaries (404)",
    );
  });
});
