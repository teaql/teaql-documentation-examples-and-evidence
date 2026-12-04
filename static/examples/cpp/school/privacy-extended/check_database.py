"""Read-only all-column oracle for the complete synthetic privacy School."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3

ADDRESS = 'SYNTHETIC-ADDRESS-EXTENDED-2026'
CONTACT = 'SYNTHETIC-CONTACT-EXTENDED-2026'
PASSWORD = 'SYNTHETIC-PASSWORD-EXTENDED-2026'
NORMAL = {'memo':'SYNTHETIC-PAYLOAD-EXTENDED-2026','items':[1,None,True]}
SECRET = {'memo':'SYNTHETIC-PAYLOAD-EXTENDED-2026','credentials':{'password':PASSWORD}}
SCHEMA = {
 'platform_data':[('id','INTEGER',1,1),('name','VARCHAR(100)',1,0),('base_url','VARCHAR(100)',1,0),('create_time','TIMESTAMP',1,0),('update_time','TIMESTAMP',1,0),('version','INTEGER',1,0)],
 'school_data':[('id','INTEGER',1,1),('name','VARCHAR(100)',1,0),('address','VARCHAR(100)',1,0),('established_date','DATE',1,0),('student_capacity','INTEGER',1,0),('active','BOOLEAN',1,0),('create_time','TIMESTAMP',1,0),('update_time','TIMESTAMP',1,0),('contact_hint','VARCHAR(100)',0,0),('audit_payload','JSON',0,0),('version','INTEGER',1,0),('platform','INTEGER',1,0),('school_type','INTEGER',1,0)],
 'school_type_data':[('id','INTEGER',1,1),('name','VARCHAR(100)',1,0),('code','VARCHAR(100)',1,0),('display_order','DECIMAL_TEXT(19,7)',1,0),('version','INTEGER',1,0),('platform','INTEGER',1,0)],
 'teaql_id_space':[('type_name','VARCHAR(100)',0,1),('current_level','BIGINT',1,0)],
}
def require(ok, message):
 if not ok: raise ValueError(message)

def strict_json(text):
 def pairs(values):
  result={}
  for key,value in values:
   require(key not in result,'Duplicate key in stored JSON')
   result[key]=value
  return result
 def reject(value):
  raise ValueError('Non-finite stored JSON number')
 return json.loads(text,object_pairs_hook=pairs,parse_constant=reject)

def canonical_json(value):
 return json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False)

def inspect(database, state, before=None, unchanged=False):
 require(state in ['seed','secret','clear'],'Unknown expected state')
 require(database.is_file(),'Missing retained database')
 connection=sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True);connection.row_factory=sqlite3.Row
 try:
  require(connection.execute('PRAGMA integrity_check').fetchone()[0]=='ok','SQLite integrity failure')
  require(not connection.execute('PRAGMA foreign_key_check').fetchall(),'Foreign-key violation')
  names=[r[0] for r in connection.execute("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")]
  require(names==sorted(SCHEMA),'Missing or extra physical table')
  tables={};types={}
  for name,columns in SCHEMA.items():
   info=[dict(r) for r in connection.execute('PRAGMA table_info("'+name+'")')]
   require([(r['name'],r['type'],r['notnull'],r['pk']) for r in info]==columns,'Exact schema/nullability mismatch: '+name)
   require(all(r['dflt_value'] is None for r in info),'Unexpected SQL default')
   ordered='type_name' if name=='teaql_id_space' else 'id'
   tables[name]=[dict(r) for r in connection.execute('SELECT * FROM "'+name+'" ORDER BY '+ordered)]
   type_sql=','.join('typeof("'+c[0]+'") AS "'+c[0]+'"' for c in columns)
   types[name]=[dict(r) for r in connection.execute('SELECT '+type_sql+' FROM "'+name+'" ORDER BY '+ordered)]
  require([len(tables[n]) for n in ['platform_data','school_data','school_type_data','teaql_id_space']]==[1,1,2,3],'Physical population mismatch')
  platform=tables['platform_data'][0];school=tables['school_data'][0]
  root_static={k:v for k,v in platform.items() if k not in ['create_time','update_time']}
  require(root_static=={'id':1,'name':'Campus Learning Platform','base_url':'https://campus.example.com','version':1},'Root identity/business state changed')
  require(type(platform['create_time']) is int and platform['create_time']>0 and platform['update_time']==platform['create_time'],'Root timestamps invalid')
  require(tables['school_type_data']==[{'id':1001,'name':'Primary','code':'PRIMARY','display_order':'1','version':1,'platform':1},{'id':1002,'name':'Secondary','code':'SECONDARY','display_order':'2','version':1,'platform':1}],'Every constant field must remain exact')
  require(tables['teaql_id_space']==[{'type_name':'platform','current_level':1},{'type_name':'school','current_level':1},{'type_name':'school_type','current_level':1002}],'Exact per-entity ID floors changed')
  version={'seed':1,'secret':2,'clear':3}[state]
  expected={'id':1,'name':'Extended privacy fixture','address':ADDRESS,'established_date':'1995-09-01','student_capacity':800,'active':1,'contact_hint':CONTACT if state=='secret' else None,'version':version,'platform':1,'school_type':1001}
  require({k:v for k,v in school.items() if k not in ['create_time','update_time','audit_payload']}==expected,'School scalar/NULL/version/ownership mismatch')
  require(type(school['create_time']) is int and type(school['update_time']) is int and school['create_time']>0 and school['update_time']>=school['create_time'],'School timestamps invalid')
  if state=='seed':require(school['create_time']==school['update_time'],'Seed timestamps differ')
  if state=='clear':require(school['audit_payload'] is None,'Cleared JSON is not SQL NULL')
  else:
   require(type(school['audit_payload']) is str,'Structured payload is not SQLite text')
   require(canonical_json(strict_json(school['audit_payload']))==canonical_json(NORMAL if state=='seed' else SECRET),'Full typed structured value changed')
  for name, rows in tables.items():
   for row, storage in zip(rows,types[name]):
    for key,value in row.items():
     expected_type='null' if value is None else 'integer' if type(value) is int else 'text'
     require(storage[key]==expected_type,'Physical SQLite storage class mismatch: '+name+'.'+key)
  result={'status':'PASS','state':state,'tables':tables,'storageTypes':types,'databaseSha256':hashlib.sha256(database.read_bytes()).hexdigest()}
  if before:
   if unchanged:require(result==before,'Read-only operation changed database bytes or values')
   else:
    require(before['tables']['platform_data']==tables['platform_data'],'Mutation rewrote root')
    require(before['tables']['school_type_data']==tables['school_type_data'],'Mutation rewrote constants')
    require(before['tables']['teaql_id_space']==tables['teaql_id_space'],'Mutation advanced ID floors')
    old=before['tables']['school_data'][0]
    require(old['create_time']==school['create_time'],'Mutation rewrote original create time')
    require(old['version']+1==school['version'],'Mutation did not advance exactly one version')
    require(old['update_time']<=school['update_time'],'Mutation moved update time backwards in this host run')
  return result
 finally:connection.close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('database',type=Path);p.add_argument('state',choices=['seed','secret','clear']);p.add_argument('--before',type=Path);p.add_argument('--unchanged',action='store_true');args=p.parse_args()
 before=json.loads(args.before.read_text()) if args.before else None
 print(json.dumps(inspect(args.database,args.state,before,args.unchanged),indent=2,ensure_ascii=False))
