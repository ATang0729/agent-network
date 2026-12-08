// Model-only App config patches carry an id but no provider. The previous
// implementation validated the id against the node's *current* provider and
// rejected everything else, so a model the user picked from another configured
// route (the App lists all of them) could never be applied. Resolve the
// provider from the model id instead: keep the current route when it offers the
// id, otherwise switch to the single route that does, and refuse ambiguity
// rather than guessing which credential should pay for the call.
export async function resolveModelTarget(llm, currentProvider, requestedModel) {
  const model = String(requestedModel ?? "").trim();
  if (!model) throw new Error("model patch is empty");
  const offers = async (provider) => {
    try {
      const models = await llm.listModels(provider);
      return Array.isArray(models) && models.some((row) => row.id === model);
    } catch {
      return false;
    }
  };
  if (currentProvider && await offers(currentProvider)) return { provider: currentProvider, model };
  const candidates = [];
  for (const provider of await llm.listProviders()) {
    if (!provider?.id || provider.id === currentProvider) continue;
    if (await offers(provider.id)) candidates.push(provider.id);
  }
  if (candidates.length === 1) return { provider: candidates[0], model };
  if (candidates.length === 0) throw new Error(`model ${model} is not available in any configured provider`);
  throw new Error(`model ${model} is offered by more than one provider (${candidates.join(", ")}); refusing to guess`);
}
