from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--no-sandbox'])
    for width in (320,390,1280):
        page=browser.new_page(viewport={'width':width,'height':844},reduced_motion='reduce')
        page.set_default_timeout(3000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def serve(route):
            url=urlsplit(route.request.url)
            if url.hostname!='localhost':return route.abort()
            file=Path('docs')/url.path.lstrip('/')
            if not file.is_file():
                errors.append(str(file))
                return route.abort()
            route.fulfill(path=file)
        page.route('**/*',serve)
        page.goto('https://localhost/wardrobe.html')
        def fit():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        fit()
        assert page.locator('.look').count()==5
        page.locator('[data-mode=compare]').click()
        fit()
        page.locator('.look').nth(2).click()
        assert page.locator('#back').input_value()=='2'
        page.select_option('#head','1')
        page.select_option('#pet','2')
        page.locator('#save').click()
        page.reload()
        assert page.locator('#head').input_value()=='1' and page.locator('#pet').input_value()=='2'
        page.locator('[data-mode=podium]').click()
        page.wait_for_function("Array.from(document.querySelectorAll('.player img')).every(i=>i.naturalWidth>0)")
        fit()
        assert page.locator('.player').count()==3
        page.locator('#reset').click()
        assert page.locator('#head').input_value()=='0'
        page.locator('#restore').click()
        assert page.locator('#head').input_value()=='1'
        assert page.evaluate("""()=>{
          const all=new Set();
          for(let h=0;h<4;h++)for(let b=0;b<3;b++)for(let a=0;a<5;a++)for(let p=0;p<4;p++){
           const svg=renderGear([h,b,a,p]);
           if(new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('parsererror'))return 0;
           all.add(svg)
          }
          return all.size
        }""")==240
        assert not errors,errors
        print('Wardrobe passed',width)
        page.close()
