"""Package the prepared source and a dependency-free shared walk."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]


def package(suffix, files):
    out = root / f'SFU-Simulator-{suffix}.zip'
    temp = out.with_suffix('.tmp')
    with ZipFile(temp, 'w', ZIP_DEFLATED, compresslevel=7) as archive:
        for file in files:
            archive.write(file, Path('SFU-Simulator') / file.relative_to(root))
    with ZipFile(temp) as archive:
        assert archive.testzip() is None and len(archive.namelist()) == len(files)
    temp.replace(out)
    print(out.name, len(files), 'files', round(out.stat().st_size / 1e6, 2), 'MB')


source = [root / s for s in [
    '.github/workflows/deploy.yml',
    '.gitignore', 'package.json', 'package-lock.json', 'index.html', 'feedback.html',
    'vite.config.js', 'wrangler.jsonc', 'README.md', 'DATA.md', 'FRIENDS.md', 'Room-footprints.csv'
]]
for directory in ['src', 'server', 'tests', 'public', 'scripts', 'docs']:
    source += sorted(f for f in (root / directory).rglob('*') if f.is_file()
                     and '__pycache__' not in f.parts and not f.name.startswith('.'))
package('Source', source)
package('Friends', [root / s for s in [
    'SFU-Simulator.html', 'FRIENDS.md', 'docs/online.md', 'docs/games.md',
    'scripts/friends.mjs', 'src/party-protocol.mjs', 'src/pose-stream.mjs'
]])
