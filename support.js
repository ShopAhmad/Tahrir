/* پشتیبانی آنلاین تحریر احمد - افزونه مستقل */
(() => {
  if (window.__ahmadSupportLoaded) return;
  window.__ahmadSupportLoaded = true;

  const $ = (s, root = document) => root.querySelector(s);
  const escSupport = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
  let customerSession = null;

  const style = document.createElement('style');
  style.textContent = `
    .support-entry{margin:0 7% 65px;padding:26px 30px;background:#eaf6f0;border:1px solid #d6ebe1;border-radius:20px;display:flex;align-items:center;justify-content:space-between;gap:20px}
    .support-entry h2{margin:7px 0;font-size:21px}.support-entry p{margin:0;color:#6d7e7c;font-size:13px;line-height:1.9}
    .support-modal{width:min(620px,calc(100% - 24px))}
    .support-chat-head{display:flex;align-items:center;justify-content:space-between;margin:16px 0 10px}
    .support-messages,.support-thread{display:grid;gap:10px;max-height:340px;overflow:auto;padding:12px;background:#f7faf8;border:1px solid #e6ebe6;border-radius:14px}
    .support-message{max-width:88%;padding:10px 12px;border-radius:13px;font-size:13px;line-height:1.8;overflow-wrap:anywhere}
    .support-message small{display:block;color:#63736e;font-size:10px;margin-bottom:3px}
    .support-message p{margin:0;white-space:pre-wrap}
    .support-customer{justify-self:start;background:#e4f3eb}.support-admin{justify-self:end;background:#e9f0ff}
    .support-empty{padding:18px;text-align:center;color:#6d7e7c;font-size:12px}
    .support-send-form,.support-reply-form{display:grid;gap:10px;margin-top:12px}
    .support-send-form textarea,.support-reply-form textarea{width:100%;border:1px solid #e6ebe6;border-radius:11px;padding:11px;resize:vertical;font:inherit;font-size:13px}
    .admin-support-card{border:1px solid #e6ebe6;border-radius:15px;padding:14px;margin:12px 0;background:#fff}
    .admin-support-card h4{margin:0 0 5px;font-size:13px;overflow-wrap:anywhere}
    .admin-support-card .support-thread{max-height:280px;margin:10px 0}
    @media(max-width:600px){.support-entry{margin:0 5% 42px;padding:21px;align-items:stretch;flex-direction:column}.support-entry h2{font-size:18px}.support-message{max-width:95%}}
  `;
  document.head.appendChild(style);

  function addInterface() {
    if (!$('#supportModal')) {
      const how = $('#how');
      if (how) {
        how.insertAdjacentHTML('afterend', `
          <section class="support-entry" id="supportEntry">
            <div><span class="eyebrow">پشتیبانی آنلاین</span>
              <h2>سؤالی درباره سفارش داری؟</h2>
              <p>با کد سفارش و شماره موبایل، مستقیم با پشتیبانی گفتگو کن.</p>
            </div>
            <button class="primary" id="openSupport" type="button">ورود به پشتیبانی</button>
          </section>
        `);
      }

      document.body.insertAdjacentHTML('beforeend', `
        <section class="modal support-modal" id="supportModal">
          <button class="modal-close" data-support-close type="button">×</button>
          <span class="eyebrow">پشتیبانی تحریر احمد</span>
          <h2>گفتگو درباره سفارش</h2>
          <p class="muted">کد سفارش و همان شماره موبایلی را وارد کن که هنگام ثبت سفارش نوشته‌ای.</p>
          <form id="supportAccessForm">
            <label>کد سفارش (شناسه سفارش)
              <input id="supportOrderId" name="orderId" required placeholder="شناسه سفارش را وارد کن" dir="ltr">
            </label>
            <label>شماره موبایل
              <input id="supportPhone" name="phone" required inputmode="tel" placeholder="مثلاً 09123456789" dir="ltr">
            </label>
            <button class="primary full" type="submit">ورود به گفتگو</button>
          </form>
          <div id="supportChat" hidden>
            <div class="support-chat-head"><strong>گفتگوی پشتیبانی</strong>
              <button class="text-btn" type="button" id="supportChangeOrder">تغییر سفارش</button>
            </div>
            <div id="supportMessages" class="support-messages"></div>
            <form id="supportMessageForm" class="support-send-form">
              <textarea name="message" rows="3" maxlength="2000" required placeholder="پیام خود را بنویس..."></textarea>
              <button class="primary full" type="submit">ارسال پیام</button>
            </form>
          </div>
        </section>
      `);
    }

    if ($('#ordersAdmin') && !$('#supportAdmin')) {
      const ordersTab = $('[data-tab="ordersAdmin"]');
      if (ordersTab) {
        ordersTab.insertAdjacentHTML('afterend',
          '<button class="tab" data-tab="supportAdmin" type="button">پشتیبانی</button>');
      }
      $('#ordersAdmin').insertAdjacentHTML('afterend', `
        <div class="admin-page" id="supportAdmin" hidden>
          <div class="admin-orders-heading">
            <strong>گفتگوهای پشتیبانی</strong>
            <button class="text-btn" type="button" id="refreshSupportAdmin">به‌روزرسانی</button>
          </div>
          <div id="adminSupportList"></div>
        </div>
      `);
    }

    $('#openSupport')?.addEventListener('click', () => {
      if (typeof showModal === 'function') showModal('supportModal');
    });
    $('[data-support-close]')?.addEventListener('click', () => {
      if (typeof closePanels === 'function') closePanels();
    });
    $('#supportChangeOrder')?.addEventListener('click', () => {
      customerSession = null;
      $('#supportChat').hidden = true;
      $('#supportAccessForm').hidden = false;
    });
    $('[data-tab="supportAdmin"]')?.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === 'supportAdmin'));
      document.querySelectorAll('.admin-page').forEach(p => p.hidden = p.id !== 'supportAdmin');
      loadAdminSupport();
    });
    $('#refreshSupportAdmin')?.addEventListener('click', loadAdminSupport);
  }

  // عناصر پشتیبانی را قبل از وصل‌کردن رویدادهای فرم ایجاد کن.
  addInterface();

  function showCustomerMessages(messages) {
    const box = $('#supportMessages');
    if (!messages || !messages.length) {
      box.innerHTML = '<div class="support-empty">هنوز پیامی ثبت نشده است. پیام خود را ارسال کنید.</div>';
      return;
    }
    box.innerHTML = messages.map(m => `
      <div class="support-message ${m.sender === 'admin' ? 'support-admin' : 'support-customer'}">
        <small>${m.sender === 'admin' ? 'پشتیبانی فروشگاه' : 'شما'} · ${new Date(m.created_at).toLocaleString('fa-IR')}</small>
        <p>${escSupport(m.message)}</p>
      </div>
    `).join('');
    box.scrollTop = box.scrollHeight;
  }

  $('#supportAccessForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!sb) { toast('اتصال آنلاین برقرار نیست'); return; }
    const f = new FormData(e.currentTarget);
    const orderId = String(f.get('orderId') || '').trim();
    const phone = String(f.get('phone') || '').trim();
    const button = e.currentTarget.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { data: messages, error } = await sb.rpc('customer_support_get_messages', {
        p_order_id: orderId, p_phone: phone
      });
      if (error) throw error;
      customerSession = { orderId, phone };
      e.currentTarget.hidden = true;
      $('#supportChat').hidden = false;
      showCustomerMessages(messages);
      toast('وارد گفتگوی سفارش شدید');
    } catch (err) {
      console.error(err);
      toast('کد سفارش یا شماره موبایل صحیح نیست');
    } finally { button.disabled = false; }
  });

  $('#supportMessageForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!sb || !customerSession) return;
    const field = e.currentTarget.elements.message;
    const message = String(field.value || '').trim();
    if (!message) return;
    const button = e.currentTarget.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const { error } = await sb.rpc('customer_support_send_message', {
        p_order_id: customerSession.orderId,
        p_phone: customerSession.phone,
        p_message: message
      });
      if (error) throw error;
      field.value = '';
      const { data, error: readError } = await sb.rpc('customer_support_get_messages', {
        p_order_id: customerSession.orderId,
        p_phone: customerSession.phone
      });
      if (readError) throw readError;
      showCustomerMessages(data);
    } catch (err) {
      console.error(err);
      toast('ارسال پیام ناموفق بود: ' + err.message);
    } finally { button.disabled = false; }
  });

  async function loadAdminSupport() {
    const box = $('#adminSupportList');
    if (!box || !sb) return;
    if (!adminUser) { box.innerHTML = '<p class="muted">ابتدا مدیر وارد شود.</p>'; return; }
    box.innerHTML = '<p class="muted">در حال دریافت گفتگوها...</p>';
    try {
      const { data: messages, error } = await sb.rpc('admin_support_get_messages');
      if (error) throw error;
      if (!messages || !messages.length) {
        box.innerHTML = '<div class="support-empty">هنوز پیامی برای پشتیبانی ثبت نشده است.</div>';
        return;
      }
      const groups = new Map();
      messages.forEach(m => {
        const key = String(m.order_id);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(m);
      });
      box.innerHTML = [...groups.entries()].map(([orderId, items]) => `
        <article class="admin-support-card">
          <h4>سفارش <span dir="ltr">${escSupport(orderId)}</span></h4>
          <p class="muted">شماره مشتری: <b dir="ltr">${escSupport(items[0].phone || '')}</b></p>
          <div class="support-thread">
            ${items.map(m => `
              <div class="support-message ${m.sender === 'admin' ? 'support-admin' : 'support-customer'}">
                <small>${m.sender === 'admin' ? 'پاسخ مدیر' : 'پیام مشتری'} · ${new Date(m.created_at).toLocaleString('fa-IR')}</small>
                <p>${escSupport(m.message)}</p>
              </div>
            `).join('')}
          </div>
          <form class="support-reply-form" data-support-order="${escSupport(orderId)}">
            <textarea name="message" rows="2" maxlength="2000" required placeholder="پاسخ خود را بنویسید..."></textarea>
            <button class="primary" type="submit">ارسال پاسخ</button>
          </form>
        </article>
      `).join('');

      box.querySelectorAll('[data-support-order]').forEach(form => {
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const field = form.elements.message;
          const message = String(field.value || '').trim();
          if (!message) return;
          const button = form.querySelector('button');
          button.disabled = true;
          try {
            const { error } = await sb.rpc('admin_support_send_message', {
              p_order_id: form.dataset.supportOrder, p_message: message
            });
            if (error) throw error;
            toast('پاسخ ارسال شد');
            await loadAdminSupport();
          } catch (err) {
            console.error(err);
            toast('ارسال پاسخ ناموفق بود: ' + err.message);
          } finally { button.disabled = false; }
        });
      });
    } catch (err) {
      console.error(err);
      box.innerHTML = '<p class="muted">دریافت گفتگوها ناموفق بود: ' + escSupport(err.message) + '</p>';
    }
  }

  // تابع را در محدوده عمومی صفحه در دسترس می‌گذاریم.
  window.loadAdminSupport = loadAdminSupport;

  // بعد از ثبت سفارش، کد سفارش و شماره تماس را می‌توان از فرم پشتیبانی پر کرد.
  window.openOrderSupport = (orderId, phone) => {
    addInterface();
    $('#supportOrderId').value = orderId || '';
    $('#supportPhone').value = phone || '';
    if (typeof showModal === 'function') showModal('supportModal');
  };

})();
