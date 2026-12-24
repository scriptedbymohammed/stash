"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  useContext,
  useCallback,
  useMemo,
  useSyncExternalStore
} from "react";
import { AppData, Project, ProjectResource, Snippet, Task } from "@/types";
import {
  getAppDataSnapshot,
  getServerAppDataSnapshot,
  subscribeToAppData,
  updateAppData
} from "@/lib/storage";

type Action =
  | { type: "load"; data: AppData }
  | { type: "project/add"; project: Project }
  | { type: "project/update"; project: Project }
  | { type: "project/delete"; id: string }
  | { type: "task/add"; task: Task }
  | { type: "task/update"; task: Task }
  | { type: "task/delete"; id: string }
  | { type: "snippet/add"; snippet: Snippet }
  | { type: "snippet/update"; snippet: Snippet }
  | { type: "snippet/delete"; id: string }
  | { type: "resource/add"; resource: ProjectResource }
  | { type: "resource/update"; resource: ProjectResource }
  | { type: "resource/delete"; id: string };

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case "load":
      return action.data;
    case "project/add":
      return { ...state, projects: [action.project, ...state.projects] };
    case "project/update":
      return {
        ...state,
        projects: state.projects.map((item) =>
          item.id === action.project.id ? action.project : item
        )
      };
    case "project/delete":
      return {
        ...state,
        projects: state.projects.filter((item) => item.id !== action.id),
        tasks: state.tasks.filter((item) => item.projectId !== action.id),
        snippets: state.snippets.filter((item) => item.projectId !== action.id),
        resources: state.resources.map((item) => ({
          ...item,
          projectIds: item.projectIds.filter((projectId) => projectId !== action.id)
        }))
      };
    case "task/add":
      return { ...state, tasks: [action.task, ...state.tasks] };
    case "task/update":
      return {
        ...state,
        tasks: state.tasks.map((item) =>
          item.id === action.task.id ? action.task : item
        )
      };
    case "task/delete":
      return {
        ...state,
        tasks: state.tasks.filter((item) => item.id !== action.id)
          .map((item) => ({ ...item, dependsOn: item.dependsOn.filter((id) => id !== action.id) }))
      };
    case "snippet/add":
      return { ...state, snippets: [action.snippet, ...state.snippets] };
    case "snippet/update":
      return {
        ...state,
        snippets: state.snippets.map((item) =>
          item.id === action.snippet.id ? action.snippet : item
        )
      };
    case "snippet/delete":
      return {
        ...state,
        snippets: state.snippets.filter((item) => item.id !== action.id)
      };
    case "resource/add":
      return { ...state, resources: [action.resource, ...state.resources] };
    case "resource/update":
      return {
        ...state,
        resources: state.resources.map((item) =>
          item.id === action.resource.id ? action.resource : item
        )
      };
    case "resource/delete":
      return {
        ...state,
        resources: state.resources.filter((item) => item.id !== action.id)
      };
  }
}

interface AppDataContextValue extends AppData {
  dispatch: Dispatch<Action>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const data = useSyncExternalStore(
    subscribeToAppData,
    getAppDataSnapshot,
    getServerAppDataSnapshot
  );
  const dispatch = useCallback<Dispatch<Action>>(
    (action) => updateAppData((current) => reducer(current, action)),
    []
  );
  const value = useMemo(() => ({ ...data, dispatch }), [data, dispatch]);
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) throw new Error("useAppData must be used within AppDataProvider.");
  return context;
}
