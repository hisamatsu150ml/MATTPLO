#!/usr/bin/env python3
"""GitHub版（分割ファイル）から、claude.ai アーティファクト用の1ファイルHTMLを作る。
使い方: python3 tools/build_preview.py [出力先]  （既定: /mnt/project-files/mattplo/index.html）
- css/style.css と js/app.js を埋め込み、fonts/mppunc.woff2 は base64 で埋め込む
- Google同期はプレビューでは使えないので GOOGLE_CLIENT_ID は null にする
- 画像やアイコン（img/）は埋め込まない
"""
import base64, re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
out = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/mattplo/index.html'
html = (R/'index.html').read_text()
css = (R/'css/style.css').read_text()
js = (R/'js/app.js').read_text()
font = base64.b64encode((R/'fonts/mppunc.woff2').read_bytes()).decode()
css = re.sub(r'url\(\.\./fonts/mppunc\.woff2(\?[^)]*)?\)', f'url(data:font/woff2;base64,{font})', css)
js = js.replace('href="privacy.html"', 'href="https://hisamatsu150ml.github.io/MATTPLO/privacy.html"').replace('href="terms.html"', 'href="https://hisamatsu150ml.github.io/MATTPLO/terms.html"')
js = js.replace('const GOOGLE_CLIENT_ID=window.MATTPLO_CLIENT_ID||null;', 'const GOOGLE_CLIENT_ID=null;', 1)
html = re.sub(r'<link rel="(icon|apple-touch-icon|manifest)"[^>]*>', '', html)
html = re.sub(r'<link rel="stylesheet" href="css/style\.css[^"]*">', lambda m: '<style>\n' + css + '</style>', html, count=1)
html = re.sub(r'<script src="js/config\.js[^"]*"></script>\n', '', html, count=1)
html = re.sub(r'<script src="js/app\.js[^"]*"></script>', lambda m: '<script>\n' + js + '</script>', html, count=1)
assert 'css/style.css' not in html and 'js/app.js' not in html, 'build failed'
assert chr(0xFFFD) not in html, 'U+FFFD が含まれるとアーティファクトに公開できません'
pathlib.Path(out).write_text(html)
print('wrote', out, len(html), 'bytes')
