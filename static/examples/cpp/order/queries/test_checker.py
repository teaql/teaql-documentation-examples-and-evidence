"""Retain corrupted copies and prove every explicit SQL gate survives python -O."""
import hashlib,json,shutil,sqlite3,subprocess,sys
from pathlib import Path

database,fixture,output=map(Path,sys.argv[1:]);output.mkdir()
checker=Path(__file__).with_name('check_database.py')
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
original=digest(database);records=[]
for optimized in [False,True]:
 args=[sys.executable]+(['-O'] if optimized else [])+[str(checker),str(database),str(fixture)]
 result=subprocess.run(args,capture_output=True,timeout=30)
 (output/f'positive-{optimized}.stdout').write_bytes(result.stdout);(output/f'positive-{optimized}.stderr').write_bytes(result.stderr)
 if result.returncode:raise RuntimeError('Positive fixture rejected')
controls={
 'root-name':"UPDATE commerce_platform_data SET name='Corrupted root' WHERE id=1",
 'order-version':"UPDATE customer_order_data SET version=2 WHERE id=1",
 'buyer':"UPDATE customer_order_data SET buyer_reference='BUYER-FORGED' WHERE id=1",
 'null-note':"UPDATE customer_order_data SET order_note='Changed NULL' WHERE order_note IS NULL",
 'line-price':"UPDATE order_item_data SET unit_price_minor=unit_price_minor+1 WHERE id=1",
 'parent':"UPDATE order_item_data SET customer_order=999999 WHERE id=1",
 'total':"UPDATE customer_order_data SET total_minor=total_minor+1 WHERE id=1",
 'id-floor':"UPDATE teaql_id_space SET current_level=current_level+1 WHERE type_name='customer_order'",
}
for name,sql in controls.items():
 copy=output/(name+'.sqlite');shutil.copy2(database,copy)
 with sqlite3.connect(copy) as db:db.execute(sql)
 for optimized in [False,True]:
  args=[sys.executable]+(['-O'] if optimized else [])+[str(checker),str(copy),str(fixture)]
  result=subprocess.run(args,capture_output=True,timeout=30)
  (output/f'{name}-{optimized}.stdout').write_bytes(result.stdout);(output/f'{name}-{optimized}.stderr').write_bytes(result.stderr)
  records.append(dict(name=name,sql=sql,optimized=optimized,exitCode=result.returncode,copySha256=digest(copy)))
  if result.returncode==0:raise RuntimeError('Corruption accepted: '+name)
if digest(database)!=original:raise RuntimeError('Source database changed')
(output/'receipt.json').write_text(json.dumps(dict(status='PASS',databaseSha256=original,controls=records),indent=2)+'\n')
print('ORDER_QUERY_CHECKER_CONTROLS_OK',len(records))
