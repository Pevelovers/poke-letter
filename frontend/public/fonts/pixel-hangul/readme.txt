Pixel Hangul (PokeLetter Pixel Hangul) — 한글 글꼴

이 폴더의 pixel-hangul.woff2는 "Mona12"(Monad ABXY, https://monadabxy.com)에서 일부 글자만 남기고
글꼴 이름을 바꾼 파일입니다. 원본은 SIL Open Font License 1.1이며(LICENSE-mona.txt), 이 파일도 같은 라이선스를 따릅니다.
원본이 가져다 쓴 글꼴의 라이선스도 함께 둡니다 (LICENSE-ark-pixel.txt, LICENSE-k8x12.txt, LICENSE-mplus.txt, LICENSE-noto-emoji.txt).

[바꾼 내용]
- 한글 완성형 11,172자, 한글 자모(U+3130-318F), 영문·기본 기호·일부 기호만 남겼습니다 (원본 9.4MB → 약 135KB).
  남긴 글자: U+0020-007E, U+00A0-00FF, U+2010-2027, U+2030-203E, U+2190-2199, U+2460-24FF,
  U+25A0-25FF, U+2600-26FF, U+3000-303F, U+3130-318F, U+AC00-D7A3
- woff2로 바꾸고 힌팅을 뺐습니다.
- 글꼴 이름을 "PokeLetter Pixel Hangul"로 바꿨습니다. OFL의 예약된 글꼴 이름("Mona")을 고친 파일에 쓰지 않기 위해서입니다.
  저작권(nameID 0)과 라이선스(nameID 13, 14) 표기는 그대로 남아 있습니다.

[다시 만드는 방법] (Python, fonttools와 brotli 필요: pip install fonttools brotli)
  python make_pixel_hangul.py Mona12.ttf pixel-hangul.woff2
make_pixel_hangul.py:
  # Mona12에서 한글 중심 글자만 남기고, 글꼴 이름을 예약명("Mona")이 없는 이름으로 바꿔 woff2로 만든다
  import sys
  from fontTools import subset
  from fontTools.ttLib import TTFont
  
  src, dst = sys.argv[1], sys.argv[2]
  UNICODES = (
      "U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-203E,U+2190-2199,U+2460-24FF,"
      "U+25A0-25FF,U+2600-26FF,U+3000-303F,U+3130-318F,U+AC00-D7A3"
  )
  FAMILY = "PokeLetter Pixel Hangul"
  PS = "PokeLetterPixelHangul-Regular"
  
  options = subset.Options()
  options.layout_features = ["kern"]
  options.hinting = False
  options.flavor = None
  options.name_IDs = ["*"]
  options.notdef_outline = True
  font = TTFont(src)
  subsetter = subset.Subsetter(options)
  subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
  subsetter.subset(font)
  
  # 이름 표: 저작권(0)·라이선스(13,14)는 그대로 두고 이름 계열만 바꾼다 (OFL 예약명 "Mona"는 쓰지 않는다)
  name = font["name"]
  replacements = {1: FAMILY, 2: "Regular", 3: PS + ";subset", 4: FAMILY + " Regular", 6: PS}
  for record in list(name.names):
      if record.nameID in (16, 17, 21, 22, 25):
          name.removeNames(nameID=record.nameID)
  for name_id, value in replacements.items():
      name.removeNames(nameID=name_id)
      for platform, enc, lang in ((3, 1, 0x409), (1, 0, 0)):
          name.setName(value, name_id, platform, enc, lang)
  font.flavor = "woff2"
  font.save(dst)
  
  check = TTFont(dst)
  names = {r.nameID: r.toUnicode() for r in check["name"].names if r.platformID == 3}
  hangul = sum(1 for c in check.getBestCmap() if 0xAC00 <= c <= 0xD7A3)
  print("family:", names[1], "| full:", names[4], "| ps:", names[6])
  print("한글 완성형:", hangul, "/ 11172 | 전체 글자:", len(check.getBestCmap()))
  joined = " ".join(r.toUnicode() for r in check["name"].names if r.nameID in (1, 3, 4, 6))
  print("이름 계열에 'Mona' 포함 여부:", "Mona" in joined)

[쓰는 곳]
- 한글을 그리는 글꼴입니다. 영문·숫자·기호는 Pokemon DPPt(../pokemon-dppt)가 그립니다 (frontend/src/index.css).
- 개인정보 처리방침(/privacy) 맨 아래에 글꼴 출처를 표기합니다.
