/* SHARETOOL – dữ liệu và tính toán dùng chung cho trang chính (index.html) và trang quản trị (quan-tri.html).
   Dữ liệu lưu trong localStorage của trình duyệt. Muốn dùng chung giữa nhiều máy: thay Store.load / Store.save
   bằng Firebase hoặc một máy chủ, phần còn lại giữ nguyên. */
(function () {
  const SITE = {
    zalo: "https://zaloapp.com/qr/p/1ossrv585rp6g",  // link Zalo nhận đơn (link danh thiếp hoặc số điện thoại)
    adminPassword: "sharetool2026",
    turnDays: 3,                   // một lượt thuê = 3 ngày
    maxTurns: 4,
    shipFee: 10000,                // phí giao tận phòng
    lowStock: 2
  };
  const PLACES = [
    { name: "Sảnh KTX khu A, ĐHQG TP.HCM", ship: false },
    { name: "Sảnh KTX khu B, ĐHQG TP.HCM", ship: false },
    { name: "ĐH Bách khoa, cơ sở Lý Thường Kiệt", ship: false },
    { name: "Giao tận phòng KTX hoặc phòng trọ", ship: true }
  ];
  const CATS = ["Cắt và dán mô hình", "Vẽ kỹ thuật và kiến trúc", "Chụp ảnh mô hình"];

  /* Ảnh minh hoạ tạm (Unsplash), thay bằng ảnh chụp thật của SHARETOOL khi có */
  const PHOTOS = {
    hero:   { id: "photo-1738441639602-f6f2ff69a814", by: "Zach Camp", page: "https://unsplash.com/photos/a-green-cutting-mat-with-a-knife-and-a-pair-of-scissors-X1_817kEr48", alt: "Tấm lót cắt màu xanh có lưới, dao rọc và kéo đặt trên đó" },
    dao:    { id: "photo-1775938328020-1221e7e7ce8e", by: "Kedibone Isaac Makhumisane", page: "https://unsplash.com/photos/a-black-utility-knife-with-orange-accents-N6s_EQqO-C0", alt: "Dao rọc thân đen, chi tiết màu cam" },
    tamlot: { id: "photo-1743940185047-c1176f484664", by: "Rodrigo Araya", page: "https://unsplash.com/photos/a-green-grid-cutting-mat-with-white-lines-Lk3SKwvGs-w", alt: "Tấm lót cắt màu xanh với các đường lưới trắng" },
    thep:   { id: "photo-1789369136673-1d585b2cfa62", by: "Joachim Schnürle", page: "https://unsplash.com/photos/protractor-and-ruler-on-paper-du-ha_RgsN4", alt: "Thước kim loại và thước đo góc trên tờ giấy trắng" },
    keo:    { id: "photo-1775519686043-c177c2f12049", by: "Eric Stoynov", page: "https://unsplash.com/photos/hands-using-a-hot-glue-gun-on-an-orange-object-Q0F2oU26XG8", alt: "Tay cầm súng bắn keo nóng dán một chi tiết màu cam" },
    thuocT: { id: "photo-1662137263017-61395f6b6213", by: "Michael Myers", page: "https://unsplash.com/photos/diagram-engineering-drawing-pM8nxF7iW8I", alt: "Bản vẽ kỹ thuật trên bàn vẽ" },
    model:  { id: "photo-1772340163600-ae81082b02df", by: "Osmany M Leyva Aldana", page: "https://unsplash.com/photos/a-complex-cardboard-and-wood-architectural-model-CYE6DtHi4s4", alt: "Mô hình kiến trúc làm bằng bìa cứng và gỗ" },
    cat:    { id: "photo-1771440047967-710d191cae97", by: "Darien Attridge", page: "https://unsplash.com/photos/hands-using-a-craft-knife-to-cut-red-material-3crAKGsJ8pw", alt: "Tay dùng dao rọc cắt một tấm vật liệu màu đỏ" },
    ban:    { id: "photo-1776278798339-1c2c26dc9834", by: "Compagnons", page: "https://unsplash.com/photos/a-crafting-table-with-tools-and-supplies-TBtmHyW0R-w", alt: "Bàn làm thủ công với dụng cụ và vật liệu" },
    mohinh: { id: "photo-1653164579768-ea97833b3b03", by: "Fernando Andrade", page: "https://unsplash.com/photos/a-model-of-a-building-on-a-white-surface-XjNnftIsI-g", alt: "Mô hình một toà nhà đặt trên mặt bàn trắng" },
    matban: { id: "photo-1785740197239-b8cd838deba1", by: "Behnam Norouzi", page: "https://unsplash.com/photos/green-desk-mat-with-white-grid-and-rulers-7V04KKUgr0Q", alt: "Tấm lót cắt màu xanh có lưới trắng, đặt kèm thước" },
    lammh:  { id: "photo-1772442198907-765685249ea4", by: "GN Group", page: "https://unsplash.com/photos/man-working-on-architectural-model-at-desk-WUY0W2RSiBw", alt: "Người đang làm mô hình kiến trúc tại bàn" }
  };
  const img = (key, w) => PHOTOS[key] ? `https://images.unsplash.com/${PHOTOS[key].id}?auto=format&fit=crop&w=${w || 1600}&q=78` : "";

  const KEY = "sharetool_v6";
  /* ngày theo giờ máy người dùng (không dùng giờ UTC, để 6 giờ sáng ở Việt Nam vẫn là đúng ngày) */
  const addDays = (n, from) => {
    const d = from ? new Date(from + "T12:00:00") : new Date(); d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  function seed() {
    // 14 món lẻ và 6 combo. Giá lưu theo NGÀY (đ/ngày), một lượt thuê = 3 ngày. Giá thuê lẻ 10.000–20.000đ/ngày, bình quân kho 5 món chính ≈ 15.000đ/ngày (Excel tài chính, Bài tập 5). Giá mua và số lượng 5 món chính khớp Excel kho.
    const TURN10 = 10000 / 3;
    const T = (id, name, cat, spec, price, deposit, buy, total, available, restock) => ({ id, name, cat, spec, price, deposit, buy, total, available, restock: restock || "", hidden: false, image: "", unit: price === TURN10 ? "turn" : "day" });
    return {
      tools: [
        T("dao-roc", "Dao rọc Olfa A-1", "Cắt và dán mô hình", "Lưỡi 9 mm, thay lưỡi mới mỗi lượt", 13000, 100000, 180000, 10, 6),
        T("tam-lot", "Tấm lót cắt A3", "Cắt và dán mô hình", "Tự liền vết cắt, lưới đo 1 cm", 16000, 100000, 200000, 9, 5),
        T("thuoc-thep", "Thước thép 60 cm", "Cắt và dán mô hình", "Tì dao khi cắt thẳng", 14000, 100000, 190300, 8, 4),
        T("sung-keo", "Súng bắn keo 60W", "Cắt và dán mô hình", "Kèm 2 thỏi keo nến 11 mm", 20000, 150000, 242000, 8, 3),
        T("nhip", "Nhíp và kẹp gắp", "Cắt và dán mô hình", "Gắp chi tiết nhỏ, giữ khi dán", TURN10, 50000, 60000, 5, 5),
        T("thuoc-t", "Thước T 60 cm", "Vẽ kỹ thuật và kiến trúc", "Kẻ đường song song trên bảng vẽ", 12000, 100000, 120000, 10, 7),
        T("e-ke", "Ê-ke bộ 2 cây", "Vẽ kỹ thuật và kiến trúc", "Góc 45° và 60°", TURN10, 50000, 70000, 5, 5),
        T("compa", "Compa kỹ thuật", "Vẽ kỹ thuật và kiến trúc", "Có đầu nối bút kim", TURN10, 50000, 90000, 5, 4),
        T("thuoc-ty-le", "Thước tỷ lệ 3 cạnh", "Vẽ kỹ thuật và kiến trúc", "6 tỷ lệ từ 1:20 đến 1:500", TURN10, 50000, 85000, 5, 5),
        T("but-kim", "Bộ bút kim 0.1 đến 0.8", "Vẽ kỹ thuật và kiến trúc", "6 cây, đã thử mực", TURN10, 100000, 250000, 5, 2),
        T("thuoc-cong", "Bộ thước cong 3 cây", "Vẽ kỹ thuật và kiến trúc", "Vẽ đường cong mềm", TURN10, 50000, 65000, 5, 5),
        T("den-led", "Đèn LED kẹp bàn", "Chụp ảnh mô hình", "3 mức sáng, kẹp mép bàn", TURN10, 100000, 220000, 5, 4),
        T("tripod", "Tripod điện thoại", "Chụp ảnh mô hình", "Cao 25 đến 60 cm, kẹp điện thoại", TURN10, 100000, 150000, 5, 5),
        T("nen-chup", "Tấm nền chụp trắng", "Chụp ảnh mô hình", "Nền uốn cong A2, không đổ bóng góc", TURN10, 50000, 80000, 5, 0, addDays(2))
      ],
      combos: [
        { id: "c-cat", name: "Combo cắt mô hình", img: "img/combo-cat.jpg", desc: "Cắt formex, bìa cứng cho mô hình.", parts: [{ id: "dao-roc", qty: 1 }, { id: "tam-lot", qty: 1 }, { id: "thuoc-thep", qty: 1 }], price: 39000, hidden: false },
        { id: "c-dan", name: "Combo dán mô hình", img: "img/combo-dan.jpg", desc: "Dán chi tiết mà keo nóng không dính bàn.", parts: [{ id: "sung-keo", qty: 1 }, { id: "tam-lot", qty: 1 }, { id: "nhip", qty: 1 }], price: 35000, hidden: false },
        { id: "c-tron", name: "Combo mô hình trọn bộ", img: "img/combo-tronbo.jpg", desc: "Cắt, dán và lắp xong một mô hình đồ án.", parts: [{ id: "dao-roc", qty: 1 }, { id: "tam-lot", qty: 1 }, { id: "thuoc-thep", qty: 1 }, { id: "sung-keo", qty: 1 }, { id: "nhip", qty: 1 }], price: 60000, hidden: false },
        { id: "c-vekt", name: "Combo vẽ kỹ thuật", img: "img/combo-vekt.jpg", desc: "Cho bài vẽ chi tiết máy và bản vẽ lắp.", parts: [{ id: "thuoc-t", qty: 1 }, { id: "e-ke", qty: 1 }, { id: "compa", qty: 1 }, { id: "thuoc-ty-le", qty: 1 }], price: 20000, hidden: false },
        { id: "c-banve", name: "Combo bản vẽ kiến trúc", img: "img/combo-banve.jpg", desc: "Mặt bằng, mặt đứng, mặt cắt bằng bút kim.", parts: [{ id: "thuoc-t", qty: 1 }, { id: "but-kim", qty: 1 }, { id: "thuoc-ty-le", qty: 1 }, { id: "thuoc-cong", qty: 1 }], price: 20000, hidden: false },
        { id: "c-chup", name: "Combo chụp mô hình", img: "img/combo-chup.jpg", desc: "Chụp mô hình nộp bài, sáng đều và không bóng.", parts: [{ id: "tripod", qty: 1 }, { id: "den-led", qty: 1 }, { id: "nen-chup", qty: 1 }], price: 9000, hidden: false }
      ],
      orders: []
    };
  }
  const Store = {
    load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.tools) return d; } catch (e) {} return seed(); },
    save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }
  };

  const ST = {
    SITE, PLACES, CATS, PHOTOS, img, KEY, seed, Store, addDays,
    db: Store.load(),
    save() { return Store.save(this.db); },
    reload() { this.db = Store.load(); },
    vnd: n => new Intl.NumberFormat("vi-VN").format(Math.round(n || 0)) + "đ",
    esc: s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    date: s => s ? s.split("-").reverse().join("/") : "",
    uid: () => Math.random().toString(36).slice(2, 8),
    perTurn: p => Math.round(p * SITE.turnDays),
    tool(id) { return this.db.tools.find(t => t.id === id); },
    combo(id) { return this.db.combos.find(c => c.id === id); },
    tools() { return this.db.tools.filter(t => !t.hidden); },
    combos() { return this.db.combos.filter(c => !c.hidden); },
    comboAvail(c) { if (!c.parts.length) return 0; return Math.min(...c.parts.map(p => { const t = this.tool(p.id); return t && !t.hidden ? Math.floor(t.available / p.qty) : 0; })); },
    comboRetail(c) { return c.parts.reduce((a, p) => a + (this.tool(p.id)?.price || 0) * p.qty, 0); },
    comboBuy(c) { return c.parts.reduce((a, p) => a + (this.tool(p.id)?.buy || 0) * p.qty, 0); },
    comboDeposit(c) { return c.parts.reduce((a, p) => a + (this.tool(p.id)?.deposit || 0) * p.qty, 0); },
    line(l) {
      if (l.type === "tool") { const t = this.tool(l.id); return t && { name: t.name, price: t.price, deposit: t.deposit, unit: t.unit }; }
      const c = this.combo(l.id); return c && { name: c.name, price: c.price, deposit: this.comboDeposit(c) };
    },
    need(lines) {
      const n = {};
      lines.forEach(l => {
        if (l.type === "tool") n[l.id] = (n[l.id] || 0) + l.qty;
        else { const c = this.combo(l.id); c && c.parts.forEach(p => n[p.id] = (n[p.id] || 0) + p.qty * l.qty); }
      });
      return n;
    },
    fits(lines) { return Object.entries(this.need(lines)).every(([id, q]) => this.tool(id) && this.tool(id).available >= q); },
    stock(avail, restock) {
      if (avail <= 0) return { cls: "out", text: restock ? `Hết, có lại ${this.date(restock)}` : "Tạm hết" };
      if (avail <= SITE.lowStock) return { cls: "low", text: `Còn ${avail} cái` };
      return { cls: "ok", text: `Còn ${avail} cái` };
    }
  };
  window.ST = ST;
})();
