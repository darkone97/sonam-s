(() => {
  const DATA = window.SHWETANIL_DATA;
  const STORAGE_CART = "shwetanil_cart_v1";
  const STORAGE_USER = "shwetanil_user_v1";
  const STORAGE_ORDERS = "shwetanil_orders_v1";
  const STORAGE_CMS_BLOGS = "shwetanil_cms_blogs_v1";

  let cart = JSON.parse(localStorage.getItem(STORAGE_CART) || "[]");
  let currentUser = JSON.parse(localStorage.getItem(STORAGE_USER) || "null");
  let orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS) || "[]");
  let customBlogs = JSON.parse(localStorage.getItem(STORAGE_CMS_BLOGS) || "[]");

  const getAllBlogs = () => [...customBlogs, ...DATA.blogPosts];

  const overlay = document.getElementById("overlay");
  const cartDrawer = document.getElementById("cartDrawer");
  const checkoutModal = document.getElementById("checkoutModal");
  const searchModal = document.getElementById("searchModal");
  const blogModal = document.getElementById("blogModal");
  const accountModal = document.getElementById("accountModal");

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  window.closeAllOverlays = function () {
    overlay.classList.remove("open");
    cartDrawer.classList.remove("open");
    checkoutModal.classList.remove("open");
    searchModal.classList.remove("open");
    blogModal.classList.remove("open");
    accountModal.classList.remove("open");
  };

  overlay.addEventListener("click", window.closeAllOverlays);

  // Mobile Nav
  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("navLinks").classList.toggle("open");
  });
  document.querySelectorAll("#navLinks a").forEach((a) => {
    a.addEventListener("click", () => {
      document.getElementById("navLinks").classList.remove("open");
    });
  });

  // 1. Render Products
  function renderProducts() {
    const grid = document.getElementById("productGrid");
    grid.innerHTML = DATA.products
      .map(
        (p) => `
      <article class="product-card">
        <div class="product-img-wrap">
          <img src="${p.image}" alt="${p.name}" />
          <span class="product-badge">${p.badge}</span>
        </div>
        <div class="product-body">
          <div class="product-sub">${p.subtitle}</div>
          <h3>${p.name}</h3>
          <p class="product-desc">${p.description}</p>
          <ul class="product-highlights">
            ${p.highlights.map((h) => `<li>✔ ${h}</li>`).join("")}
          </ul>
          <div class="product-footer">
            <div class="price-wrap">
              <span class="price">₹${p.price}</span>
              <span class="mrp">₹${p.mrp}</span>
            </div>
            <button class="btn btn-navy btn-sm" onclick="addToCart('${p.id}')">Add to Bag</button>
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  // 3. Cart Logic
  function saveCart() {
    localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    renderCart();
  }

  window.addToCart = function (productId) {
    const prod = DATA.products.find((p) => p.id === productId);
    if (!prod) return;
    const existing = cart.find((c) => c.id === productId);
    if (existing) existing.qty += 1;
    else cart.push({ id: prod.id, name: prod.name, price: prod.price, image: prod.image, size: prod.size, qty: 1 });
    saveCart();
    showToast(`Added "${prod.name}" to your bag`);
  };

  window.updateQty = function (productId, delta) {
    const item = cart.find((c) => c.id === productId);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((c) => c.id !== productId);
    saveCart();
  };

  function renderCart() {
    const count = cart.reduce((sum, i) => sum + i.qty, 0);
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    document.getElementById("cartCount").textContent = count;
    document.getElementById("cartTotal").textContent = `₹${total}`;

    const container = document.getElementById("cartItems");
    if (!cart.length) {
      container.innerHTML = `<p style="color:var(--muted); text-align:center; margin-top:2rem;">Your bag is empty. Add a 100ml SHWETANIL bottle (₹300) to begin your ritual.</p>`;
      return;
    }

    container.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div style="flex:1;">
          <strong style="font-size:0.92rem; color:var(--navy); display:block;">${item.name}</strong>
          <small style="color:var(--muted);">${item.size} • ₹${item.price}</small>
        </div>
        <div class="qty-controls">
          <button onclick="updateQty('${item.id}', -1)">−</button>
          <span>${item.qty}</span>
          <button onclick="updateQty('${item.id}', 1)">+</button>
        </div>
      </div>`
      )
      .join("");
  }

  document.getElementById("openCartBtn").addEventListener("click", () => {
    window.closeAllOverlays();
    overlay.classList.add("open");
    cartDrawer.classList.add("open");
  });

  // 4. Checkout (Online UPI or Cash on Delivery)
  let selectedPayMethod = "online";

  function updatePayMethodUI(method) {
    selectedPayMethod = method;
    document.getElementById("payChoiceOnline").classList.toggle("active", method === "online");
    document.getElementById("payChoiceCod").classList.toggle("active", method === "cod");
    document.getElementById("upiPaymentFields").style.display = method === "online" ? "block" : "none";
    document.getElementById("codNotice").style.display = method === "cod" ? "block" : "none";
  }

  document.querySelectorAll('input[name="payMethod"]').forEach((radio) => {
    radio.addEventListener("change", (e) => updatePayMethodUI(e.target.value));
  });

  document.getElementById("checkoutBtn").addEventListener("click", () => {
    if (!cart.length) {
      showToast("Your bag is empty!");
      return;
    }
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    document.getElementById("checkoutAmount").textContent = `₹${total}`;
    document.getElementById("codAmount").textContent = `₹${total}`;
    document.getElementById("upiDeepLink").href =
      `upi://pay?pa=${encodeURIComponent(DATA.brand.upiId)}&pn=${encodeURIComponent(DATA.brand.upiName)}&am=${total}&cu=INR&tn=${encodeURIComponent("SHWETANIL Hair Oil Order")}`;

    if (currentUser) {
      document.getElementById("ordName").value = currentUser.name || "";
    }

    updatePayMethodUI("online");
    document.querySelector('input[name="payMethod"][value="online"]').checked = true;

    window.closeAllOverlays();
    overlay.classList.add("open");
    checkoutModal.classList.add("open");
  });

  window.copyUpiId = function () {
    navigator.clipboard.writeText(DATA.brand.upiId);
    showToast("UPI ID copied: " + DATA.brand.upiId);
  };

  document.getElementById("checkoutForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("ordName").value.trim();
    const phone = document.getElementById("ordPhone").value.trim();
    const address = document.getElementById("ordAddress").value.trim();
    const payLabel = selectedPayMethod === "cod" ? "Cash on Delivery (COD)" : "Online (UPI)";
    const utr =
      selectedPayMethod === "cod"
        ? "Cash on Delivery"
        : document.getElementById("ordUtr").value.trim() || "Will share screenshot";
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

    const orderRecord = {
      id: "SHW-" + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toLocaleDateString(),
      customer: name,
      phone,
      address,
      paymentMethod: payLabel,
      utr,
      total,
      items: cart.map((c) => `${c.name} × ${c.qty}`)
    };
    orders.unshift(orderRecord);
    localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));

    const summary =
      `Hello Sonam! I placed a SHWETANIL order (${orderRecord.id}):%0A` +
      orderRecord.items.map((i) => `• ${i}`).join("%0A") +
      `%0ATotal: ₹${total}%0APayment: ${payLabel}%0AName: ${name}%0APhone: ${phone}%0AAddress: ${address}` +
      (selectedPayMethod === "online" ? `%0AUPI Ref: ${utr}` : "");

    cart = [];
    saveCart();
    window.closeAllOverlays();
    showToast("Order saved! Opening WhatsApp confirmation...");
    window.open(`https://wa.me/${DATA.brand.phoneRaw}?text=${summary}`, "_blank");
  });

  // 5. Lab Report Section
  function renderLabReport() {
    const lab = DATA.labReport;
    const card = document.getElementById("labReportCard");
    const hasFile = Boolean(lab.fileUrl);

    card.innerHTML = `
      <div>
        <div class="lab-status-pill">🧪 ${hasFile ? "Verified Lab Report Available" : "Lab Report Slot Reserved"}</div>
        <h2 style="font-size: clamp(1.9rem, 3.2vw, 2.6rem); color: #fff; margin-bottom: 0.75rem;">${lab.reportTitle}</h2>
        <p style="color: rgba(255,255,255,0.78); margin-bottom: 1.4rem;">
          Transparency is core to SHWETANIL. Once our official lab analysis PDF/image is uploaded, you can inspect and download it directly here.
        </p>
        <div class="lab-checklist">
          ${lab.checks
            .map((c) => `<div class="lab-item"><span>${c.label}</span><strong style="color:var(--gold-light);">${c.value}</strong></div>`)
            .join("")}
        </div>
      </div>
      <div class="lab-dropzone">
        <div style="font-size: 2.4rem; margin-bottom: 0.6rem;">📄</div>
        <h3 style="color: var(--gold-light); font-size: 1.5rem; margin-bottom: 0.4rem;">
          ${hasFile ? "Official Lab Certificate Ready" : "Lab Report Coming Soon"}
        </h3>
        <p style="font-size: 0.88rem; color: rgba(255,255,255,0.72); margin-bottom: 1.2rem;">
          ${
            hasFile
              ? "Click below to view our verified batch purity report."
              : "Space reserved for Sonam's lab report upload (set fileUrl in data.js when ready)."
          }
        </p>
        ${
          hasFile
            ? `<a href="${lab.fileUrl}" target="_blank" class="btn btn-gold btn-sm">View Lab Report ↗</a>`
            : `<a href="#contact" class="btn btn-outline-gold btn-sm">Request Batch Details</a>`
        }
      </div>
    `;
  }

  // 6. Blog & Reader
  function renderBlog() {
    const grid = document.getElementById("blogGrid");
    grid.innerHTML = getAllBlogs()
      .map(
        (post) => `
      <article class="blog-card">
        <div class="blog-meta">
          <span>${post.category}</span>
          <span>${post.readTime}</span>
        </div>
        <h3>${post.title}</h3>
        <p>${post.excerpt}</p>
        <button class="btn btn-navy btn-sm" style="align-self:flex-start; margin-top:auto;" onclick="openBlogPost('${post.id}')">
          Read Article →
        </button>
      </article>`
      )
      .join("");
  }

  window.openBlogPost = function (id) {
    const post = getAllBlogs().find((b) => b.id === id);
    if (!post) return;
    document.getElementById("blogModalTitle").textContent = post.title;
    document.getElementById("blogModalBody").innerHTML = `
      <p style="color:var(--gold-dark); font-weight:600; font-size:0.85rem; margin-bottom:1rem;">${post.category} • ${post.date} • ${post.readTime}</p>
      ${post.content.map((p) => `<p style="margin-bottom:1rem; color:var(--ink);">${p}</p>`).join("")}
      <div style="margin-top:1.5rem; padding-top:1rem; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.9rem; color:var(--muted);">Ready to try the 5-herb blend?</span>
        <button class="btn btn-gold btn-sm" onclick="closeAllOverlays(); addToCart('shwetanil-100ml')">Shop 100ml — ₹300</button>
      </div>
    `;
    window.closeAllOverlays();
    overlay.classList.add("open");
    blogModal.classList.add("open");
  };

  // 7. Search
  document.getElementById("openSearchBtn").addEventListener("click", () => {
    window.closeAllOverlays();
    overlay.classList.add("open");
    searchModal.classList.add("open");
    setTimeout(() => document.getElementById("searchInput").focus(), 100);
    runSearch("");
  });

  function runSearch(query) {
    const q = query.trim().toLowerCase();
    const res = document.getElementById("searchResults");
    const items = [
      ...DATA.products.map((p) => ({ type: "Product", title: `${p.name} — ₹${p.price}`, desc: p.subtitle, action: () => { closeAllOverlays(); location.hash = "#shop"; } })),
      ...DATA.ingredients.map((i) => ({ type: "Ingredient", title: i.name, desc: i.benefit, action: () => { closeAllOverlays(); location.hash = "#about"; } })),
      ...getAllBlogs().map((b) => ({ type: "Blog", title: b.title, desc: b.excerpt, action: () => openBlogPost(b.id) }))
    ].filter((x) => !q || x.title.toLowerCase().includes(q) || x.desc.toLowerCase().includes(q));

    if (!items.length) {
      res.innerHTML = `<p style="color:var(--muted);">No matches found for "${query}".</p>`;
      return;
    }

    res.innerHTML = "";
    items.slice(0, 7).forEach((item) => {
      const btn = document.createElement("button");
      btn.style.cssText = "text-align:left; padding:0.85rem 1rem; border:1px solid var(--border); border-radius:12px; background:var(--cream);";
      btn.innerHTML = `<small style="color:var(--gold-dark); font-weight:700; text-transform:uppercase;">${item.type}</small><strong style="display:block; color:var(--navy);">${item.title}</strong><span style="font-size:0.84rem; color:var(--muted);">${item.desc}</span>`;
      btn.addEventListener("click", item.action);
      res.appendChild(btn);
    });
  }

  document.getElementById("searchInput").addEventListener("input", (e) => runSearch(e.target.value));

  // 8. Contact Form
  document.getElementById("contactForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("cName").value.trim();
    const phone = document.getElementById("cPhone").value.trim();
    const msg = document.getElementById("cMsg").value.trim();
    const status = document.getElementById("contactStatus");

    if (DATA.brand.web3formsKey) {
      status.textContent = "Sending...";
      try {
        const resp = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_key: DATA.brand.web3formsKey, name, phone, message: msg, subject: "SHWETANIL Website Inquiry" })
        });
        if (resp.ok) {
          status.textContent = "✔ Message sent! Sonam will get back to you soon.";
          e.target.reset();
          return;
        }
      } catch (_) {}
    }

    const waText = `Hi Sonam, I am ${name} (${phone}). ${msg}`;
    status.innerHTML = `✔ Ready! <a href="https://wa.me/${DATA.brand.phoneRaw}?text=${encodeURIComponent(waText)}" target="_blank" style="color:var(--gold-dark); text-decoration:underline;">Send directly on WhatsApp ↗</a>`;
    showToast("Message prepared for WhatsApp!");
  });

  // 9. Account & Store CMS Modal
  function updateAccountBtn() {
    document.getElementById("accountBtnLabel").textContent = currentUser ? currentUser.name.split(" ")[0] : "Login";
  }

  function renderAccountModal() {
    const body = document.getElementById("accountModalBody");
    if (!currentUser) {
      body.innerHTML = `
        <form id="loginForm">
          <p style="color:var(--muted); font-size:0.9rem; margin-bottom:1rem;">Sign in to view your SHWETANIL orders or manage blog posts in the Store CMS.</p>
          <div class="form-group"><label>Your Name</label><input type="text" id="loginName" required placeholder="e.g. Sonam / Priya" /></div>
          <div class="form-group"><label>Email or Phone</label><input type="text" id="loginContact" required placeholder="+91 82734 87671" /></div>
          <button type="submit" class="btn btn-navy" style="width:100%;">Continue to Dashboard</button>
        </form>
      `;
      document.getElementById("loginForm").addEventListener("submit", (e) => {
        e.preventDefault();
        currentUser = {
          name: document.getElementById("loginName").value.trim(),
          contact: document.getElementById("loginContact").value.trim()
        };
        localStorage.setItem(STORAGE_USER, JSON.stringify(currentUser));
        updateAccountBtn();
        renderAccountModal();
        showToast("Welcome, " + currentUser.name);
      });
      return;
    }

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem; padding-bottom:0.8rem; border-bottom:1px solid var(--border);">
        <div>
          <strong style="color:var(--navy); font-size:1.1rem;">Hello, ${currentUser.name}</strong>
          <small style="display:block; color:var(--muted);">${currentUser.contact}</small>
        </div>
        <button class="btn btn-outline-gold btn-sm" style="color:var(--navy); border-color:var(--navy);" id="logoutBtn">Logout</button>
      </div>

      <h4 style="color:var(--navy); margin-bottom:0.6rem;">Your Recent Orders (${orders.length})</h4>
      <div style="display:grid; gap:0.6rem; margin-bottom:1.5rem;">
        ${
          orders.length
            ? orders
                .map(
                  (o) => `<div style="padding:0.75rem; border:1px solid var(--border); border-radius:10px; background:var(--cream); font-size:0.86rem;">
                    <strong>${o.id}</strong> • ₹${o.total} • ${o.date} • ${o.paymentMethod || "Online (UPI)"}<br/>
                    <span style="color:var(--muted);">${o.items.join(", ")} (${o.utr})</span>
                  </div>`
                )
                .join("")
            : `<p style="color:var(--muted); font-size:0.88rem;">No orders placed on this device yet.</p>`
        }
      </div>

      <h4 style="color:var(--navy); margin-bottom:0.6rem;">Store CMS — Publish New Blog Post</h4>
      <form id="cmsBlogForm">
        <div class="form-group"><input type="text" id="cmsTitle" required placeholder="Blog Post Title" /></div>
        <div class="form-group"><input type="text" id="cmsCat" required placeholder="Category (e.g. Hair Rituals)" /></div>
        <div class="form-group"><textarea id="cmsBody" rows="3" required placeholder="Write your hair care tip..."></textarea></div>
        <button type="submit" class="btn btn-gold btn-sm">Publish to Blog</button>
      </form>
    `;

    document.getElementById("logoutBtn").addEventListener("click", () => {
      currentUser = null;
      localStorage.removeItem(STORAGE_USER);
      updateAccountBtn();
      renderAccountModal();
    });

    document.getElementById("cmsBlogForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const post = {
        id: "post-" + Date.now(),
        category: document.getElementById("cmsCat").value.trim(),
        title: document.getElementById("cmsTitle").value.trim(),
        readTime: "3 min read",
        date: "2026",
        excerpt: document.getElementById("cmsBody").value.trim().slice(0, 110) + "...",
        content: [document.getElementById("cmsBody").value.trim()]
      };
      customBlogs.unshift(post);
      localStorage.setItem(STORAGE_CMS_BLOGS, JSON.stringify(customBlogs));
      renderBlog();
      e.target.reset();
      showToast("Blog post published!");
    });
  }

  document.getElementById("openAccountBtn").addEventListener("click", () => {
    window.closeAllOverlays();
    renderAccountModal();
    overlay.classList.add("open");
    accountModal.classList.add("open");
  });

  // Boot
  renderProducts();
  renderCart();
  renderLabReport();
  renderBlog();
  updateAccountBtn();
})();
