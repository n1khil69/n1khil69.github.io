/* Production-preview regression checks and screenshots. Requires Playwright's
   Chromium browser; run explicitly or through the manual Visual Check workflow. */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const SHOTS = 'shots';
const CONTACT_ENDPOINT = 'https://formsubmit.co/nikhil.sharma275@gmail.com';
const LINKEDIN = 'https://www.linkedin.com/in/n1khil/';
mkdirSync(SHOTS, { recursive: true });

const viewports = [
  { name: 'phone-small', width: 320, height: 740 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1920, height: 1080 },
  { name: 'wide-desktop', width: 2560, height: 1347 },
];
const failures = [];
const browser = await chromium.launch();

async function expectText(page, selector, text, timeout = 5000) {
  await page.waitForFunction(({ selector, text }) =>
    document.querySelector(selector)?.textContent.includes(text), { selector, text }, { timeout });
}

async function noOverflow(page, state) {
  const size = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  }));
  assert.ok(size.content <= size.viewport + 1,
    `${state}: horizontal overflow (${size.content}px content, ${size.viewport}px viewport)`);
}

async function focused(page, selector) {
  return page.locator(selector).evaluate(element => element === document.activeElement);
}

async function checkHeroText(page) {
  const title = page.locator('#heroTitle');
  assert.ok(await title.isVisible(), 'hero heading is missing');
  const words = await title.locator(':scope > span').allTextContents();
  assert.deepEqual(words.map(word => word.trim().replace(/\.$/, '')), ['Nikhil', 'Sharma'],
    'both names must remain native text without the lens');
}

async function checkStaticLens(page) {
  const lens = page.locator('canvas.glass-lens');
  const sample = () => lens.evaluate(canvas => {
    const {x, y} = canvas.getBoundingClientRect();
    return {x, y, image:canvas.toDataURL()};
  });
  const before = await lens.isVisible() ? await sample() : null;
  const box = await page.locator('#heroTitle').boundingBox();
  await page.mouse.move(box.x + box.width * .25, box.y + box.height * .5);
  await page.waitForTimeout(280);
  if (!before) {
    assert.ok(await lens.isHidden(), 'pointer movement revealed a disabled lens');
    return;
  }
  const after = await sample();
  assert.ok(before.x === after.x && before.y === after.y && before.image === after.image,
    'the lens moved or redrew while motion was disabled');
}

async function capturePage(page, name) {
  // Bypass smooth scrolling during capture. Each section gets a frame for its
  // arrival animation to register before taking the full-page image.
  await page.evaluate(async () => {
    for (const section of document.querySelectorAll('main > section')) {
      section.scrollIntoView({ behavior: 'instant' });
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.screenshot({ path: `${SHOTS}/${name}-full.png`, fullPage: true, animations: 'disabled' });
}

async function checkMobileMenu(page) {
  const toggle = page.locator('#menuToggle');
  if (!(await toggle.isVisible())) return;
  await toggle.click();
  await page.locator('#mobileMenu').waitFor({ state: 'visible' });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  await page.locator('#menuClose').focus();
  await page.keyboard.press('Shift+Tab');
  assert.ok(await page.locator('#mobileMenu').evaluate(menu => menu.contains(document.activeElement)),
    'mobile dialog let keyboard focus leave its contents');
  await page.keyboard.press('Escape');
  await page.locator('#mobileMenu').waitFor({ state: 'hidden' });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.ok(await focused(page, '#menuToggle'), 'Escape did not restore focus to the menu button');
  await toggle.click();
  await page.locator('#mobileMenu a[href="#about"]').click();
  await page.locator('#mobileMenu').waitFor({ state: 'hidden' });
  assert.ok(await focused(page, '#about'), 'mobile section navigation did not focus its destination');
  await noOverflow(page, 'after mobile navigation');
}

async function checkRemovedPlayground(page) {
  assert.equal(await page.locator('#lab, #miffyPlayground, #miffyWorldMap, #miffyScene, #miffyHuntHud, .miffy-peeker, .wonder-dialog, .mm-home, .mm-type-controls, .mm-disco, #miffyPlanetPortal').count(), 0, 'removed playground returned');
  assert.equal(await page.locator('a[href="#lab"]').count(), 0, 'link to removed section remains');
}

async function checkContactMarkup(page) {
  const form = page.locator('#contactForm');
  assert.equal(await form.getAttribute('action'), CONTACT_ENDPOINT);
  assert.equal((await form.getAttribute('method')).toLowerCase(), 'post');
  for (const name of ['name', 'email', 'message']) {
    assert.ok(await form.locator(`[name="${name}"]`).evaluate(input => input.required),
      `${name} is not a required contact field`);
  }
  assert.equal(await form.locator('[name="email"]').getAttribute('type'), 'email');
  assert.equal(await form.locator('[name="_captcha"][value="false"]').count(), 0,
    'the form disables provider spam protection');
  assert.equal(await page.locator('a[href^="mailto:"]').count(), 0);
  assert.equal(await page.locator('.contact__form-link').getAttribute('href'), '#contactForm');
  const gap = await page.locator('.contact__intro').evaluate(intro =>
    intro.querySelector('.contact__linkedin').getBoundingClientRect().top -
    intro.querySelector('.contact__form-link').getBoundingClientRect().bottom);
  assert.ok(gap >= 4, 'contact links need separate rows and a gap');
  const linkedIn = page.locator('a[href*="linkedin.com/"]');
  assert.ok(await linkedIn.count(), 'LinkedIn link is missing');
  for (const link of await linkedIn.all()) assert.equal(await link.getAttribute('href'), LINKEDIN);
}

async function checkContactSubmission(page) {
  await checkContactMarkup(page);
  let submissions = 0;
  await page.route('https://formsubmit.co/**', async route => {
    submissions++;
    assert.equal(route.request().method(), 'POST');
    assert.equal(route.request().url(), 'https://formsubmit.co/ajax/nikhil.sharma275@gmail.com');
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:submissions>1})});
  });
  await page.locator('#contactSubmit').click();
  assert.equal(submissions,0);
  await page.locator('#contactName').fill('Test Visitor');
  await page.locator('#contactEmail').fill('visitor@example.invalid');
  await page.locator('#contactMessage').fill('Mock message: typography and identity.');
  await page.locator('#contactSubmit').click();
  await expectText(page,'#contactStatus','did not confirm');
  assert.ok(await page.locator('#copyContactDraft').isVisible());
  assert.ok(await page.locator('#contactSubmit').isEnabled());
  assert.equal(await page.locator('#deliveryCard').count(),0);
  await page.locator('#contactSubmit').click();
  const confirmation = page.locator('#deliveryCard');
  await confirmation.waitFor({state:'visible'});
  assert.ok(await page.locator('#contactRecovery').isHidden());
  assert.ok(await confirmation.getByRole('heading').isVisible());
  assert.equal(submissions,2);
  await confirmation.getByRole('button', { name: 'Send another note' }).click();
  assert.ok(await focused(page, '#contactName'));
  assert.equal(await page.locator('#contactMessage').inputValue(), '');
}

async function withPage(name, options, run) {
  const context = await browser.newContext(options);
  // Delivery tests install their own mock. Every other context is prevented
  // from reaching the mail provider, including script-free form submissions.
  await context.route('https://formsubmit.co/**', route => route.abort('blockedbyclient'));
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  try {
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 30000 });
    await run(page);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    await page.screenshot({ path: `${SHOTS}/${name}-failure.png`, animations: 'disabled' }).catch(() => {});
  } finally {
    if (errors.length) failures.push(`${name}: runtime/console errors: ${[...new Set(errors)].join(' | ')}`);
    await context.close();
  }
}

try {
  for (const viewport of viewports) {
    const { name, width, height } = viewport;
    await withPage(name, { viewport: { width, height }, hasTouch: width < 761 }, async page => {
      await checkHeroText(page);
      assert.equal(await page.locator('#experience + #expertise').count(), 1, 'expertise should follow work history');
      await page.evaluate(() => { document.activeElement.blur(); window.scrollTo({top:0, behavior:'instant'}); });
      const headlineFits = await page.locator('#heroTitle').evaluate(el => el.scrollWidth <= el.clientWidth + 1);
      assert.ok(headlineFits, 'hero headline exceeds its column');
      for (const id of ['about', 'expertise', 'experience', 'credentials', 'contact']) {
        assert.ok(await page.locator(`#${id}`).isVisible(), `${id} section is missing`);
      }
      await noOverflow(page, 'initial page');
      // Playwright's animations option does not finish a GSAP entrance.
      await page.waitForFunction(() => {
        const lens = document.querySelector('.glass-lens');
        return lens.hidden || lens.getBoundingClientRect().width >= lens.clientWidth - 1;
      });
      await page.screenshot({ path: `${SHOTS}/${name}-top.png`, animations: 'disabled' });
      await checkMobileMenu(page);
      for (const selector of ['#top .engraving','.skill-reel','.credential-stack','.contact-title .engraving']) {
        assert.ok(await page.locator(selector).isVisible(), selector + ' is missing');
      }
      assert.equal(await page.locator('.identity-print,.credential-print,.contact-globe').count(),0);
      await page.locator('.skill-reel button').last().click();
      await page.waitForFunction(()=>document.querySelectorAll('.expertise-item')[4].open);
      const disclosure = page.locator('.expertise-item').nth(1);
      await disclosure.locator('summary').click();
      assert.ok(await disclosure.evaluate(element => element.open), 'expertise disclosure did not expand');
      await expectText(page,'.skill-reel button[data-slot="0"]','Graph API');
      await noOverflow(page, 'expanded expertise');
      await disclosure.locator('summary').click();
      await page.locator('.credential-book summary').nth(2).focus();
      await expectText(page,'.credential-stack [data-layer="0"]','AZ-900');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.credential-book[open]').count(),1);
      await page.locator('.credential-stack button').first().focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('.credential-book').open);
      await expectText(page,'.credential-stack [data-layer="0"]','Advanced IGA');
      await noOverflow(page,'expanded credential');
      await checkRemovedPlayground(page);
      assert.equal(await page.locator('.work-row').count(), 3);
      assert.equal(await page.locator('.work-cover:visible').count(), 3);
      await page.locator('[data-layout=index]').click();
      assert.equal(await page.locator('[data-layout=index]').getAttribute('aria-pressed'),'true');
      await noOverflow(page, 'project index');
      if (width <= 740) {
        await page.waitForFunction(() => [...document.querySelectorAll('.work-cover')].every(link =>
          link.querySelector('.cover-company').getBoundingClientRect().bottom <=
          link.querySelector('strong').getBoundingClientRect().top));
      }
      await page.locator('.work-cover').nth(1).focus();
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('#deloitte-governance').isVisible());
      await page.keyboard.press('Escape');
      assert.ok(await focused(page,'.work-cover[href="#deloitte-governance"]'));
      assert.equal(await page.locator('#experience').getAttribute('data-view'),'index');
      await page.locator('[data-layout=gallery]').click();
      await noOverflow(page,'project gallery');
      assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
      await page.locator('#themeToggle').click();
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      await noOverflow(page, 'dark theme');
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      await page.locator('#themeToggle').click();
      await checkContactMarkup(page);
      await capturePage(page, name);
    });
  }

  for (const width of [390, 1280]) {
    await withPage('project-studies-' + width, { viewport: { width, height: 800 }, reducedMotion: 'reduce' }, async page => {
      await page.locator('.work-cover[href="#pwc-migration"]').click();
      await page.locator('.all-projects').click();
      assert.ok(await page.locator('.work-covers').isVisible());
      await page.goBack();
      await page.locator('#pwc-migration').waitFor({state:'visible'});
      for (const [slug, company] of [['wipro-connectors','Wipro'], ['deloitte-governance','Deloitte'], ['pwc-migration','PwC']]) {
        await page.goto(new URL('#' + slug, BASE).href);
        const row = page.locator('.work-row').filter({ has: page.locator('#' + slug) });
        await page.waitForFunction(id => document.getElementById(id).parentElement.open, slug);
        assert.equal(await row.locator('.case-steps li').count(), 3);
        assert.equal(await page.locator('.case-preview .packet').count(),3);
        assert.ok(await page.locator('.case-preview .packet').first().isHidden(), 'signal moved in reduced motion');
        const caption = page.locator('.case-preview figcaption');
        await page.waitForFunction(company => document.querySelector('.case-preview figcaption')?.textContent.startsWith(company), company);
        if (width === 390) assert.ok(await row.locator('.preview-slot svg').isVisible());
        else assert.ok(await page.locator('.preview-dock svg').isVisible());
        const last = row.locator('.case-steps li').last();
        await last.evaluate(el => window.scrollBy({top:el.getBoundingClientRect().top - innerHeight * .18, behavior:'instant'}));
        const label = await last.getAttribute('data-stage');
        await page.waitForFunction(label => document.querySelector('.case-preview figcaption').textContent.endsWith(label), label);
        assert.equal(await caption.textContent(), company + ' / ' + label);
      }
      if (width === 1280) {
        const deloitte = page.locator('.career-timeline a[href="#deloitte-governance"]');
        await deloitte.hover();
        await page.waitForFunction(() => document.querySelector('.case-preview figcaption').textContent.startsWith('Deloitte'));
        await page.mouse.move(0, 0);
        await deloitte.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-company="Deloitte"]').open);
      }
      await page.locator('.career-timeline a[href="#pwc-migration"]').click();
      for (const stage of [1, 2, 0]) {
        const trigger = page.locator('.drawing-steps button').nth(stage);
        await trigger.click();
        await page.waitForFunction(index => document.querySelectorAll('.drawing-steps button')[index]
          .getAttribute('aria-current') === 'step', stage);
        assert.ok(await page.locator('#pwc-migration .case-steps li').nth(stage).evaluate(el => el.hasAttribute('data-reading')));
      }
      const technical = page.locator('#pwc-migration .technical-details');
      await technical.locator('summary').focus();
      await page.keyboard.press('Enter');
      assert.ok(await technical.locator('dl').isVisible(), 'technical breakdown did not open');
      const nextStudy = page.locator('#pwc-migration .next-study');
      await nextStudy.focus();
      await page.keyboard.press('Enter');
      assert.equal(new URL(page.url()).hash, '#deloitte-governance');
      assert.ok(await page.locator('[data-company="Deloitte"] > summary').evaluate(el => el === document.activeElement));
      assert.equal(await page.locator('.career-timeline [aria-current="step"]').getAttribute('href'), '#deloitte-governance');
      await page.goBack();
      await page.waitForFunction(() => document.querySelector('[data-company="PwC"]').open);
      await page.locator('.career-timeline a[href="#wipro-connectors"]').click();
      await page.locator('#wipro-connectors .next-study').click();
      assert.equal(await page.locator('.career-timeline [aria-current="step"]').getAttribute('href'), '#pwc-migration');
      await noOverflow(page, 'project stories');
    });
  }

  for (const width of [320, 1280]) {
    await withPage('reading-' + width, {viewport:{width, height:800}, hasTouch:width < 740}, async page => {
      const resume = page.locator('.resume-switch');
      await resume.click();
      assert.ok(await page.locator('main').isHidden());
      assert.equal(await page.locator('.resume-roles section').count(), 3);
      await noOverflow(page, 'résumé view');
      const download = page.waitForEvent('download', {timeout:25000});
      await page.locator('.resume a[download]').click();
      assert.equal((await download).suggestedFilename(), 'Nikhil-Sharma.pdf');
      const pdf = await page.request.get(new URL('/Nikhil-Sharma.pdf', BASE).href);
      assert.equal((await pdf.body()).subarray(0,5).toString(), '%PDF-');
      await page.keyboard.press('Control+k');
      const search = page.locator('.commands input');
      await search.fill('Terraform');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => location.hash === '#pwc-migration');
      assert.ok(await page.locator('#pwc-migration').isVisible());
      assert.ok(await page.locator('.resume').isHidden());
      await page.locator('.notes-switch').click();
      assert.ok(await page.locator('#pwc-migration .annotation').isVisible());
      await page.locator('.expertise-item').nth(1).locator('summary').click();
      await page.locator('.skill-links a').filter({hasText:'REST'}).click();
      assert.ok(await page.locator('#wipro-connectors .annotation').isVisible());
      await page.locator('.chapters button').click();
      await search.fill('no such project');
      await expectText(page, '.commands [role=status]', 'No matches');
      await search.fill('Java');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => location.hash === '#deloitte-governance');
      await page.locator('.chapters a[href="#contact"]').click();
      await page.waitForFunction(() => document.querySelector('.chapters [aria-current]')?.hash === '#contact');
      await noOverflow(page, 'reading tools');
    });
  }

  await withPage('without-webgl', {viewport:{width:390,height:844}}, async page => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args);
      };
    });
    await page.reload({waitUntil:'networkidle'});
    await checkHeroText(page);
    assert.ok(await page.locator('.glass-lens').isHidden(), 'a blank canvas obscures the heading without WebGL2');
    await noOverflow(page, 'WebGL fallback');
    await page.screenshot({path:`${SHOTS}/without-webgl.png`});
    await checkMobileMenu(page);
  });

  await withPage('glass-lens', { viewport: { width: 1280, height: 800 } }, async page => {
    const lens = page.locator('canvas.glass-lens');
    await lens.waitFor({state:'visible'});
    const idle = await lens.evaluate(canvas => {
      const {x, y} = canvas.getBoundingClientRect();
      return {x, y, image:canvas.toDataURL()};
    });
    // Detect idle movement without any mouse input, whether the renderer
    // moves the canvas itself or changes the refraction inside it.
    await page.waitForFunction(before => {
      const canvas = document.querySelector('canvas.glass-lens');
      const {x, y} = canvas.getBoundingClientRect();
      return before.x !== x || before.y !== y || before.image !== canvas.toDataURL();
    }, idle, {polling:120});

    async function trackPointer(fraction) {
      const title = await page.locator('#heroTitle').boundingBox();
      const x = title.x + title.width * fraction;
      const y = title.y + title.height * .5;
      await page.mouse.move(x, y);
      await page.waitForFunction(({x,y,radius}) => {
        const lens = document.querySelector('canvas.glass-lens').getBoundingClientRect();
        return Math.hypot(lens.x + lens.width/2 - x, lens.y + lens.height/2 - y) < radius;
      }, {x,y,radius:title.width * .12});
    }
    await trackPointer(.28);
    await trackPointer(.72);
    await page.screenshot({path:`${SHOTS}/lens-pointer.png`});
    const pin = page.locator('.lens-pin');
    await page.mouse.click(...await lens.evaluate(canvas => {
      const rect = canvas.getBoundingClientRect();
      return [rect.x + rect.width/2, rect.y + rect.height/2];
    }));
    assert.equal(await pin.getAttribute('aria-pressed'),'true');
    const fixed = await lens.boundingBox();
    await page.mouse.move(200,400);
    await page.waitForTimeout(250);
    const held = await lens.boundingBox();
    // The entrance can still change the radius while the center is pinned.
    assert.ok(Math.hypot(held.x+held.width/2-fixed.x-fixed.width/2,
      held.y+held.height/2-fixed.y-fixed.height/2)<.5,'pinned lens moved');
    await page.keyboard.press('Escape');
    assert.equal(await pin.getAttribute('aria-pressed'),'false');
    await page.getByRole('button', { name: 'Pause motion' }).click();
    await checkStaticLens(page);
    await page.getByRole('button', { name: 'Play motion' }).click();
    await trackPointer(.28);
    await trackPointer(.72);
    const title = page.locator('#heroTitle');
    const start = await title.boundingBox();
    await page.mouse.move(start.x+start.width*.62, start.y-75);
    await page.waitForFunction(top=>{
      const circle = document.querySelector('.glass-lens').getBoundingClientRect();
      return circle.y + circle.height/2 < top-55;
    },start.y);
    await page.evaluate(() => window.scrollTo({top:innerHeight*.3,behavior:'instant'}));
    await lens.waitFor({state:'hidden'});
    assert.ok((await title.boundingBox()).width < start.width*.7, 'the heading did not shrink on scroll');
    await page.evaluate(() => window.scrollTo({top:innerHeight,behavior:'instant'}));
    await page.locator('.chapters button').waitFor({state:'visible'});
    await page.locator('.work-cover[href="#pwc-migration"]').click();
    await page.waitForFunction(() => document.querySelector('.case-preview.in-view .packet path')
      ?.getAnimations().some(animation=>animation.playState === 'running'));
    await page.locator('.all-projects').click();
    await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
    await lens.waitFor({state:'visible'});
    for (const viewport of [{width:390,height:844},{width:768,height:1024},{width:1280,height:800}]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await lens.evaluate(canvas => canvas.getContext('webgl2').getError()),0,
        'lens texture failed to resize');
      await noOverflow(page,'resized heading');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#typePlayback').waitFor({ state: 'hidden' });
    await checkStaticLens(page);
    await page.locator('#themeToggle').click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    const samples = await lens.evaluate(canvas => {
      const gl = canvas.getContext('webgl2');
      const pixel = (x,y) => {
        const rgba = new Uint8Array(4);
        gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
        return Array.from(rgba);
      };
      const x = canvas.width-1, y = canvas.height-1;
      return { center:pixel(x/2,y/2), edges:[
        pixel(0,0), pixel(x,0), pixel(0,y), pixel(x,y),
        pixel(x/2,0), pixel(x/2,y), pixel(0,y/2), pixel(x,y/2)
      ] };
    });
    assert.equal(samples.center[3],255, 'missing glass in dark mode');
    for (const edge of samples.edges) assert.deepEqual(edge,[0,0,0,0], 'tinted lens canvas edge');
  });

  await withPage('reduced-motion', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, async page => {
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
    assert.equal(await page.locator('.wonder-dialog[open]').count(), 0);
    assert.ok(await page.locator('#typePlayback').isHidden());
    await checkStaticLens(page);
    await checkRemovedPlayground(page);
    await noOverflow(page, 'reduced motion');
    await capturePage(page, 'reduced-motion');
  });

  await withPage('motion-change', { viewport: { width: 390, height: 844 } }, async page => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await checkRemovedPlayground(page);
  });


  await withPage('direct-links', { viewport: { width: 1280, height: 800 } }, async page => {
    for (const hash of ['#lab', '#signature', '#terminal', '#access']) {
      await page.goto(new URL(hash, BASE).href, { waitUntil: 'networkidle' });
      assert.ok(await page.locator('#about').isVisible(), `${hash} deep link has no destination`);
      await page.waitForFunction(() => window.location.hash === '#about');
      await checkRemovedPlayground(page);
    }
    await page.goto(new URL('404.html', BASE).href, { waitUntil: 'networkidle' });
    assert.ok(await page.locator('a[href="/"]').isVisible(), '404 has no visible return-home link');
    await noOverflow(page, '404');
  });

  await withPage('contact-form', { viewport: { width: 390, height: 844 } }, checkContactSubmission);

  await withPage('without-javascript', { viewport: { width: 390, height: 844 }, javaScriptEnabled: false }, async page => {
    await checkHeroText(page);
    assert.ok(await page.locator('.glass-lens').isHidden());
    assert.ok(await page.locator('#typePlayback').isHidden());
    assert.ok(await page.locator('.desktop-nav a[href="#expertise"]').isVisible());
    assert.ok(await page.locator('.desktop-nav a[href="/Nikhil-Sharma.pdf"]').isVisible());
    await noOverflow(page, 'script-free profile');
    assert.ok(await page.locator('#experience').isVisible());
    assert.ok(await page.locator('.contact__form-link').isVisible());
    await checkContactMarkup(page);
    assert.ok(await page.locator('#contactForm').isVisible());
    assert.equal(await page.locator('#lab').count(), 0);
    await page.screenshot({ path: `${SHOTS}/without-javascript.png`, fullPage: true });
  });
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`VISUAL CHECK FAILED:\n - ${failures.join('\n - ')}`);
  process.exitCode = 1;
} else {
  console.log('Visual and interaction checks passed at all six widths, with reduced motion and without JavaScript.');
}
