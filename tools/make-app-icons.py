#!/usr/bin/env python3
"""Keep the old export command pointing at the same artwork as the site."""
from pathlib import Path
from subprocess import run

if __name__ == '__main__':
    run(['node', str(Path(__file__).with_suffix('.cjs'))], check=True)
