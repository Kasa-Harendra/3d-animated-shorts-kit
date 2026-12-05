#!/usr/bin/env python3
"""Free voiceover & alignment tool for claude-3d-animated-shorts.
Supports Kokoro-TTS (default, voice: am_fenrir), Edge-TTS, and Qwen3 Voice-Clone.

Inputs:
  script.json:
    {
      "lines": [
        {"id": "0", "vo": "The first line spoken."},
        {"id": "1", "vo": "The second line spoken."}
      ]
    }
  Or a plain script.txt (one paragraph or line per cue).

Outputs:
  voice_raw.mp3   - Loudness-matched speech audio
  voice.wav       - Resampled WAV for downstream video assembly
  timing_raw.json - {duration, lines: [{id, text, start, end, words: [{w, t}]}]}
  words.json      - [{w, start, end, line, who}] for engine/main.js
  lines.json      - [{i, text, start, end, shot}] for engine/main.js
"""

import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SR = 24000

EDGE_SHORTCUTS = {
    "christopher": "en-US-ChristopherNeural",
    "guy": "en-US-GuyNeural",
    "jenny": "en-US-JennyNeural",
    "aria": "en-US-AriaNeural",
    "ryan": "en-GB-RyanNeural",
    "sonia": "en-GB-SoniaNeural",
    "prabhat": "en-IN-PrabhatNeural",
    "neerja": "en-IN-NeerjaNeural",
    "madhur": "hi-IN-MadhurNeural",
    "swara": "hi-IN-SwaraNeural",
    "ninh": "vi-VN-NamMinhNeural",
    "hoaimy": "vi-VN-HoaiMyNeural"
}

VOICE_CLONE_SCRIPT = Path("/Volumes/Disk D/Projects/Others/Video-Generation/stickman/.agents/skills/stickman/scripts/voice_clone_pipeline.py")
if not VOICE_CLONE_SCRIPT.exists():
    VOICE_CLONE_SCRIPT = Path("/Users/kasaharendra/.gemini/config/skills/manim/scripts/voice_clone_pipeline.py")


def load_edge_tts():
    try:
        import edge_tts
        return edge_tts
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--user", "--break-system-packages", "edge-tts"], check=True)
        import edge_tts
        return edge_tts


def get_audio_duration(file_path):
    cmd = [
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(file_path)
    ]
    return float(subprocess.check_output(cmd).decode().strip())


def synthesize_line_edge(text, voice, speed=1.0, out_path="line.mp3"):
    edge_tts = load_edge_tts()
    voice_name = EDGE_SHORTCUTS.get(voice.lower(), voice)
    pct = int(round((speed - 1.0) * 100))
    rate_str = f"{pct:+d}%"

    async def _run():
        comm = edge_tts.Communicate(text, voice_name, rate=rate_str)
        await comm.save(str(out_path))

    asyncio.run(_run())
    return out_path


KOKORO_BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
KOKORO_FILES = ("kokoro-v1.0.onnx", "voices-v1.0.bin")
KOKORO_CACHE = Path(os.path.expanduser("~/.cache/kokoro"))


def ensure_kokoro_models(model_dir=KOKORO_CACHE):
    import urllib.request
    model_dir = Path(model_dir)
    model_dir.mkdir(parents=True, exist_ok=True)
    paths = []
    for fname in KOKORO_FILES:
        p = model_dir / fname
        if not p.exists() or p.stat().st_size < 1_000_000:
            print(f"Downloading Kokoro model file {fname} (one-time)...", flush=True)
            tmp = model_dir / (fname + ".part")
            urllib.request.urlretrieve(KOKORO_BASE + fname, tmp)
            tmp.replace(p)
        paths.append(str(p))
    return paths[0], paths[1]


def find_kokoro_python():
    candidates = [
        sys.executable,
        shutil.which("python3.11"),
        shutil.which("python3.12"),
        "/Library/Frameworks/Python.framework/Versions/3.11/bin/python3.11",
        os.path.expanduser("~/.roblox-shorts-venv/bin/python"),
    ]
    for py in candidates:
        if not py or not Path(py).exists():
            continue
        res = subprocess.run([py, "-c", "import kokoro_onnx, numpy"], capture_output=True)
        if res.returncode == 0:
            return py
    return None


def synthesize_line_kokoro(text, voice="am_fenrir", speed=1.0, out_path="line.wav", model_dir=KOKORO_CACHE):
    model_path, voices_path = ensure_kokoro_models(model_dir)
    py = find_kokoro_python()
    if not py:
        sys.exit(
            "kokoro-onnx is not installed in any detected Python (3.10-3.12). "
            "Install it with: python3.11 -m pip install kokoro-onnx numpy"
        )
    helper = """
import sys, wave, numpy as np
from kokoro_onnx import Kokoro
model_path, voices_path, voice, speed, text, out_path = sys.argv[1:]
k = Kokoro(model_path, voices_path)
x, sr = k.create(text, voice=voice, speed=float(speed), lang="en-us")
x = np.asarray(x, dtype=np.float32)
idx = np.where(np.abs(x) > 0.01)[0]
if len(idx):
    a = max(0, int(idx[0]) - int(0.04 * sr))
    b = min(len(x), int(idx[-1]) + int(0.04 * sr))
    x = x[a:b]
pcm = np.clip(x * 32767.0, -32768, 32767).astype(np.int16)
with wave.open(out_path, "wb") as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(int(sr))
    wf.writeframes(pcm.tobytes())
"""
    subprocess.run(
        [py, "-c", helper, model_path, voices_path, voice, str(speed), text, str(out_path)],
        check=True,
    )
    return out_path


def synthesize_line_clone(text, voice, out_path="line.wav"):
    if not VOICE_CLONE_SCRIPT.exists():
        sys.exit(f"Voice clone pipeline not found at {VOICE_CLONE_SCRIPT}")
    cmd = [
        sys.executable, str(VOICE_CLONE_SCRIPT),
        "--voice", voice,
        "--text", text,
        "--output", str(out_path)
    ]
    subprocess.run(cmd, check=True)
    return out_path


def align_words_pocketsphinx(audio_path, text):
    """Attempt word alignment using pocketsphinx; fall back to proportional timing."""
    clean_words = re.sub(r"[^a-zA-Z0-9' ]", " ", text).lower().split()
    if not clean_words:
        return []
    try:
        from pocketsphinx import Decoder
        raw = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(audio_path), "-ar", "16000", "-ac", "1", "-f", "s16le", "-"],
            capture_output=True, check=True
        ).stdout
        d = Decoder(samprate=16000, loglevel="FATAL", bestpath=False)
        d.set_align_text(" ".join(clean_words))
        d.start_utt()
        d.process_raw(raw, full_utt=True)
        d.end_utt()
        seg = d.seg()
        if seg:
            words = []
            for s in seg:
                w_str = s.word.strip("<>").strip()
                if w_str:
                    words.append({
                        "w": w_str,
                        "start": round(s.start_frame / 100.0, 3),
                        "end": round((s.end_frame + 1) / 100.0, 3)
                    })
            if words:
                return words
    except Exception:
        pass

    # Fallback: estimate word timestamps evenly across audio duration
    dur = get_audio_duration(audio_path)
    words = []
    tot = sum(len(w) + 1 for w in clean_words)
    cur = 0.0
    for w in clean_words:
        w_dur = dur * (len(w) + 1) / tot
        words.append({
            "w": w,
            "start": round(cur, 3),
            "end": round(cur + w_dur, 3)
        })
        cur += w_dur
    return words


def main():
    ap = argparse.ArgumentParser(description="Multi-engine TTS & Timing Generator for Claude 3D Shorts.")
    ap.add_argument("--script", default="script.json", help="Path to script.json or script.txt")
    ap.add_argument("--engine", choices=["kokoro", "edge", "clone"], default="kokoro", help="TTS Engine: kokoro (default), edge, or clone")
    ap.add_argument("--voice", default="am_fenrir", help="Kokoro voice (default: am_fenrir), Edge shortcut, or clone profile name")
    ap.add_argument("--speed", type=float, default=1.0, help="Speech rate multiplier (default: 1.0)")
    ap.add_argument("--lead", type=float, default=0.25, help="Initial audio lead-in silence (default: 0.25s)")
    ap.add_argument("--gap", type=float, default=0.35, help="Gap between spoken lines (default: 0.35s)")
    ap.add_argument("--work-dir", default=".", help="Directory to output voice and timing files")
    o = ap.parse_args()

    work = Path(o.work_dir)
    work.mkdir(parents=True, exist_ok=True)
    script_path = work / o.script if not Path(o.script).is_absolute() else Path(o.script)

    lines_input = []
    if script_path.suffix == ".json" and script_path.exists():
        data = json.loads(script_path.read_text(encoding="utf-8"))
        lines_input = data.get("lines", [])
    elif script_path.exists():
        raw = script_path.read_text(encoding="utf-8")
        paras = [p.strip() for p in re.split(r"\n\s*\n", raw) if p.strip()]
        for idx, p in enumerate(paras):
            lines_input.append({"id": str(idx), "vo": p})
    else:
        sys.exit(f"Script file not found: {script_path}")

    parts_dir = work / "voice_parts"
    parts_dir.mkdir(exist_ok=True)

    concat_files = []
    line_results = []
    cur_time = o.lead

    for idx, l in enumerate(lines_input):
        vo_text = l.get("vo", l.get("text", "")).strip()
        lid = str(l.get("id", idx))
        if not vo_text:
            continue

        part_file = parts_dir / f"line_{lid}.mp3"
        print(f"Synthesizing [{lid}]: {vo_text[:50]}...", flush=True)

        if o.engine == "kokoro":
            part_file = part_file.with_suffix(".wav")
            synthesize_line_kokoro(vo_text, o.voice, speed=o.speed, out_path=part_file)
        elif o.engine == "clone":
            part_file = part_file.with_suffix(".wav")
            synthesize_line_clone(vo_text, o.voice, out_path=part_file)
        else:
            synthesize_line_edge(vo_text, o.voice, speed=o.speed, out_path=part_file)

        dur = get_audio_duration(part_file)
        raw_words = align_words_pocketsphinx(part_file, vo_text)

        line_start = round(cur_time, 3)
        line_end = round(cur_time + dur, 3)

        adjusted_words = []
        for w in raw_words:
            adjusted_words.append({
                "w": w["w"],
                "start": round(cur_time + w["start"], 3),
                "end": round(cur_time + w["end"], 3)
            })

        line_results.append({
            "id": lid,
            "text": vo_text,
            "start": line_start,
            "end": line_end,
            "words": adjusted_words
        })

        concat_files.append((part_file, dur))
        cur_time += dur + o.gap

    # Build master voice audio with ffmpeg concat
    concat_list = work / "concat_list.txt"
    with open(concat_list, "w", encoding="utf-8") as f:
        for p, d in concat_files:
            f.write(f"file '{p.resolve()}'\n")

    master_mp3 = work / "voice_raw.mp3"
    master_wav = work / "voice.wav"

    cmd_concat = [
        "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
        "-i", str(concat_list),
        "-c:a", "libmp3lame", "-b:a", "192k", str(master_mp3)
    ]
    subprocess.run(cmd_concat, check=True)

    # Resample WAV for 3D engine video render
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(master_mp3), "-ar", "44100", "-ac", "1", str(master_wav)], check=True)
    concat_list.unlink(missing_ok=True)

    total_dur = round(cur_time, 3)
    timing_raw = {
        "duration": total_dur,
        "lines": line_results
    }
    (work / "timing_raw.json").write_text(json.dumps(timing_raw, indent=1, ensure_ascii=False), encoding="utf-8")
    (work / "timing.json").write_text(json.dumps(timing_raw, indent=1, ensure_ascii=False), encoding="utf-8")

    # Generate engine format: film/lines.json and film/words.json
    engine_film = ROOT / "engine" / "film"
    engine_film.mkdir(parents=True, exist_ok=True)

    film_lines = []
    film_words = []
    for idx, l in enumerate(line_results):
        film_lines.append({
            "i": idx,
            "text": l["text"],
            "start": l["start"],
            "end": l["end"],
            "shot": f"{idx+1} {l['text'][:20]}"
        })
        for w in l["words"]:
            film_words.append({
                "w": w["w"],
                "start": w["start"],
                "end": w["end"],
                "line": idx,
                "who": "n"
            })

    (work / "lines.json").write_text(json.dumps(film_lines, indent=1, ensure_ascii=False), encoding="utf-8")
    (work / "words.json").write_text(json.dumps(film_words, indent=1, ensure_ascii=False), encoding="utf-8")

    print("\n✓ Voiceover generation complete!")
    print(f"Total Duration: {total_dur}s | Lines: {len(line_results)}")
    print(f"Audio files: {master_mp3.resolve()} | {master_wav.resolve()}")
    print(f"Timing JSONs: {work / 'timing.json'} | {work / 'words.json'} | {work / 'lines.json'}")


if __name__ == "__main__":
    main()
