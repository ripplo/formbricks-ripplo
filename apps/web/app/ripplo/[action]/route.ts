import { createAuthenticationHandler, createStateSourceHandler } from "@ripplo/testing/nextjs";
import { env } from "@/lib/env";
import { appStateEngine, userAuthenticationEngine } from "@/lib/ripplo/engine";

const enabled = env.ENABLE_RIPPLO_TESTING === "true";

const stateSource = createStateSourceHandler({ enabled, engine: appStateEngine });
const authentication = createAuthenticationHandler({ enabled, engines: [userAuthenticationEngine] });

export const PUT = async (request: Request): Promise<Response> => {
  const stateSourceResponse = await stateSource(request);
  if (stateSourceResponse.status !== 404) return stateSourceResponse;

  return authentication(request);
};
