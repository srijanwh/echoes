// The case: who is in it, and where each scene sends the player next.
(() => {
  // ---- Change these when the real places are chosen ----
  // One word, or two joined together, with at most 12 different letters.
  Echo.NEXT = { dinner: 'WASHROOM' };

  Echo.PEOPLE = [
    ['anya', 'Anya Dhar', 'Vikram’s sister. They ran the shop together.'],
    ['leela', 'Leela Nair', 'Collector. Bought from Vikram for years.'],
    ['sameer', 'Sameer Kohli', 'Rival dealer. Lost a big sale to Vikram last month.'],
    ['rohan', 'Rohan Mehta', 'Vikram’s driver for nine years.'],
    ['kabir', 'Kabir Sen', 'Restorer. Works in the back room of the shop.'],
    ['nandini', 'Nandini Rao', 'Accountant. Kept the shop’s books.']
  ];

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
