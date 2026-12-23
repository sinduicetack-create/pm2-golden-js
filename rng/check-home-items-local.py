"""Original home-consumable effects. Other possession categories are not implied."""
from pathlib import Path
import importlib,itertools,json,os,subprocess,sys
root=Path(__file__).resolve().parents[1]; study=root.parent/'PM2-Job-PoC'/'ne-study'
sys.path.insert(0,str(study));os.chdir(study)
cal=importlib.import_module('calendar-oracle')
v=cal.Oracle(13); rows=[]
for item,weight,bust,track in itertools.product([39,104,105],[2500,4300,8000],[5000,6500,9000],[0,1,2,3]):
 for k,n in [(0x7dab,weight),(0x7dad,bust),(0x8a5f,track)]:v.set(k,n)
 v.call(0x324,item)
 rows.append([[item,weight,bust,track],[v.get(0x7dab),v.get(0x7dad),v.get(0x8a5f)]])
js="""const a=require('node:assert/strict'),H=require('./rng/home-items.cjs'),rows=JSON.parse(require('fs').readFileSync(0,'utf8'));for(const [[id,weight,bust,track],expect] of rows){
 const st=H.useHomeItem({bag:[id],itemBustTrack:track},0);
 a.deepEqual([weight+(st.itemWeightDelta??0),bust+(st.itemBustDelta??0),st.itemBustTrack],expect);
 a.deepEqual(st.bag,[]);
}"""
subprocess.run(['node','-e',js],cwd=root,input=json.dumps(rows),text=True,check=True)
print(f'{len(rows)} original home-consumable outcomes matched.')
