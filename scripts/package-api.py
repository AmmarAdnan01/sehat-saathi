#!/usr/bin/env python3
"""Create an isolated production archive; never copy local secrets or user data."""
from pathlib import Path
import shutil, subprocess, tempfile, zipfile
root = Path(__file__).resolve().parent.parent
source = root / 'api'
output = root / 'artifacts'
output.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='sehat-api-') as temp:
    stage = Path(temp) / 'api'
    stage.mkdir()
    for folder in ['app', 'bootstrap', 'config', 'database', 'public', 'resources', 'routes', 'storage']:
        shutil.copytree(source / folder, stage / folder, ignore=shutil.ignore_patterns('*.sqlite*', '*.log', 'cache', '.DS_Store'))
    for folder in ['bootstrap/cache', 'storage/framework/cache/data', 'storage/framework/sessions', 'storage/framework/views', 'storage/logs']:
        target = stage / folder
        if target.exists():
            shutil.rmtree(target)
        target.mkdir(parents=True, exist_ok=True)
        (target / '.gitignore').write_text('*\n!.gitignore\n')
    # No runtime artifacts from local app storage are shipped.
    shutil.rmtree(stage / 'storage/app', ignore_errors=True)
    (stage / 'storage/app/private').mkdir(parents=True)
    (stage / 'storage/app/public').mkdir(parents=True)
    for name in ['artisan', 'composer.json', 'composer.lock', '.env.production.example']:
        shutil.copy2(source / name, stage / name)
    subprocess.run(['composer', 'install', '--no-dev', '--prefer-dist', '--optimize-autoloader', '--no-interaction'], cwd=stage, check=True)
    archive = output / 'sehat-saathi-api.zip'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
        for file in sorted(stage.rglob('*')):
            if file.is_file():
                z.write(file, file.relative_to(stage))
    print(f'Prepared {archive}')
