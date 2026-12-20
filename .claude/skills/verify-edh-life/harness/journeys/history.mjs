// History: the last 5 games saved for the sheet, and whether each one got there.
import { SHEET } from '../lib.mjs';

const OPPS = ['Krenko, Mob Boss', "Yuriko, the Tiger's Shadow", 'Edgar Markov'];

export default async ({ page, app, evidence, assert }) => {
  const cards = async () => {
    await app.$('openHistory').tap();
    assert.equal(await app.screen(), 'history');
    return page.locator('#historyList .game').evaluateAll(es => es.map(e => [...e.querySelector('.top').children, ...[...e.children].slice(1)].map(x => x.textContent)));
  };
  const back = () => app.$('closeHistory').tap();
  const play = async (deck, winner) => {
    await app.newGame({ players: 4, names: [deck, ...OPPS], first: 0, onSetup: () => app.$('setupPod').fill('Tuesday pod') });
    await app.openMenu();
    await app.$('finishNow').tap();
    await app.seg('winner', winner).tap();
    if (!(await app.$('detailsWrap').evaluate(e => e.open))) await app.$('detailsWrap').locator('summary').tap();
    await app.$('date').fill('2026-12-20');
    await app.seg('power', 'Mid').tap();
    await app.seg('bracket', '3').tap();
    await app.$('saveGame').tap();
    assert.equal(await app.screen(), 'home', await app.$('finishMsg').textContent());
  };

  assert.deepEqual(await cards(), []);
  assert.match(await app.$('historyList').textContent(), /will show here/);
  await back();

  await play("Atraxa, Praetors' Voice", 'Krenko, Mob Boss');
  let c = await cards();
  assert.deepEqual(c[0].slice(0, 4), ['Atraxa', 'Waiting', 'Lost to Krenko', 'vs Krenko, Yuriko, Edgar Markov']);
  assert.match(c[0][4], /20.* · Tuesday pod · 1 turn$/);
  await back();

  await app.$('openSettings').tap();
  await app.$('setUrl').fill(SHEET.url);
  await app.$('setKey').fill(SHEET.key);
  await app.$('saveSettings').tap();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('edhLife.v2')).queue.length === 0);
  await app.$('closeSettings').tap();
  assert.equal((await cards())[0][1], 'In sheet', 'a confirmed save marks the game');
  await back();

  // A script that refuses the game: failed, then discarded by hand.
  const refuse = route => (JSON.parse(route.request().postData() || '{}').game
    ? route.fulfill({ json: { ok: false, error: 'Refused.' } }) : route.fallback());
  await page.route(`${SHEET.url}**`, refuse);
  await play('Giada, Font of Hope', 'Not sure which opponent');
  await app.$('queueHelp').waitFor({ state: 'visible' });
  c = await cards();
  assert.deepEqual(c.map(x => [x[0], x[1], x[2]]), [['Giada', 'Failed', 'Lost'], ['Atraxa', 'In sheet', 'Lost to Krenko']]);
  await back();
  await app.$('discardQueued').tap();
  await app.$('confirmOk').tap();
  assert.equal((await cards())[0][1], 'Discarded');
  await back();

  // Six more, all stuck: none may drop off while it waits, and syncing them brings the list to its last 5 at the next save.
  for (const d of ['A One', 'B Two', 'C Three', 'D Four', 'E Five', 'F Six']) {
    await play(d, 'You · ' + d);
    await app.$('queueHelp').waitFor({ state: 'visible' });
  }
  c = await cards();
  assert.deepEqual(c.map(x => x[0]), ['F Six', 'E Five', 'D Four', 'C Three', 'B Two', 'A One'], 'a waiting game outlives the limit');
  assert.deepEqual(c.map(x => x[1]), ['Waiting', 'Waiting', 'Waiting', 'Waiting', 'Waiting', 'Failed']);
  assert.equal(c[0][2], 'Won');
  await back();
  await page.unroute(`${SHEET.url}**`, refuse);
  await app.$('syncNow').tap();
  await page.locator('#syncStatus', { hasText: 'All games synced.' }).waitFor();
  await play("Atraxa, Praetors' Voice", 'Edgar Markov');
  await page.locator('#syncStatus', { hasText: 'All games synced.' }).waitFor();
  c = await cards();
  assert.deepEqual(c.map(x => x[0]), ['Atraxa', 'F Six', 'E Five', 'D Four', 'C Three']);
  assert.ok(c.every(x => x[1] === 'In sheet'));
  await page.reload();
  await app.$('home').waitFor({ state: 'visible' });
  await evidence.shot('home');
  assert.equal((await cards()).length, 5, 'the list survives a restart');
  await evidence.shot('history');
  await evidence.storeDump('history');
  evidence.note('five games listed with their sheet state', { decks: c.map(x => x[0]) });
};
