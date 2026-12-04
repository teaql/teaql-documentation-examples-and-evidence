"""Retain deliberately damaged DB copies and require normal/-O rejection."""
import argparse,hashlib,json,sqlite3,subprocess,sys,re
from decimal import Decimal,InvalidOperation
from pathlib import Path
from check_database import inspect

CASES={
 'school-name':"UPDATE school_data SET name='wrong'",
 'school-address':"UPDATE school_data SET address='wrong'",
 'school-date':"UPDATE school_data SET established_date='2000-01-01'",
 'school-capacity':"UPDATE school_data SET student_capacity=801",
 'school-active':"UPDATE school_data SET active=0",
 'school-version':"UPDATE school_data SET version=99",
 'school-created':"UPDATE school_data SET create_time=0",
 'school-updated':"UPDATE school_data SET update_time=0",
 'contact-not-null':"UPDATE school_data SET contact_hint='wrong'",
 'json-not-null':"UPDATE school_data SET audit_payload='null'",
 'school-root':"UPDATE school_data SET platform=99",
 'school-type':"UPDATE school_data SET school_type=1002",
 'root-name':"UPDATE platform_data SET name='wrong'",
 'root-url':"UPDATE platform_data SET base_url='https://wrong.invalid'",
 'root-version':"UPDATE platform_data SET version=99",
 'root-timestamp':"UPDATE platform_data SET update_time=0",
 'constant-name':"UPDATE school_type_data SET name='wrong' WHERE id=1001",
 'constant-code':"UPDATE school_type_data SET code='wrong' WHERE id=1001",
 'constant-order':"UPDATE school_type_data SET display_order='9' WHERE id=1001",
 'constant-version':"UPDATE school_type_data SET version=99 WHERE id=1001",
 'constant-root':"UPDATE school_type_data SET platform=99 WHERE id=1001",
 'floor-low':"UPDATE teaql_id_space SET current_level=0 WHERE type_name='school'",
 'floor-high':"UPDATE teaql_id_space SET current_level=99 WHERE type_name='school'",
 'extra-floor':"INSERT INTO teaql_id_space VALUES('extra',1)",
 'missing-row':"DELETE FROM school_data",
 'extra-root':"INSERT INTO platform_data SELECT 2,name,base_url,create_time,update_time,version FROM platform_data",
 'extra-school':"INSERT INTO school_data SELECT 2,name,address,established_date,student_capacity,active,create_time,update_time,contact_hint,audit_payload,version,platform,school_type FROM school_data",
 'schema-nullability':"ALTER TABLE school_data RENAME COLUMN contact_hint TO lost_contact_hint",
}
def copy(source,target):
 with sqlite3.connect(source.resolve().as_uri()+'?mode=ro',uri=True) as src,sqlite3.connect(target) as dst:src.backup(dst)

def main(database,state,output):
 if output.exists():raise ValueError('Retain prior controls')
 inspect(database,state);output.mkdir();before=hashlib.sha256(database.read_bytes()).hexdigest();results=[]
 cases=dict(CASES)
 if state in ['seed','secret']:
  cases.pop('json-not-null');cases['json-value']="UPDATE school_data SET audit_payload='{}'"
  if state=='secret':cases.pop('contact-not-null');cases['contact-null']="UPDATE school_data SET contact_hint=NULL"
 if state=='seed':
  cases.update({'json-bool-integer':'''UPDATE school_data SET audit_payload='{"items":[true,null,1],"memo":"SYNTHETIC-PAYLOAD-EXTENDED-2026"}' ''',
   'json-duplicate-key':'''UPDATE school_data SET audit_payload='{"items":[1,null,true],"memo":"wrong","memo":"SYNTHETIC-PAYLOAD-EXTENDED-2026"}' ''',
   'json-number-kind':'''UPDATE school_data SET audit_payload='{"items":[1.0,null,true],"memo":"SYNTHETIC-PAYLOAD-EXTENDED-2026"}' '''})
 for name,sql in cases.items():
  target=output/(name+'.sqlite');copy(database,target)
  with sqlite3.connect(target) as con:
   # Match the provider's general Decimal representability constraint with a
   # real independent validator; never disable CHECK or return unconditional 1.
   def decimal_valid(value):
    if not isinstance(value,str) or not re.fullmatch(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?",value):return 0
    try:
     parsed=Decimal(value);parts=parsed.as_tuple();coefficient=int(''.join(map(str,parts.digits)))
     return int(parsed.is_finite() and -28<=parts.exponent<=0 and coefficient<=79228162514264337593543950335)
    except (InvalidOperation,ValueError):return 0
   con.create_function('teaql_decimal_valid',1,decimal_valid,deterministic=True)
   con.create_collation('TEAQL_DECIMAL',lambda a,b:(Decimal(a)>Decimal(b))-(Decimal(a)<Decimal(b)))
   con.execute('PRAGMA foreign_keys=OFF');con.execute(sql);con.commit()
  for optimized in [False,True]:
   args=[sys.executable]+(['-O'] if optimized else [])+[str(Path(__file__).with_name('check_database.py')),str(target),state]
   p=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=30)
   label=name+('-optimized' if optimized else '-ordinary');(output/(label+'.stdout')).write_text(p.stdout);(output/(label+'.stderr')).write_text(p.stderr)
   results.append({'name':name,'optimized':optimized,'exitCode':p.returncode,'databaseSha256':hashlib.sha256(target.read_bytes()).hexdigest()})
   if p.returncode!=1 or 'Traceback' not in p.stderr:raise ValueError('Damaged database accepted or abnormal checker exit: '+label)
 if hashlib.sha256(database.read_bytes()).hexdigest()!=before:raise ValueError('Original control database changed')
 receipt={'status':'PASS','damagedCopies':len(cases),'checks':len(results),'originalUnchanged':True,'results':results};(output/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps({k:v for k,v in receipt.items() if k!='results'}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('database',type=Path);p.add_argument('state',choices=['seed','secret','clear']);p.add_argument('output',type=Path);a=p.parse_args();main(a.database,a.state,a.output)
