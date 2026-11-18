declare module "mapshaper" {
  export function runCommands(
    commands: string,
    callback?: (err: Error | null, output?: unknown) => void,
  ): Promise<unknown>;
  export function applyCommands(
    commands: string,
    dataset: unknown,
    callback?: (err: Error | null, output?: unknown) => void,
  ): Promise<unknown>;

  const mapshaper: {
    runCommands: typeof runCommands;
    applyCommands: typeof applyCommands;
  };
  export default mapshaper;
}

