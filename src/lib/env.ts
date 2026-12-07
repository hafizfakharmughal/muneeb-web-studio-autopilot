// Central env access. Never log values.
export const env = {
  dryRun: process.env.DRY_RUN !== "false",
  dailyCap: Number(process.env.DAILY_NEW_CONTACT_CAP ?? 15),
};
