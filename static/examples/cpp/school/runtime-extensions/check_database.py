"""Independent all-column oracle for the original School extension fixture.

Usage: python check_database.py DATABASE PHASE
PHASE: seed, restart, read, policy, read-policy, reconfigure, read-final, reconcile, read-reconciled
No assertion is used: every acceptance check remains active under python -O.
"""
from decimal import Decimal, InvalidOperation
import json
from pathlib import Path
import re
import sqlite3
import sys


def require(condition, message):
    if not condition:
        raise ValueError(message)


def decimal_valid(value):
    if not isinstance(value,str) or not re.fullmatch(r'-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?',value):
        return 0
    try:
        number=Decimal(value)
        parts=number.as_tuple()
        coefficient=int(''.join(map(str,parts.digits)))
        return int(number.is_finite() and -28<=parts.exponent<=0 and coefficient<=79228162514264337593543950335)
    except (InvalidOperation,ValueError):
        return 0


def snapshot(database,phase):
    states={'seed':'seed','restart':'restart','read':'restart','policy':'policy','read-policy':'policy',
            'reconfigure':'reconfigure','read-final':'reconfigure','reconcile':'reconciled','read-reconciled':'reconciled'}
    require(phase in states,'Unknown phase')
    state=states[phase]
    require(database.is_file(),'Database must exist')
    before=database.read_bytes()
    with sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True) as db:
        db.create_function('teaql_decimal_valid',1,decimal_valid,deterministic=True)
        db.row_factory=sqlite3.Row
        require(db.execute('PRAGMA integrity_check').fetchone()[0]=='ok','Integrity')
        require(not db.execute('PRAGMA foreign_key_check').fetchall(),'Foreign keys')
        names=[r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        require(names==['platform_data','school_data','school_type_data','teaql_id_space'],'Complete modeled tables')
        tables={n:[dict(r) for r in db.execute('SELECT * FROM "'+n+'" ORDER BY 1')] for n in names}
    require(database.read_bytes()==before,'Checker changed database bytes')
    require(len(tables['platform_data'])==1,'Exactly one bootstrap root')
    platform=tables['platform_data'][0]
    require(set(platform)=={'id','name','base_url','version','create_time','update_time'},'Complete root columns')
    require({k:platform[k] for k in ['id','name','base_url','version']}==dict(id=1,name='Campus Learning Platform',base_url='https://campus.example.com',version=1),'Exact root values')
    require(type(platform['create_time']) is int and platform['create_time']>0 and platform['update_time']==platform['create_time'],'Root timestamp fixes')
    reviewed=state in ['policy','reconfigure']
    reconciled=state=='reconciled'
    require(tables['school_type_data']==[dict(id=1001,name='Reviewed Primary' if reviewed else 'Primary',code='PRIMARY',display_order='1',version=3 if reconciled else 2 if reviewed else 1,platform=1),dict(id=1002,name='Secondary',code='SECONDARY',display_order='2',version=1,platform=1)],'Exact constant fields and version')
    expected=[(9001,'Resolver School','Prepared Extension Road, Springfield' if reviewed or reconciled else 'Updated Prepared Road, Springfield',850 if reviewed or reconciled else 801,3 if reviewed or reconciled else 2)]
    if state!='seed':expected.append((9002,'Restart School','Prepared Extension Road, Springfield',800,1))
    if state in ['reconfigure','reconciled']:expected.append((9006,'Reconfigured School','Client-supplied address must be replaced',800,1))
    rows=tables['school_data']
    require(len(rows)==len(expected),'Exact School population; rejected creates remain absent')
    columns={'id','version','name','address','established_date','student_capacity','active','platform','school_type','create_time','update_time'}
    for row,(identity,name,address,capacity,version) in zip(rows,expected):
        require(set(row)==columns,'Complete School columns')
        fixed=dict(id=identity,version=version,name=name,address=address,established_date='2020-01-01',student_capacity=capacity,active=1,platform=1,school_type=1001)
        require({k:row[k] for k in fixed}==fixed,'Exact stored field values')
        require(all(type(row[k]) is int for k in ['id','version','student_capacity','active','platform','school_type']),'Exact integer carriers')
        require(type(row['create_time']) is int and type(row['update_time']) is int and row['create_time']>0 and row['update_time']>=row['create_time'],'Exact timestamp carriers/order')
        if version==1:require(row['update_time']==row['create_time'],'Create/update timestamp equality')
    floor=9001 if state=='seed' else 9006 if state in ['reconfigure','reconciled'] else 9005
    require(tables['teaql_id_space']==[dict(type_name='platform',current_level=1),dict(type_name='school',current_level=floor),dict(type_name='school_type',current_level=1002)],'Exact per-entity floor including rejected creations')
    return dict(status='PASS',phase=phase,tables=tables)


if __name__=='__main__':
    print(json.dumps(snapshot(Path(sys.argv[1]),sys.argv[2]),sort_keys=True))
