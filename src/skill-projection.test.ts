import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "..");
const catalog = path.join(root, "catalog/skills");

async function loadPolicy() {
  const source = await fs.readFile(path.join(root, "docs/native-skills.example.json"), "utf8");
  return JSON.parse(source) as {
    schemaVersion: number;
    skills: Record<string, { name?: string; hosts?: string[] }>;
  };
}

async function skillIds() {
  const index = JSON.parse(await fs.readFile(path.join(root, "index.json"), "utf8"));
  return Object.keys(index.packages).filter(id => id.startsWith("skill:"));
}

describe("portable native skills", () => {
  it("reserves unique native names and excludes retired entries only", async () => {
    const [policy, ids] = await Promise.all([loadPolicy(), skillIds()]);
    expect(policy.schemaVersion).toBe(1);
    expect(policy.skills["skill:rudi-decision-frontier"].name).toBe("plan-feature");
    expect(policy.skills["skill:rudi-chief-of-staff"].name).toBe("orchestrate");
    expect(policy.skills["skill:rudi-crm"].name).toBe("crm-engagement-history");
    const names = ids.map(id => policy.skills[id]?.name ?? id.slice(6));
    expect(new Set(names).size).toBe(ids.length);
    for (const [id, rule] of Object.entries(policy.skills)) {
      if (rule.name) {
        expect(ids).toContain(id);
        expect(rule.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
        expect(rule.name.length).toBeLessThanOrEqual(64);
        expect(rule.hosts).toBeUndefined();
      } else {
        expect(ids).not.toContain(id);
        expect(rule.hosts).toEqual([]);
      }
    }
  });

  it("routes Workspace through its primary skill and retires project shortcuts", async () => {
    const { packages } = JSON.parse(await fs.readFile(path.join(root, "index.json"), "utf8"));
    expect(packages["stack:rudi-projects"].name).toBe("RUDI Workspace");
    expect(packages["skill:rudi-workspace"].name).toBe("RUDI Workspace");
    expect(packages["skill:rudi-workforce"].name).toBe("RUDI Workspace (shortcut)");
    expect(packages["skill:rudi-projects"]).toBeUndefined();
    expect(packages["skill:rudi-project"]).toBeUndefined();
    const { related } = packages["stack:rudi-projects"];
    expect(related.operatorSkill).toBe("skill:rudi-workspace");
    expect(related.skills).toContain("skill:rudi-workforce");
    expect(related.skills).not.toContain("skill:rudi-projects");
    expect(packages["skill:rudi-initiatives"].name).toBe("RUDI Initiatives");
    const ids = [
      "stack:rudi-projects", "skill:rudi-workspace", "skill:rudi-workforce",
      "skill:rudi-initiatives", "skill:rudi-initiative-manager", "skill:rudi-task-manager",
    ];
    for (const id of ids) {
      const { name, meta } = packages[id];
      expect(meta.tags, id).toEqual(expect.arrayContaining(["workspace", "initiatives"]));
      const labels = [name, meta.description, ...meta.tags];
      if (id.startsWith("skill:")) {
        const ui = await fs.readFile(path.join(catalog, id.slice(6), "agents/openai.yaml"), "utf8");
        labels.push(...ui.split("\n").filter(line => /^\s*(display_name|short_description):/.test(line)));
      }
      expect(labels.join(" "), id).not.toMatch(/workforce|rudi[ -]projects\b/i);
    }
  });

  it("ships complete picker text and a prompt the CLI can rename", async () => {
    for (const id of await skillIds()) {
      const slug = id.slice(6);
      const ui = await fs.readFile(path.join(catalog, slug, "agents/openai.yaml"), "utf8");
      expect(ui, id).toMatch(/display_name: "[^"\n]+"/);
      expect(ui, id).toMatch(/short_description: "[^"\n]{1,64}"/);
      expect(ui, id).not.toMatch(/(?:\.{3}|…)/);
      expect(ui, id).toContain("$" + slug + " ");
    }
  });

  it.each([
    "rudi-workforce", "rudi-decision-frontier", "swe-compliance-checklist", "trace-feature-lineage",
    "publish-task-changes", "repo-red-team-review", "handoff", "codex-tasks",
    "rudi-context-gardener", "map-my-work", "rudi-design-rulebook", "rudi-ai-policy-assessor",
    "business-communication-secretary", "rudi-chief-of-staff", "plan-and-route",
  ])("keeps %s explicit in Codex", async slug => {
    const ui = await fs.readFile(path.join(catalog, slug, "agents/openai.yaml"), "utf8");
    expect(ui).toMatch(/^policy:\n  allow_implicit_invocation: false$/m);
  });

  it("resolves links from projected Markdown without local profiles or host paths", async () => {
    const files = await fs.readdir(catalog, { recursive: true });
    const projected = new Set(files.filter(file =>
      /^[^/]+\/(?:SKILL\.md$|(?:scripts|assets|references)\/)/.test(file)
    ));
    for (const file of projected) {
      expect(file).not.toMatch(/\/(?:profiles|accounts)\/|\/target\.json$/);
      if (!file.endsWith(".md")) continue;
      const text = await fs.readFile(path.join(catalog, file), "utf8");
      expect(text, file).not.toMatch(/\/(?:Users|Volumes)\/|\.ts\.net\b/);
      const prose = text.replace(/^[ \t]*```[^]*?^[ \t]*```[^\n]*/gm, "");
      for (const [, target] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (target.includes("://") || target.startsWith("#")) continue;
        const resource = path.normalize(path.join(path.dirname(file), target.split("#")[0]));
        expect(projected.has(resource), file + " links to " + target).toBe(true);
      }
    }
  });
});
