import { useQuery } from "@tanstack/react-query";
import type { DesktopPhoneAccessState } from "@zeyluna/contracts";
import { useQueryUserId } from "../query/query";
import { desktopBridge } from "./desktop";

export function useDesktopPhoneAccess() {
  const userId = useQueryUserId();
  const bridge = desktopBridge()?.phoneAccess;
  const queryKey = [`user:${userId ?? ""}`, "desktopPhoneAccess"];
  const read = useQuery({
    queryKey,
    queryFn: (): Promise<DesktopPhoneAccessState | null> =>
      bridge ? bridge.state() : Promise.resolve(null),
    enabled: Boolean(bridge),
  });
  return { phoneAccess: read.data ?? null, queryKey };
}
