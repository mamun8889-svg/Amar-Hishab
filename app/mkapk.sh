#!/bin/bash
# usage: mkapk.sh <versionCode> <versionName>
cd "$(dirname "$0")"; SH=/home/claude/hishab-project/shell
python3 build.py >/dev/null || exit 1
sed -i "s/versionCode: '[0-9]*'/versionCode: '$1'/; s/versionName: '[^']*'/versionName: '$2'/" proj/apktool.yml
cp index_apk.html proj/assets/index.html; rm -rf X.apk un.apk sg
java -jar $SH/apktool.jar b proj -o X.apk 2>&1 | grep -i "error\|exception" | head -3
python3 - <<'PY'
import zipfile
zi=zipfile.ZipFile('X.apk');zo=zipfile.ZipFile('un.apk','w',zipfile.ZIP_DEFLATED)
for i in zi.infolist():
    if not i.filename.startswith('META-INF/'): zo.writestr(i,zi.read(i.filename),compress_type=i.compress_type)
zo.close()
PY
java -jar $SH/uber.jar -a un.apk --allowResign -o sg >/dev/null 2>&1
cp $(ls sg/*.apk|head -1) /home/claude/Amar-Hishab-v$2.apk
(cd www && rm -f /home/claude/Amar-Hishab-www.zip && zip -qr /home/claude/Amar-Hishab-www.zip .)
B=/home/claude/amar-hishab-backup; mkdir -p $B/apk $B/tools; rm -rf $B/www; cp -r www $B/www; cp /home/claude/Amar-Hishab-v$2.apk $B/apk/; cp mkapk.sh build.py t3.cjs t4.cjs t5.cjs t6.cjs $B/tools/ 2>/dev/null
ls -la /home/claude/Amar-Hishab-v$2.apk
