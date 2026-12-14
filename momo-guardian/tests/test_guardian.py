import hashlib
import json
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

import guardian


class TicketTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        override = patch.object(guardian, "DATABASE", Path(directory.name) / "test.db")
        override.start()
        self.addCleanup(override.stop)
        self.frames = [[{"x": 0.85 - i * 0.08, "y": 0.5}] for i in range(9)]
        self.payload = {"digest": "a" * 64, "frames": ["frame"] * 9}

    def test_ambiguous_or_still(self):
        for frames in ([[]] * 9, self.frames[:4] + [[]] * 5, self.frames[:1] * 9,
                       [self.frames[0] * 2] + self.frames[1:]):
            self.assertIsNone(guardian.interpret(frames))

    def test_sustained_motion_before_return(self):
        low = [{"x": 0.4, "y": 0.25}]
        high = [{"x": 0.4, "y": 0.50}]
        frames = [low, low, high, high, high, low, low, low, []]
        self.assertEqual(guardian.interpret(frames)[0], "Moving up in frame")
        frames[3] = []
        self.assertIsNone(guardian.interpret(frames))

    @patch("guardian.subprocess.run")
    def test_persistence_and_duplicate(self, detector):
        detector.return_value.stdout = json.dumps(self.frames)
        first = guardian.analyze(self.payload)
        ticket = first["ticket"]
        self.assertFalse(first["duplicate"])
        self.assertTrue(ticket["complaint"].startswith("Dear Parents,"))
        self.assertEqual(ticket["behavior"], "Moving left in frame")
        for state in ("Resolved", "Incorrect"):
            guardian.update({"id": ticket["id"], "status": state})
            repeat = guardian.analyze(self.payload)
            self.assertTrue(repeat["duplicate"])
            self.assertEqual(repeat["ticket"]["status"], state)
        detector.assert_called_once()
        with closing(guardian.connect()) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM tickets").fetchone()[0], 1)

    @patch("guardian.subprocess.run")
    def test_no_ticket_for_no_dog(self, detector):
        detector.return_value.stdout = json.dumps([[]] * 9)
        self.assertIsNone(guardian.analyze(self.payload)["ticket"])

    @patch("guardian.subprocess.run")
    def test_door_review_is_specific_to_the_clip(self, detector):
        detector.return_value.stdout = json.dumps(self.frames)
        clip = guardian.ROOT / "docs/sample_videos/dog_waiting_at_door.mp4"
        payload = dict(self.payload, digest=hashlib.sha256(clip.read_bytes()).hexdigest())
        ticket = guardian.analyze(payload)["ticket"]
        self.assertIn("barking", ticket["complaint"])
        self.assertIn("reported by the owner", ticket["evidence"])
        self.assertEqual(guardian.analyze(payload)["ticket"], ticket)
        other = guardian.analyze(self.payload)["ticket"]
        self.assertNotIn("barking", other["complaint"])
        self.assertNotIn("patrol", other["complaint"])

    def test_invalid_input(self):
        with self.assertRaises(ValueError):
            guardian.analyze({"digest": "bad", "frames": []})
        with self.assertRaises(ValueError):
            guardian.update({"id": 1, "status": "invalid"})
