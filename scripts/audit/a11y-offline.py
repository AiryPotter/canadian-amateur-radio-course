"""Accessibility (axe-core, WCAG 2.1 A/AA) and offline audit of a built copy.

Usage: python3 scripts/audit/a11y-offline.py http://localhost:4173/ out.json [path/to/axe.min.js]
(Serve a build first: BASE_PATH=/ npx vite build --outDir /tmp/audit-dist, then
 python3 -m http.server 4173 -d /tmp/audit-dist. Needs Python Playwright, Chrome
 and axe-core 4.x.)
Walks every main screen in light and dark themes, runs axe on each, then
checks the service-worker offline behaviour. Prints a summary; writes JSON.
"""
import asyncio, json, sys
from playwright.async_api import async_playwright

URL, OUT = sys.argv[1], sys.argv[2]
AXE = open(sys.argv[3] if len(sys.argv) > 3 else 'node_modules/axe-core/axe.min.js').read()
TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
results = {}

async def axe(pg, name):
    await pg.wait_for_timeout(500)
    if not await pg.evaluate("() => !!window.axe"):
        await pg.add_script_tag(content=AXE)
    r = await pg.evaluate("""async (tags) => {
        const res = await axe.run(document, { runOnly: { type: 'tag', values: tags } });
        return res.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.slice(0, 6).map(n => ({ target: n.target, summary: n.failureSummary })) , count: v.nodes.length }));
    }""", TAGS)
    results[name] = r
    print(f"{name:32s} {len(r)} violation types" + ''.join(f"\n   - {v['impact']}: {v['id']} ×{v['count']} — {v['help']}" for v in r))

async def click(pg, sel):
    await pg.locator(sel).first.click()
    await pg.wait_for_timeout(400)

async def walk(pg, theme):
    await pg.goto(URL, wait_until='networkidle')
    await pg.wait_for_timeout(800)
    if theme == 'dark':
        # cycle the theme button until the document reports dark
        for _ in range(3):
            if await pg.evaluate("() => document.documentElement.dataset.mode === 'dark'"):
                break
            await click(pg, 'exam-shell .mode-btn >> nth=0')
    await axe(pg, f'{theme}: start here')
    await click(pg, 'button.tab[data-tab="course"]')
    await axe(pg, f'{theme}: course map')
    await click(pg, 'course-map button.topic')
    await axe(pg, f'{theme}: lesson')
    await click(pg, 'lesson-view button.start')
    await axe(pg, f'{theme}: practice question')
    await click(pg, 'question-card button.choice')
    await axe(pg, f'{theme}: answered + explanation')
    await click(pg, 'button.tab[data-tab="review"]')
    await axe(pg, f'{theme}: review')
    await click(pg, 'button.tab[data-tab="exam"]')
    await axe(pg, f'{theme}: exam intro')
    await click(pg, 'exam-session .intro button.primary')
    await axe(pg, f'{theme}: exam running')
    await click(pg, 'button.tab[data-tab="guides"]')
    await axe(pg, f'{theme}: guides list')
    await click(pg, 'guides-view button.card')
    await axe(pg, f'{theme}: guide')

async def keyboard(pg):
    await pg.goto(URL, wait_until='networkidle')
    await pg.wait_for_timeout(600)
    seen = []
    for _ in range(25):
        await pg.keyboard.press('Tab')
        d = await pg.evaluate("""() => { let e = document.activeElement; while (e && e.shadowRoot && e.shadowRoot.activeElement) e = e.shadowRoot.activeElement;
            if (!e) return null; const cs = getComputedStyle(e);
            return { tag: e.tagName, text: (e.textContent||'').trim().slice(0,40), label: e.getAttribute('aria-label'),
                     outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow }; }""")
        seen.append(d)
    results['keyboard: first 25 tab stops'] = seen
    no_focus = [s for s in seen if s and s['outline'].startswith('none') and s['shadow'] == 'none']
    print(f"keyboard: {len(seen)} tab stops, {len(no_focus)} without a visible focus style")
    for s in no_focus[:10]:
        print('   -', s)

async def offline(b):
    ctx = await b.new_context()
    pg = await ctx.new_page()
    await pg.goto(URL, wait_until='networkidle')
    ok = await pg.evaluate("""async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }""")
    await pg.wait_for_timeout(2500)  # let precache finish
    await ctx.set_offline(True)
    await pg.reload(wait_until='load')
    await pg.wait_for_timeout(1200)
    shell = await pg.locator('exam-shell').count()
    await click(pg, 'button.tab[data-tab="course"]')
    await click(pg, 'course-map button.topic')
    lesson = await pg.locator('lesson-view h2').count()
    await click(pg, 'button.tab[data-tab="guides"]')
    guides = await pg.locator('guides-view button.card').count()
    pdf = await pg.evaluate("""async () => { try { const r = await fetch('reference/ised-basic-reference-exam-2025.pdf'); return r.status; } catch (e) { return String(e); } }""")
    deep = await ctx.new_page()
    await deep.goto(URL + 'some/deep/link', wait_until='load')
    await deep.wait_for_timeout(800)
    deep_shell = await deep.locator('exam-shell').count()
    r = {'sw_active': ok, 'shell_offline': shell, 'lesson_offline': lesson, 'guides_offline': guides, 'pdf_offline': pdf, 'deep_link_fallback': deep_shell}
    results['offline'] = r
    print('offline:', r)
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        for theme in ('light', 'dark'):
            pg = await b.new_page(viewport={'width': 1000, 'height': 900})
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await walk(pg, theme)
            if errs: print('page errors:', errs[:5])
            await pg.close()
        pg = await b.new_page(viewport={'width': 1000, 'height': 900})
        await keyboard(pg)
        await pg.close()
        await offline(b)
        await b.close()
    json.dump(results, open(OUT, 'w'), indent=1)

asyncio.run(main())
