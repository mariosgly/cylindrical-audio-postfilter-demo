"""Encode the original listening excerpts as 8 kbps MP3 and index them."""

import argparse
import csv
from pathlib import Path
from shutil import which
import subprocess
from tempfile import TemporaryDirectory


MP3_COLUMN = "mp3-8k"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path, help="Listening export clips.csv")
    args = parser.parse_args()
    if which("ffmpeg") is None:
        parser.error("FFmpeg with libmp3lame is required")

    manifest = args.manifest.resolve()
    with manifest.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        fields = list(reader.fieldnames or [])
        rows = list(reader)
    if "original" not in fields or not rows:
        parser.error("Expected an exported clips.csv with original audio paths")
    if MP3_COLUMN not in fields:
        fields.append(MP3_COLUMN)

    for row in rows:
        if not row.get("original"):
            parser.error("A manifest row is missing its original audio path")
        original = manifest.parent / row["original"]
        if not original.is_file() or not original.resolve().is_relative_to(manifest.parent):
            parser.error(f"Expected a readable original audio file inside {manifest.parent}: {original}")
        destination = original.with_name(f"{MP3_COLUMN}.mp3")
        if not destination.is_file() or destination.stat().st_mtime_ns < original.stat().st_mtime_ns:
            print(f"Encoding {original.name} for track {row.get('track_id', '')}", flush=True)
            with TemporaryDirectory(dir=destination.parent, prefix=".mp3-") as temporary:
                staged = Path(temporary) / destination.name
                subprocess.run([
                    "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-i", str(original),
                    "-map", "0:a:0", "-map_metadata", "-1", "-ac", "1", "-ar", "24000",
                    "-c:a", "libmp3lame", "-b:a", "8k", "-abr", "0", str(staged),
                ], check=True)
                staged.replace(destination)
        row[MP3_COLUMN] = destination.relative_to(manifest.parent).as_posix()

    with TemporaryDirectory(dir=manifest.parent, prefix=".manifest-") as temporary:
        staged = Path(temporary) / manifest.name
        with staged.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=fields)
            writer.writeheader()
            writer.writerows(rows)
        staged.replace(manifest)
    print(f"Updated {manifest} with {len(rows)} MP3 clips")


if __name__ == "__main__":
    main()
