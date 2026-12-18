#!/usr/bin/env python3
"""把一個簡報包加密成播放器可讀的格式。

用法：python3 encrypt_deck.py <簡報包資料夾> <觀看密碼>
  資料夾內需有 deck.json 與（可選）img/。
  產生 deck.enc.json 與 img/<原檔名>.enc，並刪除明文 deck.json 與原圖。
格式：PBKDF2-SHA256 250000 次 → AES-256-GCM。
  deck.enc.json = {"salt","iv","ct"}（base64）；明文 JSON 多一個欄位 imgs（圖片檔名清單）。
  img/*.enc     = iv(12 bytes) + 密文（與 deck 共用同一把金鑰）。
"""
import sys, os, json, base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

def main(folder, pw):
    dj = os.path.join(folder, 'deck.json')
    deck = json.load(open(dj, encoding='utf-8'))
    salt = os.urandom(16)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=250000).derive(pw.encode('utf-8'))
    aes = AESGCM(key)
    imgdir = os.path.join(folder, 'img')
    names = sorted(n for n in os.listdir(imgdir) if not n.endswith('.enc') and not n.startswith('.')) if os.path.isdir(imgdir) else []
    for n in names:
        p = os.path.join(imgdir, n); iv = os.urandom(12)
        open(p + '.enc', 'wb').write(iv + aes.encrypt(iv, open(p, 'rb').read(), None))
        os.remove(p)
    deck['imgs'] = names
    iv = os.urandom(12)
    ct = aes.encrypt(iv, json.dumps(deck, ensure_ascii=False).encode('utf-8'), None)
    b = lambda x: base64.b64encode(x).decode()
    json.dump({'salt': b(salt), 'iv': b(iv), 'ct': b(ct)}, open(os.path.join(folder, 'deck.enc.json'), 'w'))
    os.remove(dj)
    print('已加密：%s（%d 張圖）' % (folder, len(names)))

if __name__ == '__main__':
    if len(sys.argv) != 3: print(__doc__); sys.exit(1)
    main(sys.argv[1], sys.argv[2])
