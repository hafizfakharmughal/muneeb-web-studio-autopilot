export type Report = {
  taskId: string;
  agent: string;
  whatItDid: string;
  result: unknown;
  attempts: number;
  timeTakenMs: number;
  links: string[];
};
export function makeReport(p: Omit<Report, "timeTakenMs"> & { start: number }): Report {
  return {
    taskId: p.taskId,
    agent: p.agent,
    whatItDid: p.whatItDid,
    result: p.result,
    attempts: p.attempts,
    timeTakenMs: Date.now() - p.start,
    links: p.links,
  };
}
