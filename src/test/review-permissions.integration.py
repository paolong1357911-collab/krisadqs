"""Run after lovable auth-session selects a non-admin buyer with an order.
Creates one temporary review on that test order; remove it afterward. Never prints secrets.
"""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        origins = []
        page.on('request', lambda request: origins.append({'base':request.url.split('/rest/v1')[0], 'key':request.headers.get('apikey','')}) if '/rest/v1/orders' in request.url else None)
        await page.goto('http://localhost:8080/orders', wait_until='networkidle')
        assert origins, 'Order request was not observed'
        results = await page.evaluate('''async config => {
            const origin = config.base;
            const stored = Object.keys(localStorage).filter(k => k.endsWith('auth-token')).map(k => JSON.parse(localStorage.getItem(k) || 'null'));
            const session = stored.find(s => s?.access_token);
            if (!session) throw new Error('Missing buyer session');
            const headers = {'Content-Type':'application/json', apikey:config.key, Authorization: 'Bearer '+session.access_token};
            const orders = await fetch(origin+'/rest/v1/orders?select=id&user_id=eq.'+session.user.id, {headers});
            const rows = await orders.json();
            if (!rows[0]) throw new Error('A purchased order is required');
            const base = {order_id:rows[0].id,scope:'store',rating:5,body:'Permission test',display_name:'Permission test'};
            const insert = async values => (await fetch(origin+'/rest/v1/reviews',{method:'POST',headers,body:JSON.stringify({...base,...values})})).status;
            const foreign = await insert({order_id:'00000000-0000-4000-8000-000000000001'});
            const spoof = await insert({user_id:'00000000-0000-4000-8000-000000000001'});
            const ratingZero = await insert({rating:0});
            const ratingSix = await insert({rating:6});
            const created = await fetch(origin+'/rest/v1/reviews',{method:'POST',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify(base)});
            const added = await created.json();
            if (!added[0]?.id) throw new Error('Cannot create temporary permission-test review');
            const url = origin+'/rest/v1/reviews?id=eq.'+added[0].id;
            await fetch(url,{method:'PATCH',headers,body:JSON.stringify({rating:1})});
            const afterUpdate = await (await fetch(url+'&select=rating',{headers})).json();
            await fetch(url,{method:'DELETE',headers});
            const afterDelete = await (await fetch(url+'&select=rating',{headers})).json();
            const updateUnchanged = afterUpdate[0]?.rating === 5;
            const deleteDenied = afterDelete[0]?.rating === 5;
            const anonymous = (await fetch(origin+'/rest/v1/reviews?select=id')).status;
            return {foreign,spoof,ratingZero,ratingSix,updateUnchanged,deleteDenied,anonymous};
        }''', origins[0])
        assert results['foreign'] == 403, results
        assert results['spoof'] == 403, results
        assert results['ratingZero'] == 400, results
        assert results['ratingSix'] == 400, results
        assert results['updateUnchanged'], results
        assert results['deleteDenied'], results
        assert results['anonymous'] in (401,403), results
        print('Live review permissions passed: buyer ownership, user spoofing, ratings 1–5, no customer edits, no anonymous private rows.')
        await browser.close()

asyncio.run(main())
