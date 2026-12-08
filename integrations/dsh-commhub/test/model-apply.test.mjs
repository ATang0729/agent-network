import assert from "node:assert/strict";
import test from "node:test";
import { resolveModelTarget } from "../src/model-apply.mjs";

const llm = (providers) => ({
  async listProviders() { return Object.keys(providers).map((id) => ({ id, name: id })); },
  async listModels(provider) {
    if (!(provider in providers)) throw new Error(`unknown provider ${provider}`);
    return providers[provider].map((id) => ({ id }));
  },
});

test("keeps the current provider when it offers the model", async () => {
  const target = await resolveModelTarget(llm({ a: ["m1"], b: ["m2"] }), "a", "m1");
  assert.deepEqual(target, { provider: "a", model: "m1" });
});

test("switches to the single provider that offers the model", async () => {
  const target = await resolveModelTarget(llm({ a: ["m1"], b: ["m2"] }), "a", "m2");
  assert.deepEqual(target, { provider: "b", model: "m2" });
});

test("rejects a model no provider offers", async () => {
  await assert.rejects(() => resolveModelTarget(llm({ a: ["m1"] }), "a", "nope"), /not available in any configured provider/);
});

test("refuses to guess when several providers offer the model", async () => {
  await assert.rejects(
    () => resolveModelTarget(llm({ a: ["m1"], b: ["m1"], c: ["m3"] }), "c", "m1"),
    /more than one provider \(a, b\)/,
  );
});

test("treats a broken provider listing as not offering the model", async () => {
  const broken = {
    async listProviders() { return [{ id: "a", name: "a" }, { id: "b", name: "b" }]; },
    async listModels(provider) {
      if (provider === "a") return [{ id: "m1" }];
      throw new Error("adapter exploded");
    },
  };
  assert.deepEqual(await resolveModelTarget(broken, "a", "m1"), { provider: "a", model: "m1" });
});

test("rejects an empty model id", async () => {
  await assert.rejects(() => resolveModelTarget(llm({ a: ["m1"] }), "a", "  "), /model patch is empty/);
});
