import NodeCache from "node-cache";

export const cache = new NodeCache({ stdTTL: 60 });
export const hubsKey = "hubs:all";
// A query that started before a write must not refill the cache with stale hubs.
export let hubsVersion = 0;
export function invalidateHubs() {
  hubsVersion++;
  cache.del(hubsKey);
}
