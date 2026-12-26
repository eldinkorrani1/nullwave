import test from 'node:test';
import assert from 'node:assert/strict';
import {examples, groups, predict, benchmark, evaluateLesson, restore} from '../learner.js';

test('generalises to a new phrase and abstains when uncertain', () => {
  const before = [];
  const after = evaluateLesson(before, 0, 0).candidate;
  assert.equal(predict(before, 'North Grid bill').label, 'Unclassified');
  assert.equal(predict(after, 'NORTH grid bill').label, 'Utilities');
  assert.equal(predict(after, 'bus bread').label, 'Unclassified');
  assert.equal(predict(after, '...').label, 'Unclassified');
  assert.equal(predict(after, 'Train ticket').label, 'Travel');
  assert.equal(predict(after.slice(0,-1), 'North Grid bill').label, 'Unclassified');
  assert.deepEqual(before, []);
});

test('checks every category against every possible subset of saved lessons', () => {
  const labels = [0,1,2,0,1,2];
  for (let mask=0; mask<2**examples.length; mask++) {
    const history=labels.map((v,i)=>[i,v]).filter(([i])=>mask & (1<<i));
    const baseline=benchmark(history);
    assert.equal(baseline.passed, 6+history.length);
    assert.deepEqual(restore(JSON.stringify(history)), history);
    for (const [id, expected] of labels.entries()) {
      for (const label of groups.keys()) {
        const result=evaluateLesson(history,id,label);
        if (mask & (1<<id)) {
          assert.equal(result,null);
          continue;
        }
        assert.equal(result.accepted, label===expected);
        if (!result.accepted) continue;
        assert.equal(result.after.passed,baseline.passed+1);
        assert.ok(baseline.rows.every((row,i)=>!row.pass || result.after.rows[i].pass));
      }
    }
  }
});

test('discard corrupt storage, invalid IDs, duplicates and rejected examples', () => {
  for (const raw of ['{','null','false','[["0",0]]','[[2,0]]','[[8,7]]','[[1,-1]]']) {
    assert.deepEqual(restore(raw),[]);
  }
  assert.deepEqual(restore('[[1,1],[1,1],[0,2],[0,0]]'), [[1,1],[0,0]]);
});
