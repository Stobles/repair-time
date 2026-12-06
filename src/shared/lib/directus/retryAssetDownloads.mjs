// @ts-check
import { setTimeout as delay } from "node:timers/promises";

const maxAttempts = 3;
const attemptTimeoutMs = 20_000;
const retryDelayMs = 500;

/** @typedef {Error & { code?: string, socket?: { bytesRead?: number } }} NetworkError */

/**
 * @param {typeof fetch} fetchOriginal
 * @param {URL} assetsUrl
 * @param {Pick<import("astro").AstroIntegrationLogger, "info" | "warn">} logger
 * @returns {typeof fetch}
 */
export function createDirectusAssetFetch(fetchOriginal, assetsUrl, logger) {
  return async (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const method = init?.method ?? request?.method ?? "GET";
    const url = URL.parse(request?.url ?? input.toString());
    if (
      method.toUpperCase() !== "GET" || url?.origin !== assetsUrl.origin ||
      !url.pathname.startsWith(assetsUrl.pathname) || url.username || url.password
    ) {
      return fetchOriginal(input, init);
    }

    const filename = url.pathname.slice(assetsUrl.pathname.length);
    if (!filename || filename.includes("/")) return fetchOriginal(input, init);

    const callerSignal = init?.signal === null ? undefined : init?.signal ?? request?.signal;
    for (let attempt = 1; ; attempt++) {
      callerSignal?.throwIfAborted();
      const controller = new AbortController();
      const timeout = setTimeout(() => {
        controller.abort(new DOMException("Image download timed out", "TimeoutError"));
      }, attemptTimeoutMs);
      const signal = callerSignal ? AbortSignal.any([callerSignal, controller.signal]) : controller.signal;

      let response;
      try {
        response = await fetchOriginal(input, { ...init, signal });
        if (response.ok && response.body) {
          // Drain one copy so a socket failure during body reads retries the entire GET.
          await response.clone().body?.pipeTo(new WritableStream());
          if (attempt > 1) logger.info(`Downloaded ${url.pathname} on attempt ${attempt}/${maxAttempts}`);
        }
        return response;
      } catch (error) {
        if (callerSignal?.aborted || (!(error instanceof TypeError) && !controller.signal.aborted)) throw error;

        const cause = /** @type {NetworkError | undefined} */ (error instanceof Error ? error.cause : undefined);
        const details = JSON.stringify({
          error: error instanceof Error ? error.message : String(error),
          status: response?.status,
          contentLength: response?.headers.get("content-length") ?? undefined,
          cause: cause?.message,
          code: cause?.code,
          socketBytesRead: cause?.socket?.bytesRead,
        });
        const next = attempt < maxAttempts ? "retrying" : "giving up";
        logger.warn(`Download ${url.pathname} failed on attempt ${attempt}/${maxAttempts}, ${next}. ${details}`);
        if (attempt === maxAttempts) throw error;
      } finally {
        clearTimeout(timeout);
      }

      await delay(retryDelayMs * attempt, undefined, { signal: callerSignal });
    }
  };
}
