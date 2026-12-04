import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
function lastRouteId(path: string) {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
  const matches = router.matchRoutes(path);
  const last = matches.at(-1);
  return last && last.routeId !== rootRouteId ? last.routeId : undefined;
}

describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("lands on the overview dashboard for both workspaces", () => {
    expect(lastRouteId("/")).toBe("/");
    expect(lastRouteId("/workspace")).toBe("/_authenticated/workspace/");
  });

  it("serves the employee directory from its own address", () => {
    expect(lastRouteId("/employees")).toBe("/employees/");
    expect(lastRouteId("/workspace/employees")).toBe("/_authenticated/workspace/employees/");
  });

  it("keeps the retired overview addresses matched for redirect", () => {
    expect(lastRouteId("/overview")).toBe("/overview");
    expect(lastRouteId("/workspace/overview")).toBe("/_authenticated/workspace/overview");
  });
});
