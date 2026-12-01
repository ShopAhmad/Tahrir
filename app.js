
/* تحریر احمد - نسخه آنلاین فروشگاه و مدیریت سفارش‌ها */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const fa = n => Number(n || 0).toLocaleString('fa-IR');
const money = n => `${fa(n)} تومان`;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
}[c]));

const SUPABASE_URL = 'https://gyesvhyoqhrochnluwwy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_AHziBalGQeh57UC0nFPcSQ_Kowtir88';

const IMAGE_BUCKET = 'product-images';
const RECEIPT_BUCKET = 'receipts';

let sb = null;
let adminUser = null;
let currentUser = null;

let data = {
  storeName:'لوازم‌التحریر احمد',
  phone:'09339953683',
  cardNumber:'6219861864461651',
  cardHolder:'ناصر عبیداوی',
  shipping:150000,
  bannerTitle:'برای شروعی پر از رنگ آماده‌ای؟',
  bannerText:'محصولات کاربردی و دوست‌داشتنی را کشف کن.',
  products:[],
  banners:[
    {
      title:'برای شروعی پر از رنگ آماده‌ای؟',
      text:'محصولات کاربردی و دوست‌داشتنی را کشف کن.',
      color:'#dff6ef'
    },
    {
      title:'ایده‌های بزرگ از همین‌جا شروع می‌شوند',
      text:'لوازم مورد نیاز مدرسه و محل کار را پیدا کن.',
      color:'#fff0d9'
    },
    {
      title:'رنگ تازه‌ای به روزت اضافه کن',
      text:'ابزارهای جذاب برای خلاقیت بیشتر.',
      color:'#f8e6e2'
    }
  ],
  orders:[]
};

let cart = {};
let activeBanner = 0;
let bannerTimer = null;
let clickCount = 0;
let clickReset = null;
let authMode = 'signup';

function save(){
  try{
    localStorage.setItem('ahmadStore',JSON.stringify(data));
  }catch(e){
    console.warn(e);
  }
}

try{
  const old = JSON.parse(localStorage.getItem('ahmadStore') || '{}');
  data = {...data,...old};
}catch(e){}

function toast(msg){
  const t = $('#toast');
  if(!t)return;

  t.textContent = msg;
  t.classList.add('show');

  setTimeout(()=>t.classList.remove('show'),2800);
}

function fmtCard(v){
  return String(v||'').replace(/\s/g,'').replace(/(.{4})/g,'$1 ').trim();
}

function renderBrand(){
  if($('#brandName'))$('#brandName').textContent=data.storeName;
  if($('#footerName'))$('#footerName').textContent=data.storeName;

  if($('#footerCopyright')){
    $('#footerCopyright').textContent='© '+data.storeName;
  }

  if($('#phoneLink')){
    $('#phoneLink').textContent=fa(data.phone);
    $('#phoneLink').href='tel:'+data.phone;
  }

  if($('#cardNumber')){
    $('#cardNumber').textContent=fmtCard(data.cardNumber);
  }

  if($('#cardHolder')){
    $('#cardHolder').textContent=data.cardHolder;
  }
}

function renderProducts(){
  const q=($('#search')?.value||'').trim().toLowerCase();
  const cat=$('#category')?.value||'همه';

  const products=data.products.filter(p=>
    (cat==='همه'||p.category===cat) &&
    (`${p.name} ${p.description||''}`).toLowerCase().includes(q)
  );

  const grid=$('#productGrid');
  if(!grid)return;

  grid.innerHTML=products.length ? products.map(p=>`
    <article class="product">
      <div class="product-image" style="background:${esc(p.color||'#f1f5ef')}">
        ${p.image_url||p.image
          ? `<img src="${esc(p.image_url||p.image)}" alt="${esc(p.name)}">`
          : `<span>${esc(p.emoji||'📚')}</span>`}
      </div>

      <h3>${esc(p.name)}</h3>
      <p class="desc">${esc(p.description||p.category||'')}</p>

      <div class="product-bottom">
        <span class="price">${money(p.price)}</span>
        <button class="add-btn" data-add="${esc(p.id)}">+</button>
      </div>
    </article>
  `).join('') : '<div class="empty">محصولی پیدا نشد.</div>';

  $$('[data-add]').forEach(b=>b.onclick=()=>{
    cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;
    renderCart();
    toast('به سبد خرید اضافه شد');
  });
}

function renderCart(){
  const count=Object.values(cart).reduce((a,b)=>a+b,0);

  if($('#cartCount')){
    $('#cartCount').textContent=fa(count);
  }

  const items=data.products.filter(p=>cart[p.id]);

  if($('#cartItems')){
    $('#cartItems').innerHTML=items.length?items.map(p=>`
      <div class="cart-row">
        <div>
          <b>${esc(p.name)}</b><br>
          <small>${money(p.price)}</small>
        </div>

        <div class="qty">
          <button data-dec="${esc(p.id)}">−</button>
          <b>${fa(cart[p.id])}</b>
          <button data-inc="${esc(p.id)}">+</button>
        </div>
      </div>
    `).join(''):'<div class="empty">سبد خرید خالی است.</div>';
  }

  $$('[data-dec]').forEach(b=>b.onclick=()=>{
    cart[b.dataset.dec]--;

    if(cart[b.dataset.dec]<=0){
      delete cart[b.dataset.dec];
    }

    renderCart();
  });

  $$('[data-inc]').forEach(b=>b.onclick=()=>{
    cart[b.dataset.inc]++;
    renderCart();
  });

  const subtotal=items.reduce(
    (s,p)=>s+Number(p.price||0)*cart[p.id],0
  );

  if($('#cartTotal')){
    $('#cartTotal').innerHTML=`
      جمع محصولات: ${money(subtotal)}<br>
      هزینه ارسال: ${money(count?data.shipping:0)}
      <strong>
        مبلغ نهایی: ${money(subtotal+(count?Number(data.shipping):0))}
      </strong>
    `;
  }

  if($('#checkoutOpen')){
    $('#checkoutOpen').disabled=!count;
  }
}

function closePanels(){
  $$('.modal').forEach(m=>m.classList.remove('show'));

  $('#cartDrawer')?.classList.remove('open');
  $('#overlay')?.classList.remove('show');
}

function showModal(id){
  closePanels();

  $('#overlay')?.classList.add('show');
  $('#'+id)?.classList.add('show');
}

function openCart(){
  closePanels();

  $('#overlay')?.classList.add('show');
  $('#cartDrawer')?.classList.add('open');

  renderCart();
}

function renderBanner(){
  if(!data.banners.length)return;

  activeBanner=activeBanner%data.banners.length;

  const b=data.banners[activeBanner];

  if($('#bannerTitle')){
    $('#bannerTitle').textContent=b.title;
  }

  if($('#bannerText')){
    $('#bannerText').textContent=b.text||'';
  }

  if($('#banner')){
    $('#banner').style.background=b.color||'#dff6ef';
  }

  if($('#bannerDots')){
    $('#bannerDots').innerHTML=data.banners.map((_,i)=>
      `<span class="${i===activeBanner?'active':''}"></span>`
    ).join('');
  }
}

function startBanner(){
  clearInterval(bannerTimer);

  renderBanner();

  bannerTimer=setInterval(()=>{
    if(!data.banners.length)return;

    activeBanner=(activeBanner+1)%data.banners.length;
    renderBanner();
  },5000);
}

async function loadSupabaseLibrary(){
  if(window.supabase?.createClient)return;

  await new Promise((resolve,reject)=>{
    const script=document.createElement('script');

    script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    script.onload=resolve;
    script.onerror=()=>reject(new Error('بارگذاری کتابخانه ناموفق بود'));

    document.head.appendChild(script);
  });
}

async function connectBackend(){
  try{
    await loadSupabaseLibrary();

    sb=window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    const {data:products,error}=await sb
      .from('products')
      .select('*')
      .eq('active',true)
      .order('created_at',{ascending:false});

    if(error)throw error;

    data.products=(products||[]).map(p=>({
      ...p,
      price:Number(p.price||0),
      image:p.image_url||''
    }));

    const {data:settings,error:settingsError}=await sb
      .from('store_settings')
      .select('*')
      .eq('id',1)
      .maybeSingle();

    if(!settingsError && settings){
      data.storeName=settings.store_name||data.storeName;
      data.phone=settings.phone||data.phone;
      data.cardNumber=settings.card_number||data.cardNumber;
      data.cardHolder=settings.card_holder||data.cardHolder;
      data.shipping=Number(settings.shipping_cost??data.shipping);
    }

    renderBrand();
    renderProducts();
    renderCart();

    toast(`${fa(data.products.length)} محصول آنلاین بارگذاری شد ✅`);

  }catch(err){
    console.error(err);
    toast('خطای اتصال: '+err.message);
  }
}

// حساب مشتری
function openAuth(){
  if($('#authTitle')){
    $('#authTitle').textContent='ایجاد حساب کاربری';
  }

  if($('#authNameWrap')){
    $('#authNameWrap').hidden=false;
  }

  if($('#authToggle')){
    $('#authToggle').textContent='قبلاً حساب ساخته‌ام؛ ورود';
  }

  showModal('authModal');
}

if($('#authToggle')){
  $('#authToggle').onclick=()=>{
    authMode=authMode==='signup'?'login':'signup';

    if($('#authTitle')){
      $('#authTitle').textContent=
        authMode==='signup'?'ایجاد حساب کاربری':'ورود به حساب';
    }

    if($('#authNameWrap')){
      $('#authNameWrap').hidden=authMode==='login';
    }

    $('#authToggle').textContent=
      authMode==='signup'
        ?'قبلاً حساب ساخته‌ام؛ ورود'
        :'حساب ندارم؛ ایجاد حساب';
  };
}

if($('#authForm')){
  $('#authForm').onsubmit=e=>{
    e.preventDefault();

    const f=new FormData(e.target);

    const username=String(f.get('username')||'').trim();
    const password=String(f.get('password')||'');

    let users=[];

    try{
      users=JSON.parse(localStorage.getItem('ahmadUsers')||'[]');
    }catch(e){}

    if(authMode==='signup'){
      if(users.some(u=>u.username===username)){
        toast('این نام کاربری قبلاً ثبت شده است');
        return;
      }

      users.push({
        username,
        password,
        displayName:f.get('displayName')||username
      });

      localStorage.setItem('ahmadUsers',JSON.stringify(users));

      currentUser=username;
      toast('حساب ساخته شد');

    }else{
      const u=users.find(
        u=>u.username===username&&u.password===password
      );

      if(!u){
        toast('نام کاربری یا رمز اشتباه است');
        return;
      }

      currentUser=username;
      toast('وارد شدید');
    }

    closePanels();

    if(Object.values(cart).length){
      showModal('checkoutModal');
    }
  };
}

if($('#checkoutOpen')){
  $('#checkoutOpen').onclick=()=>{
    closePanels();

    if(!currentUser){
      openAuth();
      toast('ابتدا وارد حساب شوید');
      return;
    }

    showModal('checkoutModal');
  };
}

// ثبت سفارش مشتری
if($('#checkoutForm')){
  $('#checkoutForm').onsubmit=async e=>{
    e.preventDefault();

    if(!currentUser){
      toast('ابتدا وارد حساب شوید');
      return;
    }

    if(!sb){
      toast('اتصال آنلاین برقرار نیست');
      return;
    }

    const f=new FormData(e.target);
    const file=f.get('receipt');

    if(!file||!file.size){
      toast('رسید پرداخت را انتخاب کنید');
      return;
    }

    if(file.size>5*1024*1024){
      toast('حجم رسید باید کمتر از ۵ مگابایت باشد');
      return;
    }

    if(!(/^image\//.test(file.type)||file.type==='application/pdf')){
      toast('فقط تصویر یا PDF مجاز است');
      return;
    }

    const items=data.products.filter(p=>cart[p.id]).map(p=>({
      name:p.name,
      price:Number(p.price),
      qty:cart[p.id]
    }));

    const subtotal=items.reduce(
      (s,i)=>s+i.price*i.qty,0
    );

    const total=subtotal+Number(data.shipping||0);

    const customer=String(f.get('customer')||'').trim();
    const phone=String(f.get('phone')||'').trim();
    const address=String(f.get('address')||'').trim();

    if(!customer||!phone||!address){
      toast('اطلاعات سفارش را کامل کنید');
      return;
    }

    const path=
      `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name.replace(/[^\w.-]/g,'_')}`;

    try{
      const up=await sb.storage
        .from(RECEIPT_BUCKET)
        .upload(path,file,{
          cacheControl:'3600',
          upsert:false,
          contentType:file.type
        });

      if(up.error)throw up.error;

      const ins=await sb.from('orders').insert({
        customer_name:customer,
        phone,
        address,
        items,
        total,
        receipt_url:path,
        status:'در حال بررسی توسط پشتیبانان'
      });

      if(ins.error)throw ins.error;

      cart={};

      renderCart();
      e.target.reset();
      closePanels();

      toast('سفارش با موفقیت ثبت شد');

    }catch(err){
      console.error(err);
      toast('ثبت سفارش ناموفق بود: '+err.message);
    }
  };
}

if($('#copyCard')){
  $('#copyCard').onclick=()=>{
    const tmp=document.createElement('textarea');

    tmp.value=data.cardNumber;
    document.body.appendChild(tmp);
    tmp.select();

    try{
      document.execCommand('copy');
      toast('شماره کارت کپی شد');
    }catch(e){
      toast(data.cardNumber);
    }

    tmp.remove();
  };
}

// ورود مخفی مدیریت با ۵ کلیک روی لوگو
if($('#brandMark')){
  $('#brandMark').onclick=()=>{
    clickCount++;

    clearTimeout(clickReset);

    clickReset=setTimeout(()=>{
      clickCount=0;
    },1800);

    if(clickCount>=5){
      clickCount=0;
      openAdmin();
    }
  };
}

function openAdmin(){
  showModal('adminModal');

  if($('#adminLogin')){
    $('#adminLogin').hidden=false;
  }

  if($('#adminPanel')){
    $('#adminPanel').hidden=true;
  }
}

// ورود مدیر با Supabase Auth
if($('#adminAuthForm')){
  $('#adminAuthForm').onsubmit=async e=>{
    e.preventDefault();

    if(!sb){
      toast('اتصال آنلاین برقرار نیست؛ صفحه را تازه‌سازی کنید');
      return;
    }

    const f=new FormData(e.target);

    const email=String(f.get('username')||'').trim();
    const password=String(f.get('password')||'');

    try{
      const {data:login,error}=await sb.auth.signInWithPassword({
        email,
        password
      });

      if(error)throw error;

      const {data:isAdmin,error:adminError}=await sb.rpc(
        'is_store_admin'
      );

      if(adminError)throw adminError;

      if(!isAdmin){
        await sb.auth.signOut();
        throw new Error('این حساب دسترسی مدیر ندارد');
      }

      adminUser=login.user;

      $('#adminLogin').hidden=true;
      $('#adminPanel').hidden=false;

      await loadAdminProducts();

      fillSettings();
      renderAdminLists();

      toast('ورود مدیر موفق بود ✅');

    }catch(err){
      console.error(err);
      toast('ورود ناموفق: '+err.message);
    }
  };
}

// دریافت محصولات برای مدیر
async function loadAdminProducts(){
  const {data:products,error}=await sb
    .from('products')
    .select('*')
    .order('created_at',{ascending:false});

  if(error)throw error;

  data.products=(products||[]).map(p=>({
    ...p,
    price:Number(p.price||0),
    image:p.image_url||''
  }));

  renderProducts();
  renderCart();
  renderAdminLists();
}

// آپلود تصویر محصول
async function uploadProductImage(file){
  if(!file||!file.size)return null;

  if(!file.type.startsWith('image/')){
    throw new Error('فقط تصویر انتخاب کنید');
  }

  if(file.size>5*1024*1024){
    throw new Error('حجم تصویر باید کمتر از ۵ مگابایت باشد');
  }

  const ext=(file.name.split('.').pop()||'jpg')
    .replace(/[^a-zA-Z0-9]/g,'');

  const path=
    `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const {error}=await sb.storage
    .from(IMAGE_BUCKET)
    .upload(path,file,{
      cacheControl:'3600',
      upsert:false,
      contentType:file.type
    });

  if(error)throw error;

  const {data}=sb.storage
    .from(IMAGE_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

// افزودن محصول آنلاین
if($('#productForm')){
  $('#productForm').onsubmit=async e=>{
    e.preventDefault();

    if(!adminUser){
      toast('ابتدا مدیر وارد شود');
      return;
    }

    const f=new FormData(e.target);

    const name=String(f.get('name')||'').trim();
    const price=Number(f.get('price')||0);
    const category=String(f.get('category')||'سایر');
    const description=String(f.get('description')||'').trim();
    const file=f.get('image');

    if(!name||price<0||!Number.isFinite(price)){
      toast('نام و قیمت محصول را درست وارد کنید');
      return;
    }

    try{
      const image_url=await uploadProductImage(file);

      const {error}=await sb.from('products').insert({
        name,
        price,
        category,
        description,
        stock:100,
        active:true,
        image_url
      });

      if(error)throw error;

      await loadAdminProducts();

      e.target.reset();

      toast('محصول آنلاین اضافه شد ✅');

    }catch(err){
      console.error(err);
      toast('افزودن محصول ناموفق: '+err.message);
    }
  };
}

// ویرایش محصول
async function editProduct(id){
  const p=data.products.find(x=>String(x.id)===String(id));

  if(!p)return;

  const name=prompt('نام جدید محصول:',p.name);

  if(name===null)return;

  const priceText=prompt('قیمت جدید به تومان:',p.price);

  if(priceText===null)return;

  const price=Number(priceText);

  if(!name.trim()||!Number.isFinite(price)||price<0){
    toast('نام یا قیمت معتبر نیست');
    return;
  }

  try{
    const {error}=await sb.from('products')
      .update({
        name:name.trim(),
        price
      })
      .eq('id',id);

    if(error)throw error;

    await loadAdminProducts();

    toast('محصول ویرایش شد');

  }catch(err){
    toast('خطا: '+err.message);
  }
}

// حذف محصول
async function deleteProduct(id){
  if(!confirm('از حذف این محصول مطمئن هستید؟'))return;

  try{
    const {error}=await sb.from('products')
      .delete()
      .eq('id',id);

    if(error)throw error;

    await loadAdminProducts();

    toast('محصول حذف شد');

  }catch(err){
    toast('حذف ناموفق: '+err.message);
  }
}

// تنظیمات
function fillSettings(){
  const f=$('#settingsForm');

  if(!f)return;

  Object.entries({
    storeName:data.storeName,
    phone:data.phone,
    cardNumber:data.cardNumber,
    cardHolder:data.cardHolder,
    shipping:data.shipping,
    bannerTitle:data.bannerTitle,
    bannerText:data.bannerText,
    intro:''
  }).forEach(([k,v])=>{
    if(f.elements[k]){
      f.elements[k].value=v;
    }
  });
}

// تنظیمات فعلاً محلی
if($('#settingsForm')){
  $('#settingsForm').onsubmit=e=>{
    e.preventDefault();

    const f=new FormData(e.target);

    [
      'storeName',
      'phone',
      'cardNumber',
      'cardHolder',
      'bannerTitle',
      'bannerText'
    ].forEach(k=>{
      data[k]=String(f.get(k)||'').trim();
    });

    data.shipping=Math.max(
      0,
      Number(f.get('shipping')||0)
    );

    if(data.banners[0]){
      data.banners[0].title=data.bannerTitle;
      data.banners[0].text=data.bannerText;
    }

    save();
    renderBrand();
    startBanner();

    toast('تنظیمات در همین مرورگر ذخیره شد');
  };
}

// بنرها
if($('#bannerForm')){
  $('#bannerForm').onsubmit=e=>{
    e.preventDefault();

    const f=new FormData(e.target);

    data.banners.push({
      title:f.get('title'),
      text:f.get('text'),
      color:f.get('color')
    });

    save();
    renderAdminLists();
    startBanner();

    e.target.reset();

    toast('بنر اضافه شد');
  };
}

// دریافت سفارش‌های آنلاین مدیر
async function loadAdminOrders(){
  const box=$('#adminOrdersList');

  if(!box||!sb)return;

  if(!adminUser){
    box.innerHTML='<p class="muted">ابتدا مدیر وارد شود.</p>';
    return;
  }

  box.innerHTML='<p class="muted">در حال دریافت سفارش‌ها...</p>';

  try{
    const {data:orders,error}=await sb
      .from('orders')
      .select('*');

    if(error)throw error;

    if(!orders||!orders.length){
      box.innerHTML='<p class="muted">هنوز سفارشی ثبت نشده است.</p>';
      return;
    }

    orders.sort((a,b)=>
      new Date(b.created_at||0)-new Date(a.created_at||0)
    );

    const statuses=[
      'در حال بررسی توسط پشتیبانان',
      'تأیید شده',
      'در حال ارسال',
      'تحویل شده',
      'لغو شده'
    ];

    const html=await Promise.all(orders.map(async order=>{
      let receiptLink='';

      if(order.receipt_url){
        if(/^https?:\/\//i.test(order.receipt_url)){
          receiptLink=order.receipt_url;
        }else{
          const {data:signed,error:signedError}=await sb.storage
            .from(RECEIPT_BUCKET)
            .createSignedUrl(order.receipt_url,3600);

          if(!signedError){
            receiptLink=signed?.signedUrl||'';
          }
        }
      }

      const items=Array.isArray(order.items)?order.items:[];

      const itemHtml=items.map(item=>`
        <li>
          ${esc(item.name)}
          — ${fa(item.qty)} عدد
          — ${money(item.price)}
        </li>
      `).join('');

      const currentStatus=order.status||statuses[0];

      const options=[...new Set([
        ...statuses,
        currentStatus
      ])].map(status=>`
        <option
          value="${esc(status)}"
          ${status===currentStatus?'selected':''}
        >
          ${esc(status)}
        </option>
      `).join('');

      return `
        <div class="admin-item" style="display:block;margin:12px 0;padding:15px">

          <h3>سفارش شماره ${esc(order.id)}</h3>

          <p>
            <b>مشتری:</b>
            ${esc(order.customer_name)}
          </p>

          <p>
            <b>شماره تماس:</b>
            <a dir="ltr" href="tel:${esc(order.phone)}">
              ${esc(order.phone)}
            </a>
          </p>

          <p>
            <b>نشانی:</b>
            ${esc(order.address)}
          </p>

          <b>محصولات سفارش:</b>

          <ul>
            ${itemHtml||'<li>اطلاعات محصول موجود نیست</li>'}
          </ul>

          <p>
            <b>مبلغ کل:</b>
            ${money(order.total)}
          </p>

          <p>
            <b>رسید پرداخت:</b>

            ${
              receiptLink
              ? `<a href="${esc(receiptLink)}" target="_blank" rel="noopener">مشاهده رسید پرداخت</a>`
              : 'رسید در دسترس نیست'
            }
          </p>

          <label>
            وضعیت سفارش:

            <select data-order-status="${esc(order.id)}">
              ${options}
            </select>
          </label>

        </div>
      `;
    }));

    box.innerHTML=html.join('');

    $$('[data-order-status]').forEach(select=>{
      select.onchange=async()=>{
        const id=select.dataset.orderStatus;
        const status=select.value;

        select.disabled=true;

        try{
          const {error}=await sb.from('orders')
            .update({status})
            .eq('id',id);

          if(error)throw error;

          toast('وضعیت سفارش تغییر کرد ✅');

        }catch(err){
          console.error(err);

          toast('تغییر وضعیت ناموفق: '+err.message);

          await loadAdminOrders();

        }finally{
          select.disabled=false;
        }
      };
    });

  }catch(err){
    console.error(err);

    box.innerHTML=`
      <p class="muted">
        دریافت سفارش‌ها ناموفق بود:
        ${esc(err.message)}
      </p>
    `;
  }
}

// نمایش محصولات و بنرها در پنل
function renderAdminLists(){
  if($('#adminProductList')){
    $('#adminProductList').innerHTML=
      '<h3>محصولات فعلی</h3>'+
      data.products.map(p=>`
        <div class="admin-item">
          <span>${esc(p.name)} — ${money(p.price)}</span>
          <button data-edit-product="${esc(p.id)}">ویرایش</button>
          <button class="danger" data-rm-product="${esc(p.id)}">حذف</button>
        </div>
      `).join('');
  }

  $$('[data-edit-product]').forEach(b=>{
    b.onclick=()=>editProduct(b.dataset.editProduct);
  });

  $$('[data-rm-product]').forEach(b=>{
    b.onclick=()=>deleteProduct(b.dataset.rmProduct);
  });

  if($('#adminBannerList')){
    $('#adminBannerList').innerHTML=data.banners.map((b,i)=>`
      <div class="admin-item">
        <span>${esc(b.title)}</span>
        <button class="danger" data-rm-banner="${i}">حذف</button>
      </div>
    `).join('');
  }

  $$('[data-rm-banner]').forEach(b=>b.onclick=()=>{
    data.banners.splice(Number(b.dataset.rmBanner),1);

    if(!data.banners.length){
      data.banners=[{
        title:'به فروشگاه احمد خوش آمدید',
        text:'محصولات مورد علاقه‌ات را انتخاب کن.',
        color:'#dff6ef'
      }];
    }

    save();
    renderAdminLists();
    startBanner();
  });
}

// تب‌های پنل مدیریت
$$('.tab').forEach(b=>{
  b.onclick=()=>{
    $$('.tab').forEach(t=>
      t.classList.toggle('active',t===b)
    );

    $$('.admin-page').forEach(p=>{
      p.hidden=p.id!==b.dataset.tab;
    });

    if(b.dataset.tab==='ordersAdmin'){
      loadAdminOrders();
    }
  };
});

// خروج مدیر
if($('#adminLogout')){
  $('#adminLogout').onclick=async()=>{
    if(sb){
      await sb.auth.signOut();
    }

    adminUser=null;

    closePanels();

    toast('از پنل خارج شدید');
  };
}

// بستن پنجره‌ها
$$('[data-close]').forEach(b=>{
  b.onclick=closePanels;
});

if($('#overlay')){
  $('#overlay').onclick=closePanels;
}

if($('#search')){
  $('#search').oninput=renderProducts;
}

if($('#category')){
  $('#category').onchange=renderProducts;
}

if($('#cartOpen')){
  $('#cartOpen').onclick=openCart;
}

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    closePanels();
  }
});

// شروع برنامه
renderBrand();
renderProducts();
renderCart();
startBanner();
connectBackend();
