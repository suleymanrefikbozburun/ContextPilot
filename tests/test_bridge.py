from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from app import Bridge


class BridgeTests(TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)
        self.store = Bridge(self.path)

    def test_save_reopen_and_conflict(self):
        data = {"projects": [{"name": "İzmir"}]}
        self.assertTrue(self.store.save(0, data))
        self.assertFalse(self.store.save(0, {"projects": [1]}))
        self.assertEqual(Bridge(self.path).load(), {"rev": 1, "data": data})

    @patch("app.ollama", side_effect=ConnectionError)
    def test_offline(self, _):
        self.assertFalse(self.store.status())
        self.assertIsNone(self.store.chat([]))

    @patch("app.ollama", return_value={"message": {"content": "Tamam"}})
    def test_uses_local_model(self, fake):
        self.assertEqual(self.store.chat([]), "Tamam")
        self.assertEqual(fake.call_args.args[1]["model"], "qwen3:1.7b")
