"""Smoke test the packaged extension using intercepted sample Azure DevOps pages."""
import json
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlparse
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

with TemporaryDirectory(ignore_cleanup_errors=True) as folder, sync_playwright() as playwright:
    extension = Path(folder) / 'extension'
    with ZipFile('Standup-Popcorn.zip') as archive:
        archive.extractall(extension)
    browser = playwright.chromium.launch_persistent_context(
        Path(folder) / 'profile', channel='chromium',
        args=['--disable-gpu', f'--disable-extensions-except={extension}', f'--load-extension={extension}'],
    )
    try:
        browser.route('https://dev.azure.com/**', lambda route: route.fulfill(
            content_type='text/html', body='<body>Sample project</body>'))
        page = browser.pages[0]
        page.set_default_timeout(5000)
        page.goto('https://dev.azure.com/example/One/_boards')
        browser.route('https://playground.test/', lambda route: route.fulfill(
            content_type='text/html', body='<div id="demo"></div><script data-playground src="/popcorn.js"></script>'))
        browser.route('https://playground.test/popcorn.js', lambda route: route.fulfill(
            path=extension / 'popcorn.js', content_type='application/javascript'))
        for day, expected in [('2026-12-20', False), ('2026-12-21', True),
                              ('2027-01-06', True), ('2027-01-07', False)]:
            seasonal = browser.new_page()
            seasonal.clock.set_fixed_time(datetime.fromisoformat(day).replace(hour=12, tzinfo=timezone.utc))
            seasonal.goto('https://playground.test/')
            hat = seasonal.locator('.stage .mascot-decoration')
            expect(hat).to_have_count(1)
            if expected:
                expect(hat).to_be_visible()
                stage = seasonal.locator('.stage')
                assert stage.evaluate("(el) => getComputedStyle(el, '::before').animationName") == 'snow-drift'
                seasonal.emulate_media(reduced_motion='reduce')
                assert stage.evaluate("(el) => getComputedStyle(el, '::before').animationName") == 'none'
            else:
                expect(hat).to_be_hidden()
                assert seasonal.locator('.stage').evaluate("(el) => getComputedStyle(el, '::before').content") == 'none'
            seasonal.close()
        demo = browser.new_page()
        demo.goto('https://playground.test/')
        demo.locator('#manual').select_option('Alex')
        expect(demo.locator('#manual')).to_be_disabled()
        demo.locator('#manual').select_option('Jamie')
        demo.locator('#open-settings').click()
        demo.locator('#members .remove').nth(1).click()
        demo.locator('#panel-default').select_option('compact')
        demo.locator('#save-team').click()
        expect(demo.locator('#speaker')).to_have_text('Ready to pop')
        expect(demo.locator('#manual option')).to_have_text(['Call on someone', 'Sam', 'Morgan'])
        demo.locator('#quick-pop').click()
        expect(demo.locator('#quick-pop')).to_be_disabled()
        expect(demo.locator('#compact-count')).to_have_text('2/3')
        demo.locator('#speaker').hover()
        demo.wait_for_timeout(350)
        expect(demo.locator('#undo')).to_be_hidden()
        expect(demo.locator('#count')).to_have_text('1 of 3 left to draw')
        demo.locator('.reveal-actions [data-skip="deferred"]').click()
        expect(demo.locator('#speaker')).to_contain_text('will come back later')
        demo.locator('#quick-undo').click()
        demo.locator('#compact-actions [data-skip="skipped"]').click()
        expect(demo.locator('#compact-count')).to_contain_text('1 skipped')
        demo.locator('#quick-undo').click()
        expect(demo.locator('#compact-count')).to_have_text('2/3')
        demo.close()
        page.bring_to_front()
        worker = browser.service_workers[0] if browser.service_workers else browser.wait_for_event('serviceworker')
        worker.evaluate("chrome.storage.local.set({releaseCheck: {tag: 'v0.0.0', at: Date.now()}})")
        page.locator('#launch').click()
        installed = worker.evaluate('chrome.runtime.getManifest().version')
        expect(page.locator('#installed-version')).to_have_text('Popcorn v' + installed)
        expect(page.locator('#about a[target="_blank"]')).to_have_count(2)
        expect(page.locator('#project-name')).to_have_text('example/One')
        page.locator('#enable').click()
        expect(page.locator('#settings')).to_be_visible()
        with page.expect_file_chooser():
            page.locator('#first-import').click()
        page.locator('#back').click()
        page.locator('#tour').click()
        page.locator('#save-team').click()
        expect(page.locator('#members-error')).to_be_visible()
        page.locator('#bulk-members summary').click()
        page.locator('#names').fill('Alex\nJamie')
        page.locator('#add-names').click()
        page.locator('#save-team').click()
        for section in ['links', 'after-pop', 'timing', 'prompts']:
            expect(page.locator('#settings-' + section)).to_be_visible()
            page.locator('#save-team').click()
        page.locator('#speaker').hover()
        page.wait_for_timeout(350)
        expect(page.locator('#undo')).to_be_hidden()
        expect(page.locator('#manual')).to_be_hidden()
        page.locator('#expand').click()
        expect(page.locator('#pin-tip')).to_be_visible()
        page.locator('#dismiss-tip').click()
        expect(page.locator('#pin-tip')).to_be_hidden()
        grip = page.locator('#move-panel')
        box = grip.bounding_box()
        page.mouse.move(box['x'] + 8, box['y'] + 8)
        page.mouse.down()
        page.mouse.move(40, 40, steps=8)
        page.mouse.up()
        expect(page.locator('standup-popcorn')).to_have_css('left', '16px')
        page.reload()
        expect(page.locator('standup-popcorn')).to_have_css('top', '16px')
        expect(page.locator('standup-popcorn')).to_have_css('left', '16px')
        grip.press('Enter')
        expect(page.locator('standup-popcorn')).to_have_css('right', '16px')
        grip.click()
        expect(page.locator('standup-popcorn')).to_have_css('bottom', '16px')
        page.locator('#expand').click()
        page.locator('#pin-view').click()
        expect(page.locator('#pin-view')).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('#names')).to_be_hidden()
        expect(page.locator('#clock')).to_be_hidden()
        page.locator('#timer-toggle').click()
        expect(page.locator('#clock')).to_have_text('1:30')
        page.locator('#manual').select_option('Jamie')
        expect(page.locator('.reveal-name')).to_have_text('Jamie')
        expect(page.locator('.kernel')).to_have_count(22)
        expect(page.locator('#draw')).to_be_disabled()
        expect(page.locator('#manual option')).to_have_text(['Call on someone', 'Alex'])
        page.locator('#undo').click()
        expect(page.locator('#undo-detail')).to_contain_text('Jamie')
        page.keyboard.press('Escape')
        expect(page.locator('#speaker')).to_have_text('Jamie')
        page.locator('#undo').click()
        page.locator('#return-speaker').click()
        expect(page.locator('#count')).to_have_text('2 of 2 left to draw')
        page.locator('#manual').select_option('Alex')
        page.locator('#reset').click()
        expect(page.locator('#session-choice')).to_be_visible()
        page.locator('#resume').click()
        expect(page.locator('#speaker')).to_have_text('Alex')
        page.locator('#reset').click()
        page.locator('#new-session').click()
        expect(page.locator('#clock')).to_be_hidden()
        expect(page.locator('#count')).to_have_text('2 of 2 left to draw')
        page.locator('#manual').select_option('Alex')
        page.locator('#skip-round').click()
        page.locator('#draw').click()
        expect(page.locator('#count')).to_have_text('Last speaker · 1 skipped')
        page.locator('#round summary').click()
        page.get_by_role('button', name='Add back Alex to the draw').click()
        expect(page.locator('#speaker')).to_have_text('Jamie')
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.reload()
        expect(page.locator('#manual option')).to_have_text(['Call on someone', 'Alex'])
        page.locator('#reset').click()
        page.locator('#new-session').click()
        page.locator('#draw').dblclick()
        expect(page.locator('.reveal-name')).to_have_text(page.locator('#speaker').inner_text())
        expect(page.locator('.kernel')).to_have_count(22)
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.goto('https://dev.azure.com/example/One/_sprints')
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.evaluate("history.pushState({}, '', '/example/Two/_boards')")
        page.locator('#launch').click()
        expect(page.locator('#project-name')).to_have_text('example/Two')
        page.locator('#enable').click()
        page.locator('#from-agent').click()
        browser.grant_permissions(['clipboard-write'], origin='https://dev.azure.com')
        page.locator('#copy').click()
        expect(page.locator('#copy-status')).to_contain_text('Copied')
        prompt = page.locator('#prompt').input_value()
        example, _ = json.JSONDecoder().raw_decode(prompt[prompt.index('{'):])
        page.locator('#file').set_input_files(dict(name='team.json', mimeType='application/json',
                                                   buffer=json.dumps(example).encode()))
        expect(page.locator('#review-text')).to_contain_text('Alex, Sam')
        expect(page.locator('#review-text')).to_contain_text('Speaker’s work in this tab')
        expect(page.locator('#review-text')).to_contain_text('alex@example.org')
        sprint, notes_link = example['team']['links']
        assert sprint['forSpeaker'] and not sprint['newTab']
        assert example['team']['afterPop']['linkId'] == sprint['id']
        assert not notes_link['forSpeaker'] and notes_link['newTab']
        page.locator('#back').click()
        page.locator('#tour').click()
        expect(page.locator('.member-name')).to_have_value('')
        page.keyboard.press('Escape')
        expect(page.locator('#settings')).to_be_hidden()
        page.go_back()
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.locator('#draw').click()
        expect(page.locator('#draw')).to_have_text('Finish round')
        expect(page.locator('#manual')).to_be_hidden()

        def settings_section(section):
            page.locator(f'#settings-nav [data-section="{section}"]').click()

        def open_settings(section):
            if not page.locator('#settings').is_visible():
                page.locator('#open-settings').click()
            settings_section(section)

        def export_setup():
            with page.expect_download() as result:
                page.locator('#export').click()
            return result.value

        open_settings('transfer')
        assert export_setup().suggested_filename == 'standup-popcorn.json'
        open_settings('members')
        page.locator('#team-name').fill('Orbit')
        settings_section('links')
        page.locator('#current-link').click()
        expect(page.locator('.link-tab')).not_to_be_checked()
        page.locator('.link-tab').check()
        page.locator('#add-link').click()
        page.locator('.link-label').last.fill('Notes')
        page.locator('.link-url').last.fill('https://example.org/notes')
        expect(page.locator('.link-tab').last).to_be_checked()
        page.locator('#save-team').click()
        links = page.locator('#quick-links a')
        expect(links).to_have_count(2)
        expect(links.first).to_be_hidden()
        page.locator('#toggle-resources').click()
        page.locator('#cues summary').click()
        expect(page.locator('#cue-list')).to_contain_text('What changed')
        expect(links.first).to_be_visible()
        browser.route('https://example.org/**', lambda route: route.fulfill(
            content_type='text/html', body='<body>Notes</body>'))
        with browser.expect_page() as opened:
            links.last.click()
        notes = opened.value
        expect(notes).to_have_url('https://example.org/notes')
        assert notes.evaluate('window.opener === null')
        expect(notes.locator('standup-popcorn')).to_have_count(0)
        notes.close()
        expect(page.locator('#draw')).to_have_text('Finish round')
        open_settings('links')
        page.locator('.link-tab').last.uncheck()
        settings_section('timing')
        page.locator('#timer-default').check()
        page.locator('#timer-seconds').fill('5')
        page.locator('#save-team').click()
        expect(links.last).not_to_have_attribute('target', '_blank')
        open_settings('transfer')
        setup = export_setup()
        assert setup.suggested_filename == 'Orbit.json'
        config = json.loads(setup.path().read_bytes())
        assert config['team']['panelPinned'] is True
        assert config['team']['timer'] == {'enabled': True, 'seconds': 5}
        assert 'turnStarted' not in config
        page.locator('#file').set_input_files({
            'name': setup.suggested_filename, 'mimeType': 'application/json',
            'buffer': setup.path().read_bytes()})
        page.locator('#apply').click()
        expect(page.locator('#review')).to_be_hidden()
        expect(links.first).to_have_attribute('target', '_blank')
        expect(links.last).not_to_have_attribute('target', '_blank')

        expect(page.locator('#clock')).to_have_text('0:05')
        page.locator('#manual').select_option('Jamie')
        expect(page.locator('#nudge')).to_be_visible(timeout=8000)
        expect(page.locator('#speaker')).to_have_text('Jamie')
        expect(page.locator('#timer-toggle')).to_be_hidden()
        page.locator('#draw').click()
        expect(page.locator('#nudge')).to_be_hidden()
        expect(page.locator('#clock')).to_have_text('0:05')
        page.locator('#round summary').click()
        expect(page.locator('#round-list span')).to_have_text(['1. Jamie', '2. Alex'])
        page.locator('#round summary').click()
        expect(page.locator('#finish-tip')).to_be_visible(timeout=8000)
        page.reload()
        expect(page.locator('#finish-tip')).to_be_visible()
        expect(page.locator('#idle-clock')).to_be_hidden()
        expect(page.locator('#summary')).to_be_hidden()
        expect(page.locator('#timer-toggle')).to_be_hidden()
        page.locator('#draw').click()
        expect(page.locator('#clock')).to_be_hidden()
        expect(page.locator('#count')).to_have_text('Round complete')
        expect(page.locator('#speaker-order li')).to_have_text(['Jamie', 'Alex'])
        expect(page.locator('#average-metric')).to_be_hidden()
        expect(page.locator('#elapsed')).to_be_visible()
        expect(page.locator('#time-note')).to_contain_text('Enable speaking-time stats')
        expect(page.locator('#summary-trend output')).to_contain_text('2 speakers')
        assert worker.evaluate("""async () => {
            const key = 'project:example/one';
            const round = (await chrome.storage.local.get(key))[key];
            const entry = round.roundHistory[0];
            return round.roundHistory.length === 1 && entry.count === 2 && entry.ms >= 10000 &&
                Object.keys(entry).sort().join() === 'count,ms,start';
        }""")
        page.locator('#summary form button').click()
        page.locator('#draw').click()
        expect(page.locator('#clock')).to_be_visible()
        del config['team']['timer']
        config['team'].pop('afterPop', None)
        for link in config['team']['links']:
            link.pop('id', None)
        open_settings('transfer')
        page.locator('#file').set_input_files({
            'name': 'legacy.json', 'mimeType': 'application/json',
            'buffer': json.dumps(config).encode()})
        page.locator('#apply').click()
        expect(page.locator('#clock')).to_be_hidden()
        expect(page.locator('#timer-seconds')).to_have_value('90')

        open_settings('timing')
        expect(page.locator('#keep-history')).to_be_checked()
        expect(page.locator('#settings-trend output')).to_contain_text('2 speakers')
        page.locator('#track-time').check()
        settings_section('links')
        expect(page.locator('#pop-action')).to_have_value('none')
        page.locator('.link-speaker').first.check()
        page.locator('.link-url').first.fill('https://dev.azure.com/example/One/_sprints?view=backlog&System.AssignedTo=%40me')
        settings_section('members')
        assignee = page.locator('.member-email').first
        assignee.fill('@me')
        page.locator('#save-team').click()
        expect(page.locator('#members-error')).to_be_visible()
        assignee.fill('https://dev.azure.com/example/One/_sprints?System.AssignedTo=Alex.Smith%40Example.org')
        page.locator('#save-team').click()
        page.locator('#manual').select_option('Alex')
        speaker_link = page.locator('#speaker-links a')
        expect(speaker_link).to_be_visible()
        expect(page.locator('#resources')).to_be_hidden()
        expect(page.locator('#check-now')).to_be_hidden()
        assert page.locator('#panel').bounding_box()['height'] < 300
        filtered = parse_qs(urlparse(speaker_link.get_attribute('href')).query)
        assert filtered == {'view': ['backlog'], 'System.AssignedTo': ['Alex.Smith@Example.org']}
        page.locator('#timer-toggle').click()
        page.locator('#pin-view').click()
        page.mouse.move(0, 0)
        expect(page.locator('#speaker')).to_have_text('Alex')
        expect(page.locator('#idle-clock')).to_be_visible()
        expect(page.locator('#idle-clock')).to_have_text('1:30')
        expect(page.locator('#idle-clock')).not_to_have_text('1:30', timeout=2500)
        expect(page.locator('#draw')).to_be_hidden()
        expect(page.locator('#manual')).to_be_hidden()
        expect(page.locator('#skip-later')).to_be_hidden()
        page.reload()
        expect(page.locator('#pin-view')).to_have_attribute('aria-pressed', 'false')
        expect(page.locator('#manual')).to_be_hidden()
        page.locator('#panel').evaluate("""el => {
            el.dispatchEvent(new PointerEvent('pointerenter', {pointerType: 'mouse'}));
            el.dispatchEvent(new PointerEvent('pointerleave', {pointerType: 'mouse'}));
        }""")
        page.wait_for_timeout(250)
        expect(page.locator('#manual')).to_be_hidden()
        page.keyboard.press('Tab')
        expect(page.locator('#quick-pop')).to_be_focused()
        page.keyboard.press('Tab')
        page.keyboard.press('Enter')
        expect(page.locator('#pin-tip')).to_be_hidden()
        expect(page.locator('#manual')).to_be_visible()
        page.locator('#speaker').hover()
        expect(page.locator('#skip-later')).to_be_visible()
        page.locator('#skip-later').click()
        expect(page.locator('#undo')).to_contain_text('Undo skip')
        expect(page.locator('#speaker')).to_have_text('Alex will come back later')
        page.locator('#round summary').click()
        expect(page.locator('#round-list small')).to_have_text(['Waiting', 'Later'])
        page.locator('#round summary').click()
        expect(page.locator('#idle-clock')).to_be_hidden()
        page.locator('#draw').click()
        expect(page.locator('#speaker')).to_have_text('Jamie')
        expect(speaker_link).to_have_count(0)
        page.locator('#expand').click()
        page.locator('#skip-round').click()
        expect(page.locator('#speaker')).to_have_text('Skipped Jamie for today')
        page.locator('#undo').click()
        expect(page.locator('#speaker')).to_have_text('Jamie')
        page.locator('#skip-round').click()
        page.locator('#draw').click()
        expect(page.locator('#speaker')).to_have_text('Alex')
        expect(page.locator('.reveal .eyebrow')).to_contain_text('Back to')
        expect(page.locator('#returning')).to_be_visible()
        expect(page.locator('#compact-count')).to_have_text('1/2 · 1 skipped')
        page.locator('#quick-pop').click()
        expect(page.locator('#missed')).to_contain_text('Jamie')
        expect(page.locator('#speaker-order b')).to_have_count(1)
        expect(page.locator('#turn-key')).to_be_hidden()
        expect(page.locator('#turn-average')).to_have_text(page.locator('#speaker-order b').inner_text())
        expect(page.locator('#participation')).to_have_text('1 of 2')
        expect(page.locator('#summary-trend button')).to_have_count(2)
        expect(page.locator('#summary-trend output')).to_contain_text('1 speaker')
        page.locator('#summary-trend button').first.click()
        expect(page.locator('#summary-trend output')).to_contain_text('2 speakers')
        page.locator('#summary form button').click()
        page.locator('#expand').click()
        expect(page.locator('#draw')).to_have_text('New session')
        page.locator('#pin-view').click()
        open_settings('timing')
        page.locator('#stats summary').click()
        expect(page.locator('#stats-list')).to_contain_text('Alex')
        expect(page.locator('#stats-list')).not_to_contain_text('Jamie')
        page.locator('#keep-history').uncheck()
        page.locator('#save-team').click()
        expect(page.locator('#settings')).to_be_hidden()
        page.reload()
        open_settings('timing')
        expect(page.locator('#keep-history')).not_to_be_checked()
        expect(page.locator('#settings-trend')).to_be_hidden()
        page.locator('#close-settings').click()
        page.locator('#draw').click()
        expect(page.locator('#manual option')).to_have_count(3)

        # Simulate a session left open overnight, including an old installation without a day.
        def previous_day(legacy=False):
            # Let the extension finish saving before the fixture changes the same record.
            expect(page.locator('#draw')).to_be_enabled()
            worker.evaluate("""async legacy => {
                const key = 'project:example/one';
                const round = (await chrome.storage.local.get(key))[key];
                if (legacy) delete round.sessionDay;
                else round.sessionDay = '2000-01-01';
                round.turnStarted = round.speakingSince = Date.now() - 86400000;
                await chrome.storage.local.set({[key]: round});
            }""", legacy)
            expect(page.locator('#session-choice')).to_be_visible()
            expect(page.locator('#draw')).to_be_hidden()
            expect(page.locator('#clock')).to_be_hidden()

        page.locator('#timer-toggle').click()
        page.locator('#manual').select_option('Alex')
        expect(page.locator('#speaker')).to_have_text('Alex')
        page.locator('#pin-view').click()
        page.mouse.move(0, 0)
        previous_day(legacy=True)
        page.reload()
        expect(page.locator('#resume')).to_be_visible()
        expect(page.locator('#resume')).to_have_text('Resume')
        page.locator('#pin-view').click()
        page.locator('#resume').click()
        expect(page.locator('#speaker')).to_have_text('Alex')
        expect(page.locator('#clock')).to_have_text('1:30')
        page.reload()
        expect(page.locator('#session-choice')).to_be_hidden()
        expect(page.locator('#count')).to_contain_text('1 of 2')
        page.locator('#skip-later').click()
        page.locator('#draw').click()
        page.locator('#skip-round').click()
        expect(page.locator('#speaker')).to_have_text('Skipped Jamie for today')
        previous_day()
        page.locator('#new-session').click()
        expect(page.locator('#manual option')).to_have_text(['Call on someone', 'Alex', 'Jamie'])
        expect(page.locator('#clock')).to_be_hidden()
        expect(page.locator('#team')).to_have_text('Orbit')
        expect(page.locator('#reset')).to_be_hidden()
        open_settings('timing')
        expect(page.locator('#stats-list')).to_contain_text('Alex')

        # Opt in to a single filtered link, then round-trip it through team JSON.
        settings_section('links')
        page.locator('.link-label').first.fill('Sprint')
        page.locator('.link-speaker').first.uncheck()
        settings_section('after-pop')
        action = page.locator('#pop-action')
        target = page.locator('#pop-link')
        action.select_option('speaker')
        expect(page.locator('#pop-link option:checked')).to_have_text('Sprint')
        expect(page.locator('#pop-link option', has_text='Notes')).to_be_disabled()
        page.locator('#pop-new-tab').uncheck()
        page.locator('#save-team').click()
        open_settings('transfer')
        config = json.loads(export_setup().path().read_bytes())
        assert 'roundHistory' not in config and 'keepHistory' not in config['team']
        assert config['team']['afterPop'] == {
            'action': 'speaker', 'linkId': config['team']['links'][0]['id'], 'newTab': False}

        def import_links():
            page.locator('#file').set_input_files({
                'name': 'Orbit.json', 'mimeType': 'application/json',
                'buffer': json.dumps(config).encode()})

        config['team']['afterPop']['linkId'] = config['team']['links'][1]['id']
        import_links()
        expect(page.locator('#transfer-status')).to_contain_text('After a pop')
        config['team']['afterPop']['linkId'] = config['team']['links'][0]['id']
        import_links()
        expect(page.locator('#review-text')).to_contain_text('Speaker’s work in this tab')
        page.locator('#apply').click()
        original = page.url
        # Missing assignees and an undone pick must never open the unfiltered backlog.
        page.locator('#manual').select_option('Jamie')
        expect(page.locator('.reveal-name')).to_have_text('Jamie')
        page.locator('.reveal').wait_for(state='detached')
        expect(page).to_have_url(original)
        page.locator('#draw').click()
        expect(page.locator('.reveal-name')).to_have_text('Alex')
        page.locator('#undo').click()
        page.locator('#return-speaker').click()
        expect(page.locator('#speaker')).to_have_text('Ready to pop')
        expect(page.locator('#manual option')).to_have_text(['Call on someone', 'Alex'])
        page.wait_for_timeout(1500)
        expect(page).to_have_url(original)
        page.locator('#draw').click()
        expect(page.locator('.reveal-name')).to_have_text('Alex')
        page.wait_for_url('**/_sprints?**')
        assert parse_qs(urlparse(page.url).query) == filtered
        expect(page.locator('#speaker')).to_have_text('Alex')
        page.locator('#draw').click()
        expect(page.locator('#history-status')).to_contain_text('history is off')
        expect(page.locator('#summary-trend')).to_be_hidden()
        page.locator('#summary form button').click()
        page.locator('#draw').click()
        open_settings('after-pop')
        expect(action).to_have_value('speaker')
        expect(page.locator('#pop-link option:checked')).to_have_text('Sprint')
        page.locator('#pop-new-tab').check()
        page.locator('#save-team').click()
        with browser.expect_page(timeout=5000) as opened:
            page.locator('#manual').select_option('Alex')
            expect(page.locator('.reveal-name')).to_have_text('Alex')
        destination = opened.value
        destination.wait_for_url('**/_sprints?**')
        assert parse_qs(urlparse(destination.url).query) == filtered
        assert destination.evaluate('window.opener === null')
        destination.close()
        page.bring_to_front()
        open_settings('after-pop')
        action.select_option('link')
        target.select_option(label='Notes')
        page.locator('#pop-new-tab').check()
        settings_section('links')
        page.locator('.link-row .remove').first.click()
        settings_section('after-pop')
        expect(page.locator('#pop-link option:checked')).to_have_text('Notes')
        page.locator('#save-team').click()
        with browser.expect_page(timeout=5000) as opened:
            page.locator('#manual').select_option('Jamie')
        expect(opened.value).to_have_url('https://example.org/notes')
        opened.value.close()
        page.bring_to_front()
        open_settings('links')
        page.locator('.link-row .remove').click()
        settings_section('after-pop')
        expect(action).to_have_value('none')
        action.select_option('speaker')
        page.locator('#pop-url').fill('https://example.org/notes')
        page.locator('#save-team').click()
        expect(page.locator('#pop-error')).to_be_visible()
        action.select_option('link')
        page.locator('#pop-new-tab').check()
        page.locator('#save-team').click()
        expect(page.locator('#quick-links a')).to_have_count(0)
        page.locator('#draw').click()
        page.locator('#summary form button').click()
        page.locator('#draw').click()
        with browser.expect_page(timeout=5000) as opened:
            page.locator('#draw').click()
        expect(opened.value).to_have_url('https://example.org/notes')
        opened.value.close()
        page.bring_to_front()
        open_settings('after-pop')
        expect(page.locator('#pop-url')).to_have_value('https://example.org/notes')
        settings_section('about')
        expect(page.locator('#save-team')).to_be_hidden()
        worker.evaluate("() => { self.fetch = async () => new Response(null, {status: 503}) }")
        page.locator('#check-now').click()
        expect(page.locator('#check-status')).to_contain_text('Couldn’t check')
        worker.evaluate("() => { self.fetch = async () => Response.json({tag_name: 'v0.0.0'}) }")
        page.locator('#check-now').click()
        expect(page.locator('#check-status')).to_have_text(f'✓ Popcorn v{installed} is up to date.')
        worker.evaluate("() => { self.fetch = async () => Response.json({tag_name: 'v99.0.0'}) }")
        page.locator('#check-now').click()
        expect(page.locator('#update-link')).to_contain_text('v99.0.0')
        expect(page.locator('#check-status')).to_contain_text(f'v{installed} → v99.0.0')
        expect(page.locator('#settings #update-link')).to_be_visible()
        page.locator('#close-settings').click()
        expect(page.locator('#panel #update-link')).to_be_visible()
        # A cached update stays discoverable without opening Settings or hovering.
        page.locator('#pin-view').click()
        page.mouse.move(0, 0)
        page.reload()
        expect(page.locator('#draw')).to_be_hidden()
        expect(page.locator('#panel #update-link')).to_be_visible()
        page.locator('#expand').click()
        page.locator('#close').click()
        page.reload()
        expect(page.locator('#launch #update-badge')).to_be_visible()
        page.locator('#launch').click()
        expect(page.locator('#update-link')).to_contain_text('v99.0.0')
        asset = 'Standup-Popcorn-v99.0.0.zip'
        requests = []
        def serve_zip(route):
            requests.append(route.request.url)
            route.fulfill(path='Standup-Popcorn.zip', content_type='application/zip',
                          headers={'Content-Disposition': f'attachment; filename="{asset}"'})
        browser.route('https://github.com/**/download/**', serve_zip)
        downloads = []
        browser.on('page', lambda tab: tab.on('download', lambda file: downloads.append(file)))
        with browser.expect_page() as opened:
            page.locator('#update-link').click()
        guide = opened.value
        expect(guide.locator('#filename')).to_have_text(asset)
        expect(guide.locator('#download')).to_have_text('Download again ↓')
        guide.wait_for_load_state('networkidle')
        assert len(downloads) == 1 and downloads[0].suggested_filename == asset
        assert requests == ['https://github.com/aviram-shubeili/standup-popcorn/releases/download/v99.0.0/' + asset]
        guide.reload(wait_until='networkidle')
        assert len(requests) == 1
        with guide.expect_download(timeout=5000) as retry:
            guide.locator('#download').click()
        assert retry.value.suggested_filename == asset
        guide.close()
        page.bring_to_front()
        page.locator('#expand').click()
        open_settings('about')
        worker.evaluate("() => { self.fetch = async () => Response.json({tag_name: 'v0.0.0'}) }")
        page.locator('#check-now').click()
        expect(page.locator('#check-status')).to_contain_text('up to date')
        page.locator('#close-settings').click()
        expect(page.locator('#update-note')).to_be_hidden()
        page.locator('#speaker').hover()
        page.locator('#close').click()
        expect(page.locator('#update-badge')).to_be_hidden()
        # A full history drops the oldest round. The personal average excludes this turn.
        worker.evaluate("""async () => {
            const now = Date.now();
            const day = 86400000;
            await chrome.storage.local.set({'project:example/trends': {
                names: ['Alex'], picked: ['Alex'], expanded: true, panelPinned: true,
                team: {trackTime: true}, roundStarted: now - 1000, speakingSince: now - 1000,
                speakingTimes: [30000, 50000].map((ms, i) => ({name: 'Alex', at: now - (i + 1) * day, ms})),
                roundHistory: Array.from({length: 12}, (_, i) => ({
                    start: now - (12 - i) * day, ms: (i + 1) * 60000, count: 3
                }))
            }});
        }""")
        page.goto('https://dev.azure.com/example/Trends/_boards')
        page.locator('#draw').click()
        expect(page.locator('#summary-trend button')).to_have_count(12)
        expect(page.locator('#summary-trend small')).to_contain_text('7:00')
        expect(page.locator('#turn-key')).to_be_visible()
        comparison = page.locator('.comparison')
        tip = page.locator('.turn-tip')
        expect(tip).to_be_hidden()
        comparison.hover()
        expect(tip).to_have_text('7-day average 0:40 · 2 prior turns')
        expect(tip).to_be_visible()
        page.mouse.move(0, 0)
        expect(tip).to_be_hidden()
        comparison.focus()
        expect(tip).to_be_visible()
        comparison.press('Escape')
        expect(tip).to_be_hidden()
        expect(page.locator('#summary')).to_be_visible()
        expect(page.locator('#summary-trend button').last).to_have_attribute('aria-pressed', 'true')
    finally:
        browser.close()

    # Two unpacked installs run in separate extension worlds on the same page.
    other = Path(folder) / 'other'
    with ZipFile('Standup-Popcorn.zip') as archive:
        archive.extractall(other)
    copies = f'{extension},{other}'
    browser = playwright.chromium.launch_persistent_context(
        Path(folder) / 'duplicate-profile', channel='chromium',
        args=['--disable-gpu', f'--disable-extensions-except={copies}', f'--load-extension={copies}'],
    )
    try:
        page = browser.pages[0]
        page.route('https://dev.azure.com/**', lambda route: route.fulfill(
            content_type='text/html', body='<body>Sample project</body>'))
        page.goto('https://dev.azure.com/example/One/_boards')
        expect(page.locator('popcorn-warning')).to_be_visible()
        expect(page.locator('standup-popcorn')).to_have_count(1)
        page.get_by_role('button', name='Dismiss warning').click()
        expect(page.locator('popcorn-warning')).to_be_hidden()
        page.evaluate("history.pushState({}, '', '/example/Two/_boards')")
        page.locator('#launch').click()
        expect(page.locator('#project-name')).to_have_text('example/Two')
        expect(page.locator('standup-popcorn')).to_have_count(1)
    finally:
        browser.close()
