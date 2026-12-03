import { queryOptions } from "@tanstack/react-query";
import { demoEmployees, demoSummary, filterDemo } from "./demo";
import {
  listEmployees,
  getSummary,
  getEmployee,
  getTerminationReport,
} from "./workforce.functions";
import { listAdminUsers, getMyAccessRequest } from "./users.functions";
import type { Filters } from "./model";
export const employeesOptions = (demo: boolean, filters: Filters) =>
  queryOptions({
    queryKey: ["employees", demo, filters],
    queryFn: () => (demo ? Promise.resolve(filterDemo(filters)) : listEmployees({ data: filters })),
    staleTime: 30_000,
  });
export const summaryOptions = (demo: boolean) =>
  queryOptions({
    queryKey: ["summary", demo],
    queryFn: () => (demo ? Promise.resolve(demoSummary) : getSummary()),
    staleTime: 30_000,
  });
export const profileOptions = (demo: boolean, id: string) =>
  queryOptions({
    queryKey: ["employee", demo, id],
    queryFn: async () => {
      if (!demo) return getEmployee({ data: id });
      const employee = demoEmployees.find((e) => e.id === id);
      if (!employee) throw new Error("Employee not found");
      return { employee, history: [], termination: null };
    },
  });

export const terminationReportOptions = (demo: boolean) =>
  queryOptions({
    queryKey: ["termination-report", demo],
    queryFn: () =>
      demo ? Promise.resolve({ months: [], departments: [] }) : getTerminationReport(),
    staleTime: 30_000,
  });

export const adminUsersOptions = () =>
  queryOptions({
    queryKey: ["admin-users"],
    queryFn: () => listAdminUsers(),
    staleTime: 15_000,
  });

export const myAccessRequestOptions = () =>
  queryOptions({
    queryKey: ["my-access-request"],
    queryFn: () => getMyAccessRequest(),
  });
