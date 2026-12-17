import { Effect, Layer } from "effect";

import { textOutputLayer } from "../shared/output/output.layer.ts";
import { Output } from "../shared/output/output.service.ts";

/**
 * Wrapper over the shared text output layer for the machine-format flag (`-o
 * json|yaml|toml|env`) that suppresses only the transient progress UI (`task`/`progress`),
 * since a live spinner would write ANSI escapes to stdout and corrupt the machine payload the
 * handler writes via `output.raw`. Warnings go to stderr for the same reason: the text layer
 * renders them on stdout, where a warning raised below the handler (such as the TLS downgrade
 * notice from the database connection) would land ahead of the payload. Everything else
 * delegates to the text layer unchanged, so stdout stays parseable.
 */
export const quietProgressTextOutputLayer = Layer.effect(
  Output,
  Effect.gen(function* () {
    const base = yield* Output;
    return Output.of({
      ...base,
      warn: (message: string) => base.raw(`${message}\n`, "stderr"),
      task: () =>
        Effect.succeed({
          message: () => Effect.void,
          succeed: () => Effect.void,
          fail: () => Effect.void,
          info: () => Effect.void,
          cancel: () => Effect.void,
          clear: Effect.void,
        }),
      progress: () =>
        Effect.succeed({
          start: () => Effect.void,
          advance: () => Effect.void,
          message: () => Effect.void,
          stop: () => Effect.void,
        }),
    });
  }),
).pipe(Layer.provide(textOutputLayer));
