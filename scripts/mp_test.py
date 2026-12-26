# Prueba de Mercado Pago sin tocar la API real. Requiere tienda y backend levantados, y el backend con:
#   NODE_OPTIONS="--require $PWD/scripts/mp-fake.cjs" MERCADOPAGO_ACCESS_TOKEN=TEST-fake \
#   MERCADOPAGO_WEBHOOK_SECRET=secretodeprueba pnpm backend:dev
import hashlib, hmac, http.server, json, threading, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
env = dict(l.strip().split("=", 1) for l in open(ROOT / "apps/storefront/.env.local") if "=" in l and not l.startswith("#"))
payments = {}

class FakeMP(http.server.BaseHTTPRequestHandler):
    def reply(self, body):
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())
    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        if url.path == "/v1/payments/search":
            ref = urllib.parse.parse_qs(url.query)["external_reference"][0]
            self.reply({"results": [p for p in payments.values() if p["external_reference"] == ref]})
        elif url.path.startswith("/v1/payments/"):
            self.reply(payments[url.path.rsplit("/", 1)[1]])
        else:
            self.reply({"elements": []})
    def do_POST(self):
        self.rfile.read(int(self.headers.get("content-length", 0)))
        self.reply({"id": f"pref-{time.time_ns()}", "init_point": "https://mp.invalid/pagar"})
    do_PUT = do_POST
    def log_message(self, *a): pass

def call(url, body=None, headers={}):
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(),
                                 headers={"content-type": "application/json", **headers})
    return urllib.request.urlopen(req)

def store(path, body=None):
    return json.load(call("http://localhost:9000/store/" + path, body,
                          {"x-publishable-api-key": env["NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY"]}))

def new_cart():
    region = store("regions")["regions"][0]["id"]
    variant = store(f"products?region_id={region}&handle=remera-basica")["products"][0]["variants"][0]["id"]
    cart = store("carts", {"region_id": region})["cart"]["id"]
    store(f"carts/{cart}/line-items", {"variant_id": variant, "quantity": 1})
    address = {"first_name": "Ana", "last_name": "Prueba", "address_1": "Calle 1", "city": "CABA", "postal_code": "1000", "country_code": "ar"}
    store(f"carts/{cart}", {"email": "prueba@example.com", "shipping_address": address, "billing_address": address})
    option = store(f"shipping-options?cart_id={cart}")["shipping_options"][0]["id"]
    store(f"carts/{cart}/shipping-methods", {"option_id": option})
    collection = store("payment-collections", {"cart_id": cart})["payment_collection"]["id"]
    session = store(f"payment-collections/{collection}/payment-sessions", {"provider_id": "pp_mercadopago_ar"})
    session = session["payment_collection"]["payment_sessions"][0]
    assert session["data"]["approval_url"] == "https://mp.invalid/pagar"
    return cart, session

def pay(session, amount=None):
    pid = str(time.time_ns())[-12:]
    payments[pid] = {"id": int(pid), "status": "approved", "currency_id": "ARS",
                     "external_reference": session["id"], "transaction_amount": amount or session["amount"]}
    return pid

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None

def come_back(cart):
    opener = urllib.request.build_opener(NoRedirect)
    try:
        opener.open(urllib.request.Request("http://localhost:8000/api/mercadopago-return",
                                           headers={"cookie": f"_medusa_cart_id={cart}"}))
    except urllib.error.HTTPError as e:
        return e.headers["location"]

def webhook(pid, secret):
    ts = str(int(time.time()))
    sign = hmac.new(secret.encode(), f"id:{pid};request-id:r1;ts:{ts};".encode(), hashlib.sha256).hexdigest()
    call(f"http://localhost:9000/hooks/payment/mercadopago_ar?data.id={pid}&type=payment",
         {"type": "payment", "data": {"id": pid}}, {"x-signature": f"ts={ts},v1={sign}", "x-request-id": "r1"})

def completed(cart):
    try:
        return bool(store(f"carts/{cart}?fields=completed_at")["cart"]["completed_at"])
    except urllib.error.HTTPError:
        return True

server = http.server.ThreadingHTTPServer(("localhost", 4010), FakeMP)
threading.Thread(target=server.serve_forever, daemon=True).start()

cart, session = new_cart()
assert "sin_confirmar" in come_back(cart), "sin pago no debe haber pedido"
assert not completed(cart)

cart, session = new_cart()
pay(session, amount=1)
assert "sin_confirmar" in come_back(cart), "un pago por menos no debe generar pedido"
assert not completed(cart)

cart, session = new_cart()
pay(session)
assert "/confirmed" in come_back(cart), "pago aprobado: debe confirmar el pedido"

cart, session = new_cart()
pid = pay(session)
webhook(pid, "clave-falsa")
time.sleep(12)
assert not completed(cart), "firma falsa: no debe generar pedido"
webhook(pid, "secretodeprueba")
for _ in range(20):
    time.sleep(1)
    if completed(cart):
        break
assert completed(cart), "webhook firmado: debe generar el pedido"
print("OK: sin pago, monto menor, retorno aprobado, firma falsa y webhook firmado")
