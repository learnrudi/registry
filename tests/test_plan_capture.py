"""Exercise the portable worker-plan preview without installed hosts or live records."""
import dataclasses
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import Mock

SKILL = Path(__file__).resolve().parents[1] / "catalog/skills/rudi-plan-capture"
SCRIPT = SKILL / "scripts/preview.py"
sys.path.insert(0, str(SCRIPT.parent))
from preview import ProjectManagerPreview, demo_access  # noqa: E402


class PreviewCase(unittest.TestCase):
    host = "codex"

    def setUp(self):
        name = "codex" if self.host == "codex" else "claude"
        self.source = SKILL / "references" / (name + ".json")
        self.first, self.second = json.loads(self.source.read_text())
        self.access = demo_access(self.host)
        self.intake = ProjectManagerPreview()

    def submit(self, value, **changes):
        return self.intake.submit(value, lambda: dataclasses.replace(self.access, **changes))

    def run_cli(self, payload):
        with tempfile.TemporaryDirectory() as root:
            sentinel = Path(root) / "example.rudi.json"
            sentinel.write_text('{"untouched": true}')
            result = subprocess.run(
                [sys.executable, "-I", "-B", str(SCRIPT), "--host", self.host],
                cwd=root, input=payload, capture_output=True, timeout=8,
            )
            self.assertEqual(list(Path(root).iterdir()), [sentinel])
            self.assertEqual(sentinel.read_text(), '{"untouched": true}')
            self.assertEqual(result.stderr, b"")
            return result.returncode, json.loads(result.stdout)


class HostChecks:
    def test_selected_and_manual_cli(self):
        code, results = self.run_cli(self.source.read_bytes())
        self.assertEqual(code, 0)
        self.assertEqual([r["outcome"] for r in results], ["proposed", "revision"])
        self.assertEqual(results[0]["proposal"], self.first)
        self.assertEqual(results[1]["proposal"], self.second)
        for result in results:
            self.assertFalse(result["roadmapChanged"])
            self.assertFalse(result["humanApproved"])
            self.assertFalse(result["evidenceVerified"])
            self.assertTrue(result["previewOnly"])
        self.assertEqual(results[1]["changes"]["added"], ["forecast"])
        self.assertEqual(results[1]["changes"]["changed"], ["check", "draft"])
        self.assertTrue(results[1]["scopeReviewRequired"])
        manual = self.submit(dict(self.first, source=dict(self.first["source"], method="manual")))
        self.assertEqual(manual["outcome"], "proposed")

    def test_replay_gaps_conflicts_and_continuation(self):
        self.assertEqual(self.submit(self.second)["outcome"], "out_of_order")
        first = self.submit(self.first)
        first["proposal"]["objective"] = "Mutation of returned value"
        self.assertEqual(self.submit(self.first)["outcome"], "duplicate")
        conflict = dict(self.first, objective="Different proposal")
        self.assertEqual(self.submit(conflict)["outcome"], "conflict")
        self.assertEqual(self.submit(dict(self.second, version=3, previousVersion=2))["outcome"], "out_of_order")
        self.assertEqual(self.submit(self.second)["outcome"], "revision")
        self.assertEqual(self.submit(self.first)["outcome"], "duplicate")
        self.assertEqual(self.submit(conflict)["outcome"], "stale")
        self.assertEqual(self.submit(self.second)["outcome"], "duplicate")

    def test_missing_wrong_or_unavailable_source(self):
        for key in ("host", "accountId", "referenceId", "sessionId"):
            bad = dict(self.first, source=dict(self.first["source"], **{key: "foreign"}))
            self.assertIn(self.submit(bad)["outcome"], ("denied", "invalid"))
        self.assertEqual(self.submit(dict(self.first, source={}))["outcome"], "invalid")
        self.assertEqual(self.intake.submit(self.first, lambda: None)["outcome"], "unavailable")
        self.assertEqual(self.intake.submit(self.first, Mock(side_effect=OSError("hidden")))["outcome"], "unavailable")
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")

    def test_scope_revoked_before_and_during_preview(self):
        for patch in ({"active": False}, {"supervised": False}, {"canSubmit": False},
                      {"canReturn": False}, {"expiresAt": 1}, {"evidence": ()}):
            with self.subTest(patch=patch):
                bad = dataclasses.replace(self.access, **patch)
                item = self.second if "evidence" in patch else self.first
                self.assertEqual(self.submit(item, **patch)["outcome"], "denied")
                result = self.intake.submit(item, Mock(side_effect=[self.access, bad]))
                self.assertEqual(result["outcome"], "denied")
                self.assertNotIn("proposal", result)
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")
        replay = self.submit(self.first, supervised=False)
        self.assertEqual(replay["outcome"], "denied")
        self.assertNotIn("changes", replay)

    def test_scope_and_actors_do_not_self_authorize(self):
        self.submit(self.first)
        for key in self.first["scope"]:
            value = dict(self.second, scope=dict(self.second["scope"], **{key: "other"}))
            self.assertEqual(self.submit(value)["outcome"], "denied")
        for patch in ({"workerId":"stranger"}, {"planId":"other"},
                      {"requester":{"kind":"agent","id":"unknown"}}):
            self.assertEqual(self.submit(dict(self.second, **patch))["outcome"], "denied")
        self.assertEqual(self.submit(self.second)["outcome"], "revision")

    def test_cross_project_reuse_and_pending_match(self):
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")
        other = {"clientId":"client-south", "projectId":"payroll", "taskId":None}
        value = dict(self.first, scope=dict(self.first["scope"], **other))
        result = self.submit(value, **other)
        self.assertEqual(result["outcome"], "proposed")
        self.assertEqual(result["taskMatch"], "pending")
        self.assertEqual(self.submit(self.second)["outcome"], "revision")
        self.assertEqual(self.submit(value, **other)["outcome"], "duplicate")

    def test_changes_remain_proposals_even_when_unreported(self):
        self.submit(self.first)
        revised = dict(self.second, scopeChanges=[], steps=self.second["steps"][:1])
        result = self.submit(revised)
        self.assertEqual(result["changes"]["removed"], ["draft"])
        self.assertTrue(result["scopeReviewRequired"])
        self.assertFalse(result["evidenceVerified"])
        self.assertFalse(result["humanApproved"])
        self.assertFalse(result["roadmapChanged"])

    def test_manual_submission_does_not_bypass_authority(self):
        manual = dict(self.first, source=dict(self.first["source"], method="manual"))
        self.assertEqual(self.submit(manual, active=False)["outcome"], "denied")
        self.assertEqual(self.submit(manual, references=())["outcome"], "denied")

    def test_manager_and_supervisor_continuity(self):
        first = self.submit(self.first)
        self.assertEqual(first["reviewFor"], self.access.managerAssignmentId)
        for key in ("managerAssignmentId", "supervisorId"):
            patch = {key: "replacement"}
            denied = self.submit(self.second, **patch)
            self.assertEqual(denied["outcome"], "denied")
            self.assertNotIn("reviewFor", denied)
            self.assertNotIn("changes", denied)
        self.assertEqual(self.submit(self.second)["outcome"], "revision")

    def test_reference_and_session_cannot_be_recombined(self):
        changed = dict(self.first["source"], sessionId=self.second["source"]["sessionId"])
        self.assertEqual(self.submit(dict(self.first, source=changed))["outcome"], "denied")

    def test_mid_review_source_loss_has_no_effect(self):
        self.submit(self.first)
        for missing in (None, OSError("PrivateZZ")):
            check = Mock(side_effect=[self.access, missing])
            result = self.intake.submit(self.second, check)
            self.assertEqual(result["outcome"], "unavailable")
            self.assertNotIn("PrivateZZ", str(result))
            self.assertNotIn("changes", result)
        self.assertEqual(self.submit(self.second)["outcome"], "revision")

    def test_same_plan_id_has_independent_histories(self):
        self.submit(self.first)
        for key in ("organizationId", "workspaceId", "projectId", "clientId"):
            patch = {key:"another"}
            other = dict(self.first, scope=dict(self.first["scope"], **patch))
            self.assertEqual(self.submit(other, **patch)["outcome"], "proposed")
            self.assertEqual(self.submit(other, **patch)["outcome"], "duplicate")
        self.assertEqual(self.submit(self.second)["outcome"], "revision")

    def test_standing_and_second_delivery_share_one_receipt(self):
        from automatic import on_event
        lookup = lambda: self.access
        ignored = on_event(self.intake, "conversation", None, lookup)
        self.assertEqual(ignored["outcome"], "ignored")
        first = on_event(self.intake, "plan.created", self.first, lookup)
        self.assertEqual(first["outcome"], "proposed")
        self.assertEqual(first["receipt"]["version"], 1)
        self.assertEqual(first["receipt"]["scope"], self.first["scope"])
        self.assertEqual(first["receipt"]["referenceId"], self.first["source"]["referenceId"])
        self.assertEqual(first["receipt"]["host"], self.host)
        self.assertEqual(first["proposal"]["source"]["method"], "standing")
        manual = dict(self.first, source=dict(self.first["source"], method="manual"))
        self.assertEqual(self.submit(manual)["receipt"], first["receipt"])
        native = on_event(self.intake, "plan.created", self.first, lookup, native=True)
        if self.host == "codex":
            self.assertEqual(native["outcome"], "duplicate")
            self.assertEqual(native["receipt"], first["receipt"])
        else:
            self.assertEqual(native["outcome"], "unsupported")
        new = on_event(self.intake, "plan.revised", self.second, lookup)
        self.assertEqual(new["receipt"]["version"], 2)
        self.assertTrue(new["scopeReviewRequired"])
        self.assertFalse(new["humanApproved"])
        delayed = on_event(self.intake, "plan.created", self.first, lookup)
        self.assertEqual(delayed["receipt"], first["receipt"])
        self.assertEqual(self.submit(self.second)["outcome"], "duplicate")

    def test_missed_first_plan_and_revision(self):
        from automatic import ProjectReview
        for delivered in (False, True):
            intake = ProjectManagerPreview()
            review = ProjectReview(intake)
            if delivered:
                intake.submit(self.first, lambda: self.access)
            report = review.check(lambda: self.access, lambda: [self.second, self.first], now=900)
            self.assertEqual(report["outcome"], "checked")
            self.assertEqual([r["version"] for r in report["recovered"]], [2] if delivered else [1,2])
            self.assertEqual(report["checkpoint"], {"version":2, "checkedAt":900})
            self.assertEqual(report["intervalMinutes"], 15)
            replay = review.check(lambda: self.access, lambda:[self.first,self.second], now=1800)
            self.assertEqual(replay["recovered"], [])
            self.assertFalse(replay["roadmapChanged"])

    def test_review_gap_offline_ambiguous_and_access_loss(self):
        from automatic import ProjectReview
        review = ProjectReview(self.intake)
        ok = lambda:self.access
        disabled = dataclasses.replace(self.access, active=False)
        for lookup, provider in [
            (ok, None), (ok, Mock(side_effect=OSError("private"))),
            (ok, lambda:[self.second]), (ok, lambda:[self.first, self.first]),
            (ok, lambda:[dict(self.first, workerId="unknown")]),
            (lambda:disabled, lambda:[self.first]),
            (Mock(side_effect=[self.access,disabled]), lambda:[self.first]),
        ]:
            gap = review.check(lookup, provider, now=900)
            self.assertEqual(gap["outcome"], "coverage_gap")
            self.assertNotIn("checkpoint", gap)
            self.assertNotIn("receipt", gap)
            self.assertNotIn("monthly", str(gap))
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")

    def test_inspection_is_separate_from_capture_and_pause(self):
        from automatic import ProjectReview, on_event
        review = ProjectReview(self.intake)
        provider = Mock(return_value=[self.first])
        for field in ("canInspect", "active", "supervised"):
            scope = dataclasses.replace(self.access, **{field:False})
            self.assertEqual(review.check(lambda:scope, provider, now=900)["outcome"], "coverage_gap")
        self.assertEqual(review.check(lambda:self.access, provider, now=900, paused=True)["outcome"], "paused")
        provider.assert_not_called()
        target = dataclasses.replace(self.access, canInspect=False)
        self.assertEqual(on_event(self.intake,"plan.created",self.first,lambda:target)["outcome"], "proposed")
        denied = on_event(self.intake,"plan.revised",self.second,lambda:dataclasses.replace(target,active=False))
        self.assertEqual(denied["outcome"], "denied")

    def test_prior_receipt_required_before_advancing(self):
        from automatic import ProjectReview
        review = ProjectReview(self.intake)
        ok = lambda:self.access
        self.assertEqual(review.check(ok, lambda:[self.first], now=900)["outcome"], "checked")
        conflict = dict(self.first, objective="Unreviewed change")
        for invalid in (lambda:[conflict,self.second],lambda:[],None):
            self.assertEqual(review.check(ok, invalid, now=1800)["outcome"], "coverage_gap")
        retry = review.check(ok, lambda:[self.first,self.second], now=2700)
        self.assertEqual([r["version"] for r in retry["recovered"]], [2])
        self.assertEqual(retry["checkpoint"]["checkedAt"], 2700)

    def test_independent_source_failure_does_not_hide_other_client(self):
        from automatic import ProjectReview
        review = ProjectReview(self.intake)
        first = review.check(lambda:self.access, None, now=900)
        self.assertEqual(first["outcome"], "coverage_gap")
        patch = {"clientId":"another-client", "projectId":"other-project"}
        other = dict(self.first, scope=dict(self.first["scope"], **patch))
        visible = review.check(lambda:dataclasses.replace(self.access, **patch),lambda:[other],now=900)
        self.assertEqual(visible["outcome"], "checked")
        self.assertNotIn("client-north", str(visible))
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")

    def test_loss_of_inspection_during_recovery_discards_staged_receipts(self):
        from automatic import ProjectReview
        review = ProjectReview(self.intake)
        loss = dataclasses.replace(self.access, canInspect=False)
        calls = [self.access] * 4 + [loss, self.access, self.access]
        seen = review.check(Mock(side_effect=calls), lambda: [self.first,self.second], now=900)
        self.assertEqual(seen["outcome"], "coverage_gap")
        self.assertNotIn("recovered", seen)
        report = review.check(lambda:self.access, lambda:[self.first,self.second], now=1800)
        self.assertEqual([x["version"] for x in report["recovered"]], [1, 2])

    def test_first_ever_plan_recovered_for_human_review(self):
        from automatic import ProjectReview
        review = ProjectReview(self.intake)
        check = review.check(lambda:self.access, lambda:[self.first], now=900)
        self.assertEqual(len(check["proposals"]),1)
        recovered = check["proposals"][0]
        self.assertEqual(recovered["proposal"]["steps"],self.first["steps"])
        self.assertEqual(recovered["reviewFor"],self.access.managerAssignmentId)
        self.assertFalse(recovered["humanApproved"])
        self.assertTrue(recovered["scopeReviewRequired"])
        self.assertEqual(check["recovered"],[recovered["receipt"]])
        recovered["proposal"]["steps"].clear()
        self.assertEqual(self.submit(self.first)["outcome"],"duplicate")
        self.assertEqual(review.check(lambda:self.access,None,now=1800)["outcome"],"coverage_gap")
        restored = review.check(lambda:self.access, lambda:[self.first,self.second], now=2700)
        self.assertEqual(len(restored["proposals"]),1)
        self.assertEqual(restored["proposals"][0]["changes"]["added"],["forecast"])
        self.assertTrue(restored["scopeReviewRequired"])
        self.assertFalse(restored["roadmapChanged"])
        clean = review.check(lambda:self.access,lambda:[self.first,self.second],now=3600)
        self.assertEqual(clean["proposals"],[])

    def test_source_cannot_erase_existing_receipts(self):
        from automatic import ProjectReview
        review = ProjectReview(self.intake)
        self.submit(self.first)
        self.submit(self.second)
        report = review.check(lambda:self.access,lambda:[self.first],now=900)
        self.assertEqual(report["outcome"],"coverage_gap")
        self.assertNotIn("checkpoint",report)
        self.assertEqual(self.submit(self.second)["outcome"],"duplicate")

    def test_verify_receipt_before_checkpoint(self):
        from automatic import ProjectReview
        from unittest.mock import patch
        review = ProjectReview(self.intake)
        with patch.object(ProjectManagerPreview, "submit", return_value={
            "outcome":"proposed","reviewFor":self.access.managerAssignmentId,
            "receipt":{"version":1,"planId":"wrong"},
        }):
            checked = review.check(lambda:self.access, lambda:[self.first], now=900)
        self.assertEqual(checked["outcome"], "coverage_gap")
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")

    def test_withdrawn_scope_change_still_needs_review(self):
        self.submit(self.first)
        self.submit(self.second)
        withdrawn = dict(self.second, version=3, previousVersion=2, scopeChanges=[])
        result = self.submit(withdrawn)
        self.assertEqual(result["outcome"], "revision")
        self.assertTrue(result["changes"]["scopeDeclarationChanged"])
        self.assertTrue(result["scopeReviewRequired"])
        self.assertFalse(result["humanApproved"])

    def test_recovered_progress_is_unverified_and_late_delivery_is_duplicate(self):
        from automatic import ProjectReview, on_event
        self.submit(self.first)
        progress = dict(self.first, version=2, previousVersion=1,
                        steps=self.second["steps"][:2])
        review = ProjectReview(self.intake)
        report = review.check(lambda: self.access, lambda: [self.first, progress], now=900)
        self.assertFalse(report["scopeReviewRequired"])
        recovered, = report["proposals"]
        self.assertFalse(recovered["changes"]["scopeDeclarationChanged"])
        self.assertEqual(recovered["changes"]["changed"], ["check", "draft"])
        self.assertFalse(recovered["evidenceVerified"])
        delayed = on_event(self.intake, "plan.revised", progress, lambda: self.access)
        self.assertEqual(delayed["outcome"], "duplicate")
        self.assertEqual(delayed["receipt"], recovered["receipt"])

    def test_material_revision_required(self):
        from automatic import on_event
        access = lambda:self.access
        on_event(self.intake, "plan.created", self.first, access)
        unchanged = dict(self.first, version=2, previousVersion=1, source=self.second["source"])
        self.assertEqual(on_event(self.intake,"plan.revised",unchanged,access)["outcome"],"unchanged")
        self.assertEqual(on_event(self.intake,"plan.revised",self.second,access)["outcome"],"revision")

    def test_automatic_demo_covers_gaps_and_transport_replay(self):
        from automatic import simulate
        for scenario in ("normal","dual","missed-first","missed-revision","offline"):
            output = simulate(self.host,[self.first,self.second],scenario)
            check = output["review"]
            if scenario == "offline":
                self.assertEqual(check["outcome"],"coverage_gap")
                continue
            self.assertEqual(check["outcome"],"checked")
            self.assertEqual(len(check["recovered"]),
                             {"missed-first":2, "missed-revision":1}.get(scenario,0))
            self.assertEqual(check["checkpoint"]["version"],2)

    def test_strict_envelope_and_dependencies(self):
        a, b = self.first["steps"]
        for patch in ({"transcript":"PrivateZZ"}, {"verified":True}, {"approved":True},
                      {"version":True}, {"previousVersion":False}, {"version":-1},
                      {"steps":[]}, {"steps":[a,a]}, {"steps":[dict(a,dependencies=["draft"]),b]},
                      {"steps":[dict(a,status="approved")]}, {"steps":[dict(a,dependencies=["absent"])]},
                      {"steps":[dict(a,sessionLog="PrivateZZ")]}, {"objective":"x"*2000},
                      {"source":dict(self.first["source"],method="automatic")}):
            result = self.submit(dict(self.first, **patch))
            self.assertEqual(result["outcome"], "invalid")
            self.assertNotIn("PrivateZZ", str(result))
        self.assertEqual(self.submit(self.first)["outcome"], "proposed")


class CodexTest(HostChecks, PreviewCase):
    host = "codex"


class ClaudeDesktopTest(HostChecks, PreviewCase):
    host = "claude-desktop"


class ConversationChecks:
    """The worker supplies meaning. The source assigns revisions without a Plan Page."""

    def setUp(self):
        super().setUp()
        from conversation import ConversationCapture
        self.source = self.access.references[0]
        self.capture = ConversationCapture(self.access)
        self.start = dict(kind="direction", id="m1", after=None, objective="Check monthly totals",
                          steps=[dict(id="check", title="Check totals", dependencies=[])])
        self.update = dict(kind="progress", id="m2", after="m1", stepId="check",
                           status="done", evidenceRefs=["totals-proof"])

    def send(self, event, **kwargs):
        kwargs.setdefault("source", self.source)
        kwargs.setdefault("resolve", lambda: self.access)
        return self.capture.observe(event, **kwargs)

    def review(self, now=900, **changes):
        return self.capture.review(lambda: dataclasses.replace(self.access, **changes), now=now)

    def test_question_preference_idea_and_repeated_progress_are_quiet(self):
        for kind in ("question", "context", "idea"):
            self.assertEqual(self.send(dict(kind=kind))["outcome"], "ignored")
        first = self.send(self.start)
        self.assertEqual(first["outcome"], "proposed")
        self.assertEqual(first["proposal"]["objective"], self.start["objective"])
        self.assertEqual(first["proposal"]["steps"][0]["status"], "proposed")
        self.assertEqual(first["receipt"]["version"], 1)
        self.assertEqual(self.send(self.update)["outcome"], "revision")
        same = dict(self.update, id="noise", after="m2")
        self.assertEqual(self.send(same)["outcome"], "unchanged")
        self.assertEqual(self.send(self.start)["outcome"], "duplicate")
        self.assertEqual(self.review()["checkpoint"]["version"], 2)

    def test_recovery_from_source_without_delivery_and_late_retry(self):
        self.assertEqual(self.send(self.start, deliver=False)["outcome"], "pending")
        self.assertEqual(self.send(self.update)["outcome"], "out_of_order")
        report = self.review()
        self.assertEqual([r["version"] for r in report["recovered"]], [1, 2])
        self.assertEqual(report["eventIds"], ["m1", "m2"])
        self.assertEqual(self.send(self.update)["outcome"], "duplicate")
        self.assertFalse(report["roadmapChanged"])
        self.assertEqual(self.review(1800)["proposals"], [])

    def test_step_change_review_and_separate_report(self):
        self.send(self.start)
        changed = self.send(self.update)
        self.assertFalse(changed["scopeReviewRequired"])
        self.assertFalse(changed["evidenceVerified"])
        self.assertEqual(changed["changes"]["changed"], ["check"])
        revision = dict(self.start, kind="revision", id="m3", after="m2",
                        scopeChanges=["Add a forecast"], steps=self.start["steps"] + [
                            dict(id="more", title="Forecast totals", dependencies=["check"])])
        followup = self.access.references[1]
        added = self.send(revision, source=followup)
        self.assertEqual(added["receipt"]["version"], 3)
        self.assertEqual(added["receipt"]["referenceId"], followup[0])
        self.assertEqual(added["changes"]["added"], ["more"])
        self.assertEqual(added["proposal"]["steps"][0]["status"], "done")
        self.assertTrue(added["scopeReviewRequired"])
        self.assertFalse(added["humanApproved"])
        edited = dict(revision, id="m4", after="m3", steps=[
            dict(self.start["steps"][0], title="Check a different period")])
        updated = self.send(edited)
        step, = updated["proposal"]["steps"]
        self.assertEqual((step["status"], step["evidenceRefs"]), ("proposed", []))
        self.assertTrue(updated["scopeReviewRequired"])

    def test_stale_and_conflicting_events_cannot_rewrite_history(self):
        self.assertEqual(self.send(self.update)["outcome"], "out_of_order")
        self.send(self.start)
        self.assertEqual(self.send(dict(self.start, objective="Other"))["outcome"], "conflict")
        self.assertEqual(self.send(dict(self.update, after="missing"))["outcome"], "out_of_order")
        self.assertEqual(self.send(self.update)["receipt"]["version"], 2)
        self.assertEqual(self.send(dict(self.update, id="late"))["outcome"], "out_of_order")
        self.assertEqual(self.review()["checkpoint"]["version"], 2)

    def test_scope_and_authority_rechecked_before_return_or_recovery(self):
        foreign = dataclasses.replace(self.access, projectId="other")
        revoked = dataclasses.replace(self.access, active=False)
        for denied in (foreign, revoked, dataclasses.replace(self.access, accountId="wrong")):
            out = self.send(self.start, resolve=Mock(side_effect=[self.access, denied]))
            self.assertEqual(out["outcome"], "denied")
            self.assertNotIn("receipt", out)
        self.assertEqual(self.send(self.start, source=("other", self.source[1]))["outcome"], "denied")
        self.assertEqual(self.send(self.start, deliver=False)["outcome"], "pending")
        for patch in ({"canInspect": False}, {"active": False}, {"projectId": "other"}):
            gap = self.review(**patch)
            self.assertEqual(gap["outcome"], "coverage_gap")
            self.assertNotIn("eventIds", gap)
        self.assertEqual(self.review()["eventIds"], ["m1"])

    def test_no_raw_text_approval_or_unbound_progress(self):
        for event in (dict(kind="context", text="PrivateZZ"), dict(self.start, transcript="PrivateZZ"),
                      dict(self.start, approved=True), dict(self.start, version=3),
                      dict(self.start, steps=[]), dict(self.start, projectId="x"),
                      dict(self.start, steps=[dict(self.start["steps"][0], status="done")])):
            out = self.send(event)
            self.assertEqual(out["outcome"], "invalid")
            self.assertNotIn("PrivateZZ", str(out))
        self.send(self.start)
        self.assertEqual(self.send(dict(self.update, stepId="foreign"))["outcome"], "invalid")
        self.assertEqual(self.send(dict(self.update, evidenceRefs=["other"]))["outcome"], "denied")
        self.assertEqual(self.send(self.update)["receipt"]["version"], 2)

    def test_delivery_loss_cannot_mask_an_incomplete_source(self):
        self.send(self.start, deliver=False)
        orphan = dict(self.update, id="m3", after="m2", status="review")
        gap = self.send(orphan)
        self.assertEqual(gap["outcome"], "out_of_order")
        self.assertNotIn("pendingDelivery", gap)
        self.assertEqual(self.review()["outcome"], "coverage_gap")
        queued = self.send(self.update)
        self.assertTrue(queued["pendingDelivery"])
        self.assertEqual(self.review()["outcome"], "coverage_gap")
        self.send(orphan)
        self.assertEqual(self.review()["eventIds"], ["m1", "m2", "m3"])

    def test_cli_fails_when_a_missing_source_follows_a_missed_delivery(self):
        orphan = dict(self.update, id="m3", after="m2")
        proc = subprocess.run([sys.executable, "-I", "-B", str(SCRIPT.with_name("conversation.py")),
                               "--host", self.host, "--miss", "1"],
                              input=json.dumps([self.start, orphan]).encode(), capture_output=True)
        self.assertNotEqual(proc.returncode, 0)
        self.assertEqual(json.loads(proc.stdout)["outcome"], "out_of_order")

    def test_only_context_has_no_material_plan(self):
        self.send(dict(kind="context"))
        self.assertEqual(self.review()["outcome"], "coverage_gap")

    def test_cli_reads_small_deltas_without_invoking_a_planning_tool(self):
        data = (SKILL / "references" / "conversation.json").read_bytes()
        proc = subprocess.run([sys.executable, "-I", "-B", str(SCRIPT.with_name("conversation.py")),
                               "--host", self.host, "--miss", "1"], input=data, capture_output=True)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        report = json.loads(proc.stdout)
        self.assertEqual([r["version"] for r in report["review"]["recovered"]], [1, 2])
        self.assertFalse(report["review"]["roadmapChanged"])


class CodexConversationTest(ConversationChecks, PreviewCase):
    host = "codex"


class ClaudeConversationTest(ConversationChecks, PreviewCase):
    host = "claude-desktop"


class InputTest(PreviewCase):
    def test_cli_invalid_json_is_bounded_and_redacted(self):
        for raw in [b'{"PrivateZZ":', b'[{"id":1,"id":2}]', b'[]', b'['*2000, b' '*600000,
                    b'["\\ud800"]', b'[NaN]', b'\xff']:
            code, results = self.run_cli(raw)
            self.assertNotEqual(code, 0)
            self.assertEqual(results[0]["outcome"], "invalid")
            self.assertNotIn("PrivateZZ", str(results))

    def test_wrong_host_discloses_no_plan(self):
        code, results = self.run_cli((SKILL / "references/claude.json").read_bytes())
        self.assertNotEqual(code, 0)
        self.assertTrue(all(r["outcome"] == "denied" and "proposal" not in r for r in results))
