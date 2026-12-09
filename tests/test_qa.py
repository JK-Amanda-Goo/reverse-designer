import unittest
from unittest.mock import patch

import server


class PreviewQA(unittest.TestCase):
    def setUp(self):
        self.request = {
            "idea": {"title": "Satin neck scarf", "kind": "Upcycle", "steps": ["Cut a strip", "Hem both edges"]},
            "analysis": {"title": "Pink satin top"},
            "photos": dict.fromkeys(("front", "back"), "data:image/jpeg;base64,YWJj"),
        }
        self.image = {"data": [{"b64_json": "YWJj"}]}

    def test_wrong_object_retries_without_the_original_silhouette(self):
        with patch.object(server, "openai", return_value=self.image) as api, patch.object(
            server, "matches_idea", side_effect=[False, True]
        ):
            server.handle("preview", self.request)
        self.assertEqual([call.args[0] for call in api.call_args_list], ["images/edits", "images/generations"])
        self.assertIn("Satin neck scarf", api.call_args.args[1]["prompt"])

    def test_two_wrong_objects_are_rejected(self):
        with patch.object(server, "openai", return_value=self.image), patch.object(
            server, "matches_idea", return_value=False
        ), self.assertRaisesRegex(ValueError, "does not match"):
            server.handle("preview", self.request)

    def test_guide_illustration_uses_the_current_step_and_both_photos(self):
        with patch.object(server, "openai", return_value=self.image) as api:
            server.handle("preview", {**self.request, "stepIndex": 1})
        self.assertIn(b"Illustrate ONLY step 2: Hem both edges", api.call_args.args[1])
        self.assertEqual(api.call_args.args[1].count(b'name="image[]"'), 2)

    def test_closed_log_stream_does_not_interrupt_response(self):
        handler = object.__new__(server.Handler)
        with patch.object(server.SimpleHTTPRequestHandler, "log_message", side_effect=OSError):
            handler.log_message("GET %s", "/api/status")


if __name__ == "__main__":
    unittest.main()
