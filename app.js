// اتصال و خواندن محصولات از Supabase
async function connectBackend(){
  try{
    toast('در حال اتصال به فروشگاه آنلاین...');

    await loadSupabaseLibrary();

    sb = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    const { data: products, error } = await sb
      .from('products')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false });

    if(error) throw error;

    // محصولات واقعی دیتابیس
    data.products = (products || []).map(p => ({
      ...p,
      id: p.id,
      name: p.name,
      description: p.description || '',
      price: Number(p.price || 0),
      category: p.category || 'سایر',
      image: p.image_url || '',
      emoji: p.emoji || '📚',
      color: p.color || '#e5f4ef'
    }));

    // خواندن تنظیمات فروشگاه
    const { data: settings, error: settingsError } = await sb
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if(settingsError){
      console.warn('Settings error:', settingsError);
    }

    if(settings){
      data.storeName = settings.store_name || data.storeName;
      data.phone = settings.phone || data.phone;
      data.cardNumber = settings.card_number || data.cardNumber;
      data.cardHolder = settings.card_holder || data.cardHolder;
      data.shipping = Number(
        settings.shipping_cost ?? data.shipping
      );
    }

    // به‌روزرسانی فروشگاه
    renderBrand();
    renderProducts();
    renderCart();
    save();

    if(data.products.length){
      toast(`${fa(data.products.length)} محصول آنلاین بارگذاری شد ✅`);
    }else{
      toast('اتصال برقرار شد؛ هنوز محصول فعالی نداریم');
    }

    console.log('Supabase connected successfully');
    console.log('Online products:', data.products);

  }catch(err){
    console.error('Supabase connection error:', err);

    toast('اتصال به دیتابیس ناموفق بود');

    // در صورت خطا، محصولات پیش‌فرض حفظ شوند
    renderProducts();
    renderCart();
  }
}

// حساب مشتری (فعلاً محلی)
function openAuth(){
 authMode='signup';
 if($('#authTitle'))$('#authTitle').textContent='ایجاد حساب کاربری';
 if($('#authNameWrap'))$('#authNameWrap').hidden=false;
 if($('#authToggle'))$('#authToggle').textContent='قبلاً حساب ساخته‌ام؛ ورود';
 showModal('authModal');
}

if($('#authToggle')){
 $('#authToggle').onclick=()=>{
  authMode=authMode==='signup'?'login':'signup';
  if($('#authTitle'))$('#authTitle').textContent=authMode==='signup'?'ایجاد حساب کاربری':'ورود به حساب';
  if($('#authNameWrap'))$('#authNameWrap').hidden=authMode==='login';
  if($('#authToggle'))$('#authToggle').textContent=authMode==='signup'?'قبلاً حساب ساخته‌ام؛ ورود':'حساب ندارم؛ ایجاد حساب';
 };
}

if($('#authForm')){
 $('#authForm').onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  const username=String(f.get('username')||'').trim();
  const password=String(f.get('password')||'');

  if(authMode==='signup'){
   if(data.users.some(u=>u.username===username)){
    toast('این نام کاربری قبلاً ثبت شده است');
    return;
   }
   data.users.push({
    username,
    password,
    displayName:f.get('displayName')||username
   });
   save();
   currentUser=username;
   toast('حساب ساخته شد');
  }else{
   const u=data.users.find(u=>u.username===username&&u.password===password);
   if(!u){
    toast('نام کاربری یا رمز عبور اشتباه است');
    return;
   }
   currentUser=username;
   toast('با موفقیت وارد شدید');
  }

  closePanels();
  if(Object.values(cart).length)showModal('checkoutModal');
 };
}

if($('#checkoutOpen')){
 $('#checkoutOpen').onclick=()=>{
  closePanels();
  if(!currentUser){
   openAuth();
   toast('برای ادامه ابتدا وارد شوید یا حساب بسازید');
   return;
  }
  showModal('checkoutModal');
 };
}

// ثبت سفارش و آپلود رسید
if($('#checkoutForm')){
 $('#checkoutForm').onsubmit=async e=>{
  e.preventDefault();

  if(!currentUser){
   toast('ابتدا وارد حساب شوید');
   return;
  }

  if(!sb){
   toast('اتصال آنلاین برقرار نیست؛ دوباره صفحه را بارگذاری کنید');
   return;
  }

  const f=new FormData(e.target);
  const file=f.get('receipt');

  if(!file||!file.size){
   toast('لطفاً رسید پرداخت را انتخاب کنید');
   return;
  }

  if(file.size>5*1024*1024){
   toast('حجم رسید باید کمتر از ۵ مگابایت باشد');
   return;
  }

  if(!(/^image\//.test(file.type)||file.type==='application/pdf')){
   toast('فقط تصویر یا PDF رسید مجاز است');
   return;
  }

  const items=data.products.filter(p=>cart[p.id]).map(p=>({
   name:p.name,
   price:Number(p.price),
   qty:cart[p.id]
  }));

  const subtotal=items.reduce((sum,i)=>sum+i.price*i.qty,0);
  const total=subtotal+Number(data.shipping||0);

  const phone=String(f.get('phone')||'').trim();
  const customer=String(f.get('customer')||'').trim();
  const address=String(f.get('address')||'').trim();

  if(!customer||!phone||!address){
   toast('نام، شماره تلفن و آدرس را کامل وارد کنید');
   return;
  }

  const path=`${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name.replace(/[^\w.\-]/g,'_')}`;

  try{
   const up=await sb.storage.from(RECEIPT_BUCKET).upload(path,file,{
    cacheControl:'3600',
    upsert:false,
    contentType:file.type
   });

   if(up.error)throw up.error;

   const order={
    customer_name:customer,
    phone,
    address,
    items,
    total,
    receipt_url:path,
    status:'در حال بررسی توسط پشتیبانان'
   };

   const ins=await sb.from('orders').insert(order).select('id').single();
   if(ins.error)throw ins.error;

   data.orders.unshift({
    id:ins.data.id,
    customer,
    username:currentUser,
    phone,
    address,
    items,
    subtotal,
    shipping:Number(data.shipping),
    total,
    receiptName:file.name,
    receiptPath:path,
    status:order.status,
    created:new Date().toLocaleString('fa-IR')
   });

   save();
   cart={};
   renderCart();
   e.target.reset();
   closePanels();
   toast('سفارش و رسید با موفقیت ثبت شد');

  }catch(err){
   console.error(err);
   toast('ثبت سفارش ناموفق بود؛ خطا را بررسی و دوباره تلاش کنید');
  }
 };
}

// کپی شماره کارت
if($('#copyCard')){
 $('#copyCard').onclick=()=>{
  const tmp=document.createElement('textarea');
  tmp.value=data.cardNumber;
  document.body.appendChild(tmp);
  tmp.select();
  try{
   document.execCommand('copy');
   toast('شماره کارت کپی شد');
  }catch{
   toast('شماره کارت: '+data.cardNumber);
  }
  tmp.remove();
 };
}

// ورود مخفی پنل مدیریت با ۵ کلیک روی لوگو
if($('#brandMark')){
 $('#brandMark').onclick=()=>{
  clickCount++;
  clearTimeout(clickReset);
  clickReset=setTimeout(()=>clickCount=0,1800);
  if(clickCount>=5){
   clickCount=0;
   openAdmin();
  }
 };
}

function openAdmin(){
 showModal('adminModal');
 if($('#adminLogin'))$('#adminLogin').hidden=false;
 if($('#adminPanel'))$('#adminPanel').hidden=true;
}

// پنل مدیر (فعلاً محلی)
if($('#adminAuthForm')){
 $('#adminAuthForm').onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  const u=String(f.get('username')||'').trim();
  const p=String(f.get('password')||'');
  let admins=[];

  try{
   admins=JSON.parse(localStorage.getItem('ahmadAdmins')||'[]');
  }catch{}

  let existing=admins.find(a=>a.username===u);

  if(existing){
   if(existing.password!==p){
    toast('اطلاعات مدیر نادرست است');
    return;
   }
  }else{
   if(admins.length){
    toast('حساب مدیر پیدا نشد');
    return;
   }
   admins.push({username:u,password:p});
   localStorage.setItem('ahmadAdmins',JSON.stringify(admins));
   toast('حساب مدیر محلی ساخته شد');
  }

  adminUser=u;
  if($('#adminLogin'))$('#adminLogin').hidden=true;
  if($('#adminPanel'))$('#adminPanel').hidden=false;
  fillSettings();
  renderAdminLists();
  toast('پنل باز شد؛ مدیریت آنلاین هنوز فعال نشده است');
 };
}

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
  intro:data.intro||''
 }).forEach(([k,v])=>{
  if(f.elements[k])f.elements[k].value=v;
 });
}

// تنظیمات محلی
if($('#settingsForm')){
 $('#settingsForm').onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);

  ['storeName','phone','cardNumber','cardHolder','bannerTitle','bannerText','intro'].forEach(k=>
   data[k]=String(f.get(k)||'').trim()
  );

  data.shipping=Math.max(0,Number(f.get('shipping')||0));

  if(data.banners[0]){
   data.banners[0].title=data.bannerTitle;
   data.banners[0].text=data.bannerText;
  }

  save();
  renderBrand();
  startBanner();
  toast('تنظیمات فقط روی همین مرورگر ذخیره شد؛ ذخیره آنلاین هنوز فعال نیست');
 };
}

// افزودن محصول هنوز آنلاین نشده
if($('#productForm')){
 $('#productForm').onsubmit=e=>{
  e.preventDefault();
  toast('افزودن آنلاین محصول هنوز فعال نشده؛ ابتدا ورود امن مدیر را راه‌اندازی می‌کنیم');
 };
}

// افزودن بنر محلی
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
  toast('بنر به‌صورت محلی اضافه شد');
 };
}

// نمایش فهرست پنل
function renderAdminLists(){
 if($('#adminProductList')){
  $('#adminProductList').innerHTML='<h3>محصولات فعلی</h3>'+
   data.products.map(p=>`
    <div class="admin-item">
     <span>${esc(p.name)} — ${money(p.price)}</span>
     <button class="danger" data-rm-product="${esc(p.id)}">حذف</button>
    </div>
   `).join('');
 }

 $$('[data-rm-product]').forEach(b=>b.onclick=()=>{
  data.products=data.products.filter(p=>String(p.id)!==String(b.dataset.rmProduct));
  save();
  renderProducts();
  renderAdminLists();
  toast('حذف فقط محلی انجام شد');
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
  if(!data.banners.length)data.banners=[...defaults.banners.slice(0,1)];
  save();
  renderAdminLists();
  startBanner();
 });

 if($('#adminOrdersList')){
  $('#adminOrdersList').innerHTML=data.orders.length?data.orders.map(o=>`
   <div class="order-card">
    <b>سفارش ${fa(o.id)}</b>
    <span class="status">${esc(o.status)}</span><br>
    مشتری: ${esc(o.customer)} (${esc(o.username||'')})<br>
    تلفن: ${esc(o.phone)}<br>
    اقلام: ${o.items.map(i=>`${esc(i.name)} × ${fa(i.qty)}`).join('، ')}<br>
    مبلغ: <b>${money(o.total)}</b><br>
    رسید: ${esc(o.receiptName||'ثبت آنلاین')}<br>
    <small>${esc(o.created||'')}</small>
   </div>
  `).join(''):'<p class="muted">سفارش محلی‌ای وجود ندارد. سفارش‌های آنلاین هنوز در این پنل نمایش داده نمی‌شوند.</p>';
 }
}

// تب‌های مدیریت
$$('.tab').forEach(b=>{
 b.onclick=()=>{
  $$('.tab').forEach(t=>t.classList.toggle('active',t===b));
  $$('.admin-page').forEach(p=>p.hidden=p.id!==b.dataset.tab);
 };
});

if($('#adminLogout')){
 $('#adminLogout').onclick=()=>{
  adminUser=null;
  closePanels();
  toast('از پنل خارج شدید');
 };
}

$$('[data-close]').forEach(b=>b.onclick=closePanels);

if($('#overlay'))$('#overlay').onclick=closePanels;

if($('#search'))$('#search').oninput=renderProducts;
if($('#category'))$('#category').onchange=renderProducts;
if($('#cartOpen'))$('#cartOpen').onclick=openCart;

document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closePanels();
});

renderBrand();
renderProducts();
renderCart();
startBanner();
connectBackend();