import { test, expect } from '@playwright/test';

test('task search leads to a guide and excludes implementation reference pages',async({page})=>{
 await page.goto('./');
 await page.getByRole('button',{name:'Search documentation',exact:true}).click();
 await page.getByRole('searchbox',{name:'Search query'}).fill('button command');
 await expect(page.locator('.search-results a').first()).toContainText('Handle actions with commands',{timeout:30000});
 await expect(page.locator('.search-results strong').filter({hasText:/^ButtonVTable$/})).toHaveCount(0);
});

test('real WASM loads on demand and edited or invalid XAML has the correct lifecycle',async({page})=>{
 const modules:string[]=[];page.on('request',request=>{if(request.url().includes('ferroui_docs_browser.wasm'))modules.push(request.url())});
 await page.goto('start/playground/');
 expect(modules).toHaveLength(0);
 const sample=page.locator('live-sample').first();
 await sample.getByRole('button',{name:'Run example'}).click();
 await expect(sample.locator('[data-sample-status]')).toHaveText('Preview updated',{timeout:60000});
 expect(modules.length).toBeGreaterThan(0);
 await expect(sample.frameLocator('iframe').locator('canvas').first()).toBeVisible();
 await sample.getByRole('button',{name:'Edit XAML'}).click();
 const editor=sample.getByRole('textbox',{name:'Editable XAML example'});
 const previous=await sample.getAttribute('data-render-revision');
 await editor.fill('<Button xmlns="https://github.com/ferroui" Content="Edited in documentation"/>');
 await expect.poll(()=>sample.getAttribute('data-render-revision')).not.toBe(previous);
 await editor.fill('<Button>');
 await expect(sample.locator('.sample-error')).toBeVisible();
 await expect(sample.frameLocator('iframe').locator('canvas').first()).toBeVisible();
 await sample.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(sample.locator('.sample-error')).toBeHidden();
 await page.goto('concepts/binding/');
 await expect(page.getByRole('heading',{name:'Bind controls to application state'})).toBeVisible();
 // A page that moved keeps its old address.
 await page.goto('guides/binding/');
 await expect(page).toHaveURL(/\/concepts\/binding\/$/);
 await expect(page.getByRole('heading',{name:'Bind controls to application state'})).toBeVisible();
});

test('mobile control navigation and agent exports remain useful',async({page,request})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('controls/');
 await page.getByPlaceholder('Button, text, selection…').fill('TextBox');
 const textbox=page.locator('.gallery-grid a').filter({has:page.getByRole('heading',{name:'TextBox',exact:true})});
 await expect(textbox).toBeVisible();
 await textbox.click();
 await expect(page.getByRole('heading',{name:'TextBox',exact:true,level:1})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const markdown=await request.get('controls/reference/textbox/index.md');
 expect(markdown.ok()).toBe(true);expect(await markdown.text()).toContain('PlaceholderText');
 expect((await request.get('llms.txt')).ok()).toBe(true);
});

test('live samples and docs layouts have aligned toolbars and zero margin bleed',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 for(const route of ['start/playground/','guides/todo-tutorial/','overview/architecture/']){
  await page.goto(route,{waitUntil:'load'});
  const issues=await page.evaluate(()=>{
   const problems:string[]=[];
   if(document.documentElement.scrollWidth>window.innerWidth+1){
    problems.push(`overflow: ${document.documentElement.scrollWidth}>${window.innerWidth}`);
   }
   for(const ls of document.querySelectorAll('live-sample')){
    const tb=ls.querySelector('.sample-toolbar')?.getBoundingClientRect();
    const xaml=ls.querySelector('.sample-xaml')?.getBoundingClientRect();
    if(tb&&xaml&&Math.abs(xaml.top-tb.bottom)>2){
     problems.push(`toolbar-code gap: ${(xaml.top-tb.bottom).toFixed(1)}px`);
    }
    for(const row of ls.querySelectorAll('.sample-heading, .sample-toolbar, .sample-tabs, .sample-actions, .sample-edit-bar, .sample-settings')){
     const items=[...row.children].filter((el)=>{const cs=getComputedStyle(el);return cs.display!=='none'&&el.getBoundingClientRect().width>0;});
     if(items.length<2)continue;
     const first=items[0].getBoundingClientRect();
     const c0=first.top+first.height/2;
     for(const el of items.slice(1)){
      const r=el.getBoundingClientRect();
      const wrapped=r.top>=first.bottom-2;
      if(!wrapped&&Math.abs((r.top+r.height/2)-c0)>3){
       problems.push(`misaligned ${row.className}: ${el.tagName} diff=${Math.abs((r.top+r.height/2)-c0).toFixed(1)}px`);
      }
     }
    }
   }
   return problems;
  });
  expect(issues,`Layout issues on ${route}`).toEqual([]);
 }
});
