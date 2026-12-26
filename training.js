import {groups, examples, predict, benchmark, evaluateLesson, restore} from './learner.js';

const $ = id => document.getElementById(id);
const key = account => 'nullwave.lab.learning.v1.' + account;
const cache = [[], []];
let storageOK = true;
function historyFor(account) {
  if (storageOK) {
    try { cache[account] = restore(localStorage.getItem(key(account))); }
    catch { storageOK = false; }
  }
  return cache[account];
}
function save(account, history) {
  cache[account] = history;
  if (!storageOK) return;
  try {
    if (history.length) localStorage.setItem(key(account), JSON.stringify(history));
    else localStorage.removeItem(key(account));
  } catch { storageOK = false; }
}
export function category(account, memo) {
  return predict(historyFor(account), memo).label;
}
const tests = ['Grid service', 'Harbour order', 'Rail ticket', 'Heating service', 'Orchard delivery', 'Shuttle ticket'];
export function openTraining(container, account, changeAccount) {
  let history = historyFor(account);
  let sample = 0, preview = null;
  container.innerHTML = `
    <div class="intro"><div class="eyebrow"><i></i>On-device experiment</div>
    <h1>Train the AI Brain</h1>
    <p>Teach a small text classifier to sort fictional payments. Your lessons stay in this browser and never change wallet permissions.</p></div>
    <div class="lessonbar">
      <a class="link" href="#brain">← AI Brain</a>
      <label>Sample account <select id="profile"><option value="0">Account A</option><option value="1">Account B</option></select></label>
    </div>
    <div class="training">
      <section class="panel">
        <div class="micro">01 · Teach</div><h2>Label a payment</h2>
        <div id="lesson"></div>
        <p id="feedback" role="status"></p>
        <div class="row" id="commands"></div>
      </section>
      <section class="panel prediction">
        <div class="micro">02 · Try a new phrase</div><h2 id="prediction" aria-live="polite">Unclassified</h2>
        <label class="field">Fictional payment description<input type="text" autocomplete="off" spellcheck="false" maxlength="96" id="probe" placeholder="Try a short phrase"></label>
        <div id="similarity"></div>
        <p class="hint" id="explain"></p>
        <button class="link" data-action="bill">See the electricity bill in the wallet →</button>
      </section>
    </div>
    <section class="bench">
      <div class="twos"><h2>Fixed checks</h2><strong id="score"></strong></div>
      <div class="meter" aria-hidden="true" id="meter"></div>
      <p class="hint" id="version"></p>
      <details><summary>Inspect all 12 examples</summary><div id="cases"></div></details>
      <p class="hint">A lesson must improve the score and keep every previously correct answer. These 12 examples guide training, so the score cannot predict accuracy on real payments.</p>
      <p class="hint" id="storage"></p>
      <a href="/#wp-mind" class="link">Read the AI proposal ↗</a>
    </section>`;
  $('profile').value = String(account);
  $('profile').onchange = e => {
    const next = Number(e.target.value);
    changeAccount(next);
    openTraining(container, next, changeAccount);
    $('profile').focus({preventScroll:true});
  };
  function probe() {
    const result = predict(history, $('probe').value);
    $('prediction').textContent = result.label;
    $('similarity').innerHTML = groups.map((group,i) =>
      `<div class="similar"><span>${group}</span><meter min="0" max="1" value="${result.scores[i]}" aria-label="${group} similarity"></meter><span>${Math.round(result.scores[i]*100)}%</span></div>`).join('');
    $('explain').textContent = (result.tied ? 'Two or more categories are tied.' : result.nearest ?
      'Closest example “'+result.nearest+'” shares '+result.common.join(', ')+'.' :
      'No matching words. Try “bus ticket” or “fresh bread”.')+' Bars measure word similarity.';
  }
  $('probe').oninput = probe;
  function report() {
    const {rows, passed} = benchmark(history);
    $('score').textContent = passed+' / '+rows.length+' correct';
    $('meter').innerHTML = rows.map(r => '<i class="'+(r.pass?'pass':'')+'"></i>').join('');
    const last = history.at(-1);
    $('version').textContent = last ? 'Version '+history.length+' · Last lesson · '+examples[last[0]]+' → '+groups[last[1]] : 'Base model · Three starter examples · No lessons saved';
    $('cases').innerHTML = '<div class="case"><b>Payment</b><b>Expected</b><b>Current result</b></div>'+rows.map(r =>
      `<div class="case"><span>${r.memo}</span><span>${r.expected}</span><span class="${r.pass?'mint':'wait'}">${r.actual}</span></div>`).join('');
    $('storage').textContent = storageOK ? 'Only applied sample labels are saved for this account in this browser. Your test phrase is never stored. Undo lessons one at a time to return to the base model.' : 'Storage is unavailable. Lessons will disappear when you leave this page.';
    probe();
  }
  function commands() {
    $('commands').innerHTML = (sample===undefined?'': '<button class="go" id="testLesson">'+(preview?'Apply lesson':'Test lesson')+'</button>')+
      (history.length?'<button id="undoLesson" class="text">Undo last lesson</button>':'');
    if ($('undoLesson')) $('undoLesson').onclick = () => {
      const previous = history.at(-1);
      history = history.slice(0,-1);
      save(account, history);
      render('Restored the previous model. The last label was removed.',previous[0]);
    };
    if (!$('testLesson')) return;
    $('testLesson').onclick = () => {
      if (preview) {
        const used = sample;
        history = preview.candidate;
        save(account, history);
        render('Lesson applied. '+benchmark(history).passed+' of 12 correct. Try “'+tests[used]+'”.', undefined, true);
        return;
      }
      const result = evaluateLesson(history, sample, Number($('category').value));
      const score = result.before.passed+' → '+result.after.passed+' of 12 correct. ';
      $('feedback').textContent = score+(result.accepted?'All earlier matches still pass. Apply to update this account.':'No improvement. Try another category. The active model is unchanged.');
      if (result.accepted) {
        preview = result;
        $('testLesson').textContent = 'Apply lesson';
      }
    };
  }
  function render(message='', selected, keepPhrase=false) {
    preview = null;
    const available = examples.map((_,i)=>i).filter(i=>!history.some(row=>row[0]===i));
    sample = selected ?? available[0];
    $('feedback').textContent = message;
    if (sample === undefined) {
      if (!keepPhrase) $('probe').value=tests[history.at(-1)[0]];
      $('lesson').innerHTML = '<p>All six lessons are complete. Try combining words from different categories or undo a lesson to see how the results change.</p>';
    } else {
      $('lesson').innerHTML = '<label class="field">Training example<select id="sample">'+available.map(i=>'<option value="'+i+'">'+examples[i]+'</option>').join('')+'</select></label>'+
        '<label class="field">Your category<select id="category">'+groups.map((g,i)=>'<option value="'+i+'">'+g+'</option>').join('')+'</select></label>';
      $('sample').value = String(sample);
      $('sample').onchange = e => {
        render('', Number(e.target.value));
        $('sample').focus({preventScroll:true});
      };
      $('category').onchange = () => { preview=null; $('feedback').textContent=''; commands(); };
      if (!keepPhrase) $('probe').value=tests[sample];
    }
    commands();
    report();
  }
  render();
}
