import shutil, sys, zipfile
from pathlib import Path

base, dex, assets, dest = map(Path, sys.argv[1:])
if dest.exists():
    raise SystemExit('Refusing to replace unsigned APK')
shutil.copyfile(base, dest)
with zipfile.ZipFile(dest, 'a') as apk:
    apk.write(dex, 'classes.dex', compress_type=zipfile.ZIP_DEFLATED)
    for file in sorted(assets.rglob('*')):
        if file.is_file():
            name = 'assets/' + file.relative_to(assets).as_posix()
            apk.write(file, name, compress_type=zipfile.ZIP_STORED if file.suffix=='.WAV' else zipfile.ZIP_DEFLATED)
