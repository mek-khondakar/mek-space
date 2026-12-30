"""Exercise the shipped native host and update button in a temporary Windows profile."""
import json
import os
import time
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

assert os.environ.get("GITHUB_ACTIONS") == "true"
assert os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
root = Path(os.environ["LOCALAPPDATA"]) / "MEK Space"
target = root / "Extension"
registration = json.loads((root / "com.mekkhondakar.mekspace.json").read_text())
file = target / "manifest.json"
manifest = json.loads(file.read_text(encoding="utf8"))
current = manifest["version"]
# Only the throwaway installation is made older. Pre-grant the native permission
# to avoid a browser-chrome prompt, which headless automation cannot click.
manifest["version"] = "4.3.99"
manifest["optional_permissions"].remove("nativeMessaging")
manifest["permissions"].append("nativeMessaging")
file.write_text(json.dumps(manifest), encoding="utf8")

with TemporaryDirectory() as profile, sync_playwright() as pw:
    context = pw.chromium.launch_persistent_context(
        profile, channel="chromium", headless=True, timeout=45000,
        ignore_default_args=["--disable-extensions"],
        args=[f"--load-extension={target}"])
    try:
        worker = next(iter(context.service_workers), None) or context.wait_for_event("serviceworker", timeout=30000)
        url = worker.url.rsplit("/", 1)[0] + "/"
        assert [url] == registration["allowed_origins"], (url, registration["allowed_origins"])
        print("PASS unpacked Chrome identity matches the installer")
        # Match a user's unpacked install, where Developer mode remains on.
        manager=context.new_page()
        manager.goto("chrome://extensions/")
        dev=manager.locator("extensions-toolbar #devMode")
        if dev.get_attribute("aria-pressed")!="true" and not dev.evaluate("(e)=>e.checked"):
            dev.click()
        print("Developer mode:",dev.evaluate("(e)=>e.checked"))
        page = context.new_page()
        page.on("pageerror", lambda error: print("page error:",error))
        page.set_default_timeout(18000)
        page.goto(url+"index.html",wait_until="domcontentloaded")
        page.locator("#welcomeSkip").click()
        page.evaluate("localStorage.setItem('mek-ci-preserve','ok')")
        page.locator("#settingsBtn").click()
        page.locator("#updateGroup summary").click()
        page.locator("#connectUpdater").click()
        expect(page.locator("#updateProgress")).to_have_text("Windows updater connected.",timeout=15000)
        print("PASS native status from Windows EXE")
        page.keyboard.press("Escape")
        expect(page.locator("#updateVersion")).to_contain_text(current,timeout=18000)
        page.locator("#installNow").click()
        # A browser can reuse the service worker target across extension reloads.
        # Read Chrome's installed manifest in a fresh extension page instead.
        after=context.new_page()
        deadline=time.monotonic()+22
        seen=None
        while time.monotonic()<deadline:
            if file.read_bytes()==Path("manifest.json").read_bytes():
                try:
                    after.goto(url+"index.html",wait_until="domcontentloaded",timeout=5000)
                    seen=after.evaluate("chrome.runtime.getManifest().version")
                    if seen==current:
                        break
                except Exception as err:
                    print("Waiting for extension activation:",str(err)[:120])
            after.wait_for_timeout(850)
        if seen!=current:
            manager.reload()
            manager.wait_for_timeout(1000)
            print("Extensions:",manager.locator("extensions-item").all_inner_texts())
            print("Chrome state:",manager.evaluate("""async ()=>(await chrome.developerPrivate.getExtensionsInfo({includeDisabled:true})).filter(e=>e.name.includes('MEK')).map(e=>({id:e.id,state:e.state,disableReasons:e.disableReasons,version:e.version,errors:e.manifestErrors}))"""))
        assert seen==current, ("Unexpected Chrome runtime version",seen,current)
        expect(after.locator("#updateInstalled")).to_have_text("v"+current)
        assert after.evaluate("localStorage.getItem('mek-ci-preserve')")=="ok"
        assert list(root.glob("Extension.mek-backup-*/manifest.json"))
        assert file.read_bytes() == Path("manifest.json").read_bytes()
        print("PASS Update Now, signed download, folder backup, browser reload and storage retention",current)
    finally:
        context.close()
