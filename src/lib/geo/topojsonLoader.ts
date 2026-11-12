import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

const STATE_NAMES: Record<string, { code: string; name: string }> = {
  "1": { code: "NSW", name: "New South Wales" },
  "2": { code: "VIC", name: "Victoria" },
  "3": { code: "QLD", name: "Queensland" },
  "4": { code: "SA", name: "South Australia" },
  "5": { code: "WA", name: "Western Australia" },
  "6": { code: "TAS", name: "Tasmania" },
  "7": { code: "NT", name: "Northern Territory" },
  "8": { code: "ACT", name: "Australian Capital Territory" },
};

interface SalProperties {
  sal_code_2021: string;
  suburb_name: string;
  state_code: string;
  centroid_lat: number;
  centroid_lon: number;
}

interface StateProperties {
  state_code: string;
}

export interface MapSuburbFeature {
  id: string;
  name: string;
  state: string;
  stateCode: string;
  path: string;
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
}

export interface MapStateFeature {
  id: string;
  name: string;
  path: string;
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
}

export interface MapCapitalFeature {
  stateCode: string;
  name: string;
  coordinates: [number, number];
}

export interface AustraliaMapData {
  suburbs: MapSuburbFeature[];
  states: MapStateFeature[];
  capitals: MapCapitalFeature[];
}

type SalTopology = Topology<Record<string, GeometryCollection<SalProperties>>>;
type StateTopology = Topology<
  Record<string, GeometryCollection<StateProperties>>
>;

export async function loadAustraliaTopoJson(): Promise<AustraliaMapData> {
  const [suburbsResponse, statesResponse] = await Promise.all([
    fetch("/data/geo/australia_suburbs.topojson"),
    fetch("/data/geo/australia_states.topojson"),
  ]);
  if (!suburbsResponse.ok) {
    throw new Error(
      `Could not load Australia boundaries (${suburbsResponse.status})`,
    );
  }
  if (!statesResponse.ok) {
    throw new Error(
      `Could not load Australia state boundaries (${statesResponse.status})`,
    );
  }

  const [topology, stateTopology] = (await Promise.all([
    suburbsResponse.json(),
    statesResponse.json(),
  ])) as [SalTopology, StateTopology];
  const geometryCollection = Object.values(topology.objects).find(
    (object): object is GeometryCollection<SalProperties> =>
      object.type === "GeometryCollection",
  );
  if (!geometryCollection) {
    throw new Error("Australia TopoJSON does not contain a geometry collection");
  }
  const stateCollection = Object.values(stateTopology.objects).find(
    (object): object is GeometryCollection<StateProperties> =>
      object.type === "GeometryCollection",
  );
  if (!stateCollection) {
    throw new Error(
      "Australia state TopoJSON does not contain a geometry collection",
    );
  }

  const geoJson = feature(topology, geometryCollection);
  const mapFeatures = {
    ...geoJson,
    features: geoJson.features.filter((item) => {
      const stateCode = String(item.properties?.state_code ?? "");
      return STATE_NAMES[stateCode] !== undefined;
    }),
  };
  const stateGeoJson = feature(stateTopology, stateCollection);
  stateGeoJson.features = stateGeoJson.features.filter((item) => {
    const stateCode = String(item.properties?.state_code ?? "");
    return STATE_NAMES[stateCode] !== undefined;
  });
  const projection = geoMercator().fitExtent(
    [
      [18, 18],
      [862, 682],
    ],
    stateGeoJson,
  );
  const pathGenerator = geoPath(projection);

  const states = stateGeoJson.features
    .map((item) => {
      const state = STATE_NAMES[String(item.properties?.state_code ?? "")];
      if (!state) return null;

      const path = pathGenerator(item);
      if (!path) return null;

      return {
        id: state.code,
        name: state.name,
        path,
        centroid: pathGenerator.centroid(item) as [number, number],
        bounds: pathGenerator.bounds(item) as [[number, number], [number, number]],
      };
    })
    .filter((state): state is MapStateFeature => state !== null);

  const suburbs = mapFeatures.features
    .map((item) => {
      const properties = item.properties;
      if (!properties) return null;

      const state = STATE_NAMES[String(properties.state_code)];
      const path = pathGenerator(item);
      const centroid = pathGenerator.centroid(item) as [number, number];
      if (!state || !path || !Number.isFinite(centroid[0])) return null;

      return {
        id: String(properties.sal_code_2021),
        name: String(properties.suburb_name),
        state: state.name,
        stateCode: state.code,
        path,
        centroid,
        bounds: pathGenerator.bounds(item) as [[number, number], [number, number]],
      };
    })
    .filter((suburb): suburb is MapSuburbFeature => suburb !== null);

  const capitalLocations: Array<{
    stateCode: string;
    name: string;
    coordinates: [number, number];
  }> = [
    { stateCode: "NSW", name: "Sydney", coordinates: [151.2093, -33.8688] },
    { stateCode: "VIC", name: "Melbourne", coordinates: [144.9631, -37.8136] },
    { stateCode: "QLD", name: "Brisbane", coordinates: [153.0251, -27.4698] },
    { stateCode: "WA", name: "Perth", coordinates: [115.8605, -31.9505] },
    { stateCode: "SA", name: "Adelaide", coordinates: [138.6007, -34.9285] },
    { stateCode: "TAS", name: "Hobart", coordinates: [147.3272, -42.8821] },
    { stateCode: "ACT", name: "Canberra", coordinates: [149.1300, -35.2809] },
    { stateCode: "NT", name: "Darwin", coordinates: [130.8456, -12.4634] },
  ];
  const capitals = capitalLocations.flatMap((capital) => {
    const projected = projection(capital.coordinates);
    return projected
      ? [{ ...capital, coordinates: projected as [number, number] }]
      : [];
  });

  return { suburbs, states, capitals };
}
