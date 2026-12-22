import os
import pathlib
import random
import struct
import subprocess
import sys
import tempfile
import wave
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests/ui'))
sys.dont_write_bytecode = True
import run
from playwright.sync_api import sync_playwright

PAUSE = object()
LEAD_SECONDS = 4
PAUSE_SECONDS = 7
BRAVE = [pathlib.Path(os.environ.get(place, 'C:/none')) / 'BraveSoftware/Brave-Browser/Application/brave.exe' for place in ('LOCALAPPDATA', 'PROGRAMFILES')]


def powershell(script):
    return subprocess.run(['powershell', '-NoProfile', '-Command', script], capture_output=True, text=True, timeout=40)


def voice_for(language):
    result = powershell("Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | "
                        "ForEach-Object { $_.VoiceInfo.Culture.Name + '|' + $_.VoiceInfo.Name }")
    voices = [line.strip().split('|', 1) for line in result.stdout.splitlines() if '|' in line]
    return next((name for culture, name in voices if culture.lower().startswith(language)), None)


def samples_of(folder, voice, text):
    target = pathlib.Path(folder) / 'part.wav'
    script = ("Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
              f"$s.SelectVoice('{voice}'); $s.Rate = -1; "
              "$f = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(48000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono); "
              f"$s.SetOutputToWaveFile('{target}', $f); $s.Speak('{text}'); $s.Dispose()")
    if powershell(script).returncode:
        raise RuntimeError('Windows could not speak the sentence.')
    with wave.open(str(target)) as clip:
        return list(struct.unpack(f'<{clip.getnframes()}h', clip.readframes(clip.getnframes())))


def record(folder, name, parts, spoken, noise=0, gain=1.0):
    generator = random.Random(3)
    track = [0] * (48000 * LEAD_SECONDS)
    for part in parts:
        track += [0] * (48000 * PAUSE_SECONDS) if part is PAUSE else spoken[part]
    track += [0] * 48000 * 3
    mixed = [max(-32768, min(32767, int(value * gain + (generator.gauss(0, noise) if noise else 0)))) for value in track]
    target = pathlib.Path(folder) / (name + '.wav')
    with wave.open(str(target), 'wb') as clip:
        clip.setparams((1, 2, 48000, len(mixed), 'NONE', 'not compressed'))
        clip.writeframes(struct.pack(f'<{len(mixed)}h', *mixed))
    return target


def open_app(playwright, base, recording, hands_free=False, browser=None):
    launched = playwright.chromium.launch(
        **({'executable_path': str(browser)} if browser else {'channel': 'chrome'}),
        args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', f'--use-file-for-fake-audio-capture={recording}%noloop'],
    )
    context = launched.new_context(viewport={'width': 1440, 'height': 900}, permissions=['microphone'])
    page = context.new_page()
    page.set_default_timeout(20000)
    page.add_init_script(f"localStorage.setItem('nexus.spoken-language', 'en-US'); localStorage.setItem('nexus.hands-free', '{'on' if hands_free else 'off'}')")
    page.goto(base + '?realSpeech=1')
    page.wait_for_selector('.hero')
    if not hands_free:
        page.click('.toolbar-speak')
    return launched, page


CASES = {
    'a command': (['Open requirements'], {}, ['.req-card']),
    'a command in loud noise': (['Open requirements'], {'noise': 2500, 'gain': 0.4}, ['.req-card']),
    'a very quiet voice': (['Open requirements'], {'gain': 0.01}, ['.req-card']),
    'hands-free with the brand name': (['Hey Nexus, open requirements'], {}, ['.req-card']),
    'evidence checked and read aloud': (['Check the evidence for pay 104'], {}, ['.voice-transcript:has-text("The AI found no problem")']),
    'a form filled in and then declined': (
        ['New requirement', PAUSE, 'Jira project payments', PAUSE, 'Summary refunds arrive within one day', PAUSE, 'Acceptance criteria the refund is visible in the bank account', PAUSE, 'Save', PAUSE, 'No'],
        {}, ['dialog #summary', '.voice-confirm:has-text("Create requirement?")', '.voice-transcript:has-text("Cancelled")'],
    ),
    'a form approved by voice': (
        ['New requirement', PAUSE, 'Jira project payments', PAUSE, 'Summary refunds arrive within one day', PAUSE, 'Acceptance criteria the refund is visible in the bank account', PAUSE, 'Save', PAUSE, 'Yes'],
        {}, ['.voice-confirm:has-text("Create requirement?")', '.callout-ok:has-text("Requirement created in Jira")'],
    ),
}


def attempt(job):
    name, base, recording, expected, hands_free = job
    with sync_playwright() as playwright:
        launched, page = open_app(playwright, base, recording, hands_free)
        try:
            for selector in expected:
                page.wait_for_selector(selector, timeout=60000)
            summary = page.evaluate("window.testCalls.filter(call => call[0] === 'create').map(call => call[1].summary).join()")
            return name, True, summary
        except Exception:
            heard = page.locator('.voice-panel, .voice-confirm').all_inner_texts()
            return name, False, f'waited for {selector}, NEXUS showed {heard}'
        finally:
            launched.close()


def brave_refuses(base, recording):
    browser = next((path for path in BRAVE if path.exists()), None)
    if not browser:
        return 'Brave explains why voice is off', True, 'skipped, Brave is not installed'
    with sync_playwright() as playwright:
        launched, page = open_app(playwright, base, recording, browser=browser)
        try:
            page.wait_for_selector('.voice-panel:has-text("Brave blocks the speech service")')
            return 'Brave explains why voice is off', True, ''
        except Exception as error:
            return 'Brave explains why voice is off', False, str(error)[:200]
        finally:
            launched.close()


def main():
    voice = voice_for('en')
    if not voice:
        print('No English Windows voice is installed.')
        return 1
    with tempfile.TemporaryDirectory() as folder, tempfile.TemporaryDirectory() as site:
        subprocess.run(['node', str(ROOT / 'static/nexus/node_modules/vite/bin/vite.js'), 'build', '--config', str(ROOT / 'tests/ui/vite.config.mjs'), '--outDir', site],
                       cwd=ROOT, capture_output=True, check=True)
        base = run.serve(site)
        texts = sorted({part for parts, _, _ in CASES.values() for part in parts if part is not PAUSE})
        spoken = {text: samples_of(folder, voice, text) for text in texts}
        jobs = [
            (name, base, record(folder, str(index), parts, spoken, **options), expected, 'hands-free' in name)
            for index, (name, (parts, options, expected)) in enumerate(CASES.items())
        ]
        with ThreadPoolExecutor(3) as pool:
            results = [*pool.map(attempt, jobs), brave_refuses(base, jobs[0][2])]
    for name, passed, detail in results:
        print(('ok    ' if passed else 'FAIL  ') + name + (': ' + detail if detail else ''))
    return 0 if all(passed for _, passed, _ in results) else 1


if __name__ == '__main__':
    sys.exit(main())
