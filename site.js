/* SHARETOOL v4 – trang chính: kho dụng cụ, combo, đơn thuê và các hiệu ứng chuyển cảnh */
(function () {
  const S = window.ST, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { vnd, esc } = S;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js-rv");
  let CART = (() => { try { return JSON.parse(sessionStorage.getItem("st_cart4")) || []; } catch (e) { return []; } })();
  const saveCart = () => { try { sessionStorage.setItem("st_cart4", JSON.stringify(CART)); } catch (e) {} };
  const inCart = (type, id) => CART.find(l => l.type === type && l.id === id);

  /* ---------- kho dụng cụ, chia theo nhóm ---------- */
  function renderTools() {
    const box = $("#toolGroups"), ts = S.tools();
    const groups = S.CATS.map(c => ({ c, items: ts.filter(t => t.cat === c) })).filter(g => g.items.length);
    const extra = ts.filter(t => !S.CATS.includes(t.cat));
    if (extra.length) groups.push({ c: "Khác", items: extra });
    const span = groups.length >= 3 ? 4 : 6;
    const row = t => {
      const st = S.stock(t.available, t.restock), c = inCart("tool", t.id);
      const pic = t.img || `img/tools/${t.id}.jpg`;
      return `<li><button class="tool-pic" type="button" data-zoom="${esc(pic)}" data-cap="${esc(t.name)}" aria-label="Xem ảnh ${esc(t.name)}"><img src="${esc(pic)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('is-empty');this.remove()"></button><span class="rows__name">${esc(t.name)}</span>
        <p>${esc(t.spec)}. <span class="stock stock--${st.cls}">${st.text}</span></p>
        <span class="rows__value"><span data-assumed>${t.unit === "turn" ? `${vnd(S.perTurn(t.price))}<small class="per"> / lượt</small>` : `${vnd(t.price)}<small class="per"> / ngày</small>`}</span>
        <button class="add ${c ? "is-added" : ""}" type="button" data-add-tool="${t.id}" ${t.available <= 0 ? "disabled" : ""} aria-label="Thêm ${esc(t.name)} vào đơn">${c ? `Đã thêm ${c.qty}` : "Thêm"}</button></span></li>`;
    };
    const html = groups.map((g, i) => `<div class="tool-group span-${span}" data-rv="rise" style="--rv-d:${i * 0.12}s"><h3>${esc(g.c)}</h3><ul class="rows">${g.items.map(row).join("")}</ul></div>`).join("");
    const seen = box.dataset.built;
    box.innerHTML = html; box.dataset.built = "1";
    if (seen) box.querySelectorAll("[data-rv]").forEach(el => el.classList.add("is-in")); else observe(box);
  }

  /* ---------- xem ảnh dụng cụ ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-zoom]"); if (!b) return;
    const d = $("#picView"); if (!d) return;
    d.querySelector("img").src = b.dataset.zoom; d.querySelector("img").alt = b.dataset.cap;
    d.querySelector("figcaption span").textContent = b.dataset.cap;
    d.showModal ? d.showModal() : d.setAttribute("open", "");
  });
  document.addEventListener("click", e => { const d = $("#picView"); if (d && (e.target === d || e.target.closest("[data-close-pic]"))) d.close(); });

  /* ---------- combo ---------- */
  function renderCombos() {
    const box = $("#comboGrid"), cs = S.combos();
    box.innerHTML = cs.map((c, i) => {
      const av = S.comboAvail(c), retail = S.comboRetail(c), inC = inCart("combo", c.id);
      const parts = c.parts.map(p => (p.qty > 1 ? p.qty + " " : "") + (S.tool(p.id)?.name || "")).join(", ");
      const img = (c.img || "img/combo-tronbo.jpg").replace(/combo-(tronbo|vekt|banve|chup)\.svg$/, "combo-$1.jpg");
      return `<article class="combo-card span-4" data-rv="${i % 2 ? "blur" : "zoom"}" style="--rv-d:${(i % 3) * 0.1}s">
        <div class="combo-card__pic"><img src="${esc(img)}" alt="${esc(c.name)}, tranh màu nước" loading="lazy"></div>
        <div class="combo-card__head"><h3>${esc(c.name)}</h3><span class="combo-card__price" data-assumed>${vnd(c.price)}<small> / ngày</small></span></div>
        <p>${esc(c.desc)} Gồm ${esc(parts)}. Thuê ${S.SITE.turnDays} ngày: <b>${vnd(S.perTurn(c.price))}</b>, rẻ hơn thuê lẻ ${vnd((retail - c.price) * S.SITE.turnDays)}.</p>
        <div class="combo-card__foot">
          <span class="stock stock--${av > 0 ? (av <= 2 ? "low" : "ok") : "out"}">${av > 0 ? `Còn ghép được ${av} combo` : "Tạm hết"}${retail > c.price ? `<span class="save">rẻ hơn ${vnd((retail - c.price) * S.SITE.turnDays)}</span>` : ""}</span>
          <button class="add ${inC ? "is-added" : ""}" type="button" data-add-combo="${c.id}" ${av <= 0 ? "disabled" : ""}>${inC ? `Đã thêm ${inC.qty}` : "Thêm combo"}</button>
        </div></article>`;
    }).join("");
    const seen = box.dataset.built; box.dataset.built = "1";
    if (seen) box.querySelectorAll("[data-rv]").forEach(el => el.classList.add("is-in")); else observe(box);
  }

  function renderCompare() {
    const c = S.combo("c-cat"); if (!c) return;
    const buy = S.comboBuy(c);
    if (!$("#cmpPrice")) return;
    $("#cmpPrice").textContent = vnd(c.price);
    if (buy && $("#cmpPct")) $("#cmpPct").textContent = Math.round((1 - c.price * S.SITE.turnDays / buy) * 100) + "%";
  }

  /* ---------- đơn thuê ---------- */
  const turns = () => +$("#f-turns").value || 1;
  function calc() {
    const tn = turns(), place = S.PLACES[$("#f-place").selectedIndex - 1];
    const rent = Math.round(CART.reduce((a, l) => a + (S.line(l)?.price || 0) * l.qty * tn * S.SITE.turnDays, 0));
    const dep = CART.reduce((a, l) => a + (S.line(l)?.deposit || 0) * l.qty, 0);
    const ship = place && place.ship && CART.length ? S.SITE.shipFee : 0;
    const from = $("#f-from").value, to = from ? S.addDays(tn * S.SITE.turnDays, from) : "";
    return { tn, rent, dep, ship, from, to, place };
  }
  function renderOrder() {
    const c = calc();
    $("#orderLines").innerHTML = CART.length ? CART.map((l, i) => {
      const f = S.line(l); if (!f) return "";
      return `<li><span>${esc(f.name)}</span><span>${vnd(f.price * l.qty * c.tn * S.SITE.turnDays)}</span>
        <small>${f.unit === "turn" ? `${vnd(S.perTurn(f.price))} / lượt` : `${vnd(f.price)} / ngày`} × ${l.qty} × ${f.unit === "turn" ? c.tn : c.tn * S.SITE.turnDays} ${f.unit === "turn" ? "lượt" : "ngày"}</small>
        <span class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="Bớt một ${esc(f.name)}">−</button><button type="button" data-q="${i}" data-d="1" aria-label="Thêm một ${esc(f.name)}">+</button></span></li>`;
    }).join("") : `<li><span>Đơn chưa có món nào. Chọn ở <a class="link" href="#kho">kho dụng cụ</a> hoặc <a class="link" href="#combo">combo</a>.</span></li>`;
    $("#orderSum").innerHTML = `
      <dt>Thời gian</dt><dd>${c.from ? `${S.date(c.from)} đến ${S.date(c.to)}` : `${c.tn * S.SITE.turnDays} ngày`}</dd>
      <dt>Tiền thuê</dt><dd>${vnd(c.rent)}</dd>
      ${c.ship ? `<dt>Phí giao tận phòng</dt><dd>${vnd(c.ship)}</dd>` : ""}
      <dt>Tiền cọc, hoàn lại khi trả</dt><dd>${vnd(c.dep)}</dd>
      <dt>Trả khi nhận đồ</dt><dd class="order__total">${vnd(c.rent + c.dep + c.ship)}</dd>`;
    const n = CART.reduce((a, l) => a + l.qty, 0), badge = $("[data-cart-n]");
    if (badge) { badge.hidden = !n; badge.textContent = n || ""; }
  }
  function refresh() { CART = CART.filter(l => S.line(l)); saveCart(); renderTools(); renderCombos(); renderCompare(); renderOrder(); }
  const say = t => { $("#bookForm [data-form-status]").textContent = t; };
  function add(type, id) {
    const trial = CART.map(l => ({ ...l })), ex = trial.find(l => l.type === type && l.id === id);
    if (ex) ex.qty++; else trial.push({ type, id, qty: 1 });
    const name = S.line({ type, id }).name;
    if (!S.fits(trial)) { say(`Kho không còn đủ ${name}.`); return; }
    CART = trial; refresh(); say(`Đã thêm ${name} vào đơn thuê.`);
    const b = $("[data-cart-n]"); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  }


  document.addEventListener("click", e => {
    const a = e.target.closest("[data-add-tool]"); if (a) { add("tool", a.dataset.addTool); return; }
    const b = e.target.closest("[data-add-combo]"); if (b) { add("combo", b.dataset.addCombo); return; }
    const q = e.target.closest("[data-q]");
    if (q) {
      const trial = CART.map(l => ({ ...l })), i = +q.dataset.q; trial[i].qty += +q.dataset.d;
      if (trial[i].qty <= 0) trial.splice(i, 1); else if (!S.fits(trial)) { say("Kho không còn đủ để tăng số lượng."); return; }
      CART = trial; refresh();
    }
  });

  const form = $("#bookForm");
  $("#f-turns").innerHTML = [...Array(S.SITE.maxTurns)].map((_, i) => `<option value="${i + 1}">${i + 1} lượt, ${(i + 1) * S.SITE.turnDays} ngày</option>`).join("");
  $("#f-place").innerHTML += S.PLACES.map(p => `<option>${esc(p.name)}</option>`).join("");
  $("#f-from").min = S.addDays(0); $("#f-from").value = S.addDays(0);
  form.addEventListener("input", renderOrder); form.addEventListener("change", renderOrder);
  form.addEventListener("submit", e => {
    if (!form.checkValidity()) return;
    e.preventDefault();
    if (!CART.length) { setTimeout(() => say("Đơn chưa có món nào. Thêm dụng cụ hoặc combo trước khi gửi."), 0); return; }
    if (!S.fits(CART)) { setTimeout(() => say("Một số món vừa hết. Giảm số lượng trong đơn rồi gửi lại."), 0); refresh(); return; }
    const c = calc();
    const o = { id: S.uid(), created: new Date().toISOString(), lines: CART.map(l => ({ ...l, name: S.line(l).name, price: S.line(l).price })),
      turns: c.tn, from: c.from, to: c.to, place: c.place.name, rent: c.rent, deposit: c.dep, ship: c.ship,
      name: $("#f-name").value.trim(), phone: $("#f-zalo").value.trim(), status: "Mới" };
    S.reload(); S.db.orders.unshift(o);
    if (!S.save()) { setTimeout(() => say("Chưa ghi được đơn vì bộ nhớ trình duyệt đã đầy. Nhắn Zalo cho SHARETOOL để đặt."), 0); return; }
    /* system.js kiểm tra ô sau trình nghe này: đợi nó xong rồi mới xoá form và báo đã ghi đơn */
    setTimeout(() => {
      CART = []; form.reset(); $("#f-from").value = S.addDays(0); refresh();
      say(`Đơn thuê ${o.id.toUpperCase()} đã được ghi lại. SHARETOOL nhắn Zalo số ${o.phone} trong vòng 2 giờ. Trả đồ muộn nhất ngày ${S.date(o.to)}.`);
    }, 0);
  });

  /* ---------- hiện dần khi cuộn tới ---------- */
  let io;
  function observe(root) {
    const els = (root || document).querySelectorAll("[data-rv]:not(.is-in)");
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(el => el.classList.add("is-in")); return; }
    io = io || new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(el => io.observe(el));
  }

  /* ---------- ảnh trang bìa trôi chậm hơn chữ ---------- */
  const px = $("[data-parallax]");
  if (px && !reduce) {
    let ticking = false;
    addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { const y = Math.min(scrollY, innerHeight); px.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(${1 + y / innerHeight * 0.06})`; ticking = false; });
    }, { passive: true });
  }

  /* ---------- chuyển cảnh: hai dòng nước màu trộn vào nhau, mỗi mục một cặp màu ---------- */
  const NAMES = { kho: "Kho dụng cụ", combo: "Combo", "phan-hoi": "Phản hồi", "cach-thue": "Cách thuê", "dat-thue": "Đơn thuê", "hoi-dap": "Hỏi đáp", top: "SHARETOOL", contact: "Đặt thuê" };
  const BLUE = "#6aa6dc", GREEN = "#8cc46a", ORANGE = "#f3a85a", ROSE = "#ee8f8a", OCHRE = "#e9c55c", TEAL = "#6cc2b4";
  const MIX = {
    kho: [[BLUE, 18, 28], [GREEN, 78, 38], [ORANGE, 48, 86]],
    combo: [[ORANGE, 0, 0], [GREEN, 82, 22], [BLUE, 20, 82]],
    "phan-hoi": [[ROSE, 24, 30], [OCHRE, 72, 72], [TEAL, 80, 18]],
    "cach-thue": [[GREEN, 12, 70], [BLUE, 60, 18], [ORANGE, 88, 78]],
    "dat-thue": [[TEAL, 30, 20], [ORANGE, 70, 60], [ROSE, 20, 88]],
    "hoi-dap": [[BLUE, 0, 0], [OCHRE, 15, 85], [GREEN, 85, 15]],
    top: [[GREEN, 25, 25], [BLUE, 75, 30], [OCHRE, 50, 85]],
    contact: [[ORANGE, 20, 30], [ROSE, 80, 40], [GREEN, 50, 85]]
  };
  const wc = $(".st-wc"), blobs = wc ? [...wc.querySelectorAll("i")] : [];
  let busy = false;
  function land(target, id) {
    target.scrollIntoView({ behavior: "instant", block: "start" });
    history.replaceState(null, "", "#" + id);
    target.querySelectorAll("[data-rv]").forEach(el => el.classList.add("is-in"));
    const f = target.querySelector("h2, h1"); if (f) { f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); }
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || reduce || busy || !wc) return;
    const id = a.getAttribute("href").slice(1), target = id && document.getElementById(id);
    if (!target || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); busy = true;
    const toggle = $(".nav__toggle"); if (toggle && toggle.getAttribute("aria-expanded") === "true") toggle.click();
    const mix = MIX[id] || MIX.kho;
    blobs.forEach((el, i) => { if (mix[i]) el.style.setProperty("--c", mix[i][0]); });
    wc.classList.remove("is-on"); void wc.offsetWidth; wc.classList.add("is-on");
    /* hai dòng màu gặp nhau và phủ kín màn hình ở giữa hiệu ứng: chuyển tới phần mới đúng lúc đó */
    setTimeout(() => land(target, id), 800);
    setTimeout(() => { wc.classList.remove("is-on"); busy = false; }, 1650);
  });

  $$("[data-zalo]").forEach(a => a.href = /^https?:/.test(S.SITE.zalo) ? S.SITE.zalo : `https://zalo.me/${S.SITE.zalo}`);
  refresh(); observe();
  addEventListener("storage", e => { if (e.key === S.KEY) { S.reload(); refresh(); } });
})();
