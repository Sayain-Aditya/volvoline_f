import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getEscortsInvoice, saveEscortsInvoice, updateEscortsInvoice, getNextEscortsInvoiceNumber } from "../../api/escortsInvoiceApi";
import { getEscortsProducts } from "../../api/escortsProductApi";
import mksLogo from "../../assets/MKS Logo (1).png";
import escortsLogo from "../../assets/Escorts_Kubota_Limited.jpg";

const fmt = (n) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ONES = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const TENS = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
const b100 = (n) => n < 20 ? ONES[n] : TENS[Math.floor(n/10)] + (n%10 ? " "+ONES[n%10] : "");
const b1000 = (n) => (n>=100 ? ONES[Math.floor(n/100)]+" Hundred"+(n%100?" ":"") : "") + (n%100 ? b100(n%100) : "");
const toWords = (n) => {
  if (!n) return "Zero";
  const p = [];
  const cr=Math.floor(n/10000000), lk=Math.floor((n%10000000)/100000), th=Math.floor((n%100000)/1000), re=n%1000;
  if(cr) p.push(b1000(cr)+" Crore");
  if(lk) p.push(b100(lk)+" Lakh");
  if(th) p.push(b100(th)+" Thousand");
  if(re) p.push(b1000(re));
  return p.join(" ");
};
const rupeesInWords = (amount) => {
  const t = Math.round(amount*100), r=Math.floor(t/100), p=t%100;
  return "Rs. "+toWords(r)+(p ? " and "+b100(p)+" Paise" : "")+" Only";
};

const todayStr = () => new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}).replace(/ /g,"-");

const buildInitial = (invoiceNo="") => ({
  seller: {
    name: "MKS ALLIANCE LLP",
    address: "SPARES-GROUND FLOOR, 162, HIG 162 B, TARAMANDAL ROAD,\nSIDDHARTH ENCLAVE SUB POST OFFICE, RAMGARH\n273017, Uttar Pradesh",
    gstin: "09ACCFM8309C1ZC",
    contact: "6307947505",
    email: "mksalliancellp05@gmail.com",
  },
  buyer: { name: "", address: "", gstin: "", mobile: "" },
  meta: {
    invoiceNo,
    date: todayStr(),
    placeOfSupply: "Uttar Pradesh [09]",
    reverseCharge: "No",
    paymentTerms: "60 Days Credit",
  },
  items: [{ id: 1, code: "", desc: "", hsn: "", qty: 1, unit: "EA", rate: 0, disc: 0 }],
  gstRate: 18,
  packing: 0,
  serviceCharges: 0,
  bank: {
    name: "State Bank of India, TARAMANDAL, GORAKHPUR",
    account: "000000441016179887",
    ifsc: "SBIN0017640",
  },
  terms: "1) Our responsibility ceases once goods have left our showroom/godown.\n2) Goods once sold will not be taken back or exchanged.\n3) Please check the goods before accepting delivery.\n4) Subject to GORAKHPUR jurisdiction only.",
});

const inputCls = "w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20";
const Field = ({ label, children, className="" }) => (
  <label className={"block "+className}>
    <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</span>
    {children}
  </label>
);
const Section = ({ title, children, right }) => (
  <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-sm font-semibold text-zinc-800">{title}</h3>
      {right}
    </div>
    {children}
  </section>
);

const ItemDescSearch = ({ value, onChange, onSelect }) => {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => { setQuery(value); }, [value]);
  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const t = setTimeout(() => { getEscortsProducts(query).then(setResults).catch(() => setResults([])); }, 250);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <input className={inputCls} value={query} placeholder="Search products…"
        onChange={e => { setQuery(e.target.value); onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} />
      {open && results.length > 0 && (
        <ul className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {results.map(p => (
            <li key={p._id} onMouseDown={() => { onSelect(p); setQuery(p.name); setOpen(false); }}
              className="px-3 py-2 text-sm cursor-pointer hover:bg-orange-50 flex justify-between items-center gap-2">
              <div>
                <div className="font-medium text-zinc-800">{p.name}</div>
                {p.desc && <div className="text-xs text-zinc-400">{p.desc}</div>}
              </div>
              <div className="text-xs text-zinc-500 shrink-0">HSN: {p.hsn}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default function InvoiceSplitView({ initialData } = {}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(() => {
    const base = buildInitial();
    if (!initialData) return base;
    return { ...base, ...initialData,
      seller: { ...base.seller, ...initialData.seller },
      buyer: { ...base.buyer, ...initialData.buyer },
      meta: { ...base.meta, ...initialData.meta },
      bank: { ...base.bank, ...initialData.bank },
      items: initialData.items ? initialData.items.map((it,i) => ({ id:i+1, code:"", disc:0, unit:"EA", ...it })) : base.items,
    };
  });
  const [docId, setDocId] = useState(id || null);
  const docIdRef = useRef(id || null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const paneRef = useRef(null);
  const [scale, setScale] = useState(1);
  const isFirstRender = useRef(true);
  const skipNextAutosave = useRef(false);
  const autoSaveTimer = useRef(null);
  const [mobileTab, setMobileTab] = useState("form");

  useEffect(() => {
    if (id) {
      getEscortsInvoice(id).then((p) => {
        const { _id, totals, createdAt, updatedAt, __v, ...rest } = p;
        const base = buildInitial();
        setData({ ...base, ...rest,
          seller: { ...base.seller, ...rest.seller },
          buyer: { ...base.buyer, ...rest.buyer },
          bank: {
            name: rest.bank?.name || base.bank.name,
            account: rest.bank?.account || base.bank.account,
            ifsc: rest.bank?.ifsc || base.bank.ifsc,
          },
          terms: rest.terms || base.terms,
          packing: rest.packing ?? 0,
          serviceCharges: rest.serviceCharges ?? 0,
          items: (rest.items||[]).map((it,i) => ({ id:i+1, code:"", disc:0, unit:"EA", ...it })),
        });
        setDocId(_id); docIdRef.current = _id; skipNextAutosave.current = true;
      }).catch(() => setSaveMsg("Failed to load"));
    } else {
      getNextEscortsInvoiceNumber().then(d =>
        setData(prev => ({ ...prev, meta: { ...prev.meta, invoiceNo: d.nextInvoiceNumber } }))
      ).catch(console.error);
    }
  }, [id]);

  useEffect(() => {
    const el = paneRef.current; if (!el) return;
    const update = () => setScale(Math.min(1, (el.clientWidth - 32) / 794));
    update();
    const ro = new ResizeObserver(update); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    if (skipNextAutosave.current) { skipNextAutosave.current = false; return; }
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => { doSave().catch(() => {}); }, 2000);
    return () => clearTimeout(autoSaveTimer.current);
  }, [data]);

  const set = (key, patch) => setData(d => ({ ...d, [key]: { ...d[key], ...patch } }));
  const setItem = (itemId, patch) => setData(d => ({ ...d, items: d.items.map(it => it.id===itemId ? { ...it, ...patch } : it) }));
  const addItem = () => setData(d => ({ ...d, items: [...d.items, { id:Date.now(), code:"", desc:"", hsn:"", qty:1, unit:"EA", rate:0, disc:0 }] }));
  const removeItem = (itemId) => setData(d => ({ ...d, items: d.items.length>1 ? d.items.filter(i => i.id!==itemId) : d.items }));

  const calc = useMemo(() => {
    const lines = data.items.filter(it => it.desc || it.rate>0).map(it => {
      const amount = Math.round(it.qty * it.rate * (1-(it.disc||0)/100) * 100) / 100;
      return { ...it, amount };
    });
    const itemTotal = lines.reduce((s,l) => s+l.amount, 0);
    const packing = Number(data.packing)||0;
    const serviceCharges = Number(data.serviceCharges)||0;
    const subTotal = itemTotal + packing + serviceCharges;
    const half = data.gstRate/2;
    const cgst = Math.round(subTotal * half) / 100;
    const sgst = cgst;
    const total = Math.round(subTotal + cgst + sgst);
    const totalQty = lines.reduce((s,l) => s+Number(l.qty||0), 0);
    return { lines, itemTotal, packing, serviceCharges, subTotal, half, cgst, sgst, total, totalQty };
  }, [data.items, data.gstRate, data.packing, data.serviceCharges]);

  const doSave = async ({ throwOnError=false }={}) => {
    setSaving(true); setSaveMsg("");
    try {
      const payload = { ...data, totals: calc };
      if (docIdRef.current) { await updateEscortsInvoice(docIdRef.current, payload); setSaveMsg("Saved"); }
      else { const saved = await saveEscortsInvoice(payload); setDocId(saved._id); docIdRef.current=saved._id; setSaveMsg("Saved"); }
    } catch(e) { setSaveMsg(`Save failed: ${e.message}`); if(throwOnError) throw e; }
    finally { setSaving(false); setTimeout(() => setSaveMsg(""), 3000); }
  };

  return (
    <div className="flex flex-col md:flex-row h-full w-full bg-zinc-100">
      <div className="md:hidden flex border-b border-zinc-200 bg-white shrink-0 print:hidden">
        <button onClick={() => setMobileTab("form")} className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${mobileTab==="form" ? "text-orange-600 border-b-2 border-orange-600" : "text-zinc-500"}`}>Form</button>
        <button onClick={() => setMobileTab("preview")} className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${mobileTab==="preview" ? "text-orange-600 border-b-2 border-orange-600" : "text-zinc-500"}`}>Preview</button>
      </div>

      {/* FORM */}
      <div className={`${mobileTab==="form" ? "flex" : "hidden"} md:flex flex-col h-full md:w-[42%] md:min-w-[340px] shrink-0 overflow-y-auto border-r border-zinc-200 bg-zinc-50 p-4 print:hidden`}>
        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={() => navigate("/escorts")} className="text-zinc-500 hover:text-zinc-800 text-lg">&larr;</button>
              <div>
                <h1 className="text-lg font-semibold text-zinc-900">{docId ? "Edit Escorts Quotation" : "New Escorts Quotation"}</h1>
                <p className="text-xs text-zinc-500">Changes appear instantly in the preview.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {saving && <span className="text-xs text-blue-600">Saving…</span>}
              {!saving && saveMsg && <span className="text-xs text-green-600">{saveMsg}</span>}
              <button onClick={() => doSave()} disabled={saving} className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50">Save</button>
              <button onClick={() => window.print()} className="rounded-md bg-orange-600 px-3 py-2 text-sm font-medium text-white hover:bg-orange-700">Print / PDF</button>
            </div>
          </div>

          <Section title="Quotation Details">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quotation No."><input className={inputCls} value={data.meta.invoiceNo} onChange={e => set("meta",{invoiceNo:e.target.value})} /></Field>
              <Field label="Date"><input className={inputCls} value={data.meta.date} onChange={e => set("meta",{date:e.target.value})} /></Field>
              <Field label="Place of Supply"><input className={inputCls} value={data.meta.placeOfSupply} onChange={e => set("meta",{placeOfSupply:e.target.value})} /></Field>
              <Field label="Payment Terms"><input className={inputCls} value={data.meta.paymentTerms} onChange={e => set("meta",{paymentTerms:e.target.value})} /></Field>
              <Field label="Reverse Charge" className="col-span-2">
                <select className={inputCls} value={data.meta.reverseCharge} onChange={e => set("meta",{reverseCharge:e.target.value})}>
                  <option>No</option><option>Yes</option>
                </select>
              </Field>
            </div>
          </Section>

          <Section title="Seller (MKS Alliance LLP)">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name" className="col-span-2"><input className={inputCls} value={data.seller.name} onChange={e => set("seller",{name:e.target.value})} /></Field>
              <Field label="Address" className="col-span-2"><textarea rows={3} className={inputCls} value={data.seller.address} onChange={e => set("seller",{address:e.target.value})} /></Field>
              <Field label="GSTIN"><input className={inputCls} value={data.seller.gstin} onChange={e => set("seller",{gstin:e.target.value.toUpperCase()})} /></Field>
              <Field label="Contact"><input className={inputCls} value={data.seller.contact} onChange={e => set("seller",{contact:e.target.value})} /></Field>
              <Field label="Email" className="col-span-2"><input className={inputCls} value={data.seller.email} onChange={e => set("seller",{email:e.target.value})} /></Field>
            </div>
          </Section>

          <Section title="Customer">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name" className="col-span-2"><input className={inputCls} value={data.buyer.name} onChange={e => set("buyer",{name:e.target.value})} /></Field>
              <Field label="Address" className="col-span-2"><textarea rows={3} className={inputCls} value={data.buyer.address} onChange={e => set("buyer",{address:e.target.value})} /></Field>
              <Field label="GSTIN"><input className={inputCls} value={data.buyer.gstin} onChange={e => set("buyer",{gstin:e.target.value.toUpperCase()})} /></Field>
              <Field label="Mobile"><input className={inputCls} value={data.buyer.mobile} onChange={e => set("buyer",{mobile:e.target.value})} /></Field>
            </div>
          </Section>

          <Section title="Items" right={<button onClick={addItem} className="rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700 hover:bg-orange-100">+ Add item</button>}>
            <div className="flex flex-col gap-3">
              {data.items.map((it,i) => (
                <div key={it.id} className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-500">Item {i+1}</span>
                    <button onClick={() => removeItem(it.id)} disabled={data.items.length===1} className="text-xs text-red-600 hover:underline disabled:opacity-30">Remove</button>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    <Field label="Item Code" className="col-span-3"><input className={inputCls} value={it.code} onChange={e => setItem(it.id,{code:e.target.value})} /></Field>
                    <Field label="HSN/SAC" className="col-span-3"><input className={inputCls} value={it.hsn} onChange={e => setItem(it.id,{hsn:e.target.value})} /></Field>
                    <Field label="Description" className="col-span-4">
                      <ItemDescSearch value={it.desc} onChange={val => setItem(it.id,{desc:val})} onSelect={p => setItem(it.id,{code:p.code||'', desc:p.name, hsn:p.hsn, unit:p.unit, rate:p.rate})} />
                    </Field>
                    <Field label="Unit" className="col-span-2"><input className={inputCls} value={it.unit} onChange={e => setItem(it.id,{unit:e.target.value.toUpperCase()})} /></Field>
                    <Field label="Qty" className="col-span-2"><input type="number" className={inputCls} value={it.qty} onChange={e => setItem(it.id,{qty:parseFloat(e.target.value)||0})} /></Field>
                    <Field label="Rate" className="col-span-2"><input type="number" step="0.01" className={inputCls} value={it.rate} onChange={e => setItem(it.id,{rate:parseFloat(e.target.value)||0})} /></Field>
                    <Field label="Disc %" className="col-span-2"><input type="number" className={inputCls} value={it.disc} onChange={e => setItem(it.id,{disc:parseFloat(e.target.value)||0})} /></Field>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Charges & Tax">
            <div className="grid grid-cols-2 gap-3">
              <Field label="GST Rate (%)">
                <select className={inputCls} value={data.gstRate} onChange={e => setData(d => ({...d, gstRate:parseFloat(e.target.value)}))}>
                  {[0,5,12,18,28].map(r => <option key={r} value={r}>{r}%</option>)}
                </select>
              </Field>
              <Field label="P & F Charges"><input type="number" className={inputCls} value={data.packing} onChange={e => setData(d => ({...d, packing:parseFloat(e.target.value)||0}))} /></Field>
              <Field label="Service Charges"><input type="number" className={inputCls} value={data.serviceCharges} onChange={e => setData(d => ({...d, serviceCharges:parseFloat(e.target.value)||0}))} /></Field>
              <div className="flex items-end text-xs text-zinc-500">Grand Total: <span className="ml-1 font-bold text-zinc-900">₹ {fmt(calc.total)}</span></div>
            </div>
          </Section>

          <Section title="Bank Details">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bank Name" className="col-span-2"><input className={inputCls} value={data.bank.name} onChange={e => set("bank",{name:e.target.value})} /></Field>
              <Field label="Account No."><input className={inputCls} value={data.bank.account} onChange={e => set("bank",{account:e.target.value})} /></Field>
              <Field label="IFSC Code"><input className={inputCls} value={data.bank.ifsc} onChange={e => set("bank",{ifsc:e.target.value})} /></Field>
            </div>
          </Section>

          <Section title="Terms & Conditions">
            <textarea rows={5} className={inputCls} value={data.terms} onChange={e => setData(d => ({...d, terms:e.target.value}))} />
          </Section>
        </div>
      </div>

      {/* PREVIEW */}
      <div ref={paneRef} className={`${mobileTab==="preview" ? "flex" : "hidden"} md:flex flex-col h-full min-w-0 flex-1 overflow-auto bg-zinc-200 p-4 print:!block`}>
        <div id="invoice-sheet" style={{"--z":scale}} className="print-area mx-auto w-[210mm] max-w-none bg-white px-[14mm] py-[12mm] text-black shadow-lg [zoom:var(--z)] ">

          {/* Header */}
          <header className="flex items-center border-b-2 border-black pb-3 mb-3">
            <div className="w-[28%] shrink-0">
              <img src={escortsLogo} alt="Escorts Kubota" className="h-12 object-contain" />
            </div>
            <div className="flex-1 text-center">
              <h1 className="text-[13px] font-bold tracking-wide">QUOTATION</h1>
              <h2 className="text-[11px] font-bold">{data.seller.name}</h2>
              <div className="mt-0.5 text-[8.5px] leading-[12px]">
                {data.seller.address.split("\n").filter(Boolean).map((l,i) => <p key={i}>{l}</p>)}
                <p>Contact: {data.seller.contact} | {data.seller.email}</p>
                <p className="font-bold">GSTIN: {data.seller.gstin}</p>
              </div>
            </div>
            <div className="w-[28%]"></div>
          </header>

          {/* Customer & Meta */}
          <section className="mt-5 grid grid-cols-2 gap-8 text-[11px]">
            <div>
              <h3 className="mb-1 font-bold">Customer Name &amp; Address:</h3>
              {data.buyer.address.split("\n").map((l,i) => <p key={i}>{l}</p>)}
              {!data.buyer.address && <p>{data.buyer.name}</p>}
              <div className="mt-5 space-y-1">
                <p><strong>M.No.:</strong> {data.buyer.mobile}</p>
                <p><strong>GSTIN:</strong> {data.buyer.gstin}</p>
              </div>
            </div>
            <div className="space-y-1">
              {[["Quotation No.", data.meta.invoiceNo],["Date", data.meta.date],["Place of Supply", data.meta.placeOfSupply],["Reverse Charge", data.meta.reverseCharge],["Payment", data.meta.paymentTerms]].map(([l,v]) => (
                <div key={l} className="grid grid-cols-[125px_1fr]">
                  <strong>{l}</strong><span>: {v}</span>
                </div>
              ))}
            </div>
          </section>

          <p className="mt-6 border-b border-black pb-2 text-[11px]">
            <strong>Whether Reverse Charge is Applicable : {data.meta.reverseCharge}</strong>
          </p>

          {/* Items Table */}
          <section className="mt-2">
            <table className="w-full table-fixed border-collapse text-[9px] leading-[13px]">
              <thead>
                <tr className="border-b border-black text-left font-bold">
                  <th className="w-[5%] py-2">Sno</th>
                  <th className="w-[11%]">Item Code</th>
                  <th className="w-[24%]">Item Name</th>
                  <th className="w-[10%]">HSN/SAC</th>
                  <th className="w-[6%]">UOM</th>
                  <th className="w-[7%] text-center">Tax%</th>
                  <th className="w-[6%] text-right">Qty</th>
                  <th className="w-[10%] text-right">Rate</th>
                  <th className="w-[7%] text-right">Disc%</th>
                  <th className="w-[9%] text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {calc.lines.map((l,i) => (
                  <tr key={l.id} className="border-b border-gray-300 align-top">
                    <td className="py-[6px]">{i+1}</td>
                    <td className="break-all py-[6px]">{l.code}</td>
                    <td className="py-[6px] pr-1 font-medium">{l.desc}</td>
                    <td className="py-[6px]">{l.hsn}</td>
                    <td className="py-[6px]">{l.unit}</td>
                    <td className="py-[6px] text-center">{data.gstRate}.0</td>
                    <td className="py-[6px] text-right">{l.qty}</td>
                    <td className="py-[6px] text-right">{fmt(l.rate)}</td>
                    <td className="py-[6px] text-right">{fmt(l.disc||0)}</td>
                    <td className="py-[6px] text-right font-medium">{fmt(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Totals */}
          <section className="mt-3 flex justify-between gap-5 text-[9px]">
            <div className="w-[48%] pt-4">
              <p className="font-bold leading-5">({rupeesInWords(calc.total)})</p>
            </div>
            <div className="w-[48%]">
              {calc.packing > 0 && <div className="flex justify-between border-b border-gray-200 py-0.5"><strong>P &amp; F</strong><span>{fmt(calc.packing)}</span></div>}
              {calc.serviceCharges > 0 && <div className="flex justify-between border-b border-gray-200 py-0.5"><strong>Service Charges</strong><span>{fmt(calc.serviceCharges)}</span></div>}
              <div className="flex justify-between border-b border-gray-200 py-0.5"><strong>Sub Total</strong><span>{fmt(calc.subTotal)}</span></div>
              <div className="flex justify-between border-b border-gray-200 py-0.5"><strong>CGST</strong><span>{fmt(calc.cgst)}</span></div>
              <div className="flex justify-between border-b border-gray-200 py-0.5"><strong>SGST</strong><span>{fmt(calc.sgst)}</span></div>
              <div className="mt-1 flex justify-between border-b-2 border-black py-1 text-[10px] font-bold"><strong>Total</strong><span>{fmt(calc.total)}</span></div>
              <div className="mt-2 text-right text-[9px]">Total Quantity: {calc.totalQty}</div>
            </div>
          </section>

          {/* Terms */}
          <section className="mt-6 border-t-2 border-black pt-3">
            <h3 className="mb-2 text-[13px] font-bold">Terms &amp; Conditions</h3>
            <div className="text-[10px] leading-[14px]">
              {data.terms.split("\n").map((l,i) => <p key={i}>{l}</p>)}
            </div>
          </section>

          {/* Footer */}
          <footer className="mt-5 border-t border-black pt-3">
            <div className="text-[10px] leading-[15px]">
              <strong>Bank Details:</strong> {data.bank.name}
              <p><strong>Account No:</strong> {data.bank.account}</p>
              <p><strong>IFSC Code:</strong> {data.bank.ifsc}</p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-10 text-[11px]">
              <div className="flex flex-col justify-end text-center">
                <div className="mb-2 h-12"></div>
                <div className="border-t border-black pt-2">Customer's Signature</div>
              </div>
              <div className="flex flex-col justify-end text-center">
                <p className="mb-2 font-bold">For {data.seller.name}</p>
                <div className="h-12"></div>
                <div className="border-t border-black pt-2 font-bold">Authorised Signatory</div>
              </div>
            </div>
          </footer>

        </div>
      </div>

      <style>{`
        @media print {
          #invoice-sheet { zoom: 1 !important; width: 100% !important; box-shadow: none !important; padding: 8mm !important; }
        }
      `}</style>
    </div>
  );
}
