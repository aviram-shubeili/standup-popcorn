"""Validate the extension and package its runtime files without project or team data."""
import json
import os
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
    for name in ('manifest.json', 'popcorn.js', 'updates.js'):
        archive.write(root / name, name)
    archive.writestr('README.md', '# Standup Popcorn\n\n' + guide + '\n')
