"""Static stack-frame extraction from xtensa objdump disassembly.

Validated against attempt4-stack-verification.json (Journey::begin 3904).
Usage: python elf-stack-frames.py <firmware.elf> [--json out.json]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

OBJDUMP = str(Path.home() / '.platformio/packages/toolchain-xtensa-esp-elf/bin/xtensa-esp32s3-elf-objdump')

FUNCS = [
    'Journey::begin()',
    'networkTask(void*)',
    'setup()',
    'loopTask(void*)',
    'JourneyLogic::replay(State&, Event const&)',
]

# disasm labels may carry fully-qualified parameter types; match by prefix
ALIAS = {
    'JourneyLogic::replay(State&, Event const&)': 'JourneyLogic::replay(JourneyLogic::State&, JourneyLogic::Event const&)',
}

func_re = re.compile(r'^([0-9a-f]{8}) <(.+)>:$')
entry_re = re.compile(r'\bentry\s+a\d+,\s+(0x[0-9a-fA-F]+|\d+)$')
addi_re = re.compile(r'\baddi(?:\.n)?\s+sp,\s*sp,\s+-(\d+)$')
call_re = re.compile(r'\b(?:call0|call4|call8|call12)\s+(\S+)\s*$')


def imm(v):
    return int(v, 16) if v.startswith('0x') else int(v)


def parse(elf):
    out = subprocess.run([OBJDUMP, '-d', '-C', elf], capture_output=True, text=True).stdout
    frames = {}   # name -> own frame bytes
    calls = {}    # name -> set(callee)
    cur = None
    for line in out.splitlines():
        m = func_re.match(line)
        if m:
            cur = m.group(2)
            frames.setdefault(cur, 0)
            calls.setdefault(cur, set())
            continue
        if cur is None:
            continue
        m = entry_re.search(line)
        if m:
            # windowed ABI: entry as, alloc (gcc emits alloc with low nibble 0)
            frames[cur] = max(frames[cur], imm(m.group(1)) & ~0xF)
            continue
        m = addi_re.search(line)
        if m:
            frames[cur] += int(m.group(1))
            continue
        m = call_re.search(line)
        if m:
            calls[cur].add(m.group(1).lstrip('*'))
    return frames, calls


def deep(name, frames, calls, seen):
    if name not in frames or name in seen:
        return 0
    seen = seen | {name}
    best = 0
    for c in calls.get(name, ()):
        best = max(best, deep(c, frames, calls, seen))
    return frames[name] + best


def main():
    elf = sys.argv[1]
    frames, calls = parse(elf)
    res = {}
    for f in FUNCS:
        label = ALIAS.get(f, f)
        res[f] = deep(label, frames, calls, frozenset())
    for f, v in res.items():
        print(f'{f}: {v}')
    if '--json' in sys.argv:
        out = sys.argv[sys.argv.index('--json') + 1]
        Path(out).write_text(json.dumps(res, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    main()
