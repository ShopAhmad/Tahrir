/* تحریر احمد - انتخاب روش تحویل و محاسبه هزینه ارسال */
(() => {
  const STORE_ADDRESS = "اهواز، کوی سیاحی، خیابان فلاح، فرعی سوم، جنب حسینیه بیت سید عرب، لوازم‌التحریر احمد";
  const MAP_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(STORE_ADDRESS);

  let deliveryMethod = "courier";
  let savedCustomerAddress = "";

  const style = document.createElement("style");
  style.textContent = `
    .delivery-choice{background:#f4faf6;border:1px solid #dcebe2;border-radius:14px;padding:14px;margin:12px 0;display:grid;gap:10px}
    .delivery-choice strong{font-size:13px}
    .delivery-choice select{width:100%;border:1px solid #cdded4;border-radius:10px;padding:11px;background:#fff;font:inherit;font-size:13px}
    .delivery-note{font-size:12px;line-height:1.9;color:#526b60;margin:0}
    .delivery-address{display:block;background:#fff;border:1px dashed #9fc9b6;border-radius:10px;padding:10px;font-size:12px;line-height:2}
    .delivery-address a{color:#0f766e;font-weight:800;text-decoration:underline}
    .delivery-fee{display:flex;justify-content:space-between;gap:8px;font-size:12px}
    .delivery-choice [hidden]{display:none!important}
  `;
  document.head.appendChild(style);

  function moneyFa(n) {
    return `${Number(n || 0).toLocaleString("fa-IR")} تومان`;
  }

  function getShippingFee() {
    return deliveryMethod === "pickup" ? 0 : Number(data.shipping || 150000);
  }

  function getSubtotal() {
    return data.products
      .filter(p => cart[p.id])
      .reduce((sum, p) => sum + Number(p.price || 0) * Number(cart[p.id] || 0), 0);
  }

  function choiceMarkup(id) {
    return `
      <div class="delivery-choice" id="${id}">
        <strong>روش دریافت سفارش</strong>
        <select aria-label="روش دریافت سفارش" class="delivery-method-select">
          <option value="courier">ارسال با پیک</option>
          <option value="pickup">تحویل حضوری از فروشگاه</option>
        </select>
        <p class="delivery-note delivery-courier-note">هزینه ارسال با پیک به مبلغ سفارش اضافه می‌شود.</p>
        <div class="delivery-note delivery-pickup-note" hidden>
          <span class="delivery-address">
            <b>آدرس فروشگاه:</b><br>${STORE_ADDRESS}<br>
            <a href="${MAP_URL}" target="_blank" rel="noopener">مشاهده مسیر روی نقشه</a>
          </span>
          <span class="delivery-fee"><b>هزینه تحویل حضوری</b><b>رایگان</b></span>
          <p>پس از آماده‌شدن سفارش، می‌توانید آن را از فروشگاه تحویل بگیرید.</p>
        </div>
      </div>
    `;
  }

  function syncChoiceUI() {
    document.querySelectorAll(".delivery-method-select").forEach(select => {
      select.value = deliveryMethod;
    });
    document.querySelectorAll(".delivery-courier-note").forEach(el => {
      el.hidden = deliveryMethod === "pickup";
    });
    document.querySelectorAll(".delivery-pickup-note").forEach(el => {
      el.hidden = deliveryMethod !== "pickup";
    });

    const addressLabel = document.querySelector('#checkoutForm textarea[name="address"]')?.closest("label");
    const addressInput = document.querySelector('#checkoutForm textarea[name="address"]');

    if (addressLabel && addressInput) {
      if (deliveryMethod === "pickup") {
        if (addressInput.value && addressInput.value !== STORE_ADDRESS) {
          savedCustomerAddress = addressInput.value;
        }
        addressLabel.hidden = true;
        addressInput.required = false;
        addressInput.value = STORE_ADDRESS;
      } else {
        addressLabel.hidden = false;
        addressInput.required = true;
        if (addressInput.value === STORE_ADDRESS) {
          addressInput.value = savedCustomerAddress;
        }
      }
    }

    const fee = getShippingFee();
    const total = getSubtotal() + fee;
    const cartTotal = document.getElementById("cartTotal");
    if (cartTotal) {
      cartTotal.innerHTML = `
        جمع محصولات: ${moneyFa(getSubtotal())}<br>
        روش دریافت: ${deliveryMethod === "pickup" ? "تحویل حضوری" : "ارسال با پیک"}<br>
        هزینه ارسال: ${moneyFa(fee)}
        <strong>مبلغ نهایی: ${moneyFa(total)}</strong>
      `;
    }
  }

  function install() {
    const drawer = document.getElementById("cartDrawer");
    const cartTotal = document.getElementById("cartTotal");
    if (drawer && cartTotal && !document.getElementById("deliveryCartChoice")) {
      cartTotal.insertAdjacentHTML("beforebegin", choiceMarkup("deliveryCartChoice"));
    }

    const form = document.getElementById("checkoutForm");
    if (form && !document.getElementById("deliveryCheckoutChoice")) {
      const firstLabel = form.querySelector("label");
      if (firstLabel) firstLabel.insertAdjacentHTML("beforebegin", choiceMarkup("deliveryCheckoutChoice"));
    }

    document.querySelectorAll(".delivery-method-select").forEach(select => {
      select.addEventListener("change", () => {
        deliveryMethod = select.value === "pickup" ? "pickup" : "courier";
        syncChoiceUI();
      });
    });

    // حفظ محاسبه سبد خرید اصلی و سپس نمایش مبلغ متناسب با روش دریافت
    if (typeof renderCart === "function" && !window.__deliveryRenderWrapped) {
      const originalRenderCart = renderCart;
      renderCart = function() {
        originalRenderCart();
        syncChoiceUI();
      };
      window.__deliveryRenderWrapped = true;
    }

    // پیش از ثبت، هزینه انتخاب‌شده و آدرس صحیح را به کد اصلی سفارش می‌دهیم.
    if (form && typeof form.onsubmit === "function" && !form.__deliverySubmitWrapped) {
      const originalSubmit = form.onsubmit;
      form.onsubmit = async function(event) {
        const previousShipping = data.shipping;
        const addressInput = form.querySelector('textarea[name="address"]');
        const previousAddress = addressInput?.value || "";

        data.shipping = getShippingFee();
        if (addressInput && deliveryMethod === "pickup") {
          addressInput.value = STORE_ADDRESS;
        }

        try {
          return await originalSubmit.call(this, event);
        } finally {
          data.shipping = previousShipping;
          if (addressInput && deliveryMethod === "pickup" && form.isConnected) {
            addressInput.value = previousAddress;
          }
          syncChoiceUI();
        }
      };
      form.__deliverySubmitWrapped = true;
    }

    syncChoiceUI();
    if (typeof renderCart === "function") renderCart();
  }

  // app.js در انتهای صفحه اجرا می‌شود؛ این فایل بعد از آن بارگذاری شود.
  install();
})();
