#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
إصلاح React error #310 (Rendered more hooks than during the previous render)
في شاشة الغرفة: useEffect بتاع زر الرجوع كان متنادى بعد early return،
فعدد الـhooks بيتغير بين الرندر الأول والرندر اللي بعده.
السكربت بينقل الـuseEffect فوق الـearly return. آمن لو اتشغل أكتر من مرة.
"""
import os, re, sys

PATH = os.path.join("components", "RoomClient.tsx")
MARK = "  // الرجوع: يقفل البانل/الشيت المفتوح الأول"
EARLY = "  if (!ready) {"

def main():
    if not os.path.isfile(PATH):
        print("مش لاقي components/RoomClient.tsx — شغّل السكربت من جوه فولدر المشروع.")
        return 1
    s = open(PATH, encoding="utf-8").read()

    if MARK not in s:
        print("مفيش حاجة تتصلح: البلوك مش موجود في الملف (يمكن اتشال أو الملف مختلف).")
        return 0

    start = s.index(MARK)
    end = s.index("}, [panel, showColors, userMenu, infoUser]);", start)
    end = s.index("\n", end) + 1
    block = s[start:end]

    early = s.index(EARLY)

    if start < early:
        print("تمام — الـuseEffect أصلاً فوق الـearly return. مفيش تغيير.")
        return 0

    after = s[end:]
    if after.startswith("\n"):
        after = after[1:]
    rest = s[:start] + after
    early2 = rest.index(EARLY)
    head = rest[:early2].rstrip("\n") + "\n\n"
    fixed = head + block + "\n" + rest[early2:]
    open(PATH, "w", encoding="utf-8").write(fixed)
    print("اتصلح: الـuseEffect اتنقل فوق if (!ready) — ترتيب الـhooks بقى ثابت.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
