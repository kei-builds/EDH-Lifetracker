// Turn 1 Sol Ring: tag players from the options menu, and the finish screen and the queue entry fill in from the tags.
const NAMES = ["Atraxa, Praetors' Voice", 'Krenko, Mob Boss', "Yuriko, the Tiger's Shadow", 'Edgar Markov'];

export default async ({ page, app, evidence, assert }) => {
  const pick = p => app.panel(p).locator('.solPick');
  const tags = async () => (await app.game()).players.map(pl => !!pl.sol);
  const on = async id => (await app.$(id).locator('button.on').allTextContents()).join();
  const hidden = id => app.$(id).evaluate(e => e.classList.contains('hidden'));

  // In Minimal, Done floats over the board: it must not cover a tag, whichever seat is yours.
  const doneClear = async layout => {
    for (let seat = 0; seat < 4; seat++) {
      await app.openMenu();
      await app.$('solRing').tap();
      const covered = await page.evaluate(() => {
        const d = document.getElementById('dmgDone').getBoundingClientRect();
        return [...document.querySelectorAll('.solTag')].map(e => [e.textContent, e.getBoundingClientRect()])
          .filter(([, r]) => r.left < d.right && r.right > d.left && r.top < d.bottom && r.bottom > d.top).map(([t]) => t);
      });
      await evidence.shot(`minimal-${layout}-seat${seat}`);
      assert.deepEqual(covered, [], `Done covers nothing, ${layout} seat ${seat}`);
      await app.$('dmgDone').tap();
      await app.openMenu();
      await app.$('moveSeat').tap();
    }
  };

  await app.newGame({ players: 4, names: NAMES, first: 0, layout: 'ends', onSetup: () => app.$('setupPod').fill('Tuesday pod') });
  await app.tapLife(1, -1, 1);
  await app.openMenu();
  assert.equal(await app.$('solRing').textContent(), 'Turn 1 Sol Ring');
  await evidence.shot('menu');
  await app.$('solRing').tap();
  assert.ok(await hidden('menu'));
  assert.equal(await app.$('toast').textContent(), 'Tap who had a turn 1 Sol Ring');
  for (let p = 0; p < 4; p++) assert.equal(await app.life(p), p === 1 ? 39 : 40, 'the table still shows under the shade');
  for (const id of ['pass', 'menuBtn', 'undo']) assert.ok(!(await app.$(id).isVisible()), `${id} is put away`);
  await app.swipe(2);
  assert.equal((await app.game()).dmgTarget, null, 'a swipe does not open commander damage');
  assert.deepEqual(await tags(), [false, false, false, false], 'or tag anyone');
  await pick(1).tap();
  await pick(2).tap();
  await pick(3).tap();
  await pick(3).tap();
  assert.deepEqual(await tags(), [false, true, true, false], 'a second tap takes a tag back');
  assert.equal(await pick(1).getAttribute('aria-pressed'), 'true');
  await evidence.shot('tagged-companion');
  assert.equal((await app.game()).players[1].life, 39, 'a tap on the shade never reaches the life total');
  await app.$('dmgDone').tap();
  assert.equal(await page.locator('.solPick').count(), 0, 'Done goes back to the table');
  assert.ok(await app.$('pass').isVisible());

  await app.$('undo').tap();
  const g = await app.game();
  assert.equal(g.players[1].life, 40, 'Undo takes back the life tap made before the tags');
  assert.deepEqual(await tags(), [false, true, true, false], 'and leaves the tags alone');

  await app.openMenu();
  assert.equal(await app.$('solRing').textContent(), 'Turn 1 Sol Ring (2)', 'the menu counts the tags');
  await app.$('switchLook').tap();
  await doneClear('ends');

  await app.openMenu();
  await app.$('finishNow').tap();
  assert.equal(await on('sol'), '2', 'the count is pre-filled');
  assert.ok(!(await hidden('solWinWrap')));
  assert.equal(await on('solWin'), '', 'no answer before there is a winner');
  await app.seg('winner', 'Not sure which opponent').tap();
  assert.equal(await on('solWin'), '', 'not known when only some opponents were tagged');
  await app.seg('winner', 'Edgar Markov').tap();
  assert.equal(await on('solWin'), 'No');
  await app.seg('sol', '3').tap();
  assert.equal(await on('solWin'), '', 'a count above the tags leaves an untagged winner open');
  await app.seg('sol', '2').tap();
  await app.seg('winner', 'Krenko, Mob Boss').tap();
  assert.equal(await on('solWin'), 'Yes');
  await app.seg('victory', 'Combat Damage').tap();
  await evidence.shot('finish');
  await app.$('detailsWrap').locator('summary').tap();
  await app.seg('power', 'Mid').tap();
  await app.seg('bracket', '3').tap();
  await app.$('saveGame').tap();
  assert.equal(await app.screen(), 'home', await app.$('finishMsg').textContent());
  const q = (await app.store()).queue[0];
  assert.equal(q.sol, '2');
  assert.equal(q.solWin, 'Yes');
  assert.deepEqual(q.events.filter(e => e.sol).map(e => e.p), [1, 2], 'the log keeps who had them');
  await evidence.storeDump('after-save');

  await app.newGame({ players: 4, names: NAMES, first: 0, layout: 'sides' });
  assert.deepEqual(await tags(), [false, false, false, false], 'a new game starts with no tags');
  await app.openMenu();
  await app.$('solRing').tap();
  for (let p = 0; p < 4; p++) await pick(p).tap();
  await app.$('dmgDone').tap();
  await doneClear('sides');
  await app.openMenu();
  await app.$('toHome').tap();
  await app.newGame({ players: 3, names: NAMES.slice(0, 3), first: 0 });
  await app.openMenu();
  assert.ok(await hidden('solRing'), 'a game that is not sent to the sheet does not ask');
  evidence.note('sol ring tags reach the queue entry', { sol: q.sol, solWin: q.solWin });
};
