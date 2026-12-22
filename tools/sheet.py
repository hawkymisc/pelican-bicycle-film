"""Contact sheet: python3 tools/sheet.py out/sheet.jpg out/a.jpg out/b.jpg ..."""
import sys
from PIL import Image
fs=sys.argv[2:];w=960;h=402;n=len(fs);c=2
o=Image.new('RGB',(w*c,h*((n+1)//2)))
for i,f in enumerate(fs):o.paste(Image.open(f).resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h))
o.save(sys.argv[1],quality=90)
