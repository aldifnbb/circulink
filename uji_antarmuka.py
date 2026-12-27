"""Uji opsional di Chromium. Jalankan dari folder CircuLink. Lihat MULAI_DI_SINI.txt."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import csv
import io

ROOT = Path(__file__).resolve().parent
URL = os.environ.get("CIRCULINK_TEST_URL", (ROOT / "demo/index.html").as_uri())
WIDTHS = [320,344,360,375,390,412,480,560,640,650,740,761,798,850,860,900,980,1000,1024,1121,1190,1280,1440,1920]

def check_sizes(page):
    """Periksa area utama dan tiga dialog pada lebar yang berbeda."""
    for w in WIDTHS:
        page.set_viewport_size({"width":w,"height":820})
        for view in ['dasbor','rencana','lot','terima','panduan','istilah','paspor','ubah','tur']:
            overflow = page.evaluate("""r=>{
              if(r==='paspor') passport('PET-01');
              else if(r==='ubah') editStock();
              else if(r==='tur') tour(0);
              else {go(r,true); if(r==='terima') sample(true)}
              const nodes = 'body,aside,header,main,.panel,.head,.choices,.legendline,.kpi,.split,.inputbox,dialog,.stats,.btn,.editrow,.navitem,.hero-text,.modbody,.passport,.fields,.pair,.modhead,.stock tr,.stock td';
              const failed = Array.from(document.querySelectorAll(nodes))
                   .filter(x=>x.scrollWidth>x.clientWidth+2 && x.clientWidth)
                   .map(x=>x.className||x.tagName);
              if($('modal').open) $('modal').close();
              return failed;
            }""",view)
            assert not overflow,(w,view,overflow)
    print('Tata letak lolos:',len(WIDTHS),'lebar × 6 halaman dan 3 dialog.')

def exercise(page,w):
    page.set_viewport_size({"width":w,"height":870})
    page.goto(URL+'#dasbor')
    page.reload()
    click=page.click
    a=lambda k: click('[data-act="'+k+'"]:visible')
    body=lambda:page.inner_text('#view')
    nav='#mobile' if w<=760 else '#sidebar'
    def move(where):
        click(f'{nav} a[href="#{where}"]')
        page.wait_for_function('hash=>route===hash',arg=where)
    def csv_rows(key):
        with page.expect_download() as down:
            a(key)
        return list(csv.DictReader(io.StringIO(down.value.path().read_text(encoding='utf-8-sig'))))
    assert 'Rp3.730.000' in body() and '2.650 kg' in body()
    a('metric:jarak')
    assert '134 km' in body() and '106 km' in body()
    a('strategy:0')
    assert 'Rp3.590.000' in page.inner_text('#modal')
    page.keyboard.press('Escape')
    click('.hero [data-act="tour:0"]')
    for i in [1,2,3]:
        a('tour:'+str(i))
        assert str(i+1)+' DARI 4' in page.inner_text('#modal').upper()
    a('guided')
    page.wait_for_selector('#params')
    click('#calc')
    a('downloads')
    plan_rows=csv_rows('csv:plan')
    assert sum(int(x['biaya_rp']) for x in plan_rows)==3730000
    click('#demo')
    assert '960 kg' in body() and 'Rp190.000' in body() and 'PET-08' in body()
    history=csv_rows('csv:dock')
    assert sum(int(x['terima_kg'] or 0) for x in history)==960
    assert history[-1]['status']=='usulan_pengganti' and history[-1]['pesan_kg']=='40'
    assert not history[-1]['timbang_kg']
    a('pass:PET-01')
    assert '360 kg' in page.inner_text('#modal') and '40 kg' in page.inner_text('#modal')
    assert page.locator('.passport img').evaluate('img=>img.naturalWidth')>0
    page.keyboard.press('Escape')
    page.fill('#g0','94')
    assert not page.locator('#result').count()
    click('#dock button[type=submit], #dock button.primary')
    assert '360 kg' in page.inner_text('#result') and '400 kg' in page.inner_text('#result')
    page.fill('#w0','401')
    click('#dock button.primary')
    assert not page.locator('#result').count()
    assert not page.locator('#w0').evaluate('e=>e.validity.valid')
    page.fill('#w0','400')
    page.fill('#g0','98')
    click('#dock button.primary')
    assert 'Pesanan terpenuhi' in body()
    move('rencana')
    page.fill('#qty','500')
    assert page.locator('#stale').count()
    click('#calc')
    click('#modal [data-act=close]')
    assert page.locator('#stale').count()
    click('#calc')
    a('confirm')
    a('scenarios')
    a('preset:1')
    a('confirm')
    assert 'Rp1.835.000' in body() and '24 km' in body()
    click('input[name=eps][value="0"]')
    click('#calc')
    assert 'Rp1.800.000' in body() and '76 km' in body()
    page.fill('#qty','3000')
    click('#calc')
    assert 'Pasokan kurang 350 kg' in body()
    move('terima')
    assert not page.locator('#dock').count()
    move('lot')
    a('filter:gagal')
    assert page.locator('#list tr:has(td)').count()==2
    page.fill('#query','07')
    assert page.locator('#list tr:has(td)').count()==1
    a('pass:PET-07')
    a('edit:PET-07')
    page.fill('#margin_poinPET-07','100')
    click('#offers .primary')
    assert page.locator('#modal').is_visible()
    page.fill('#margin_poinPET-07','1')
    page.check('#docPET-07')
    click('#offers .primary')
    assert '3.200 kg' in body()
    move('panduan')
    click('a.link[href="#istilah"]')
    page.fill('#termsearch','margin')
    assert 'poin persentase' in body()
    move('panduan')
    click('main [data-act=reset]')
    a('confirm')
    assert 'Rp3.730.000' in body()
    print(f'Alur {w} px lulus, termasuk kedua ekspor CSV.')

def main():
    with sync_playwright() as api:
        args = {'headless': True}
        if os.environ.get("CHROMIUM_EXE"):
            args.update(executable_path=os.environ['CHROMIUM_EXE'],args=['--no-zygote','--disable-gpu'])
        browser=api.chromium.launch(**args)
        page=browser.new_page(reduced_motion='reduce',locale='id-ID',accept_downloads=True)
        page.set_default_timeout(4500)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto(URL)
        page.evaluate("document.fonts.ready")
        if not os.environ.get("SMOKE_ONLY"):
            check_sizes(page)
        for width in (1366,390):
            exercise(page,width)
        assert not errors,errors
        print('Selesai tanpa kesalahan JavaScript. Chromium',browser.version)
        browser.close()
if __name__=='__main__':
    main()
