"""Read-only check of the unchanged full original Order seed after forced rollback.

This bridge-only checker rejects additional tables before reading row values;
credential-bearing document journals belong to a separate sanitized verifier.
"""
import argparse,hashlib,json,sqlite3
from pathlib import Path

def require(ok,message):
 if not ok:raise ValueError(message)

def inspect(database):
 connection=sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True)
 connection.row_factory=sqlite3.Row
 try:
  names=[r[0] for r in connection.execute("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")]
  require(names==['commerce_platform_data','customer_order_data','order_item_data','order_status_data','teaql_id_space'],'Bridge-only table set differs; never dump a credential journal')
  tables={name:[dict(r) for r in connection.execute('SELECT * FROM "'+name+'" ORDER BY 1')] for name in names}
  schema={name:[dict(r) for r in connection.execute('PRAGMA table_info("'+name+'")')] for name in names}
  require([len(tables[n]) for n in names]==[1,3,6,3,4],'Complete original fixture population changed')
  root=tables['commerce_platform_data'][0]
  require(root=={'id':1,'name':'Example Order Platform','create_time':root['create_time'],'update_time':root['create_time'],'version':1},'Every root value must remain original')
  require(type(root['create_time']) is int and root['create_time']>0,'Root timestamp invalid')
  expected_status=[{'id':1001+i,'name':name,'code':code,'display_order':str(i+1),'version':1,'commerce_platform':1} for i,(name,code) in enumerate([('Draft','DRAFT'),('Confirmed','CONFIRMED'),('Cancelled','CANCELLED')])]
  require(tables['order_status_data']==expected_status,'Every constant value must remain original')
  require(tables['teaql_id_space']==[{'type_name':'commerce_platform','current_level':1},{'type_name':'customer_order','current_level':3},{'type_name':'order_item','current_level':6},{'type_name':'order_status','current_level':1003}],'Exact ID floors changed')
  for i,row in enumerate(tables['customer_order_data'],1):
   require(type(row['create_time']) is int and row['create_time']>0,'Order create timestamp invalid')
   expected={'id':i,'order_number':'ORD-2026-'+str(1000+i),'buyer_reference':'BUYER-A','currency_code':'USD','total_minor':3850,'order_note':{1:'Leave at reception',2:None,3:''}[i],'create_time':row['create_time'],'update_time':row['create_time'],'version':1,'commerce_platform':1,'order_status':1001}
   require(row==expected,'Original complete Order changed; generated update must have rolled back')
  for i,row in enumerate(tables['order_item_data']):
   first=i%2==0;require(type(row['create_time']) is int and row['create_time']>0,'Line create timestamp invalid')
   expected={'id':i+1,'sku_code':'SKU-NOTEBOOK' if first else 'SKU-PEN','product_name':'Notebook' if first else 'Pen','quantity':2 if first else 3,'unit_price_minor':1250 if first else 450,'line_total_minor':2500 if first else 1350,'create_time':row['create_time'],'update_time':row['create_time'],'version':1,'customer_order':i//2+1}
   require(row==expected,'Every original line value must remain exact')
  types={}
  for name,rows in tables.items():
   columns=[r['name'] for r in schema[name]]
   # Qualify the physical key so ORDER BY cannot resolve a typeof output alias.
   types[name]=[dict(r) for r in connection.execute('SELECT '+','.join('typeof("'+c+'") AS "'+c+'"' for c in columns)+' FROM "'+name+'" ORDER BY "'+name+'"."'+columns[0]+'"')]
   for row,storage in zip(rows,types[name]):
    require(storage=={k:'null' if v is None else 'integer' if type(v) is int else 'text' for k,v in row.items()},'Physical SQLite storage class differs')
  require(not connection.execute('PRAGMA foreign_key_check').fetchall(),'Foreign key violation')
  return {'status':'PASS','scope':'all original seed columns after generated transaction rollback; no document security qualification','tables':tables,'schema':schema,'storageTypes':types,'databaseSha256':hashlib.sha256(database.read_bytes()).hexdigest()}
 finally:connection.close()

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('database',type=Path);args=p.parse_args();print(json.dumps(inspect(args.database),indent=2))
