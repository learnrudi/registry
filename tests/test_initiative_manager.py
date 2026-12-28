"""Fictional reviews only. No provider or project file access."""
from copy import deepcopy
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "catalog/skills/rudi-initiative-manager/scripts"))
from roster import review, SKILL, SETUP


class RosterTests(unittest.TestCase):
    def setUp(self):
        self.team = [dict(type="human", name="Sam")]
        self.snap = dict(id="demo", revision="r1", plan=dict(team=self.team, type="role",
                          tasks=[dict(id="a"), dict(id="b")]))
        self.spec = dict(name="Research Analyst", duty="Review the evidence",
                         tasks=["a","b"], reason="Two recurring reviews.", level="Core")
        self.req = dict(id="demo", revision="r1", type="role", supervisor="Sam", roles=[self.spec])

    def next(self):
        before = deepcopy(self.snap)
        proposal = review(self.snap, self.req)
        self.assertEqual(before, self.snap)
        if proposal:
            self.assertEqual(self.snap["revision"], proposal["revision"])
            if "previous" in proposal:
                prior = next(t for t in self.team if t["name"] == proposal["previous"])
                prior.update(proposal["member"])
            else:
                self.team.append(proposal["member"])
            self.snap["revision"] = self.req["revision"] = self.snap["revision"]+"x"
        return proposal

    def test_new_existing_and_replay(self):
        for kind in ("project", "role", "campaign"):
            self.setUp()
            self.req["type"] = self.snap["plan"]["type"] = kind
            self.assertEqual(self.next()["member"]["skills"], SKILL)
            self.assertEqual(self.next()["member"]["role"], "Core · Review the evidence")
            self.assertIsNone(self.next())
            self.spec.update(level="On demand", reason="Reviews now occur only at release.")
            self.assertEqual(self.next()["previous"], self.spec["name"])
            self.assertIn("Two recurring reviews.", self.team[-1]["context"])
            self.assertIsNone(self.next())

    def test_type_titles_and_setup(self):
        for kind, title in (("project", "Project Manager"), ("campaign", "Campaign Manager"),
                            ("role", "Operations Manager")):
            with self.subTest(kind=kind):
                self.setUp()
                self.req["type"] = self.snap["plan"]["type"] = kind
                self.req["roles"] = []
                member = self.next()["member"]
                self.assertEqual((member["name"], member["skills"]), (title, SKILL))
                self.assertIsNone(self.next())
                member.update(supervisor="", role=title+" · Setup required")
                patch = self.next()
                self.assertEqual(patch["previous"], title)
                self.assertEqual(member["role"], title+" · Adaptive team review")
                self.assertIsNone(self.next())
                member.pop("skills")
                self.assertEqual(self.next()["previous"], title)
                self.assertEqual(len(self.team), 2)

    def test_title_conflict_and_unknown_type(self):
        self.team.append(dict(type="human", name="Operations Manager"))
        with self.assertRaises(ValueError):
            self.next()
        self.team.pop()
        self.req["type"] = self.snap["plan"]["type"] = "unknown"
        with self.assertRaises(ValueError):
            self.next()

    def test_custom_manager_and_independent_teams(self):
        other = deepcopy(self.snap)
        self.team.append(dict(type="agent", name="Program Lead", supervisor="Sam", skills="planning",
                              context="Existing purpose.", permissions="Review only"))
        self.req["manager"] = "Program Lead"
        self.assertEqual(self.next()["previous"], "Program Lead")
        self.assertEqual(self.team[1]["permissions"], "Review only")
        self.assertIn("Existing purpose.", self.team[1]["context"])
        self.assertEqual(len(other["plan"]["team"]), 1)

    def test_one_off_and_brief(self):
        self.spec["tasks"] = ["a", "a"]
        self.next()
        self.assertIsNone(self.next())
        self.spec.update(basis="brief", level="On demand")
        self.assertEqual(self.next()["member"]["name"], "Research Analyst")

    def test_pending_supervision(self):
        self.team.append(dict(type="agent", name="Initiative Manager", skills=SKILL, supervisor="", role=SETUP))
        self.assertEqual(self.next()["member"]["supervisor"], "Sam")
        self.assertEqual(len(self.team), 2)

    def test_pending_manager_badges_preserve_other_skills(self):
        self.req["roles"] = []
        for labels in [SKILL+" · Research", "Draft, review · "+SKILL]:
            self.team[1:] = [dict(type="agent", name="Operations Manager", skills=labels,
                                  supervisor="", role="Operations Manager · Setup required")]
            self.assertEqual(self.next()["member"]["supervisor"], "Sam")
            self.assertEqual(self.team[1]["skills"], labels)
            self.assertIsNone(self.next())
        for invalid in ["prefix-"+SKILL, "not "+SKILL, "Research, "+SKILL]:
            self.team[1:] = [dict(type="agent", name="Operations Manager", skills=invalid,
                                  supervisor="", role="Operations Manager · Setup required")]
            with self.assertRaises(ValueError):
                self.next()

    def test_wrong_or_stale_scope(self):
        for k in ("id", "type", "revision", "supervisor"):
            with self.assertRaises(ValueError):
                review(self.snap, {**self.req, k:"other"})
        self.team.append(dict(type="human", name="Other", access=dict(role="owner")))
        with self.assertRaises(ValueError):
            self.next()

    def test_conflicts(self):
        self.next()
        self.team.append(dict(self.team[-1], name="Second"))
        with self.assertRaises(ValueError):
            self.next()
        self.team.pop()
        self.team[-1]["supervisor"] = "Another"
        with self.assertRaises(ValueError):
            self.next()

    def test_missing_evidence_and_protected_members(self):
        self.spec["tasks"] = ["unknown"]
        with self.assertRaises(ValueError):
            self.next()
        self.spec.update(tasks=["a","b"], name="Sam")
        with self.assertRaises(ValueError):
            self.next()
        self.spec["name"] = "Research Analyst"
        self.team.append(dict(name="Research Analyst", type="agent", role="Custom", supervisor="Sam"))
        with self.assertRaises(ValueError):
            self.next()


if __name__ == "__main__":
    unittest.main()
