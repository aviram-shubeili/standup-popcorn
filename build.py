"""Validate the extension and package its runtime files without project or team data."""
import json
import os
import struct
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
manifest = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))
tag = os.getenv('GITHUB_REF', '')
if tag.startswith('refs/tags/') and tag != 'refs/tags/v' + manifest['version']:
    raise ValueError('Release tag must match the manifest version')
if manifest['manifest_version'] != 3 or manifest['content_scripts'][0]['matches'] != ['https://dev.azure.com/*']:
    raise ValueError('Expected a Manifest V3 extension for Azure DevOps')

readme = (root / 'README.md').read_text(encoding='utf-8')
guide = readme.partition('<!-- install-guide -->')[2].partition('<!-- source-guide -->')[0].strip()
if not guide:
    raise ValueError('Missing installation guide')
with ZipFile(root / 'Standup-Popcorn.zip', 'w', ZIP_DEFLATED) as archive:
    for size, name in manifest['icons'].items():
        if name != f'icons/popcorn-{int(size)}.png':
            raise ValueError(f'Unexpected icon path: {name}')
        png = (root / name).read_bytes()
        if not png.startswith(b'\x89PNG\r\n\x1a\n') or struct.unpack('>II', png[16:24]) != (int(size), int(size)):
            raise ValueError(f'Expected a {size}x{size} PNG: {name}')
    for name in ('manifest.json', 'popcorn.js', 'updates.js', 'update.html', 'update.css', 'update.js',
                 *manifest['icons'].values()):
        archive.write(root / name, name)
    archive.writestr('README.md', '# Standup Popcorn\n\n' + guide + '\n')
