// The case: who is in it, and where each scene sends the player next.
(() => {
  // ---- Change these when the real places are chosen ----
  // One or two words, with at most 12 different letters.
  Echo.NEXT = { lobby: 'STOREFRONT', shop: 'OFFICE', office: 'DINING ROOM', dinner: 'WASHROOM' };

  Echo.PEOPLE = [
    ['anya', 'Anya Dhar', 'Vikram’s sister. They ran the shop together.'],
    ['leela', 'Leela Nair', 'Collector. Bought from Vikram for years.'],
    ['sameer', 'Sameer Kohli', 'Rival dealer. Lost a big sale to Vikram last month.'],
    ['rohan', 'Rohan Mehta', 'Vikram’s driver for nine years.'],
    ['kabir', 'Kabir Sen', 'Restorer. Works in the back room of the shop.'],
    ['nandini', 'Nandini Rao', 'Accountant. Kept the shop’s books.']
  ];

  // The ending, locked. Only the right name opens it, so the answer isn't written anywhere in this code.
  const SEALED = [
    ['y/nhY4YJ84fv+fz2yBQ3Zg==', '7aPX01gCwuYMRoyN', 'plMLmN3AOlIIYQM/QKmB6CCEThMb5yh1rnCIDZP9v1ovyWTbw73jf+bRoO2GLwWmJjSZbjO3Vdka/xZqpQv/b8u8TXZjYFx2/0LTC01CDL84J9Aaw58lagu/4wuewJPP3zXYgvdpjoMnMehgLdPNLcy0BcS16whE2hwLxvpMfQNK0CpAIhbgSp2VRWGDJj/RabycvQlPAqqwampdeKk8azA9M5ALXUDJ9pa/JHozihRRsS0/Y5nFyOQn9VZVy/RpWVQ4pgY6tAn0IJjcxF7ThsfrqehgZrh+i9ZCboA3NsKYrdj7Qn0JaYan+Fvqe2FS17kKJHbrokyt3bd4K3OSazw20zEwmrY4h+r7Z34ghbvANyiySlIShpGBzOy8MHKi6M8xRUyIsKTRfNxGmsT2lcz0XUkZBaiPMZUhVaKazVhCNopRlPyEsMppUppijhLEygaA918ADRISgnQqcA17BFSKxKWwy9nrz79Q/7FLdqsOQX1xqT3xy0ViK323IZjimSv4oFKkaxik43M3GGvBfdExhSL6lFVUGpibBwYA0I2uvC5YgpblGgYcNA+J8rWZo+WEiCeHsgcUiP5xT2YPsyiZXxV0hYmjeWJ6HjFjtkzxkyPJnzSfTKP4ijwOZ5/7uxpmgSpebameW2zDeB6llA=='],
    ['mgLXrZ4MfnrKsh+t0Gtg4w==', '2XNfN9ydPJPgmMPn', 'uGMM/IYFUyRbtlDfNSJl7NRrZ54YSgQbqMW1tp92SsK3nCawnlJX1avDAemolOeGQWkHX7UdqEEZI+23oletwyMyBC+fKH7Jr/+QcNcc4m9xLtPOBQuPR9V05iWdpu1BNz18E2y4U4Rs0nA8O3kjK/5pjeyAZ+oBNtyQJ97OBRG/NxakojkcRjqmZE2wX+bj9D9DTp/RdMnpdDujoSC2ePOymZPFDXGLynpC3ENnSrLqwz5+HtjALXUq2PU8g898ewfNl1H1cm4uB9mysA1au3OFnjFd/idzDXcsDn9agxOs5JA+AMqxn6S+726g8VSQ56vhOujFn+f5ZvsIE43H8L7ONdx0828T0b2GbgNPmIe9C6mb7ZcomjSoMgWvxj/XC4KErutvOx2BtxGmVb7pi6Zg64pfTzZ7BhOP22GFrqKdQLyA70jjWBjx2KQ3EZMUUS8V7CKCB+HxIdy2WSVUTm6uXlAB3hOVRCb4P006D/d4WrU2eSSQ0e2PUz/I5m5/IyVhSnH0ZqTV5NG3PLuNiOby+j1L54HR8XlwUPD+0cHQii4WsCZhUr/WoMu6VYuR0usF1NodvOfW7CMfafuSCNNdul4PmHzWLq+tS8xFCyojEdOX0Bh+/Dnt3gF4ZqdKNdVvJ4YR4oorNGkfn8u1WQ==']
  ];
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  Echo.unseal = async name => { // the ending as text, or null for a wrong name
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(name), 'PBKDF2', false, ['deriveKey']);
    for (const [salt, iv, text] of SEALED) try {
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: 300000 }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, key, bytes(text)));
    } catch (e) {}
    return null;
  };

  // The player's own list of suspects. Crossed-out names are kept on this phone, from scene to scene.
  const KEY = 'echoes-crossed'; let out = [];
  try { out = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  Echo.suspects = list => {
    list.replaceChildren(...Echo.PEOPLE.map(([id, name, about]) => {
      const li = document.createElement('li'), p = document.createElement('button'), w = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small');
      p.className = 'person'; p.setAttribute('aria-pressed', out.includes(id)); p.setAttribute('aria-label', 'Cross out ' + name); b.textContent = name; s.textContent = about; w.append(b, s); p.append(w); li.append(p);
      p.onclick = () => { out = out.includes(id) ? out.filter(i => i !== id) : [...out, id]; p.setAttribute('aria-pressed', out.includes(id)); try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) {} };
      return li;
    }));
  };
})();
