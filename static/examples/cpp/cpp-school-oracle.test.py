import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import time
import unittest

spec = importlib.util.spec_from_file_location("current_school_oracle", Path(__file__).with_name("cpp-school-oracle.py"))
oracle = importlib.util.module_from_spec(spec)
spec.loader.exec_module(oracle)


class Worker:
    def __init__(self, code=None):
        self.code = code

    def poll(self):
        return self.code


class ReadyBarrier(unittest.TestCase):
    def test_created_and_partial_files_are_not_complete_records(self):
        with tempfile.TemporaryDirectory(prefix="teaql-ready-json-") as folder:
            root = Path(folder)
            (root / "a.ready").write_text("")
            (root / "b.ready").write_text('{"observedVersion":1}')
            # Exact original reader fails on the retained empty-file race.
            with self.assertRaises(json.JSONDecodeError):
                json.loads((root / "a.ready").read_text())
            def finish():
                time.sleep(0.03)
                (root / "a.ready").write_text('{"observedVersion":')
                time.sleep(0.03)
                (root / "a.ready").write_text('{"observedVersion":1}')
            writer = threading.Thread(target=finish)
            writer.start()
            try:
                self.assertEqual(oracle.wait_for_ready_versions(root, [Worker(), Worker()], timeout=1), [1, 1])
            finally:
                writer.join(timeout=1)
                self.assertFalse(writer.is_alive())

    def test_missing_or_permanently_malformed_payload_times_out(self):
        with tempfile.TemporaryDirectory(prefix="teaql-ready-json-") as folder:
            root = Path(folder)
            for value in [None, "", "{not-json"]:
                if value is not None:
                    (root / "a.ready").write_text(value)
                with self.assertRaisesRegex(ValueError, "ready JSON deadline"):
                    oracle.wait_for_ready_versions(root, [Worker(), Worker()], timeout=0.03)

    def test_dead_worker_and_invalid_versions_still_fail(self):
        with tempfile.TemporaryDirectory(prefix="teaql-ready-json-") as folder:
            root = Path(folder)
            (root / "a.ready").write_text('{"observedVersion":1}')
            (root / "b.ready").write_text('{"observedVersion":1}')
            with self.assertRaisesRegex(ValueError, "Workers failed"):
                oracle.wait_for_ready_versions(root, [Worker(1), Worker()], timeout=0.1)
            for value in [True, None, "1"]:
                (root / "a.ready").write_text(json.dumps({"observedVersion": value}))
                with self.assertRaisesRegex(ValueError, "Invalid worker ready JSON version"):
                    oracle.wait_for_ready_versions(root, [Worker(), Worker()], timeout=0.1)
            (root / "a.ready").write_text('{"observedVersion":2}')
            versions = oracle.wait_for_ready_versions(root, [Worker(), Worker()], timeout=0.1)
            # Preserve the original business precondition; no retry may turn
            # a wrong observed version into a valid synchronized round.
            with self.assertRaises(ValueError):
                oracle.require(versions == [1, 1], "Workers must both load version 1 before release")


if __name__ == "__main__":
    unittest.main()
