FX=17.56
J=1.302884615  # jnb markup over iad (Fly pricing page region table)
# ---- LLM per explanation
models={ # name: (in $/M, out $/M, token_factor)
 'DeepSeek Flash (live) peak, cache miss':(0.30,1.20,1.0),
 'DeepSeek Flash off-peak':(0.15,0.60,1.0),
 'Gemini 3.5 Flash-Lite':(0.30,2.50,1.0),
 'Claude Haiku 5.5':(0.10,0.50,1.3),
 'Claude Haiku 4.5 (repo default)':(1.00,5.00,1.0),
 'Claude Sonnet 5.5':(2.00,10.00,1.3),
}
prof={'typical':(1500,350),'heavy':(2500,700)}
print('LLM cost per explanation (USD / ZAR cents)')
llm={}
for m,(i,o,f) in models.items():
    row=[]
    for p,(ti,to) in prof.items():
        usd=(ti*f*i+to*f*o)/1e6
        llm[(m,p)]=usd
        row.append(f'{p}: ${usd:.5f} = {usd*FX*100:.2f}c')
    print(f'{m:40s}',' | '.join(row))
# ---- infra
def infra(n):
    if n==100: return 2.19*J+0.15
    if n==1000: return 6.70*J+0.15
    if n==10000: return 13.39*J+5*0.15
    if n==100000: return 2*66*J+72+50*0.28
def email(n,per=1.5):
    e=n*per
    if e<=3000: return 0
    if e<=50000: return 20
    if e<=100000: return 35
    return 35+ (e-100000)/1000*0.90
def bw(n,mb=15): return n*mb/1000*0.12
print('\nINFRA USD/mo')
for n in (100,1000,10000,100000):
    print(n, 'compute+db %.2f'%infra(n),'email %.2f'%email(n),'bandwidth(15MB) %.2f'%bw(n), 'total %.2f = R%.0f'%(infra(n)+email(n)+bw(n),(infra(n)+email(n)+bw(n))*FX))
# ---- payments per R59
P=59
def fee(kind,price=P):
    v=1.15
    if kind=='PayFast card': return (0.032*price+2)*v
    if kind=='PayFast EFT': return max(0.02*price,2)*v
    if kind=='Peach card recurring': return (0.035*price+1.5)*v
    if kind=='Peach pay-by-bank/Capitec': return (0.015*price+1.5)*v
    if kind=='Paystack card': return (0.029*price+1)*v
    if kind=='Paystack Ozow/Capitec': return 0.02*price*v
    if kind=='Ozow Capitec/PayByBank': return max(0.015*price,1)*v
    if kind=='Ozow voucher': return 0.045*price*v
    if kind=='Flash 1Voucher': return 0.025*price*v
    if kind=='Yoco card (no recurring)': return (0.0295*price+2)*v
    if kind=='SnapScan': return (0.0295*price)*v
    if kind=='Zapper basic': return 0.029*price*v
kinds=['PayFast card','PayFast EFT','Peach card recurring','Peach pay-by-bank/Capitec','Paystack card','Paystack Ozow/Capitec','Ozow Capitec/PayByBank','Ozow voucher','Flash 1Voucher','Yoco card (no recurring)','SnapScan','Zapper basic']
print('\nPayment fee per R59 txn (incl VAT on fee)')
for k in kinds: print(f'{k:28s} R{fee(k):.2f} {fee(k)/P*100:.1f}%')
print('store 15%% of ex-VAT: dev gets R%.2f ; 11%%: R%.2f ; 10%%: R%.2f'%(P/1.15*0.85,P/1.15*0.89,P/1.15*0.90))
print('\nFee drag by price point')
for price in (5,15,29,59,149,199,499):
    print(price, ' | '.join(f'{k} {fee(k,price)/price*100:.1f}%' for k in ['PayFast card','Ozow Capitec/PayByBank','Peach pay-by-bank/Capitec','Paystack card']))
# ---- scenarios
# mix: 40% bank-pay (Ozow Capitec Pay VRP/PayByBank), 30% card (PayFast/Peach avg), 15% voucher (Ozow), 15% store billing (Google Play 11-15%)
def blended_net(price=P, vat_reg=False):
    base = price/1.15 if vat_reg else price
    mix=[(0.40,base-fee('Ozow Capitec/PayByBank')),(0.30,base-fee('PayFast card')),(0.15,base-fee('Ozow voucher')),(0.15,price/1.15*0.85)]
    return sum(w*v for w,v in mix)
print('\nblended net per paid user/mo  not-VAT-reg R%.2f ; VAT-reg R%.2f'%(blended_net(),blended_net(vat_reg=True)))
expl=40
print('\nSCENARIOS (R/month)  expl/paid/mo=%d  typical tokens'%expl)
for conv in (0.05,0.10):
  for n in (100,1000,10000,100000):
    paid=n*conv
    annual_rev=paid*P*12
    vatreg = annual_rev>2_300_000
    net=blended_net(vat_reg=vatreg)
    rev_net=paid*net
    for mname in ['DeepSeek Flash (live) peak, cache miss','Claude Haiku 4.5 (repo default)','Claude Sonnet 5.5']:
        llmc=paid*expl*llm[(mname,'typical')]*FX
        fixed=(infra(n)+email(n)+bw(n))*FX
        margin=rev_net-llmc-fixed
        print(f'conv {conv:.0%} N={n:>6} paid={paid:>6.0f} VATreg={vatreg!s:5} gross R{paid*P:>9.0f} net-after-fees R{rev_net:>9.0f} LLM[{mname[:12]}] R{llmc:>7.0f} infra+email+bw R{fixed:>6.0f} margin R{margin:>9.0f} ({margin/(paid*P)*100:5.1f}% of gross)')
# break-even
print('\nBREAK-EVEN paid users (DeepSeek, 40 expl, not VAT-reg)')
for n in (100,1000,10000,100000):
    fixed=(infra(n)+email(n)+bw(n))*FX
    contrib=blended_net()-expl*llm[('DeepSeek Flash (live) peak, cache miss','typical')]*FX
    print(n, 'fixed R%.0f'%fixed, 'contrib/paid R%.2f'%contrib, 'break-even paid %.1f'%(fixed/contrib))
# per-paid-user LLM budget
print('\nLLM per paid user per month at various usage (R)')
for mname in models:
    print(mname,[ '%d:R%.2f'%(e,e*llm[(mname,'typical')]*FX) for e in (15,40,100,900)])
# worst case daily cap 30/day*30=900 heavy
print('\nWorst case 900 heavy expl/mo')
for mname in models: print(mname,'R%.1f'%(900*llm[(mname,'heavy')]*FX))
# price point for alt plans: net after fee
print('\nAlt plans net (Ozow Capitec / PayFast card)')
for name,price in [('daily R3',3),('weekly R15',15),('monthly R59',59),('term R149',149),('annual R399',399),('annual R499',499)]:
    print(name, 'Ozow net R%.2f (%.1f%%)  PayFast card net R%.2f (%.1f%%)'%(price-fee('Ozow Capitec/PayByBank',price),fee('Ozow Capitec/PayByBank',price)/price*100,price-fee('PayFast card',price),fee('PayFast card',price)/price*100))
# cost per user per month, infra only free users
print('\nper-MAU infra+email+bw R:',[ '%d:R%.3f'%(n,(infra(n)+email(n)+bw(n))*FX/n) for n in (100,1000,10000,100000)])
print('data cost of 15MB at R63-76/GB: R%.2f-R%.2f'%(15/1000*63.33,15/1000*76))
print('Togi first load ~0.92MB uncompressed => R%.3f of data'%(0.92/1000*70))
