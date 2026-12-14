import re
import unittest
from pathlib import Path
from unittest.mock import patch

import app
import web

ROOT = Path(__file__).resolve().parents[1]


class BarkBackTests(unittest.TestCase):
    def test_examples(self):
        examples = app.load_examples()
        for record in examples:
            with self.subTest(text=record["text"]):
                self.assertEqual(app.classify_behavior(record["text"], examples), (record, 1))

    def test_complaint_greeting(self):
        examples = app.load_examples()
        for record in examples:
            ticket = app.respond(record["text"], examples)
            self.assertTrue(ticket.startswith("🐾 MoMo's ticket: Dear Parents, "))
            self.assertEqual(ticket.count("Dear Parents,"), 1)

    def test_stop_words(self):
        match, score = app.classify_behavior("at the door", app.load_examples())
        self.assertEqual((match["label"], score), ("wants_outside", 0.25))

    def test_unknown(self):
        for text in ("", "at the", "xyzzy", "!!!"):
            self.assertIsNone(app.classify_behavior(text, app.load_examples())[0])

    def test_build(self):
        page = (ROOT / "index.html").read_text(encoding="utf-8")
        with patch.object(Path, "write_text") as write, patch("builtins.print"):
            web.build()
            write.assert_called_once_with(page, encoding="utf-8")
        for path in re.findall(r'(?:src|href)="([^"]+)"', page):
            self.assertTrue((ROOT / path).is_file(), path)
