export type LatestSearchOutcome =
  | "applied"
  | "obsolete"
  | "error";

export function createLatestRemoteSearch<
  TQuery,
  TResult,
>() {
  let generation = 0;

  return {
    invalidate(): void {
      generation++;
    },

    async run(
      query: TQuery,
      request: (query: TQuery) => Promise<TResult>,
      onResult: (result: TResult) => void,
      onError: (error: unknown) => void,
    ): Promise<LatestSearchOutcome> {
      const token = ++generation;

      let value: TResult;

      try {
        value = await request(query);
      } catch (error) {
        if (token !== generation) {
          return "obsolete";
        }

        onError(error);

        return "error";
      }

      if (token !== generation) {
        return "obsolete";
      }

      onResult(value);

      return "applied";
    },
  };
}