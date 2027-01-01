import { api, ApiError, type Finished } from "./api";
import { useSaved } from "./store";

let sending: Promise<Finished | null> | null = null;
/** Sends the saved run. Returns null if there is none or the server refused it; throws if it should be retried. */
export function submitPending(): Promise<Finished | null> {
  sending ??= (async () => {
    const run = useSaved.getState().pending;
    if (!run) return null;
    const clear = () => { if (useSaved.getState().pending?.id === run.id) useSaved.setState({ pending: null }); };
    try {
      const result = await api.finish(run.id, run.flaps);
      clear();
      return result;
    } catch (e) {
      // Refused for good (already saved, not verified, not found): retrying cannot help.
      if (e instanceof ApiError && [400, 404, 409].includes(e.status)) { clear(); return null; }
      throw e;
    }
  })().finally(() => { sending = null; });
  return sending;
}
