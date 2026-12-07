import {test,expect,type Page} from '@playwright/test';
async function setup(page:Page,locale:string) {
 const de=locale==='de';await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));await page.setViewportSize({width:390,height:852});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(de?'/de/zuhause':'/home');
 await page.getByRole('button',{name:de?'Zuhause erstellen':'Create my home',exact:true}).click();
 await page.evaluate(()=>{
  const p=JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!);
  Object.assign(p,{incomeAmount:2400,incomeFrequency:'monthly',incomeDeferred:false,variableMonthly:500,overviewReviewed:true,backupReminderDismissed:true,planning:{goals:[],reserves:[],checks:[]}});
  localStorage.setItem('eavesence-home-profile-v1',JSON.stringify(p));
  localStorage.setItem('eavesence-home-costs-v1',JSON.stringify([{id:'electric',name:'Electricity',category:'energy',amount:80,frequency:'monthly',nextDueDate:'2026-12-10',updatedAt:'2026-12-01T12:00:00Z'}]));
 });await page.reload();
}
for(const locale of ['de','en']) {
 const de=locale==='de',t=(a:string,b:string)=>de?a:b;
 const form=(page:Page)=>page.getByRole('form',{name:`Electricity · ${t('Zahlung auslassen','Skip payment')}`,exact:true});
 async function open(page:Page){await page.getByRole('button',{name:`Electricity · ${t('Zahlung auslassen','Skip payment')}`,exact:true}).click();}
 async function mode(page:Page,kind:'credit'|'skip'|'pause'|'resume') {
  const labels={credit:t('Guthaben verrechnen','Apply credit'),skip:t('Nur diese Zahlung auslassen','Skip this payment'),pause:t('Bis zur Wiederaufnahme pausieren','Pause until resumed'),resume:t('Zahlung fortsetzen','Resume payments')};
  await form(page).getByRole('button',{name:labels[kind],exact:true}).click();
 }
 async function save(page:Page){await form(page).getByRole('button',{name:t('Anpassung speichern','Save adjustment'),exact:true}).click();await expect(form(page)).toHaveCount(0);}
 async function next(page:Page){await page.getByRole('group',{name:t('Monat wählen','Choose month'),exact:true}).getByRole('button',{name:t('Nächster Monat','Next month'),exact:true}).click();}
 test(`provider credit is visible, persists and reduces successive payments ${locale}`,async({page},info)=>{
  await setup(page,locale);await open(page);
  await form(page).getByLabel(`${t('Verfügbares Guthaben ab dieser Zahlung','Available credit from this payment')} (EUR)`,{exact:true}).fill('200');
  await save(page);
  const exempt=page.locator('[data-payment-group="exempt"]');
  await expect(exempt).toContainText(t('Durch Guthaben gedeckt','Covered by credit'));
  await expect(exempt).toContainText(t('120,00','120.00'));await expect(exempt.getByRole('checkbox')).toBeDisabled();
  await expect(page.locator('[data-checklist-paid]')).toContainText(t('0,00','0.00'));
  await open(page);await expect(form(page).getByLabel(`${t('Verfügbares Guthaben ab dieser Zahlung','Available credit from this payment')} (EUR)`,{exact:true})).toHaveValue('200');
  await form(page).getByRole('button',{name:t('Abbrechen','Cancel'),exact:true}).click();
  const review=page.locator('[data-month-review]');await review.getByRole('button',{name:t('Monat abschließen','Close month'),exact:true}).click();
  await expect(page.getByRole('button',{name:`Electricity · ${t('Zahlung auslassen','Skip payment')}`,exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!).planning.monthReviews[0].paidCount)).toBe(0);
  await review.getByRole('button',{name:t('Monat wieder öffnen','Reopen month'),exact:true}).click();
  await page.reload();await expect(exempt).toBeVisible();await next(page);
  await expect(exempt).toContainText(t('40,00','40.00'));await next(page);
  const row=page.locator('[data-payment-group="open"] .home-payment-row');await expect(row).toContainText(t('Teilweise durch Guthaben gedeckt','Partly covered by credit'));
  await expect(row.locator('.home-payment-amount')).toContainText(t('40,00','40.00'));
  await page.screenshot({fullPage:true,path:info.outputPath(`credit-partial-${locale}.png`)});
  await row.getByRole('checkbox').click();await expect(page.locator('[data-checklist-paid]')).toContainText(t('40,00','40.00'));
  await next(page);await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('80,00','80.00'));
  const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!));
  expect(p.planning.paidPayments[0].adjustment.creditUsed).toBe(40);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-costs-v1')!)[0].amount)).toBe(80);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
 test(`single skip, indefinite pause and explicit recurring resumption remain distinct ${locale}`,async({page},info)=>{
  await setup(page,locale);await open(page);await mode(page,'skip');await save(page);
  await expect(page.locator('[data-payment-group="exempt"]')).toContainText(t('Ausgelassen','Skipped'));
  for(const width of [320,390,1365]) {
   await page.setViewportSize({width,height:900});
   const row=page.locator('[data-payment-group="exempt"] .home-payment-row');
   const status=(await row.locator('.payment-adjustment-badge').boundingBox())!,action=(await row.locator('.payment-adjustment-trigger').boundingBox())!,amount=(await row.locator('.home-payment-value-action').boundingBox())!;
   if(width>=1000){expect(Math.abs(status.y+status.height/2-action.y-action.height/2)).toBeLessThanOrEqual(1);expect(status.x+status.width).toBeLessThanOrEqual(action.x);}
   else expect(status.y).toBeGreaterThanOrEqual(action.y+action.height);
   expect(action.x+action.width).toBeLessThanOrEqual(amount.x);
   await row.screenshot({path:info.outputPath(`skipped-row-${locale}-${width}.png`)});
  }
  await page.setViewportSize({width:390,height:852});
  const review=page.locator('[data-month-review]');await review.getByRole('button',{name:t('Monat abschließen','Close month'),exact:true}).click();
  await expect(page.getByRole('button',{name:`Electricity · ${t('Auslassen rückgängig','Undo skip')}`,exact:true})).toHaveCount(0);
  await review.getByRole('button',{name:t('Monat wieder öffnen','Reopen month'),exact:true}).click();
  await expect(page.getByRole('button',{name:`Electricity · ${t('Auslassen rückgängig','Undo skip')}`,exact:true})).toBeVisible();

  await next(page);await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('80,00','80.00'));
  await open(page);await mode(page,'pause');await save(page);await next(page);
  await expect(page.locator('[data-payment-group="exempt"]')).toContainText(t('Pausiert','Paused'));
  await open(page);await form(page).getByLabel(`${t('Fälliger Betrag dieser Zahlung','Amount due for this payment')} (EUR)`,{exact:true}).fill('95');
  await form(page).getByRole('checkbox',{name:t('Diesen Betrag künftig verwenden','Use this amount going forward')}).check();
  await save(page);await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('95,00','95.00'));
  await next(page);await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('95,00','95.00'));
  await page.reload();await next(page);await next(page);await next(page);await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('95,00','95.00'));
  await page.screenshot({fullPage:true,path:info.outputPath(`payment-resumed-${locale}.png`)});
 });
 test(`undo skip restores the credited amount, retains a failed save and survives reload ${locale}`,async({page})=>{
  await setup(page,locale);await open(page);
  await form(page).getByLabel(`${t('Verfügbares Guthaben ab dieser Zahlung','Available credit from this payment')} (EUR)`,{exact:true}).fill('50');await save(page);
  await open(page);await mode(page,'skip');await save(page);
  const undo=()=>page.getByRole('button',{name:`Electricity · ${t('Auslassen rückgängig','Undo skip')}`,exact:true});
  await page.evaluate(()=>{const original=Storage.prototype.setItem;(window as unknown as {restore:()=>void}).restore=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(key,value){if(key==='eavesence-home-profile-v1')throw new Error('test full');return original.call(this,key,value);};});
  await undo().click();await expect(page.locator('[data-month-checklist]').getByRole('alert')).toBeVisible();await expect(undo()).toBeVisible();
  await expect(page.locator('[data-payment-group="exempt"]')).toContainText(t('Ausgelassen','Skipped'));
  await page.evaluate(()=>(window as unknown as {restore:()=>void}).restore());
  await undo().click();await expect(undo()).toHaveCount(0);
  await expect(page.getByRole('button',{name:`Electricity · ${t('Zahlung auslassen','Skip payment')}`,exact:true})).toBeFocused();
  await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('30,00','30.00'));
  await page.reload();await expect(page.locator('[data-payment-group="open"] .home-payment-amount')).toContainText(t('30,00','30.00'));
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!).planning.paymentAdjustments.map((a:{kind:string})=>a.kind))).toEqual(['credit']);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-costs-v1')!)[0].amount)).toBe(80);
 });
 test(`failed adjustment save retains the form and paid or closed payments cannot be adjusted ${locale}`,async({page})=>{
  await setup(page,locale);await open(page);await mode(page,'pause');
  await page.evaluate(()=>{const original=Storage.prototype.setItem;(window as unknown as {restore:()=>void}).restore=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(key,value){if(key==='eavesence-home-profile-v1')throw new Error('test full');return original.call(this,key,value);};});
  await form(page).getByRole('button',{name:t('Anpassung speichern','Save adjustment'),exact:true}).click();
  await expect(form(page).getByRole('alert')).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!).planning.paymentAdjustments)).toBeUndefined();
  await page.evaluate(()=>(window as unknown as {restore:()=>void}).restore());
  await form(page).getByRole('button',{name:t('Abbrechen','Cancel'),exact:true}).click();
  await open(page);
  await page.evaluate(()=>{
    const key='eavesence-home-profile-v1',p=JSON.parse(localStorage.getItem(key)!);
    p.planning.paidPayments=[{costId:'electric',month:'2026-12',date:'2026-12-10',frequency:'monthly',anchor:'2026-12-10',amount:80,paidAt:'2026-12-04T12:00:00Z'}];
    const value=JSON.stringify(p);localStorage.setItem(key,value);window.dispatchEvent(new StorageEvent('storage',{key,newValue:value,storageArea:localStorage}));
  });
  await expect(form(page)).toHaveCount(0);
  await page.locator('[data-payment-group="paid"] > summary').click();
  await expect(page.getByRole('button',{name:`Electricity · ${t('Zahlung auslassen','Skip payment')}`,exact:true})).toHaveCount(0);
 });
}
