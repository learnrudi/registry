import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(import.meta.dirname, "..");
const contextScript = path.join(
  repoRoot,
  "catalog/skills/rudi-context-gardener/scripts/audit-agent-context.mjs"
);
const canvasBuildScript = path.join(
  repoRoot,
  "catalog/skills/rudi-decision-frontier/scripts/build-decision-canvas.mjs"
);
const canvasVerifyScript = path.join(
  repoRoot,
  "catalog/skills/rudi-decision-frontier/scripts/verify-decision-canvas.mjs"
);

let tmpDir: string;

async function writeText(file: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
}

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "rudi-portable-skills-"));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

describe("RUDI Context Gardener", () => {
  it("audits durable instruction files without traversing ignored directories", async () => {
    const repeatedRule =
      "Validate every external input at the system boundary and record explicit failure behavior before implementation.";
    await writeText(
      path.join(tmpDir, "AGENTS.md"),
      [
        "# Repository Instructions",
        "",
        repeatedRule,
        "",
        "## Deployment Workflow",
        "",
        "Use /goal and .codex/config.toml for every deployment operation.",
        ...Array.from({ length: 410 }, (_, index) => `Durable instruction ${index + 1}.`),
      ].join("\n")
    );
    await writeText(
      path.join(tmpDir, "packages/demo/CLAUDE.md"),
      `# Package Instructions\n\n${repeatedRule}\n`
    );
    await writeText(
      path.join(tmpDir, "node_modules/noisy/AGENTS.md"),
      "# This file must not be scanned\n"
    );

    const { stdout } = await execFileAsync("node", [
      contextScript,
      "--root",
      tmpDir,
      "--format",
      "json",
    ]);
    const report = JSON.parse(stdout);

    expect(report.summary.filesScanned).toBe(2);
    expect(report.files.map((file: { path: string }) => file.path)).toEqual([
      "AGENTS.md",
      "packages/demo/CLAUDE.md",
    ]);
    expect(report.duplicateBlocks).toHaveLength(1);
    expect(report.duplicateBlocks[0].files).toEqual([
      "AGENTS.md",
      "packages/demo/CLAUDE.md",
    ]);
    expect(report.signals.largeAlwaysLoadedFiles).toEqual(["AGENTS.md"]);
    expect(report.signals.hostSpecificReferences[0]).toMatchObject({
      file: "AGENTS.md",
    });
    expect(report.signals.conditionalWorkflowCandidates[0]).toMatchObject({
      file: "AGENTS.md",
      heading: "Deployment Workflow",
    });
  });

  it("rejects a missing audit root", async () => {
    await expect(
      execFileAsync("node", [contextScript, "--root", path.join(tmpDir, "missing")])
    ).rejects.toMatchObject({ code: 1 });
  });
});

describe("RUDI Decision Canvas", () => {
  it("builds and verifies a self-contained escaped decision artifact", async () => {
    const specPath = path.join(tmpDir, "decision.json");
    const outputPath = path.join(tmpDir, "decision.html");
    await writeText(
      specPath,
      JSON.stringify({
        title: "Choose <script>alert('bad')</script>",
        context: "Select the safest implementation boundary.",
        constraints: ["No external network dependencies"],
        options: [
          {
            id: "portable-skill",
            label: "Portable skill",
            summary: "Use one host-neutral workflow.",
            pros: ["Works in Codex and Claude"],
            cons: ["Uses host fallbacks"],
            recommended: true,
          },
          {
            id: "new-stack",
            label: "New stack",
            summary: "Add a persistent MCP service.",
            risks: ["Duplicates existing state ownership"],
          },
        ],
        decisions: [
          {
            id: "package-boundary",
            prompt: "Which package boundary should we use?",
            choices: [
              { id: "skill", label: "Skill" },
              { id: "stack", label: "Stack" },
            ],
          },
        ],
        theme: {
          accent: "#7c3aed",
          background: "#f8fafc",
          surface: "#ffffff",
          text: "#172033",
        },
      })
    );

    await execFileAsync("node", [
      canvasBuildScript,
      "--input",
      specPath,
      "--output",
      outputPath,
    ]);
    const html = await fs.readFile(outputPath, "utf8");

    expect(html).toContain("data-rudi-decision-canvas=\"1\"");
    expect(html).toContain("Choose &lt;script&gt;alert(&#39;bad&#39;)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert('bad')</script>");
    expect(html).not.toMatch(/https?:\/\//);

    const { stdout } = await execFileAsync("node", [
      canvasVerifyScript,
      "--input",
      outputPath,
      "--format",
      "json",
    ]);
    expect(JSON.parse(stdout)).toMatchObject({
      valid: true,
      title: "Choose <script>alert('bad')</script>",
      optionCount: 2,
      decisionCount: 1,
    });

    await expect(
      execFileAsync("node", [
        canvasBuildScript,
        "--input",
        specPath,
        "--output",
        outputPath,
      ])
    ).rejects.toMatchObject({ code: 1 });
  });

  it("rejects duplicate option identifiers", async () => {
    const specPath = path.join(tmpDir, "invalid-decision.json");
    await writeText(
      specPath,
      JSON.stringify({
        title: "Invalid",
        options: [
          { id: "duplicate", label: "One" },
          { id: "duplicate", label: "Two" },
        ],
        decisions: [],
      })
    );

    await expect(
      execFileAsync("node", [
        canvasBuildScript,
        "--input",
        specPath,
        "--output",
        path.join(tmpDir, "invalid.html"),
      ])
    ).rejects.toMatchObject({ code: 1 });
  });
});

describe("portable skill contracts", () => {
  it.each([
    ["rudi-decision-frontier", "decision-record", "promot"],
    ["rudi-decision-frontier", "rudi-prototype", "throwaway"],
    ["rudi-decision-frontier", "rudi-stakeholder-questionnaire", "unknown"],
    ["rudi-code-review", "formal-assessment", "Proof"],
    ["handoff", "rudi-human-runbook", "secret"],
    ["publish-task-changes", "publication", "explicitly requested"],
  ])("bundles the bounded %s / %s workflow", async (parent, mode, signal) => {
    const folder = path.join(repoRoot, "catalog/skills", parent);
    const entry = await fs.readFile(path.join(folder, "SKILL.md"), "utf8");
    const procedure = await fs.readFile(path.join(folder, "references", mode + ".md"), "utf8");
    expect(entry).toContain(`references/${mode}.md`);
    expect(procedure).not.toContain("[TODO");
    expect(procedure).not.toMatch(/mcp__rudi__|spawn_agent|\/goal|\/review/);
    expect(procedure).toContain("## Authority Boundaries");
    expect(procedure).toContain("## Host Adaptation");
    expect(procedure).toMatch(new RegExp(signal, "i"));
  });

  it("documents Decision Frontier record introduction revisions for durable authoring", async () => {
    const [skill, contract] = await Promise.all([
      fs.readFile(
        path.join(repoRoot, "catalog/skills/rudi-decision-frontier/SKILL.md"),
        "utf8"
      ),
      fs.readFile(
        path.join(
          repoRoot,
          "catalog/skills/rudi-decision-frontier/references/frontier-contract.md"
        ),
        "utf8"
      ),
    ]);

    expect(skill).toContain("introducedAtFrontierRevision");
    expect(contract).toContain("introducedAtFrontierRevision");
    expect(contract).toMatch(/missing.*revision 1/is);
  });

  it("keeps planning in chat and gates implementation, documentation and dispatch", async () => {
    const skill = await fs.readFile(
      path.join(repoRoot, "catalog/skills/rudi-decision-frontier/SKILL.md"), "utf8"
    );
    expect(skill).toMatch(/planning read-only/i);
    expect(skill).toMatch(/stop after the plan.*explicitly ask/i);
    expect(skill).toMatch(/separately requests document edits/);
    expect(skill).toMatch(/explicit authorization for multiple agents/);
    expect(skill).toMatch(/prototype.*separate authorization/i);
  });

  it("keeps formal engineering checks out of routine proof requests", async () => {
    const folder = path.join(repoRoot, "catalog/skills/swe-compliance-checklist");
    const entry = await fs.readFile(path.join(folder, "SKILL.md"), "utf8");
    expect(entry).toMatch(/request for proof needs reproducible results/i);
    expect(entry).toContain("references/formal-checklist.md");
    expect(entry).toContain("references/rudi-swe-issue-loop.md");
    expect(entry).toContain("references/investigation-record.md");
    expect(entry).not.toMatch(/common triggers|show me proof this works/i);
  });

  it("keeps the human-readable engineering lifecycle aligned with registered packages", async () => {
    const [index, catalog] = await Promise.all([
      fs
        .readFile(path.join(repoRoot, "index.json"), "utf8")
        .then((value) => JSON.parse(value)),
      fs.readFile(path.join(repoRoot, "docs/rudi-engineering-skills.md"), "utf8"),
    ]);
    const lifecycleSkills = [
      "rudi-decision-frontier",
      "trace-feature-lineage",
      "rudi-chief-of-staff",
      "swe-compliance-checklist",
      "rudi-code-review",
      "repo-red-team-review",
      "rudi-context-gardener",
      "publish-task-changes",
      "rudi-repo-steward",
    ];

    for (const skillName of lifecycleSkills) {
      expect(index.packages).toHaveProperty(`skill:${skillName}`);
      expect(catalog).toContain(`\`skill:${skillName}\``);
    }
  });

  it.each([
    "rudi-context-gardener/SKILL.md",
    "rudi-decision-frontier/references/rudi-decision-canvas.md",
  ])(
    "%s keeps its core workflow host-neutral", async file => {
      const skill = await fs.readFile(path.join(repoRoot, "catalog/skills", file), "utf8");
      expect(skill).not.toContain("[TODO");
      expect(skill).not.toMatch(/mcp__rudi__|spawn_agent|\/goal|\/review/);
      expect(skill).toContain("Host adaptation");
    }
  );

  it("keeps horizontal engineering review bounded and evidence-led", async () => {
    const skill = await fs.readFile(
      path.join(
        repoRoot,
        "catalog/skills/rudi-code-review/references/horizontal-engineering-review.md"
      ),
      "utf8"
    );

    expect(skill).not.toContain("[TODO");
    expect(skill).not.toMatch(/mcp__rudi__|spawn_agent|\/goal|\/review/);
    expect(skill).toContain("## Host Adaptation");
    expect(skill).toMatch(/Default to \*\*Assess\*\*/);
    expect(skill).toMatch(/SWE compliance checklist/);
    expect(skill).toMatch(/Repo Steward/);
    expect(skill).toMatch(/third semantic implementation triggers a review, not automatic extraction/i);
  });

  it("keeps worktree closeout evidence-led and non-destructive", async () => {
    const skill = await fs.readFile(
      path.join(repoRoot, "catalog/skills/rudi-repo-steward/references/rudi-worktree-closeout.md"),
      "utf8"
    );
    const contract = await fs.readFile(
      path.join(
        repoRoot,
        "catalog/skills/rudi-repo-steward/references/receipt-contract.md"
      ),
      "utf8"
    );

    expect(skill).not.toContain("[TODO");
    expect(skill).not.toMatch(/mcp__rudi__|spawn_agent|\/goal|\/review/);
    expect(skill).toContain("## Host Adaptation");
    expect(skill).toMatch(/never performs.*cleanup/is);
    expect(skill).toMatch(/explicit approval reference/i);
    expect(contract).toMatch(/repository identity/i);
    expect(contract).toMatch(/task and agent lineage/i);
    expect(contract).toMatch(/cleanup_approved/);
    expect(contract).not.toMatch(/cleanup_verified/);
  });

  it("keeps the delivery workflow host-neutral and evidence-gated", async () => {
    const [issueLoop, complianceChecklist] = await Promise.all([
      fs.readFile(
        path.join(repoRoot, "catalog/skills/swe-compliance-checklist/references/rudi-swe-issue-loop.md"),
        "utf8"
      ),
      fs.readFile(
        path.join(repoRoot, "catalog/skills/swe-compliance-checklist/references/formal-checklist.md"),
        "utf8"
      ),
    ]);

    for (const skill of [issueLoop, complianceChecklist]) {
      expect(skill).toContain("## Host Adaptation");
      expect(skill).toContain("independent review");
      expect(skill).toMatch(/risk tier/i);
      expect(skill).toMatch(/evidence bundle/i);
    }
    expect(issueLoop).not.toContain("RUDI or Codex engineering work");
    expect(issueLoop).toMatch(/Standalone mode/i);
    expect(issueLoop).toMatch(/Composed mode/i);
    expect(issueLoop).toMatch(/Issue or PR state never.*plan dependency/is);
    expect(complianceChecklist).toMatch(/Standards, Spec, and Proof/i);
    expect(complianceChecklist).toContain("Horizontal-pattern scan:");
    expect(complianceChecklist).toContain("Horizontal-obligation disposition:");
    expect(complianceChecklist).toMatch(/worktree closeout receipt/i);
  });
});
