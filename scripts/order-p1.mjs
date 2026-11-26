import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {expectedGraph,parseOrderReport} from './order-evidence.mjs';

export const p1Cases=['stale-order','concurrent-same','concurrent-distinct'];
export const p1Rounds={'stale-order':1,'concurrent-same':3,'concurrent-distinct':3};
export const p1Audit='Revise Order note with optimistic version';
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
export function parseWorker(log) {
  const lines=log.split(/\r?\n/).filter(line=>line.startsWith('ORDER_WORKER '));
  assert.equal(lines.length,1,'Expected exactly one native worker result');
  assert(log.includes('ORDER_OK phase=worker'),'Worker did not finish');
  return JSON.parse(lines[0].slice('ORDER_WORKER '.length));
}
export function assertWorkers(scenario,ready,results,fixture) {
  assert(p1Cases.includes(scenario));
  assert.equal(ready.length,2);assert.equal(results.length,2);
  assert.equal(new Set(ready.map(r=>r.pid)).size,2,'Workers must be separate processes');
  for(const [index,name] of ['a','b'].entries()) {
    const r=ready[index],result=results[index];
    assert.equal(r.worker,name);assert(Number.isInteger(r.pid)&&r.pid>0);
    const target=scenario==='concurrent-distinct'&&name==='b'?'ORD-2026-1002':'ORD-2026-1001';
    assert.equal(r.target,target);assert.equal(r.note,`Delivery note from writer ${name.toUpperCase()}`);
    assert.equal(r.observedVersion,1,'Both workers must read version 1 before release');
    assert.equal(r.observedNote,fixture.orders.find(o=>o.order_number===target).order_note);
    const {outcome,conflictReason,...observed}=result;
    assert.deepEqual(observed,r,'Worker must save its original loaded copy');
    assert(['committed','conflict'].includes(outcome));
    if(outcome==='conflict') {
      assert.match(conflictReason,/ConcurrentModifyException|version|optimistic|conflict|stale|authoritative persisted state/i);
      assert(!/busy|locked|timeout/i.test(conflictReason),'Busy/locked/timeout is not an optimistic conflict');
    } else assert.equal(conflictReason,'');
  }
  assert.deepEqual(results.map(r=>r.outcome).sort(),scenario==='concurrent-distinct'?['committed','committed']:['committed','conflict']);
  if(scenario==='stale-order') assert.equal(results[0].outcome,'conflict','A must lose after B commits');
  return results.filter(r=>r.outcome==='committed').map(({target,note})=>({target,note}));
}
export function assertP1Snapshot(before,after,changes) {
  const expected=structuredClone(before);
  assert.equal(new Set(changes.map(c=>c.target)).size,changes.length);
  for(const change of changes) {
    const row=expected.orders.find(o=>o.order_number===change.target);assert(row);
    assert.equal(row.version,1);
    const actual=after.orders.find(o=>o.id===row.id);assert(actual&&actual.update_time!==null);
    Object.assign(row,{order_note:change.note,version:2,update_time:actual.update_time});
  }
  assert.deepEqual(after,expected,'Only committed note/version/update_time may change');
}
export function assertP1Graph(graph,fixture,changes) {
  const expected=expectedGraph(fixture);
  for(const change of changes) Object.assign(expected.find(o=>o.orderNumber===change.target),{note:change.note,version:2});
  assert.deepEqual(graph,expected,'Fresh native read must match committed notes and unchanged item graph');
}
export async function verifyOrderP1({language,dir,fixtures,seeded,database,fixture,command,launch,app,env,python,native}) {
  const cases={},checkpoints=[],errors=[];
  const root=fs.mkdtempSync(path.join(dir,'p1-rounds-'));
  const baseline=path.join(root,'seed.json');write(baseline,seeded);
  for(const scenario of p1Cases) {
    const entry=cases[scenario]={status:'FAIL',rounds:[]};
    for(let round=1;round<=p1Rounds[scenario];round++) {
      const prefix=`${language}-p1-${scenario}-${round}`;
      const barrier=path.join(root,`${scenario}-${round}`);fs.mkdirSync(barrier);
      const db=path.join(barrier,'order.sqlite');
      const evidence={round,database:path.relative(dir,db),ready:[],releases:[],results:[]};entry.rounds.push(evidence);
      const workers=[];
      try {
        await command(prefix+'-clone',python,['-c',
          'import sqlite3,sys; from pathlib import Path; source=sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True); target=sqlite3.connect(sys.argv[2]); source.backup(target); target.close(); source.close()',database,db]);
        const snapshot=async(label,changes)=>{
          const plan=path.join(barrier,label+'-changes.json');write(plan,changes);
          const state=JSON.parse(await command(prefix+'-database-'+label,python,[path.join(fixtures,'p1/check_database.py'),db,baseline,plan]));
          assertP1Snapshot(seeded,state,changes);
          checkpoints.push({phase:`${scenario}/${round}/${label}`,database:path.relative(dir,db),snapshot:state});return state;
        };
        evidence.before=await snapshot('before',[]);
        for(const name of ['a','b']) {
          const [exe,argv]=launch(language,'worker',db);
          const worker={name,done:false};workers.push(worker);
          worker.promise=command(prefix+'-worker-'+name,exe,argv,app,{...env,ORDER_DATABASE:db,
            ORDER_WORKFLOW_SERVICE_CORE_DATABASE_URL:language==='rust'?`sqlite://${db}`:db,
            ORDER_WORKER:name,ORDER_BARRIER:barrier,ORDER_RELEASE:scenario==='stale-order'?name+'.release':'release',
            ORDER_TARGET:scenario==='concurrent-distinct'&&name==='b'?'ORD-2026-1002':'ORD-2026-1001',ORDER_NOTE:`Delivery note from writer ${name.toUpperCase()}`})
            .then(log=>{worker.done=true;worker.log=log;worker.result=parseWorker(log);return worker;})
            .catch(error=>{worker.done=true;worker.error=error;return worker;});
        }
        const deadline=Date.now()+40000;
        while(!['a','b'].every(name=>fs.existsSync(path.join(barrier,name+'.ready')))) {
          for(const worker of workers) assert(!worker.done,worker.error?.message||'Worker exited before release');
          assert(Date.now()<deadline,'Worker readiness timeout');await new Promise(r=>setTimeout(r,20));
        }
        evidence.ready=['a','b'].map(name=>JSON.parse(fs.readFileSync(path.join(barrier,name+'.ready'))));
        evidence.bothReadyAt=new Date().toISOString();
        // An independent database checkpoint while both processes are waiting proves neither wrote early.
        evidence.atBarrier=await snapshot('barrier',[]);
        const release=name=>{const at=new Date().toISOString();write(path.join(barrier,name),{at});evidence.releases.push({file:name,at});};
        if(scenario==='stale-order') {
          release('b.release');const b=await workers[1].promise;if(b.error)throw b.error;
          assert.equal(b.result.outcome,'committed');
          evidence.winnerBeforeStale=await snapshot('winner',[{target:b.result.target,note:b.result.note}]);
          evidence.winnerVerifiedAt=new Date().toISOString();release('a.release');
        } else release('release');
        for(const worker of await Promise.all(workers.map(w=>w.promise))) {if(worker.error)throw worker.error;evidence.results.push(worker.result);}
        const changes=assertWorkers(scenario,evidence.ready,evidence.results,fixture);
        for(const worker of workers) {
          assert(worker.log.includes(p1Audit)&&worker.log.includes('auditReason'),'Missing native audited save');
          assert.match(worker.log.replaceAll('\\"','"'),/UPDATE\s+["`]?customer_order_data["`]?\s/i,'Must execute native order UPDATE');
        }
        evidence.after=await snapshot('after',changes);
        if(scenario==='stale-order') assert.deepEqual(evidence.after,evidence.winnerBeforeStale,'Stale save must leave winner unchanged including timestamps');
        evidence.readback=parseOrderReport(await native('p1-read',db),'p1-read');assertP1Graph(evidence.readback,fixture,changes);
        evidence.afterRead=await snapshot('readback',changes);assert.deepEqual(evidence.afterRead,evidence.after,'Readback mutated data');
        evidence.status='PASS';
      } catch(error) {evidence.status='FAIL';evidence.error=error.message;errors.push(`${scenario} round ${round}: ${error.message}`);}
      finally {
        // Release any surviving peer on failure so no process remains blocked.
        for(const name of ['release','a.release','b.release']) if(!fs.existsSync(path.join(barrier,name)))write(path.join(barrier,name),{cleanup:true});
        await Promise.all(workers.map(w=>w.promise));
        evidence.workerDiagnostics=workers.map(w=>({worker:w.name,result:w.result,error:w.error?.message}));
      }
    }
    if(entry.rounds.every(r=>r.status==='PASS'))entry.status='PASS';
  }
  return {cases,checkpoints,errors};
}
