# pack.py dist live.css livehtml out : the newest build, fonts carried inside the css as in the live demo
import re,sys,os,shutil,glob
dist,live,html,out=sys.argv[1:]
F=re.compile(r'@font-face\s*\{[^}]*\}')
c=open(live).read();n=glob.glob(dist+'/assets/index-*.css')[0];d=open(n).read()
faces=F.findall(c);body=F.sub('',d);old=F.sub('',c)
def key(s):
  s=re.sub(r'src:.*?(?=unicode-range|font-display|\}|$)','',s,flags=re.S);return re.sub(r'\s+','',s)
have={key(x) for x in F.findall(d)};print('faces',len(faces),'known',sum(key(x) in have for x in faces),'body',len(old),len(body),'left woff2',body.count('.woff2'))
head,_,rest=d.partition('@font-face') ;print(repr(head[:80]))
shutil.rmtree(out,ignore_errors=True);os.makedirs(out+'/assets');css=os.path.basename(n)
open(f'{out}/assets/{css}','w').write(head.split('@font-face')[0]*0+'\n'.join(faces)+'\n'+body)
for f in glob.glob(dist+'/assets/*'):
  if not f.endswith(('.woff2','.woff','.css')): shutil.copy(f,out+'/assets/')
js=os.path.basename(glob.glob(dist+'/assets/index-*.js')[0]);h=open(html).read()
h=re.sub(r'index-[\w-]+\.js',js,h);h=re.sub(r'index-[\w-]+\.css',css,h);open(out+'/index.html','w').write(h);print(js,css)
