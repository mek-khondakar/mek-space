"""Exercise the shipped native host and update button in a temporary Windows profile."""
import json
import os
import time
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import Error, sync_playwright, expect

assert os.environ.get("GITHUB_ACTIONS") == "true"
assert os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
root = Path(os.environ["LOCALAPPDATA"]) / "MEK Space"
target = root / "Extension"
registration = json.loads((root / "com.mekkhondakar.mekspace.json").read_text())
file = target / "manifest.json"
manifest = json.loads(file.read_text(encoding="utf8"))
current = manifest["version"]
public_name = manifest.pop("version_name")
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
        # Use the registered origin even when the MV3 worker is asleep.
        url, = registration["allowed_origins"]
        assert url.startswith("chrome-extension://") and url.endswith("/")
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
        assert page.evaluate("chrome.runtime.getURL('/')") == url
        assert page.evaluate("chrome.runtime.getManifest().version") == manifest["version"]
        print("PASS unpacked Chrome identity matches the installer")
        assert page.locator(".widgets").get_attribute("data-boot") == "ready"
        assert page.evaluate("performance.getEntriesByName('mek-dashboard-ready').length") == 1
        print("Dashboard ready (ms)",page.evaluate("performance.getEntriesByName('mek-dashboard-ready')[0].startTime"))
        page.locator("#welcomeSkip").click()
        # Confirm the shipped unified dashboard, not a separate preview.
        assert page.locator(".widgets [data-widget]").count() == 15
        for width, height in [(360,800),(768,900),(1280,720),(1920,1080)]:
            page.set_viewport_size({"width":width,"height":height})
            page.locator("#query").fill("Chat")
            expect(page.locator("#suggestions button").first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), width
            assert page.locator("#suggestions button").first.evaluate("""e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}"""), width
            page.keyboard.press("Escape")
            page.locator("#query").fill("")
        page.locator("#query").blur()
        credit=page.locator("footer.mek-project-credit .portfolio-credit")
        expect(credit).to_have_text("Developed by MD Emran Khondakar")
        expect(credit).to_have_attribute("href","https://mek-khondakar.github.io/Emran-portfolio/")
        expect(credit).to_have_attribute("target","_blank")
        page.locator(".mek-project-top").click()
        page.wait_for_function("()=>window.scrollY<30")
        # Restore the exact Classic header and settings, while leaving the 15 cards intact.
        expect(page.locator(".classic-topbar .brand")).to_be_visible()
        expect(page.locator(".classic-topbar .header-actions button")).to_have_count(1)
        expect(page.locator("#options")).to_be_hidden()
        expect(page.locator("#net")).to_be_hidden()
        for width,height in [(360,800),(768,900),(1280,720),(1920,1080)]:
            page.set_viewport_size({"width":width,"height":height})
            # Previous drawer close can still be restoring the shell's animated margin.
            page.wait_for_function("""()=>!document.body.classList.contains('settings-open')&&(()=>{const a=document.querySelector('.classic-topbar .brand').getBoundingClientRect(),b=document.querySelector('#toneSwitch').getBoundingClientRect();return a.left<40&&innerWidth-b.right<40})()""",timeout=5000)
            assert page.evaluate("""()=>{const a=document.querySelector('.classic-topbar .brand').getBoundingClientRect(),b=document.querySelector('#toneSwitch').getBoundingClientRect();return a.left<40&&innerWidth-b.right<40}"""), width
            page.locator("#settingsBtn").click()
            expect(page.locator("#settingsDialog")).to_be_visible()
            assert page.locator("#settingsDialog").evaluate("e=>{const b=getComputedStyle(e,'::backdrop');return b.backdropFilter==='none'&&b.backgroundColor==='rgba(0, 0, 0, 0)'}"), width
            expect(page.locator("#settingsForm .settings-drawer-footer button[type=submit]")).to_be_visible()
            expect(page.locator("#settingsGroups .setting-group")).to_have_count(13)
            # The drawer slides in; measure only once the entrance animation has settled.
            page.locator("#settingsDialog").evaluate("async e => { await Promise.all(e.getAnimations().map(a=>a.finished.catch(()=>{}))); }")
            print("Classic drawer geometry:",width,page.locator("#settingsDialog").evaluate("e=>({rect:e.getBoundingClientRect().toJSON(),viewport:[innerWidth,innerHeight]})"))
            assert page.locator("#settingsDialog").evaluate("""e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}"""),width
            page.locator("#settingsSearch").fill("wallpaper")
            expect(page.locator("#wallpaperGroup")).to_be_visible()
            expect(page.locator("#identityGroup")).to_be_hidden()
            page.locator(".drawer-close").click()
            expect(page.locator("#settingsDialog")).to_be_hidden()
        page.set_viewport_size({"width":1280,"height":800})
        print("PASS Classic corner header and original responsive settings")
        # Shape preview changes the main icons but only Save settings commits it.
        page.locator("#dock button[data-key=daily]").click()
        initial=page.locator("#rack .app-icon").first.get_attribute("data-shape")
        target_shape="circle" if initial!="circle" else "diamond"
        page.locator("#settingsBtn").click()
        page.locator("#appsGroup > summary").click()
        page.locator("#managerCategory").select_option("daily")
        page.locator(f'#categoryShapes [data-shape-choice="{target_shape}"]').click()
        expect(page.locator("#rack .app-icon").first).to_have_attribute("data-shape",target_shape)
        page.locator(".drawer-close").click()
        expect(page.locator("#rack .app-icon").first).to_have_attribute("data-shape",initial)
        page.locator("#settingsBtn").click()
        page.locator("#appsGroup > summary").click()
        page.locator("#managerCategory").select_option("daily")
        page.locator(f'#categoryShapes [data-shape-choice="{target_shape}"]').click()
        page.locator("#settingsForm .settings-drawer-footer button[type=submit]").click()
        expect(page.locator("#settingsDialog")).to_be_hidden()
        page.reload(wait_until="domcontentloaded")
        expect(page.locator("#rack .app-icon").first).to_have_attribute("data-shape",target_shape)
        expect(page.locator(".widgets [data-widget]")).to_have_count(15)
        print("PASS classic shape preview, Cancel, Save and reload persistence")
        print("PASS unified dashboard, search stacking and responsive layout")
        page.evaluate("localStorage.setItem('mek-ci-preserve','ok')")
        page.locator("#settingsBtn").click()
        # Opening the group probes the pre-granted permission automatically.
        if not page.locator("#updateGroup").evaluate("el => el.open"):
            page.locator("#updateGroup > summary").click()
        expect(page.locator("#updateProgress")).to_have_text("Windows updater connected.",timeout=15000)
        print("PASS native status from Windows EXE")
        page.keyboard.press("Escape")
        expect(page.locator("#updateVersion")).to_contain_text(public_name,timeout=18000)
        page.locator("#installNow").click()
        # A browser can reuse the service worker target across extension reloads.
        # Read Chrome's installed manifest in a fresh extension page instead.
        deadline = time.monotonic() + 90
        seen = None
        expected = Path("manifest.json").read_bytes()
        while time.monotonic() < deadline:
            try:
                if file.read_bytes() == expected:
                    # The extension reload can close any of its own tabs.
                    after = context.new_page()
                    try:
                        after.goto(url+"index.html", wait_until="domcontentloaded", timeout=5000)
                        seen = after.evaluate("globalThis.chrome?.runtime?.getManifest?.()?.version")
                        if seen == current:
                            break
                    finally:
                        if seen != current and not after.is_closed():
                            after.close()
            except (FileNotFoundError, PermissionError, Error) as err:
                print("Waiting for extension activation:", str(err)[:120])
            manager.wait_for_timeout(850)
        if seen!=current:
            manager.reload()
            manager.wait_for_timeout(1000)
            print("Extensions:",manager.locator("extensions-item").all_inner_texts())
            print("Chrome state:",manager.evaluate("""async ()=>(await chrome.developerPrivate.getExtensionsInfo({includeDisabled:true})).filter(e=>e.name.includes('MEK')).map(e=>({id:e.id,state:e.state,disableReasons:e.disableReasons,version:e.version,errors:e.manifestErrors}))"""))
        assert seen==current, ("Unexpected Chrome runtime version",seen,current)
        expect(after.locator("#updateInstalled")).to_have_text("v"+public_name)
        assert after.evaluate("localStorage.getItem('mek-ci-preserve')")=="ok"
        expect(after.locator("#rack .app-icon").first).to_have_attribute("data-shape",target_shape)
        assert list(root.glob("Extension.mek-backup-*/manifest.json"))
        assert file.read_bytes() == Path("manifest.json").read_bytes()
        print("PASS Update Now, signed download, folder backup, browser reload and storage retention",current)
    finally:
        context.close()
