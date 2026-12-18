"""The wrapper on the simulated fixture: python -m unittest test_wrapper (from this folder). Standard library only."""
import hashlib
import tempfile
import unittest
from pathlib import Path

import nwb_roundtrip as rt

FIXTURE = Path(__file__).resolve().parents[1] / "fixtures" / "simulated-lp.dat"


class Wrapper(unittest.TestCase):
    def test_version_names_both(self):
        self.assertRegex(rt.version(), r"^nwb-roundtrip \d+\.\d+\.\d+ \(Python wrapper \d+\.\d+\.\d+\)$")

    def test_convert_restore_is_the_same_file(self):
        want = hashlib.sha256(FIXTURE.read_bytes()).hexdigest()
        with tempfile.TemporaryDirectory() as d:
            made = rt.convert(FIXTURE, Path(d) / "x.out", utc_offset="-05:00", subject_id="s1", sex="U", cell_id="c1")
            self.assertEqual(made.sha256, want)
            self.assertIn("written as given: subject ID, sex, cell ID", made.report)
            back = rt.restore(made.nwb, Path(d) / "back.dat")
            self.assertEqual(hashlib.sha256(back.read_bytes()).hexdigest(), want)
            with self.assertRaisesRegex(rt.RoundtripError, "exists; it is not replaced"):
                rt.restore(made.nwb, back)

    def test_refusals_come_back_as_the_tools_words(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaisesRegex(rt.RoundtripError, "M, F, U"):
                rt.convert(FIXTURE, Path(d) / "y.out", utc_offset="-05:00", sex="female")
            self.assertFalse((Path(d) / "y.out").exists())
            with self.assertRaisesRegex(rt.RoundtripError, "-05:00"):
                rt.convert(FIXTURE, Path(d) / "z.out", utc_offset="EST")
            with self.assertRaisesRegex(rt.RoundtripError, "one of them"):
                rt.convert(FIXTURE, Path(d) / "z.out")

    def test_scan_flags_the_time_zone_and_a_zone_settles_it(self):
        self.assertRegex(rt.scan(FIXTURE), r"FLAG +no-time-zone")
        self.assertRegex(rt.scan(FIXTURE, time_zone="America/New_York"), r"ready: .*UTC-05:00 \(America/New_York on that date\)")
        with tempfile.TemporaryDirectory() as d:
            made = rt.convert(FIXTURE, Path(d) / "t.out", time_zone="America/New_York")
            self.assertIn("times as UTC-05:00, as you chose (America/New_York on that date)", made.report)

    def test_verify_and_describe(self):
        self.assertIn("1 of 1 identical", rt.verify(FIXTURE))
        self.assertIn("series", rt.describe(FIXTURE))
        with self.assertRaises(rt.RoundtripError):
            rt.verify(Path(__file__))


if __name__ == "__main__":
    unittest.main()
