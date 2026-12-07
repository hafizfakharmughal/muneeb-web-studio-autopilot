const MAX_CALLS = Number(process.env.MAX_MODEL_CALLS_PER_TASK ?? 20);
const MAX_TIME_MS = Number(process.env.MAX_TASK_TIME_MS ?? 300000);
export function checkCostCap(modelCalls: number, startTime: number) {
  if (modelCalls >= MAX_CALLS) throw new Error("max model calls reached");
  if (Date.now() - startTime >= MAX_TIME_MS) throw new Error("max task time reached");
}
