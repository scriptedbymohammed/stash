import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import type { ProjectImportDraft } from "../types/project-import.ts";
import {
  AIProviderRequestError,
  extractProjectImport,
  type AIProviderConfig
} from "../lib/project-import-ai.ts";
import { ProjectImportValidationError, validateProjectImport } from "../lib/project-import-contract.ts";
import { createImportedProjectData, undoImportedProjectData } from "../lib/import-project-data.ts";
import { findDuplicateProjectName } from "../lib/project-import-duplicates.ts";
import {
  getTrustedProjectImportClientAddress,
  ProjectImportRateLimitError
} from "../lib/project-import-rate-limit.ts";
import { attachProjectImportSources } from "../lib/project-import-sources.ts";

const draftFixture: ProjectImportDraft = {
  project: {
    name: "Example project",
    description: "A test project.",
    deadline: null,
    githubUrl: "https://github.com/example/project",
    liveDemoUrl: "https://example.com"
  },
  tasks: [
    {
      sourceRef: "1",
      title: "Plan",
      description: "Write the plan.",
      status: "todo",
      priority: "high",
      estimateHours: 1.5,
      startDate: null,
      dueDate: "2027-01-02",
      tags: ["planning"],
      checklist: ["List the work"],
      dependsOnTitles: [],
      links: []
    },
    {
      sourceRef: "2",
      title: "Build",
      description: "Build the project.",
      status: "todo",
      priority: "medium",
      estimateHours: null,
      startDate: null,
      dueDate: null,
      tags: [],
      checklist: [],
      dependsOnTitles: ["Plan"],
      links: []
    }
  ],
  snippets: [
    {
      title: "Example CSS",
      language: "css",
      code: "\n.app {\n  display: grid;\n}\n",
      additionalCodeBlocks: [],
      explanation: "",
      tags: [],
      sourceUrl: null
    }
  ],
  resources: [
    { kind: "reference", name: "Design", version: "", url: "https://example.com", notes: "", tags: [] }
  ],
  warnings: []
};

const config: AIProviderConfig = {
  baseUrl: "https://ai.example/v1",
  apiKey: "test-key",
  model: "gpt-oss-20b"
};

function completion(content: string): Response {
  return Response.json({ choices: [{ message: { content } }] });
}

test("validates all import sections and keeps explicit dependencies", () => {
  const result = validateProjectImport(draftFixture);
  assert.equal(result.tasks.length, 2);
  assert.deepEqual(result.tasks[1].dependsOnTitles, ["Plan"]);
  assert.equal(result.snippets.length, 1);
  assert.equal(result.snippets[0].code, "\n.app {\n  display: grid;\n}\n");
  assert.equal(result.resources.length, 1);
});

test("rejects duplicate task titles and cyclic dependencies", () => {
  const duplicate = structuredClone(draftFixture);
  duplicate.tasks[1].title = "Plan";
  assert.throws(() => validateProjectImport(duplicate), ProjectImportValidationError);

  const cyclic = structuredClone(draftFixture);
  cyclic.tasks[0].dependsOnTitles = ["Build"];
  assert.throws(() => validateProjectImport(cyclic), /cycle/);
});

test("rejects invalid dates and non-HTTP resource URLs", () => {
  const invalidDate = structuredClone(draftFixture);
  invalidDate.tasks[0].dueDate = "2027-02-30";
  assert.throws(() => validateProjectImport(invalidDate), /valid date/);

  const invalidUrl = structuredClone(draftFixture);
  invalidUrl.resources[0].url = "javascript:alert(1)";
  assert.throws(() => validateProjectImport(invalidUrl), /HTTP or HTTPS/);

  const invalidProjectUrl = structuredClone(draftFixture);
  invalidProjectUrl.project.githubUrl = "javascript:alert(1)";
  assert.throws(() => validateProjectImport(invalidProjectUrl), /Project GitHub URL must be a valid HTTP or HTTPS URL/);
});

test("uses only a valid Vercel-forwarded client IP for rate-limit identity", () => {
  const request = new Request("https://app.example/api/project-import", {
    headers: { "x-forwarded-for": "203.0.113.8, 198.51.100.4", "x-real-ip": "192.0.2.9" }
  });
  assert.equal(getTrustedProjectImportClientAddress(request, true), "203.0.113.8");
  assert.throws(
    () => getTrustedProjectImportClientAddress(request, false),
    ProjectImportRateLimitError
  );
  assert.throws(
    () => getTrustedProjectImportClientAddress(new Request("https://app.example"), true),
    ProjectImportRateLimitError
  );
  assert.throws(
    () => getTrustedProjectImportClientAddress(new Request("https://app.example", {
      headers: { "x-forwarded-for": "not-an-ip", "x-real-ip": "203.0.113.8" }
    }), true),
    ProjectImportRateLimitError
  );
});

test("maps matching task headings and overview rows to exact Markdown lines", () => {
  const markdown = [
    "# Project",
    "| # | Task |",
    "| 0 | Review &amp; Deploy |",
    "### 0. Review &amp; Deploy",
    "**Checklist**"
  ].join("\n");
  const sourced = attachProjectImportSources({
    ...draftFixture,
    tasks: [draftFixture.tasks[0], { ...draftFixture.tasks[1], title: "Review & Deploy" }]
  }, markdown);

  assert.deepEqual(sourced.tasks[1].sourceMatches, [
    { label: "Task overview", line: 3, excerpt: "| 0 | Review &amp; Deploy |" },
    { label: "Task details", line: 4, excerpt: "### 0. Review &amp; Deploy" }
  ]);
  assert.deepEqual(validateProjectImport(sourced).tasks[1].sourceMatches, sourced.tasks[1].sourceMatches);
});

test("detects duplicate project names independent of case, whitespace, and Unicode form", () => {
  assert.equal(findDuplicateProjectName("  Café  App ", ["Cafe\u0301 App"]), "Cafe\u0301 App");
  assert.equal(findDuplicateProjectName("New project", ["Existing project"]), null);
});

test("creates reversible import data without removing unrelated records", () => {
  let nextId = 0;
  const imported = createImportedProjectData(
    draftFixture,
    "2027-01-01T00:00:00.000Z",
    () => `import-${++nextId}`
  );
  assert.equal(imported.data.projects[0].githubUrl, draftFixture.project.githubUrl);
  assert.equal(imported.data.projects[0].liveDemoUrl, draftFixture.project.liveDemoUrl);
  const existingProject = {
    id: "existing-project",
    name: "Existing",
    description: "",
    color: "#000000",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z"
  };
  const existingResource = {
    id: "existing-resource",
    kind: "reference" as const,
    name: "Shared",
    version: "",
    url: "",
    notes: "",
    tags: [],
    projectIds: ["existing-project", imported.receipt.projectId],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z"
  };
  const laterSnippet = {
    ...imported.data.snippets[0],
    id: "later-snippet",
    title: "Later note"
  };
  const merged = {
    projects: [...imported.data.projects, existingProject],
    tasks: imported.data.tasks,
    snippets: [...imported.data.snippets, laterSnippet],
    resources: [...imported.data.resources, existingResource]
  };

  assert.equal(imported.data.tasks[1].dependsOn[0], imported.data.tasks[0].id);
  const undone = undoImportedProjectData(merged, imported.receipt);
  assert.deepEqual(undone.projects.map((project) => project.id), ["existing-project"]);
  assert.equal(undone.tasks.length, 0);
  assert.deepEqual(undone.snippets.map((snippet) => snippet.id), ["later-snippet"]);
  assert.equal(undone.snippets[0].projectId, null);
  assert.deepEqual(undone.resources.map((resource) => resource.id), ["existing-resource"]);
  assert.deepEqual(undone.resources[0].projectIds, ["existing-project"]);

  const withLaterTask = {
    ...merged,
    tasks: [...merged.tasks, {
      ...imported.data.tasks[0],
      id: "later-task",
      title: "Added after import"
    }]
  };
  const preserved = undoImportedProjectData(withLaterTask, imported.receipt);
  assert.equal(preserved.projects.some((project) => project.id === imported.receipt.projectId), true);
  assert.deepEqual(preserved.tasks.map((task) => task.id), ["later-task"]);
});

test("requests JSON Schema output and returns validated model data", async () => {
  const requestBodies: Array<Record<string, unknown>> = [];
  const fetcher: typeof fetch = async (_input, init) => {
    requestBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return completion(JSON.stringify(draftFixture));
  };

  const result = await extractProjectImport("# Example brief", config, fetcher);

  assert.equal(requestBodies.length, 1);
  assert.equal((requestBodies[0].response_format as { type: string }).type, "json_schema");
  assert.equal(result.project.name, "Example project");
});

test("falls back to prompt-only JSON when the provider rejects JSON Schema mode", async () => {
  const requestBodies: Array<Record<string, unknown>> = [];
  let callCount = 0;
  const fetcher: typeof fetch = async (_input, init) => {
    requestBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    callCount += 1;
    if (callCount === 1) {
      return Response.json({ error: { message: "json_schema response_format unsupported" } }, { status: 400 });
    }
    return completion(JSON.stringify(draftFixture));
  };

  const result = await extractProjectImport("# Example brief", config, fetcher);

  assert.equal(result.tasks.length, 2);
  assert.equal(requestBodies.length, 2);
  assert.equal("response_format" in requestBodies[1], false);
  const messages = requestBodies[1].messages as Array<{ content: string }>;
  assert.match(messages[1].content, /sourceRef/);
});

test("remembers a provider's JSON Schema rejection for later imports", async () => {
  const cachedConfig = { ...config, baseUrl: "https://fallback.example/v1" };
  const requestBodies: Array<Record<string, unknown>> = [];
  const fetcher: typeof fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    requestBodies.push(body);
    if ("response_format" in body) {
      return Response.json({ error: { message: "json_schema response_format unsupported" } }, { status: 400 });
    }
    return completion(JSON.stringify(draftFixture));
  };

  await extractProjectImport("# First brief", cachedConfig, fetcher);
  await extractProjectImport("# Second brief", cachedConfig, fetcher);

  assert.equal(requestBodies.length, 3);
  assert.equal("response_format" in requestBodies[0], true);
  assert.equal("response_format" in requestBodies[1], false);
  assert.equal("response_format" in requestBodies[2], false);
});

test("retries once with validation feedback when the model returns invalid JSON", async () => {
  const requestBodies: Array<Record<string, unknown>> = [];
  let callCount = 0;
  const fetcher: typeof fetch = async (_input, init) => {
    requestBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    callCount += 1;
    return callCount === 1 ? completion("not JSON") : completion(JSON.stringify(draftFixture));
  };

  const result = await extractProjectImport("# Example brief", config, fetcher);

  assert.equal(result.project.name, "Example project");
  assert.equal(requestBodies.length, 2);
  const messages = requestBodies[1].messages as Array<{ content: string }>;
  assert.match(messages[1].content, /failed validation/);
});

test("preserves the provider's payment-required status without exposing its response body", async () => {
  const fetcher: typeof fetch = async () =>
    Response.json({ error: { message: "provider billing details" } }, { status: 402 });

  await assert.rejects(
    extractProjectImport("# Example brief", config, fetcher),
    (error: unknown) =>
      error instanceof AIProviderRequestError &&
      error.statusCode === 402 &&
      error.message === "The AI provider requires active billing or available credits."
  );
});

test("reports provider request timeouts as gateway timeouts", async () => {
  const fetcher: typeof fetch = async () => {
    throw new DOMException("The request timed out.", "TimeoutError");
  };

  await assert.rejects(
    extractProjectImport("# Example brief", config, fetcher),
    (error: unknown) =>
      error instanceof AIProviderRequestError &&
      error.statusCode === 504 &&
      error.message === "The AI provider took too long to respond. Please try again."
  );
});

test("sends the real Mudabbir brief and validates the expected import totals", async () => {
  const taskData = [
    ["Project Setup", "high", 1, "2027-01-02", 5],
    ["Layout Grid", "high", 2, "2027-01-02", 4],
    ["Sidebar", "high", 2, "2027-01-02", 5],
    ["Header", "high", 1.5, "2027-01-03", 4],
    ["Stats Cards", "high", 1, "2027-01-03", 3],
    ["Recent Activities", "medium", 1.5, "2027-01-03", 4],
    ["Transactions Table", "medium", 2.5, "2027-01-04", 6],
    ["Monthly Bills", "medium", 1.5, "2027-01-04", 4],
    ["Budget Overview", "medium", 2, "2027-01-05", 4],
    ["Income vs Expenses Chart", "medium", 1.5, "2027-01-05", 3],
    ["Account Summary", "low", 1, "2027-01-05", 3],
    ["Payment Methods", "high", 2, "2027-01-06", 4],
    ["Card Flip (Bonus)", "low", 1.5, "2027-01-06", 6],
    ["Responsive", "high", 3, "2027-01-07", 6],
    ["Review & Deploy", "high", 1.5, "2027-01-08", 6]
  ] as const;
  const sampleDraft: ProjectImportDraft = {
    ...draftFixture,
    project: {
      name: "Mudabbir Dashboard",
      description: "Arabic finance dashboard using CSS Grid.",
      deadline: null,
      githubUrl: "",
      liveDemoUrl: "https://mudabbir.vercel.app/"
    },
    tasks: taskData.map(([title, priority, estimateHours, dueDate, checklistCount], index) => ({
      sourceRef: String(index),
      title,
      description: "",
      status: "todo",
      priority,
      estimateHours,
      startDate: null,
      dueDate,
      tags: [],
      checklist: Array.from({ length: checklistCount }, (_, itemIndex) => `Checklist item ${itemIndex + 1}`),
      dependsOnTitles: [],
      links: []
    })),
    resources: [
      { kind: "reference", name: "Design", version: "", url: "https://mudabbir.vercel.app/", notes: "", tags: [] },
      { kind: "reference", name: "Images", version: "", url: "https://tinyurl.com/task5-images", notes: "", tags: [] }
    ],
    warnings: ["Project deadline is still TBD."]
  };
  const markdown = await readFile(new URL("../mudabbir-dashboard.md", import.meta.url), "utf8");
  let prompt = "";
  const fetcher: typeof fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as {
      messages: Array<{ content: string }>;
    };
    prompt = body.messages[1].content;
    return completion(JSON.stringify(sampleDraft));
  };

  const result = await extractProjectImport(markdown, config, fetcher);

  assert.match(prompt, /Mudabbir Dashboard/);
  assert.match(prompt, /Deadline: TBD/);
  assert.equal(result.project.name, "Mudabbir Dashboard");
  assert.equal(result.tasks.length, 15);
  assert.equal(result.tasks.reduce((sum, task) => sum + (task.estimateHours ?? 0), 0), 25.5);
  assert.equal(result.tasks.reduce((sum, task) => sum + task.checklist.length, 0), 67);
  assert.equal(result.resources.length, 2);
  assert.equal(result.tasks[0].sourceMatches?.some((source) => source.label === "Task details"), true);
});
