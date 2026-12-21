"""Smoke test the packaged extension using intercepted sample Azure DevOps pages."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

with TemporaryDirectory(ignore_cleanup_errors=True) as folder, sync_playwright() as playwright:
    extension = Path(folder) / 'extension'
    with ZipFile('Standup-Popcorn.zip') as archive:
        archive.extractall(extension)
    browser = playwright.chromium.launch_persistent_context(
        Path(folder) / 'profile', channel='chromium',
        args=[f'--disable-extensions-except={extension}', f'--load-extension={extension}'],
    )
    try:
        browser.route('https://dev.azure.com/**', lambda route: route.fulfill(
            content_type='text/html', body='<body>Sample project</body>'))
        page = browser.pages[0]
        page.set_default_timeout(5000)
        page.goto('https://dev.azure.com/example/One/_boards')
        page.locator('#launch').click()
        expect(page.locator('#project-name')).to_have_text('example/One')
        page.locator('#enable').click()
        page.locator('#names').fill('Alex\nJamie')
        page.locator('#save').click()
        page.locator('#draw').click()
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.goto('https://dev.azure.com/example/One/_sprints')
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.evaluate("history.pushState({}, '', '/example/Two/_boards')")
        page.locator('#launch').click()
        expect(page.locator('#project-name')).to_have_text('example/Two')
        page.locator('#enable').click()
        expect(page.locator('#names')).to_have_value('')
        page.go_back()
        expect(page.locator('#count')).to_have_text('1 of 2 left to draw')
        page.locator('#draw').click()
        expect(page.locator('#draw')).to_have_text('Start new round')
    finally:
        browser.close()
