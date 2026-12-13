"""Stage (b) browser tests: pictures, shapes, lines, tables, icons and arranging.

Run:  python3 tests/test_b.py            (needs: pip install playwright pillow; playwright install chromium)
Builds are tested from dist/dikhao.html. Screenshots go to tests/shots/.
"""
import base64
import json
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = "file://" + os.path.join(ROOT, "dist", "dikhao.html")
FIX = os.path.join(ROOT, "tests", "fixtures")
SHOTS = os.path.join(ROOT, "tests", "shots")
os.makedirs(SHOTS, exist_ok=True)

VIEWPORTS = [("desktop", 1366, 768), ("laptop", 1024, 768), ("tablet", 768, 1024), ("phone", 390, 844)]
results = []


def check(name, ok, extra=""):
    results.append((name, bool(ok)))
    print(("PASS " if ok else "FAIL ") + name + (("  " + str(extra)) if extra and not ok else ""))


def items(pg):
    return pg.evaluate(
        """(()=>{const a=window.dikhao.app;const s=a.deck.slides.find(x=>x.id===a.slideId);
        return s.items.map(i=>({id:i.id,t:i.type,x:i.x,y:i.y,w:i.w,h:i.h,rot:i.rot||0,g:i.groupId,locked:i.locked,
        html:i.html||'',name:i.name,fill:i.fill,asset:i.asset,flipH:i.flipH,
        rows:i.rows?i.rows.map(r=>r.cells.map(c=>c.html)):null,cols:i.cols||null}))})()"""
    )


def by_id(pg, iid):
    return next((i for i in items(pg) if i["id"] == iid), None)


def box(pg, iid):
    return pg.locator(f".stage .item[data-id='{iid}']").bounding_box()


def click_item(pg, iid, double=False, also=()):
    """Click a point of the object (or one of `also`) that is not covered by anything else."""
    pt = pg.evaluate(
        """([ids])=>{for(const id of ids){const n=document.querySelector(`.stage .item[data-id="${id}"]`);const r=n.getBoundingClientRect();
        for(let fy=0.05;fy<1;fy+=0.1)for(const fx of [0.5,0.3,0.7,0.15,0.85,0.05,0.95]){const x=r.left+r.width*fx,y=r.top+r.height*fy;
        const e=document.elementFromPoint(x,y);const it=e&&e.closest('.item');if(it&&ids.includes(it.dataset.id))return [x,y];}}
        return null;}""",
        [[iid, *also]],
    )
    if not pt:
        raise RuntimeError("object is fully covered: " + iid)
    (pg.mouse.dblclick if double else pg.mouse.click)(pt[0], pt[1])


def fresh_deck(pg, layout="blank"):
    pg.goto(APP)
    pg.wait_for_selector(".home")
    pg.evaluate("indexedDB.deleteDatabase && 0")
    pg.click(".new-card[data-size='16:9']")
    pg.wait_for_selector(".editor")
    pg.wait_for_timeout(300)
    if layout:
        pg.evaluate(f"window.dikhao.actions.setLayout('{layout}')")
        pg.wait_for_timeout(150)


def open_tab(pg, tab):
    # On narrow screens the tab strip scrolls; click through JS to be sure it is reached.
    pg.evaluate(f"document.querySelector(\".tab[data-tab='{tab}']\").click()")
    pg.wait_for_timeout(80)


def ribbon_click(pg, selector):
    el = pg.locator(selector).first
    el.scroll_into_view_if_needed()
    el.click()


def insert_shape(pg, title_end):
    open_tab(pg, "insert")
    ribbon_click(pg, "button.rb-big[aria-label^='اشکال']")
    pg.click(f".shape-opt[title$='{title_end}']")
    pg.wait_for_timeout(120)
    return items(pg)[-1]


def file_b64(name):
    return base64.b64encode(open(os.path.join(FIX, name), "rb").read()).decode()


JS_FILE = """(b64,name,type)=>{const bin=atob(b64);const u=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new File([u],name,{type});}"""


def nastaliq_ok(pg):
    """True when no text inside the slide is cut off: every text block fits inside its object."""
    return pg.evaluate(
        """(()=>{const bad=[];document.querySelectorAll('.stage .slide .item').forEach(it=>{
          const r=it.getBoundingClientRect();
          it.querySelectorAll('.txt').forEach(t=>{ if(!t.textContent.trim())return;
            if(t.scrollHeight>t.clientHeight+2) bad.push(['overflow',it.dataset.id]);
            const tr=t.getBoundingClientRect();
            if(it.classList.contains('item-text')||it.classList.contains('item-table')){
              if(tr.bottom>r.bottom+2||tr.top<r.top-2) bad.push(['outside',it.dataset.id]);}
            if(it.classList.contains('item-shape')){const h=it.querySelector('.shape-text').getBoundingClientRect();
              if(tr.bottom>h.bottom+2) bad.push(['shape-overflow',it.dataset.id]);}
          });});return bad;})()"""
    )


def run_full(pg, tag):
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    fresh_deck(pg)

    # ---- shapes with Urdu text ----
    sh = insert_shape(pg, "Rounded rectangle")
    check(f"{tag}: shape inserted", sh["t"] == "shape")
    fmt = pg.eval_on_selector(".tab[data-tab='format']", "t=>!t.hidden&&t.classList.contains('on')&&t.textContent")
    check(f"{tag}: Format tab opens as Shape", fmt and "Shape" in fmt, fmt)
    b = box(pg, sh["id"])
    pg.mouse.dblclick(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
    pg.wait_for_timeout(100)
    pg.keyboard.type("salam dosto aaj ka sabaq bohat ahem hai aur hum mil kar parhenge ", delay=4)
    pg.wait_for_timeout(250)
    s2 = by_id(pg, sh["id"])
    check(f"{tag}: Roman Urdu typed inside shape", "سلام دوستو" in s2["html"], s2["html"])
    check(f"{tag}: shape grew to fit text", s2["h"] >= sh["h"])
    check(f"{tag}: Nastaliq not clipped in shape", not nastaliq_ok(pg), nastaliq_ok(pg))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(80)
    check(f"{tag}: Esc leaves typing, shape stays selected", pg.evaluate("window.dikhao.app.sel.length===1&&!window.dikhao.app.editing"))

    # fill colour from the theme
    open_tab(pg, "format")
    ribbon_click(pg, "button.rb-med[aria-label^='رنگ بھریں']")
    pg.click(".color-pop .swatch.theme >> nth=1")
    pg.wait_for_timeout(100)
    check(f"{tag}: theme fill colour applied", by_id(pg, sh["id"])["fill"] == "accent")

    # change the outline of the shape
    ribbon_click(pg, "button.rb-big[aria-label^='شکل بدلیں']")
    pg.click(".shape-opt[title$='8 point star']")
    pg.wait_for_timeout(100)
    check(f"{tag}: change shape keeps text", "سلام" in by_id(pg, sh["id"])["html"])

    # ---- table ----
    open_tab(pg, "insert")
    ribbon_click(pg, "button.rb-big[aria-label^='جدول']")
    pg.hover(".tg-cell[data-r='3'][data-c='3']")
    cap = pg.inner_text(".tg-cap")
    pg.click(".tg-cell[data-r='3'][data-c='3']")
    pg.wait_for_timeout(200)
    tb = items(pg)[-1]
    check(f"{tag}: table 3x3 inserted", tb["t"] == "table" and len(tb["rows"]) == 3 and len(tb["rows"][0]) == 3, cap)
    cb = pg.locator(f".stage .item[data-id='{tb['id']}'] td[data-cell='0-0']").bounding_box()
    pg.mouse.click(cb["x"] + cb["width"] / 2, cb["y"] + cb["height"] / 2)
    pg.wait_for_timeout(100)
    pg.keyboard.type("cheez ", delay=4)
    pg.keyboard.press("Tab")
    pg.keyboard.type("qeemat ", delay=4)
    pg.keyboard.press("Tab")
    pg.keyboard.type("100 rupay ", delay=4)
    for _ in range(7):
        pg.keyboard.press("Tab")
    pg.keyboard.type("chai ", delay=4)
    pg.wait_for_timeout(200)
    t2 = by_id(pg, tb["id"])
    check(f"{tag}: typing in first cell", "چیز" in t2["rows"][0][0], t2["rows"][0][0])
    check(f"{tag}: Tab moves to next cell (right to left)", "قیمت" in t2["rows"][0][1], t2["rows"][0][1])
    check(f"{tag}: numbers stay as digits in cells", "100" in t2["rows"][0][2], t2["rows"][0][2])
    check(f"{tag}: Tab in last cell adds a row", len(t2["rows"]) == 4 and "چائے" in t2["rows"][3][0], len(t2["rows"]))
    open_tab(pg, "format")
    ribbon_click(pg, "button.rb-med[aria-label^='بائیں کالم']")
    pg.wait_for_timeout(150)
    t3 = by_id(pg, tb["id"])
    check(f"{tag}: add column", len(t3["rows"][0]) == 4 and abs(sum(t3["cols"]) - 1) < 1e-6)
    check(f"{tag}: Nastaliq not clipped in table", not nastaliq_ok(pg), nastaliq_ok(pg))
    pg.keyboard.press("Escape")
    # column grip
    pg.wait_for_timeout(80)
    grips = pg.locator(".col-grip")
    if grips.count():
        g = grips.first.bounding_box()
        before = by_id(pg, tb["id"])["cols"][0]
        pg.mouse.move(g["x"] + g["width"] / 2, g["y"] + 10)
        pg.mouse.down()
        pg.mouse.move(g["x"] - 30, g["y"] + 10, steps=4)
        pg.mouse.up()
        after = by_id(pg, tb["id"])["cols"][0]
        check(f"{tag}: drag column border changes width", after > before, (before, after))
    else:
        check(f"{tag}: column grips shown", False)

    # ---- icon ----
    open_tab(pg, "insert")
    ribbon_click(pg, "button.rb-big[aria-label^='آئیکن']")
    pg.keyboard.type("kitab ", delay=4)
    pg.wait_for_timeout(120)
    found = pg.eval_on_selector_all(".icon-opt", "a=>a.map(x=>x.dataset.icon)")
    check(f"{tag}: icon search in Roman Urdu finds books", any("book" in f for f in found), found[:6])
    pg.click(".icon-opt >> nth=0")
    pg.wait_for_timeout(100)
    ic = items(pg)[-1]
    check(f"{tag}: icon inserted", ic["t"] == "icon" and ic["name"])
    check(f"{tag}: icon draws", pg.eval_on_selector(f".item[data-id='{ic['id']}'] svg", "s=>s.children.length>0"))

    # ---- line with arrow ----
    open_tab(pg, "insert")
    ribbon_click(pg, "button.rb-big[aria-label^='اشکال']")
    pg.click(".shape-opt[title$='· Arrow']")
    pg.wait_for_timeout(100)
    ln = items(pg)[-1]
    check(f"{tag}: arrow line inserted", ln["t"] == "line")
    hb = pg.locator(".h-end[data-end='b']").bounding_box()
    pg.mouse.move(hb["x"] + hb["width"] / 2, hb["y"] + hb["height"] / 2)
    pg.mouse.down()
    pg.mouse.move(hb["x"] + 5, hb["y"] + 60, steps=5)
    pg.mouse.up()
    l2 = by_id(pg, ln["id"])
    check(f"{tag}: drag line end", l2["h"] > 0, l2)

    # ---- pictures: paste, drop ----
    pg.mouse.click(5, 5) if False else None
    pg.evaluate(
        "([b64,F])=>{const f=(new Function('return '+F))()(b64,'logo.png','image/png');const dt=new DataTransfer();dt.items.add(f);"
        "document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));}",
        [file_b64("logo.png"), JS_FILE],
    )
    pg.wait_for_timeout(700)
    im = items(pg)[-1]
    check(f"{tag}: paste a picture", im["t"] == "image" and im["asset"])
    pg.evaluate(
        "([b64,F])=>{const f=(new Function('return '+F))()(b64,'photo.jpg','image/jpeg');const dt=new DataTransfer();dt.items.add(f);"
        "const st=document.querySelector('.stage');const r=document.querySelector('.stage .slide').getBoundingClientRect();"
        "st.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true,clientX:r.left+r.width*0.3,clientY:r.top+r.height*0.5}));}",
        [file_b64("photo.jpg"), JS_FILE],
    )
    pg.wait_for_timeout(1500)
    im2 = items(pg)[-1]
    check(f"{tag}: drop a picture", im2["t"] == "image" and im2["x"] >= 0 and im2["y"] >= 0, im2)
    shrunk = pg.evaluate(
        """(id)=>new Promise(ok=>{const r=indexedDB.open('dikhao');r.onsuccess=()=>{const t=r.result.transaction('assets').objectStore('assets').get(id);
        t.onsuccess=()=>ok({w:t.result.w,h:t.result.h,bytes:t.result.bytes,mime:t.result.mime});};})""",
        im2["asset"],
    )
    check(f"{tag}: big photo shrunk on the device", shrunk["w"] <= 1920 and shrunk["bytes"] < os.path.getsize(os.path.join(FIX, "photo.jpg")), shrunk)

    # ---- resize keeps picture shape ----
    b = box(pg, im2["id"])
    pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
    pg.wait_for_timeout(60)
    h = pg.locator(".h-handle.d-se").bounding_box()
    pg.mouse.move(h["x"] + h["width"] / 2, h["y"] + h["height"] / 2)
    pg.mouse.down()
    pg.mouse.move(h["x"] - 40, h["y"] - 10, steps=4)
    pg.mouse.up()
    r2 = by_id(pg, im2["id"])
    check(f"{tag}: picture corner resize keeps its shape", abs(r2["w"] / r2["h"] - im2["w"] / im2["h"]) < 0.02, (r2["w"], r2["h"]))

    # ---- rotate with Shift snaps to 15 degrees ----
    rh = pg.locator(".h-rot").bounding_box()
    pg.keyboard.down("Shift")
    pg.mouse.move(rh["x"] + rh["width"] / 2, rh["y"] + rh["height"] / 2)
    pg.mouse.down()
    pg.mouse.move(rh["x"] + 120, rh["y"] + 70, steps=6)
    pg.mouse.up()
    pg.keyboard.up("Shift")
    rot = by_id(pg, im2["id"])["rot"]
    check(f"{tag}: rotate (Shift snaps to 15°)", rot != 0 and abs(rot % 15) < 0.01, rot)

    # ---- crop and fit ----
    open_tab(pg, "format")
    ribbon_click(pg, "button.rb-big[aria-label^='کاٹیں']")
    pg.click(".fit-seg .seg-btn >> nth=1")
    pg.wait_for_timeout(80)
    fit = pg.evaluate(f"window.dikhao.app.deck.slides[0].items.find(i=>i.id==='{im2['id']}').crop.fit")
    check(f"{tag}: crop popover: show whole picture", fit == "contain", fit)
    pg.keyboard.press("Escape")

    # ---- arrow key nudge ----
    before = by_id(pg, im2["id"])["x"]
    pg.mouse.click(5, pg.viewport_size["height"] - 5) if False else None
    pg.evaluate(f"window.dikhao.app.sel=['{im2['id']}']")
    pg.keyboard.press("ArrowLeft")
    pg.keyboard.press("Control+ArrowLeft")
    check(f"{tag}: arrow keys nudge 4 px and Ctrl 1 px", by_id(pg, im2["id"])["x"] == before - 5, by_id(pg, im2["id"])["x"] - before)

    # ---- group, click selects group, ungroup ----
    ids = [ic["id"], im["id"]]
    pg.evaluate(f"window.dikhao.app.sel={json.dumps(ids)}")
    pg.keyboard.press("Control+g")
    pg.wait_for_timeout(80)
    gs = {by_id(pg, i)["g"] for i in ids}
    check(f"{tag}: group (Ctrl+G)", len(gs) == 1 and None not in gs, gs)
    pg.keyboard.press("Escape")
    click_item(pg, ic["id"], also=[im["id"]])
    pg.wait_for_timeout(60)
    check(f"{tag}: click a member selects the group", len(pg.evaluate("window.dikhao.app.sel")) == 2)
    pg.keyboard.press("Control+d")
    pg.wait_for_timeout(100)
    its = items(pg)
    new_g = {i["g"] for i in its[-2:]}
    check(f"{tag}: duplicate of a group is a new group", len(new_g) == 1 and not (new_g & gs))
    pg.keyboard.press("Delete")
    pg.evaluate(f"window.dikhao.app.sel={json.dumps(ids)}")
    pg.keyboard.press("Control+Shift+g")
    pg.wait_for_timeout(80)
    check(f"{tag}: ungroup (Ctrl+Shift+G)", all(by_id(pg, i)["g"] is None for i in ids))

    # ---- align and layer order ----
    pg.evaluate(f"window.dikhao.app.sel={json.dumps(ids)}")
    pg.keyboard.press("Escape") if False else None
    open_tab(pg, "format")
    ribbon_click(pg, "button.rb-med[aria-label^='سیدھ']")
    pg.click(".menu-item:has-text('Align top')")
    pg.wait_for_timeout(80)
    tops = pg.evaluate(
        f"""(()=>{{const ids={json.dumps(ids)};return ids.map(id=>{{const r=document.querySelector(`.stage .item[data-id="${{id}}"]`).getBoundingClientRect();return Math.round(r.top);}})}})()"""
    )
    check(f"{tag}: align top", abs(tops[0] - tops[1]) <= 1, tops)
    pg.evaluate(f"window.dikhao.app.sel=['{ic['id']}']")
    pg.keyboard.press("Control+Shift+BracketLeft")
    pg.wait_for_timeout(60)
    check(f"{tag}: send to back (Ctrl+Shift+[)", items(pg)[0]["id"] == ic["id"])

    # ---- snap guide while moving ----
    pg.evaluate("window.dikhao.app.sel=[]")
    sq = insert_shape(pg, "Oval")
    b = box(pg, sq["id"])
    zoom = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.scaler')).transform.split('(')[1])")
    W = 1600
    # move so its centre is 2 screen px off the slide centre
    want = (W / 2 - (sq["x"] + sq["w"] / 2)) * zoom + 2
    sx, sy = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
    pg.mouse.move(sx, sy)
    pg.mouse.down()
    pg.mouse.move(sx + want / 2, sy + 30, steps=3)
    pg.mouse.move(sx + want, sy + 60, steps=3)
    guides = pg.locator(".guide").count()
    pg.mouse.up()
    s3 = by_id(pg, sq["id"])
    check(f"{tag}: snaps to slide centre with a guide", abs(s3["x"] + s3["w"] / 2 - W / 2) <= 2 and guides > 0, (s3["x"] + s3["w"] / 2, guides))

    # ---- lock ----
    pg.evaluate(f"window.dikhao.app.sel=['{sq['id']}']")
    open_tab(pg, "format")
    ribbon_click(pg, "button.rb-med[aria-label^='تالا']")
    pg.wait_for_timeout(60)
    b = box(pg, sq["id"])
    x0 = by_id(pg, sq["id"])["x"]
    pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
    pg.mouse.down()
    pg.mouse.move(b["x"] + b["width"] / 2 + 80, b["y"] + b["height"] / 2, steps=3)
    pg.mouse.up()
    check(f"{tag}: locked object does not move", by_id(pg, sq["id"])["x"] == x0)

    # ---- copy and paste with the keyboard, undo and redo ----
    pg.evaluate(f"window.dikhao.app.sel=['{sh['id']}']")
    n0 = len(items(pg))
    pg.keyboard.press("Control+c")
    pg.keyboard.press("Control+v")
    pg.wait_for_timeout(150)
    check(f"{tag}: Ctrl+C then Ctrl+V pastes a copy", len(items(pg)) == n0 + 1)
    pg.keyboard.press("Control+z")
    pg.wait_for_timeout(120)
    check(f"{tag}: undo removes the pasted copy", len(items(pg)) == n0)
    pg.keyboard.press("Control+y")
    pg.wait_for_timeout(120)
    check(f"{tag}: redo brings it back", len(items(pg)) == n0 + 1)

    # ---- layout change keeps user objects ----
    n1 = len(items(pg))
    pg.evaluate("window.dikhao.actions.setLayout('title-text')")
    pg.wait_for_timeout(150)
    kept = [i["t"] for i in items(pg)]
    check(f"{tag}: changing layout keeps pictures, shapes, tables, icons, lines", all(t in kept for t in ["image", "shape", "table", "icon", "line"]), kept)

    pg.wait_for_timeout(300)
    pg.evaluate("window.dikhao.app.sel=[]")
    pg.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))")
    pg.wait_for_timeout(100)
    pg.screenshot(path=os.path.join(SHOTS, f"b-{tag}-editor.png"))

    # ---- reload: everything comes back, pictures included ----
    pg.wait_for_timeout(700)
    pg.reload()
    pg.wait_for_selector(".editor")
    pg.wait_for_timeout(700)
    kinds = [i["t"] for i in items(pg)]
    imgs = pg.eval_on_selector_all(".stage .item-image img", "a=>a.filter(i=>i.complete&&i.naturalWidth>0).length")
    check(f"{tag}: after reload all objects and pictures are back", imgs >= 2 and "table" in kinds, (kinds, imgs))
    check(f"{tag}: slide thumbnail shows pictures", pg.eval_on_selector_all(".panel .thumb img", "a=>a.length") >= 2)
    check(f"{tag}: Nastaliq not clipped after reload", not nastaliq_ok(pg), nastaliq_ok(pg))
    check(f"{tag}: no errors in console", not errs, errs[:3])


def run_stage_a_regression(pg, tag):
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    fresh_deck(pg, None)
    t = items(pg)[0]
    b = box(pg, t["id"])
    pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
    pg.keyboard.type("Pakistan zindabad 23 ", delay=4)
    pg.keyboard.press("Escape")
    html = items(pg)[0]["html"]
    check(f"{tag}: stage (a) Roman Urdu still works", "پاکستان" in html and "23" in html, html)
    pg.keyboard.press("Control+m")
    pg.wait_for_timeout(100)
    check(f"{tag}: stage (a) new slide with Ctrl+M", pg.evaluate("window.dikhao.app.deck.slides.length") == 2)
    check(f"{tag}: stage (a) no errors", not errs, errs[:3])


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for tag, w, h in VIEWPORTS:
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
            ctx.grant_permissions(["clipboard-read", "clipboard-write"])
            pg = ctx.new_page()
            try:
                run_full(pg, tag)
            except Exception as e:
                check(f"{tag}: run finished without a crash", False, repr(e)[:300])
                pg.screenshot(path=os.path.join(SHOTS, f"b-{tag}-crash.png"))
            pg2 = ctx.new_page()
            run_stage_a_regression(pg2, tag)
            ctx.close()
        browser.close()
    passed = sum(1 for _, ok in results if ok)
    print(f"\n{passed} of {len(results)} checks passed")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
