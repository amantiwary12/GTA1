# The people's pictures as WebP inside their .glb files (a third of the size, the same to look at):   python tools/fast/slim-people.py      then: node tools/pack-models.mjs
import struct,json,io,glob,os
from PIL import Image
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","assets"); was=now=0
for f in glob.glob(root+"/people/*.glb")+glob.glob(root+"/people/npc/*.glb")+[root+"/Soldier.glb"]:
    d=open(f,"rb").read(); n=struct.unpack("<I",d[12:16])[0]; J=json.loads(d[20:20+n]); B=d[20+n+8:]; im={i["bufferView"]:i for i in J.get("images",[]) if "bufferView" in i}
    if not im or all(i["mimeType"]=="image/webp" for i in im.values()): continue
    out=b""
    for k,v in enumerate(J["bufferViews"]):
        b=B[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]]
        if k in im and im[k]["mimeType"]!="image/webp":
            p=Image.open(io.BytesIO(b)); p=p.convert("RGBA" if p.mode in("RGBA","LA","P") else "RGB"); o=io.BytesIO(); p.save(o,"WEBP",quality=86,method=6,exact=True)
            if o.tell()<len(b): b=o.getvalue(); im[k]["mimeType"]="image/webp"
        out+=b"\0"*(-len(out)%4); v["byteOffset"]=len(out); v["byteLength"]=len(b); out+=b
    out+=b"\0"*(-len(out)%4)
    for t in J["textures"]:
        if J["images"][t["source"]].get("mimeType")=="image/webp": t["extensions"]={"EXT_texture_webp":{"source":t["source"]}}
    J["extensionsUsed"]=sorted(set(J.get("extensionsUsed",[]))|{"EXT_texture_webp"}); J["buffers"][0]["byteLength"]=len(out); j=json.dumps(J,separators=(",",":")).encode(); j+=b" "*(-len(j)%4)
    w=struct.pack("<4sII",b"glTF",2,28+len(j)+len(out))+struct.pack("<I4s",len(j),b"JSON")+j+struct.pack("<I4s",len(out),b"BIN\0")+out; open(f,"wb").write(w); was+=len(d); now+=len(w)
print(round(was/1e6,1),"->",round(now/1e6,1),"MB")
