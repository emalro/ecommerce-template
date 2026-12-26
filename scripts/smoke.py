# Compra de prueba contra el backend local con los datos de demo: python3 scripts/smoke.py
import json,urllib.request
from pathlib import Path
env=dict(l.strip().split('=',1) for l in open(Path(__file__).parent.parent/'apps/storefront/.env.local') if '=' in l and not l.startswith('#'))
def api(path,body=None):
    r=urllib.request.Request('http://localhost:9000/store/'+path,data=json.dumps(body).encode() if body is not None else None,
      headers={'x-publishable-api-key':env['NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY'],'content-type':'application/json'})
    return json.load(urllib.request.urlopen(r))
region=api('regions')['regions'][0]
p=api(f'products?region_id={region["id"]}&handle=remera-basica')['products'][0]
cart=api('carts',{'region_id':region['id']})['cart']
api(f'carts/{cart["id"]}/line-items',{'variant_id':p['variants'][0]['id'],'quantity':1})
api(f'carts/{cart["id"]}',{'email':'prueba@example.com','shipping_address':{'first_name':'Ana','last_name':'Prueba','address_1':'Calle 1','city':'CABA','postal_code':'1000','country_code':'ar'}})
o=api(f'shipping-options?cart_id={cart["id"]}')['shipping_options']; o=min(o,key=lambda x:x['amount'])
api(f'carts/{cart["id"]}/shipping-methods',{'option_id':o['id']})
pc=api('payment-collections',{'cart_id':cart['id']})['payment_collection']
api(f'payment-collections/{pc["id"]}/payment-sessions',{'provider_id':'pp_system_default'})
r=api(f'carts/{cart["id"]}/complete',{})
od=r['order']; print(r['type'],len(p['variants']),'variantes; total',od['total'],od['currency_code'],'IVA',round(od['tax_total'],2))
assert od['total']==18000+6000 and od['currency_code']=='ars' and od['tax_total']>0
