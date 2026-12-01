/* تحریر احمد - نسخه اتصال Supabase */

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
const RECEIPT_BUCKET = 'receipts';

let sb = null;

const defaultProducts = [
 {id:1,name:'خودکار ژله‌ای رنگی',price:45000,category:'خودکار و مداد',description:'نوشتاری نرم و روان',emoji:'🖊️',color:'#e5f4ef'},
 {id:2,name:'دفتر یادداشت مینیمال',price:125000,category:'دفتر و کاغذ',description:'برای فکرهای بزرگ',emoji:'📒',color:'#fff0d9'},
 {id:3,name:'مداد طراحی حرفه‌ای',price:35000,category:'خودکار و مداد',description:'مناسب طراحی و نوشتن',emoji:'✏️',color:'#f9e5df'},
 {id:4,name:'ماژیک هایلایتر',price:65000,category:'رنگ‌آمیزی',description:'رنگ‌های شاد و جذاب',emoji:'🖍️',color:'#f1e7fa'},
 {id:5,name:'مداد رنگی ۱۲ رنگ',price:180000,category:'رنگ‌آمیزی',description:'برای ایده‌های رنگارنگ',emoji:'🎨',color:'#fff0d9'},
 {id:6,name:'جامدادی ساده',price:145000,category:'ابزار و لوازم',description:'سبک و مناسب هر روز',emoji:'🧰',color:'#e2edfb'},
 {id:7,name:'دفتر خط‌دار',price:85000,category:'دفتر و کاغذ',description:'همراه کلاس و مطالعه',emoji:'📓',color:'#e4f2dc'},
 {id:8,name:'پاک‌کن فانتزی',price:25000,category:'ابزار و لوازم',description:'کوچک و کاربردی',emoji:'🧽',color:'#ffe5ec'}
];

const defaults = {
 storeName:'لوازم‌التحریر احمد',
 phone:'09339953683',
 cardNumber:'6219861864461651',
 cardHolder:'ناصر عبیداوی',
 shipping:150000,
 bannerTitle:'برای شروعی پر از رنگ آماده‌ای؟',
 bannerText:'محصولات کاربردی و دوست‌داشتنی را کشف کن.',
 intro:'لوازم‌التحریر مورد علاقه‌ات را انتخاب کن.',
 products:defaultProducts,
 banners:[
  {title:'برای شروعی پر از رنگ آماده‌ای؟',text:'محصولات کاربردی و دوست‌داشتنی را کشف کن.',color:'#dff6ef'},
  {title:'ایده‌های بزرگ از همین‌جا شروع می‌شوند',text:'لوازم مورد نیاز مدرسه و محل کار را پیدا کن.',color:'#fff0d9'},
  {title:'رنگ تازه‌ای به روزت اضافه کن',text:'ابزارهای جذاب برای خلاقیت بیشتر.',color:'#f8e6e2'}
 ],
 orders:[],
 users:[]
};

let data;

try {
 data={...defaults,...JSON.parse(localStorage.getItem('ahmadStore')||'{}')};
} catch {
 data={...defaults};
}

data.products ||= defaultProducts;
data.banners ||= defaults.banners;
data.orders ||= [];
data.users ||= [];

let cart={},
 activeBanner=0,
 bannerTimer=null,
 authMode='signup',
 currentUser=null,
 adminUser=null,
 clickCount=0,
 clickReset=null;

function save(){
 try {
  localStorage.setItem('ahmadStore',JSON.stringify(data));
 } catch(e) {
  console.warn('local cache save failed',e);
 }
}

function toast(msg){
 const t=$('#toast');
 if(!t)return;
 t.textContent=msg;
 t.classList.add('show');
 setTimeout(()=>t.classList.remove('show'),2600);
}

function fmtCard(v){
 return String(v||'').replace(/\s/g,'').replace(/(.{4})/g,'$1 ').trim();
}

function renderBrand(){
 if($('#brandName'))$('#brandName').textContent=data.storeName;
 if($('#footerName'))$('#footerName').textContent=data.storeName;
 if($('#footerCopyright'))$('#footerCopyright').textContent='© '+data.storeName;

 if($('#phoneLink')){
  $('#phoneLink').textContent=fa(data.phone);
  $('#phoneLink').href='tel:'+data.phone;
 }

 if($('#cardNumber'))$('#cardNumber').textContent=fmtCard(data.cardNumber);
 if($('#cardHolder'))$('#cardHolder').textContent=data.cardHolder;
}

function renderProducts(){
 const q=($('#search')?.value||'').trim().toLowerCase();
 const cat=$('#category')?.value||'همه';

 const ps=data.products.filter(p=>
  (cat==='همه'||p.category===cat)&&
  (`${p.name} ${p.description||''}`).toLowerCase().includes(q)
 );

 const grid=$('#productGrid');
 if(!grid)return;

 grid.innerHTML=ps.length?ps.map(p=>`
  <article class="product">
   <div class="product-image" style="background:${esc(p.color||'#f1f5ef')}">
    ${p.image||p.image_url
     ?`<img src="${esc(p.image||p.image_url)}" alt="${esc(p.name)}">`
     :`<span>${esc(p.emoji||'📚')}</span>`}
   </div>
   <h3>${esc(p.name)}</h3>
   <p class="desc">${esc(p.description||p.category||'')}</p>
   <div class="product-bottom">
    <span class="price">${money(p.price)}</span>
    <button class="add-btn" data-add="${esc(p.id)}" aria-label="افزودن ${esc(p.name)}">+</button>
   </div>
  </article>
 `).join(''):'<div class="empty">محصولی پیدا نشد. عبارت دیگری جست‌وجو کن.</div>';

 $$('[data-add]').forEach(b=>b.onclick=()=>{
  cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;
  renderCart();
  toast('به سبد خرید اضافه شد');
 });
}

function renderCart(){
 const count=Object.values(cart).reduce((a,b)=>a+b,0);

 if($('#cartCount'))$('#cartCount').textContent=fa(count);

 const items=data.products.filter(p=>cart[p.id]);

 if($('#cartItems')){
  $('#cartItems').innerHTML=items.length?items.map(p=>`
   <div class="cart-row">
    <div><b>${esc(p.name)}</b><br><small>${money(p.price)}</small></div>
    <div class="qty">
     <button data-dec="${esc(p.id)}">−</button>
     <b>${fa(cart[p.id])}</b>
     <button data-inc="${esc(p.id)}">+</button>
    </div>
   </div>
  `).join(''):'<div class="empty">سبد خریدت هنوز خالی است.</div>';
 }

 $$('[data-dec]').forEach(b=>b.onclick=()=>{
  cart[b.dataset.dec]--;
  if(cart[b.dataset.dec]<=0)delete cart[b.dataset.dec];
  renderCart();
 });

 $$('[data-inc]').forEach(b=>b.onclick=()=>{
  cart[b.dataset.inc]++;
  renderCart();
 });

 const subtotal=items.reduce((s,p)=>s+(Number(p.price)||0)*cart[p.id],0);

 if($('#cartTotal')){
  $('#cartTotal').innerHTML=
   `جمع محصولات: ${money(subtotal)}<br>
   هزینه ارسال: ${money(data.shipping)}
   <strong>مبلغ نهایی: ${money(subtotal+(count?Number(data.shipping):0))}</strong>`;
 }

 if($('#checkoutOpen'))$('#checkoutOpen').disabled=!count;
}

function showModal(id){
 closePanels();
 $('#overlay')?.classList.add('show');
 $('#'+id)?.classList.add('show');
}

function closePanels(){
 $$('.modal').forEach(m=>m.classList.remove('show'));
 $('#cartDrawer')?.classList.remove('open');
 $('#overlay')?.classList.remove('show');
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

 if($('#bannerTitle'))$('#bannerTitle').textContent=b.title;
 if($('#bannerText'))$('#bannerText').textContent=b.text||'';
 if($('#banner'))$('#banner').style.background=b.color||'#dff6ef';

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

// بارگذاری کتابخانه Supabase
function loadSupabaseLibrary(){
 return new Promise((resolve,reject)=>{
  if(window.supabase?.createClient){
   resolve();
   return;
  }

  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  script.onload=resolve;
  script.onerror=()=>reject(new Error('بارگذاری کتابخانه اتصال ناموفق بود'));
  document.head.appendChild(script);
 });
}

// اتصال آنلاین و خواندن محصولات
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

  // محصولات دیتابیس
  if(products && products.length){
   data.products=products.map(p=>({
    ...p,
    id:p.id,
    name:p.name,
    description:p.description||'',
    price:Number(p.price||0),
    category:p.category||'سایر',
    image:p.image_url||'',
    emoji:p.emoji||'📚',
    color:p.color||'#e5f4ef'
   }));
  }else{
   // دیتابیس خالی است، محصولات پیش‌فرض نمایش داده می‌شوند
   data.products=defaultProducts;
  }

  // دریافت تنظیمات
  const {data:settings,error:settingsError}=await sb
   .from('store_settings')
   .select('*')
   .eq('id',1)
   .maybeSingle();

  if(settingsError){
   console.warn('Settings error:',settingsError);
  }

  if(settings){
   data.storeName=settings.store_name||data.storeName;
   data.phone=settings.phone||data.phone;
   data.cardNumber=settings.card_number||data.cardNumber;
   data.cardHolder=settings.card_holder||data.cardHolder;
   data.shipping=Number(settings.shipping_cost??data.shipping);
  }

  renderBrand();
  renderProducts();
  renderCart();
  save();

  if(products && products.length){
   toast(`${fa(products.length)} محصول آنلاین بارگذاری شد ✅`);
  }else{
   toast('اتصال برقرار شد؛ محصولات پیش‌فرض نمایش داده می‌شوند');
  }

  console.log('Supabase connected successfully');
  console.log('Online products:',products);

 }catch(err){
  console.error('Supabase connection error:',err);

  // اگر اتصال ناموفق شد، سایت خالی نماند
  data.products=defaultProducts;

  renderBrand();
  renderProducts();
  renderCart();

  toast('اتصال آنلاین ناموفق بود؛ محصولات پیش‌فرض نمایش داده شدند');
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

  if($('#authTitle')){
   $('#authTitle').textContent=authMode==='signup'?'ایجاد حساب کاربری':'ورود به حساب';
  }

  if($('#authNameWrap'))$('#authNameWrap').hidden=authMode==='login';

  if($('#authToggle')){
   $('#authToggle').textContent=authMode==='signup'
    ?'قبلاً حساب ساخته‌ام؛ ورود'
    :'حساب ندارم؛ ایجاد حساب';
  }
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

  if(!data.banners.length){
   data.banners=[...defaults.banners.slice(0,1)];
  }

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

// شروع برنامه
renderBrand();
renderProducts();
renderCart();
startBanner();
connectBackend();