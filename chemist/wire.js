/* The three ways a web page can reach a thermal printer by itself (Chrome only, on the person's own tap):
   'ble' Bluetooth low energy, 'spp' a paired ordinary Bluetooth printer (Web Serial: Chrome on a computer; on Android from Chrome 137), 'usb' a cable.
   A page can not open a raw Wi-Fi connection and can not look for printers on the Wi-Fi.
   In the Android app (window.Phone) the phone itself does it: 'net' Wi-Fi, 'bt' paired Bluetooth, 'usb' a cable.
   'try' is the sample printer: it keeps the bytes and shows the paper on the screen. */
(function (root) {
  'use strict';
  const nav = root.navigator || {}, long = s => (s.length === 4 ? '0000' + s + '-0000-1000-8000-00805f9b34fb' : s), wait = ms => new Promise(r => setTimeout(r, ms));
  /* services seen on low-energy receipt printers; a page may use only the ones it names */
  const BLE = ['18f0', 'ff00', 'ffe0', 'fff0', 'ae30', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '6e400001-b5a3-f393-e0a9-e50e24dcca9e'].map(long), live = {}, cut = {};
  const ph = root.Phone, dk = !!root.ChemistDesk, can = { net: () => !!ph, bt: () => !!ph, ble: () => !ph && !dk && !!nav.bluetooth, spp: () => !ph && !dk && !!nav.serial, usb: () => !dk && !!(ph || nav.usb), try: () => true };
  const no = m => { throw Object.assign(new Error(m), { say: m }); };
  async function parts(b, n, f) { for (let i = 0; i < b.length; i += n) await f(b.slice(i, i + n)); }
  const late = (p, ms) => Promise.race([p, wait(ms).then(() => no('The printer did not answer'))]);

  const ask = {
    ble: name => nav.bluetooth.requestDevice(name && name !== 'Bluetooth' ? { filters: [{ name }], optionalServices: BLE } : { acceptAllDevices: true, optionalServices: BLE }),
    spp: () => nav.serial.requestPort(), usb: () => nav.usb.requestDevice({ filters: [{ classCode: 7 }, { classCode: 255 }] })
  };
  const named = { ble: d => d.name || 'Bluetooth', usb: d => d.productName || d.manufacturerName || 'USB', spp: d => { const i = d.getInfo ? d.getInfo() : {}; return i.bluetoothServiceClassId ? 'Bluetooth' : i.usbVendorId ? 'USB' : 'Bluetooth'; } };
  /* devices this page was allowed to use before and which are there now: nothing to choose again */
  async function known(way) { try { return way === 'usb' ? await nav.usb.getDevices() : way === 'spp' ? await nav.serial.getPorts() : way === 'ble' && nav.bluetooth.getDevices ? await nav.bluetooth.getDevices() : []; } catch (e) { return []; } }
  async function add(way) { if (way === 'try') return { way, name: 'Sample printer' }; if (!can[way] || !can[way]()) no('This browser cannot do it'); const d = await ask[way](), name = named[way](d); live[way + name] = d; return { way, name }; }
  async function find(p) {
    const k = p.way + p.name; if (live[k]) return live[k]; const l = await known(p.way), d = l.filter(x => named[p.way](x) === p.name)[0]; return (live[k] = d || await ask[p.way](p.name));
  }
  const send = {
    async ble(d, b, tick) {
      const g = await late(d.gatt.connect(), 15000); try {
        let c = null; for (const s of await late(g.getPrimaryServices(), 15000)) { const l = (await s.getCharacteristics()).filter(x => x.properties.write || x.properties.writeWithoutResponse); if (l.length && (!c || l[0].properties.writeWithoutResponse)) c = c || l.filter(x => x.properties.writeWithoutResponse)[0] || l[0]; }
        if (!c) no('This Bluetooth thing is not a receipt printer'); const quick = c.properties.writeWithoutResponse, put = x => (quick ? c.writeValueWithoutResponse(x) : c.writeValueWithResponse(x));
        let n = 180, i = 0, first = true; while (i < b.length) { try { await late(put(b.slice(i, i + n)), 10000); } catch (e) { if (first && n > 20 && !e.say) { n = n > 100 ? 100 : 20; continue; } throw e; } first = false; i += n; if (quick) await wait(n > 100 ? 15 : 8); tick(Math.min(1, i / b.length)); } await wait(300);
      } finally { try { d.gatt.disconnect(); } catch (e) { } }
    },
    async spp(d, b, tick) { if (!d.writable) await late(d.open({ baudRate: 9600 }), 15000); const w = d.writable.getWriter(); let i = 0; try { await parts(b, 1024, async x => { await late(w.write(x), 20000); i += x.length; tick(i / b.length); }); } finally { try { w.releaseLock(); } catch (e) { } try { await late(d.close(), 5000); } catch (e) { } } },
    async usb(d, b, tick) {
      if (!d.opened) await d.open(); let at = null; if (!d.configuration) await d.selectConfiguration(1);
      d.configuration.interfaces.forEach(f => f.alternates.forEach(a => { const e = a.endpoints.filter(x => x.direction === 'out' && x.type === 'bulk')[0]; if (e && (!at || a.interfaceClass === 7)) at = { f: f.interfaceNumber, a: a.alternateSetting, e: e.endpointNumber }; })); if (!at) no('This USB thing is not a receipt printer');
      await d.claimInterface(at.f); try { if (at.a) await d.selectAlternateInterface(at.f, at.a); let i = 0; await parts(b, 8192, async x => { const r = await late(d.transferOut(at.e, x), 20000); if (r.status !== 'ok') no('The printer did not answer'); i += x.length; tick(i / b.length); }); } finally { try { await d.releaseInterface(at.f); await d.close(); } catch (e) { } }
    }
  };
  /* connect first (the tap counts only for a few seconds), then make the bytes, then send them. Gives the paper back for the sample printer */
  async function print(p, make, tick) { if (p.way === 'try') { const b = await make(); await wait(200); return { paper: root.Print.paperOf(b), bytes: b.length }; } if (!can[p.way]()) no('This browser cannot do it'); const k = p.way + (p.addr || p.name), d = ph ? null : await find(p); let b = await make();
    /* the last print stopped half way: the printer may still be waiting for the rest of a picture. Empty bytes finish it, and a printer that is not waiting skips them */
    if (cut[k]) { const x = new Uint8Array(9216 + b.length); x.set(b, 9216); b = x; }
    try { if (ph) await ph.send(p, b, tick || (() => { })); else await send[p.way](d, b, tick || (() => { })); cut[k] = false; } catch (e) { cut[k] = true; delete live[k]; throw e; } return { bytes: b.length }; }
  /* the phone's own list: Wi-Fi printers near by, paired Bluetooth, what hangs on the cable */
  const near = async (way, tick) => (await ph.near(way, tick)).map(x => ({ way, name: x.name, addr: x.addr, odd: x.odd }));
  /* a printer's number on the shop's own Wi-Fi */
  const number = s => { const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/), [a, b] = m ? [+m[1], +m[2]] : []; return m && m.slice(1).every(v => +v < 256) && (a === 10 || (a === 192 && b === 168) || (a === 172 && b > 15 && b < 32) || (a === 169 && b === 254)) ? m.slice(1).map(Number).join('.') : ''; };
  /* plain words for what went wrong */
  const why = e => (e && e.say) || (/NotFound/.test(e && e.name) ? 'No printer was chosen' : /Security|NotAllowed|Access/.test(e && (e.name + e.message)) ? 'The phone or computer did not allow it' : 'The printer did not answer');
  root.Wire = { can, add, near, number, phone: () => !!ph, print, why, known, named };
})(window);
