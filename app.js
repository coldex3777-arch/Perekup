import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://waflqtcmppmgpzwfkrkx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_iY24SUTYs1U2qqAefZ2I4w_pICAfnOV";
const configured = !SUPABASE_URL.startsWith("ВСТАВЬ_") && !SUPABASE_ANON_KEY.startsWith("ВСТАВЬ_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (s) => document.querySelector(s);
const state = { user:null, profile:null, inventory:[], listings:[], chats:[], activeChat:null, chatChannel:null, messageChannel:null, authMode:"login", repair:null, repairStep:0, repairMistakes:0 };

const repairSteps = [
  {title:"Подготовка", text:"Положи телефон на рабочий коврик и выключи его.", options:["Выключить смартфон","Сразу снять дисплей","Проверить камеру"], correct:0, icon:"🔌"},
  {title:"Открутить винты", text:"Выбери правильное действие для безопасного открытия корпуса.", options:["Открутить нижние винты","Дёрнуть экран","Нагреть аккумулятор"], correct:0, icon:"🪛"},
  {title:"Снять старый дисплей", text:"Аккуратно отдели дисплей, не повредив шлейф.", options:["Резко потянуть","Прогреть край и приподнять присоской","Поддеть батарею"], correct:1, icon:"📱"},
  {title:"Отключить шлейф", text:"Перед установкой нового экрана отключи коннектор.", options:["Отключить коннектор шлейфа","Залить спиртом плату","Согнуть шлейф"], correct:0, icon:"🔧"},
  {title:"Установить новый дисплей", text:"Подключи новый экран и проверь изображение.", options:["Подключить шлейф и проверить экран","Сразу приклеить экран","Нажать на центр дисплея"], correct:0, icon:"✨"},
  {title:"Финальная сборка", text:"Закрой корпус и проверь смартфон.", options:["Проверить экран и аккуратно закрыть корпус","Оставить винты внутри","Сильно прижать экран"], correct:0, icon:"✅"}
];

const NPC_CATALOG = [
  {title:"iPhone 13 128GB", brand:"Apple", base:15500},
  {title:"iPhone 14 Pro 256GB", brand:"Apple", base:26000},
  {title:"iPhone 11 64GB", brand:"Apple", base:8500},
  {title:"Samsung Galaxy S23 Ultra", brand:"Samsung", base:24000},
  {title:"Samsung Galaxy A54 128GB", brand:"Samsung", base:8800},
  {title:"Xiaomi 13T Pro 512GB", brand:"Xiaomi", base:14500},
  {title:"Redmi Note 13 Pro", brand:"Xiaomi", base:7600},
  {title:"Google Pixel 8 128GB", brand:"Google", base:16500},
  {title:"OnePlus 11 256GB", brand:"OnePlus", base:15000},
  {title:"Nothing Phone (2) 256GB", brand:"Nothing", base:14000},
  {title:"Honor 90 256GB", brand:"Honor", base:9500},
  {title:"Realme GT Neo 3", brand:"Realme", base:8900},
  {title:"Motorola Edge 40 Pro", brand:"Motorola", base:12500},
  {title:"Sony Xperia 5 IV", brand:"Sony", base:13500}
];

function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function money(n){return new Intl.NumberFormat("uk-UA").format(n)+" ₴";}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000);}
function setAuthMessage(msg){$("#authMessage").textContent=msg;}
function showAuth(){ $("#authView").classList.remove("hidden"); $("#gameView").classList.add("hidden"); $("#userbar").textContent=""; }
function showGame(){ $("#authView").classList.add("hidden"); $("#gameView").classList.remove("hidden"); }

const PHONE_COLORS=[["#2b2f36","#454b55"],["#e9e4da","#cfc7b8"],["#3f5d7d","#5d7fa3"],["#7a4e8c","#9a6fae"],["#c75b4a","#e07a68"],["#2f6b55","#5fa587"],["#d9b25c","#ecc97c"],["#9aa7b4","#bcc6cf"],["#1f3b5c","#35587f"],["#e6a3b4","#f2c1cd"],["#4a7a8c","#6a9cae"],["#f2f2f0","#dcdcd8"],["#b8462f","#d9674f"],["#3c3a6e","#5b58a0"],["#8fb8a2","#b1d4c1"],["#e07b2a","#f39b52"]];
const BRANDS=["Apple","Samsung","Xiaomi","Google","OnePlus","Vivo","Nothing","Huawei","Honor","Oppo","Realme","Motorola","Sony"];
const BRAND_PATTERNS=[["Apple",/iphone|apple/],["Samsung",/samsung|galaxy/],["Xiaomi",/xiaomi|redmi|poco|\bmi\s?\d/],["Google",/pixel|google/],["OnePlus",/one\s?plus|nord/],["Vivo",/vivo|iqoo/],["Nothing",/nothing|\bcmf\b/],["Huawei",/huawei|\bmate\s?\d|\bp\d0\b|nova/],["Honor",/honor/],["Oppo",/oppo|find x|reno/],["Realme",/realme|narzo/],["Motorola",/motorola|\bmoto\b|razr|\bedge\s?\d/],["Sony",/sony|xperia/]];

function hashStr(s=""){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0;}
function guessBrand(brand,model=""){
  const known=BRANDS.find(x=>x.toLowerCase()===String(brand||"").toLowerCase());if(known)return known;
  const m=String(model).toLowerCase(),hit=BRAND_PATTERNS.find(([,re])=>re.test(m));return hit?hit[0]:"Other";
}
function phoneIcon(brand,model="",size=84){
  const b=guessBrand(brand,model),h=hashStr(b+"|"+model);
  let [body,edge]=PHONE_COLORS[h%PHONE_COLORS.length];
  if(b==="Nothing")[body,edge]=h%2?["#1c1d20","#3b3d42"]:["#eeeeea","#c4c4bd"];
  const lens=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#111" stroke="${edge}" stroke-width="1.5"/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${r*.28}" fill="#6f8fb3" opacity=".8"/>`;
  const flash=(x,y,r=1.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#f6e7a8"/>`;
  const pro=/pro|ultra|max|plus|\+/i.test(model),v=(h>>4)%3;let cam="",extra="";
  switch(b){
    case"Apple":cam=`<rect x="9" y="9" width="${pro?26:22}" height="${pro?26:22}" rx="7" fill="${edge}" opacity=".9"/>`+(pro?lens(17,17,4.5)+lens(17,28,4.5)+lens(27,22.5,4.5):lens(16,16,4.5)+lens(16,27,4.5))+flash(pro?30:27,pro?13:14);break;
    case"Samsung":for(let i=0;i<(pro?4:3);i++)cam+=lens(15,15+i*10,4.2);cam+=flash(25,15);break;
    case"Xiaomi":{const w=v===0?30:26;cam=`<rect x="9" y="9" width="${w}" height="${w}" rx="${v===2?w/2:8}" fill="#16181c"/>`+lens(17,17,4.6)+lens(9+w-8,17,4.6)+lens(17,9+w-8,4.6)+flash(9+w-8,9+w-8,2);break;}
    case"Google":cam=`<rect x="3" y="15" width="44" height="13" rx="6.5" fill="#16181c"/>`+lens(14,21.5,3.8)+lens(24,21.5,3.8)+(pro?lens(34,21.5,3.8):"")+flash(pro?41:33,21.5);break;
    case"OnePlus":cam=`<circle cx="19" cy="20" r="13" fill="#16181c" stroke="${edge}" stroke-width="2"/>`+lens(19,13.5,3.6)+lens(13.5,23,3.6)+lens(24.5,23,3.6)+flash(37,12);break;
    case"Vivo":cam=`<rect x="5" y="7" width="40" height="26" rx="8" fill="#16181c"/><circle cx="25" cy="20" r="10" fill="none" stroke="#c9a96a" stroke-width="1.4"/>`+lens(20,17,3.4)+lens(30,17,3.4)+lens(25,24.5,3.4)+flash(40,12,1.4);break;
    case"Nothing":{const glow=h%2?"#ffffff":"#2a2a2a";cam=`<rect x="8" y="8" width="13" height="24" rx="6.5" fill="#16181c"/>`+lens(14.5,14,3.6)+lens(14.5,26,3.6);
      extra=`<g fill="none" stroke="${glow}" stroke-width="1.6" stroke-linecap="round" opacity=".85"><path d="M26 9 A13 13 0 0 1 38 22"/><path d="M40 30 L40 46"/><circle cx="25" cy="64" r="7"/><path d="M25 74 L25 80"/></g>`+flash(33,12,1.4);break;}
    case"Huawei":cam=`<circle cx="25" cy="22" r="14" fill="#16181c" stroke="${edge}" stroke-width="2.5"/><circle cx="25" cy="22" r="10.5" fill="none" stroke="#c9a96a" stroke-width=".8"/>`+lens(20,17.5,3.2)+lens(30,17.5,3.2)+lens(20,26.5,3.2)+lens(30,26.5,3.2);break;
    case"Honor":cam=`<circle cx="25" cy="16" r="8.5" fill="#16181c" stroke="${edge}" stroke-width="1.5"/><circle cx="25" cy="34" r="8.5" fill="#16181c" stroke="${edge}" stroke-width="1.5"/>`+lens(21.5,16,3)+lens(28.5,16,3)+lens(25,34,4)+flash(37,25);break;
    case"Oppo":cam=v?`<rect x="8" y="8" width="14" height="32" rx="7" fill="#16181c"/>`+lens(15,15,3.8)+lens(15,24,3.8)+lens(15,33,3.8)+flash(27,13):`<circle cx="25" cy="21" r="13" fill="#16181c" stroke="${edge}" stroke-width="2"/>`+lens(20,16.5,3.4)+lens(30,16.5,3.4)+lens(20,26,3.4)+lens(30,26,3.4);break;
    case"Realme":cam=`<rect x="7" y="7" width="36" height="22" rx="6" fill="#16181c"/>`+lens(16,18,6)+lens(31,18,4.2)+flash(39,11,1.3);extra=`<rect x="4" y="42" width="42" height="2" fill="${edge}" opacity=".6"/>`;break;
    case"Motorola":cam=`<rect x="8" y="8" width="20" height="26" rx="6" fill="#16181c"/>`+lens(18,15,4.2)+lens(18,27,4.2)+flash(33,12);extra=`<circle cx="25" cy="54" r="6" fill="none" stroke="${edge}" stroke-width="1.4"/><path d="M21 56 L23 51 L25 55 L27 51 L29 56" fill="none" stroke="${edge}" stroke-width="1.2"/>`;break;
    case"Sony":cam=`<rect x="7" y="6" width="9" height="34" rx="4.5" fill="#16181c"/>`+lens(11.5,12,3.2)+lens(11.5,22,3.2)+lens(11.5,32,3.2)+flash(21,9,1.3);break;
    default:cam=`<circle cx="25" cy="21" r="12" fill="#16181c"/>`+lens(25,15.5,3.6)+lens(20,25,3.6)+lens(30,25,3.6)+(v?flash(25,21,1.4):"");
  }
  const tag=(b==="Other"?(String(model).split(" ")[0]||"PHONE"):b).slice(0,9).toUpperCase();
  return `<svg class="phone-svg" viewBox="0 0 50 92" width="${size*50/92}" height="${size}" role="img" aria-label="${escapeHtml(`${b} ${model}`.trim())}"><rect x="1" y="1" width="48" height="90" rx="9" fill="${body}" stroke="${edge}" stroke-width="2"/><rect x="4" y="4" width="42" height="84" rx="7" fill="none" stroke="#fff" stroke-opacity=".12"/>${cam}${extra}<text x="25" y="76" text-anchor="middle" font-family="system-ui,sans-serif" font-size="5.5" font-weight="700" fill="${edge}" letter-spacing=".4">${escapeHtml(tag)}</text></svg>`;
}

document.querySelectorAll("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>{
  state.authMode=b.dataset.authTab;
  document.querySelectorAll("[data-auth-tab]").forEach(x=>x.classList.toggle("active",x===b));
  $("#nameLabel").classList.toggle("hidden",state.authMode!=="signup");
  $("#authSubmit").textContent=state.authMode==="signup"?"Создать аккаунт":"Войти";
  setAuthMessage("");
}));

$("#authForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!configured){setAuthMessage("Сначала добавь URL и anon key Supabase в app.js.");return;}
  const email=$("#email").value.trim(), password=$("#password").value, username=$("#username").value.trim();
  $("#authSubmit").disabled=true;
  try{
    if(state.authMode==="signup"){
      const {error}=await supabase.auth.signUp({email,password,options:{data:{username:username||email.split("@")[0]}}});
      if(error)throw error;
      setAuthMessage("Аккаунт создан! Если не вошло автоматически — нажми «Войти».");
    }else{
      const {error}=await supabase.auth.signInWithPassword({email,password});
      if(error)throw error;
    }
  }catch(err){setAuthMessage(err.message||"Ошибка авторизации");}
  finally{$("#authSubmit").disabled=false;}
});

async function loadGame(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){showAuth();return;}
  state.user=user;
  const {data:profile,error}=await supabase.from("profiles").select("*").eq("id",user.id).single();
  if(error){toast("Не удалось загрузить профиль: "+error.message);return;}
  state.profile=profile;
  await Promise.all([loadInventory(),loadMarket(),loadChats()]);
  showGame();renderProfile();renderBalance();
  $("#userbar").innerHTML=`${escapeHtml(profile.username)} · <button id="logoutBtn" class="link-button">Выйти</button>`;
  $("#logoutBtn").onclick=async()=>{await supabase.auth.signOut();state.user=null;showAuth();};
  subscribeRealtime();
  startGameLoops();
}

async function loadInventory(){
  const {data,error}=await supabase.from("inventory").select("*").eq("owner_id",state.user.id).order("created_at",{ascending:false});
  if(error){toast(error.message);return;}
  state.inventory=data||[];renderShelf();
}

async function loadMarket(){
  const {data,error}=await supabase.from("listings").select("*").eq("status","active").order("created_at",{ascending:false});
  if(error){toast(error.message);return;}
  state.listings=data||[];
  await ensureNpcListings();
  renderMarket();
}

async function ensureNpcListings(){
  const npcCount = state.listings.filter(x=>x.is_npc).length;
  if(npcCount >= 6) return;
  const item = NPC_CATALOG[Math.floor(Math.random()*NPC_CATALOG.length)];
  const conditions = [
    {name:"Отличное", mult:1.05, batMin:88, batMax:99},
    {name:"Хорошее", mult:0.92, batMin:80, batMax:92},
    {name:"Есть следы использования", mult:0.78, batMin:72, batMax:85},
    {name:"Требует внимания", mult:0.65, batMin:65, batMax:79}
  ];
  const cond = conditions[Math.floor(Math.random()*conditions.length)];
  const bat = Math.floor(cond.batMin + Math.random()*(cond.batMax - cond.batMin + 1));
  const price = Math.round((item.base * cond.mult * (0.9 + Math.random()*0.2)) / 50) * 50;
  await supabase.rpc("spawn_npc_listing", {
    p_title: item.title,
    p_brand: item.brand,
    p_condition: cond.name,
    p_battery: bat,
    p_price: price
  });
  const {data} = await supabase.from("listings").select("*").eq("status","active").order("created_at",{ascending:false});
  if(data) state.listings = data;
}

async function checkNpcBuyers(){
  if(!state.user) return;
  const myListings = state.listings.filter(x => !x.is_npc && x.seller_id === state.user.id && x.status === "active");
  if(!myListings.length) return;
  const target = myListings[Math.floor(Math.random()*myListings.length)];
  const found = NPC_CATALOG.find(x => target.title.toLowerCase().includes(x.title.toLowerCase().split(" ")[0]));
  const fairPrice = found ? found.base * 1.35 : 22000;
  if(target.price <= fairPrice && Math.random() < 0.65){
    const {data, error} = await supabase.rpc("npc_buy_player_listing", {p_listing_id: target.id});
    if(!error && data?.sold){
      toast(`Покупатель забрал ${data.title} за ${money(data.price)}! (+2 репутации)`);
      await Promise.all([refreshProfile(), loadMarket()]);
    }
  }
}

let loopsStarted = false;
function startGameLoops(){
  if(loopsStarted) return;
  loopsStarted = true;
  setInterval(checkNpcBuyers, 35000);
  setInterval(ensureNpcListings, 60000);
}

async function loadChats(){
  const {data,error}=await supabase.from("conversations").select("*, listing:listings(title), a:profiles!conversations_participant_a_fkey(username), b:profiles!conversations_participant_b_fkey(username)").or(`participant_a.eq.${state.user.id},participant_b.eq.${state.user.id}`).order("created_at",{ascending:false});
  if(error){console.warn(error);return;}
  state.chats=data||[];renderChatList();
}

function renderBalance(){
  $("#balance").textContent=money(state.profile.balance);
  $("#rep").textContent=`Репутация: ${state.profile.reputation}/100`;
}

function renderMarket(){
  const q=($("#searchMarket")?.value||"").toLowerCase(), brand=$("#brandFilter")?.value||"";
  const rows=state.listings.filter(x=>(!q||x.title.toLowerCase().includes(q))&&(!brand||guessBrand(x.brand,x.title)===brand));
  $("#marketList").innerHTML=rows.length?rows.map(x=>`
    <article class="listing">
      <div class="listing-top"><span class="tag">${x.is_npc?"РЫНОК":(x.seller_id===state.user.id?"ТВОЙ ЛОТ":"ИГРОК")}</span>${phoneIcon(x.brand,x.title,92)}</div>
      <div class="listing-body"><h3>${escapeHtml(x.title)}</h3><div class="listing-meta"><span>${escapeHtml(x.condition)}</span><span>Аккумулятор ${x.battery_health}%</span><span>${escapeHtml(guessBrand(x.brand,x.title))}</span></div>
      <div class="price">${money(x.price)}</div><div class="listing-actions">
      ${x.seller_id===state.user.id?`<button class="secondary" disabled>Выставлено на продажу</button>`:`<button class="primary" data-buy="${x.id}">Купить</button>`}
      ${!x.is_npc&&x.seller_id!==state.user.id?`<button class="secondary" data-chat="${x.id}" data-seller="${x.seller_id}">Написать</button>`:""}
      </div></div></article>`).join(""):`<div class="empty">Ничего не найдено. Попробуй изменить поиск.</div>`;
  document.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buyListing(b.dataset.buy));
  document.querySelectorAll("[data-chat]").forEach(b=>b.onclick=()=>openChatWith(b.dataset.seller,b.dataset.chat));
}

async function buyListing(id){
  try{
    const {error}=await supabase.rpc("buy_listing",{p_listing_id:id});if(error)throw error;
    await refreshProfile();await Promise.all([loadInventory(),loadMarket()]);toast("Телефон куплен и добавлен на полку!");
  }catch(e){toast(e.message);}
}

function phoneCard(p){
  const display=p.display_type==="original"?"Оригинал":p.display_type==="compatible"?"Совместимый":"Не проверен";
  return `<article class="phone-card"><div class="phone-icon">${phoneIcon(p.brand,p.model,66)}</div><h3>${escapeHtml(p.model)}</h3><div class="listing-meta"><span>Батарея: ${p.battery_health}%</span><span>Дисплей: ${display}</span></div><div class="price">${money(p.purchase_price)}</div><div class="phone-actions"><button class="secondary" data-diagnose="${p.id}">Диагностика</button><button class="secondary" data-repair="${p.id}">Ремонт</button><button class="primary" data-sell="${p.id}">Продать</button></div></article>`;
}

function attachPhoneActions(root){
  root.querySelectorAll("[data-diagnose]").forEach(b=>b.onclick=()=>diagnose(b.dataset.diagnose));
  root.querySelectorAll("[data-repair]").forEach(b=>b.onclick=()=>openRepair(b.dataset.repair));
  root.querySelectorAll("[data-sell]").forEach(b=>b.onclick=()=>publishPhone(b.dataset.sell));
}

function renderShelf(){
  $("#shelfCount").innerHTML=`${state.inventory.length} / ${state.profile.shelf_limit} · <button id="expandShelfBtn" class="link-button" style="color:#197346;font-weight:700">+4 места (10 000 ₴)</button>`;
  const expBtn = $("#expandShelfBtn");
  if(expBtn) expBtn.onclick = expandShelf;
  $("#shelfList").innerHTML=state.inventory.length?state.inventory.map(phoneCard).join(""):`<div class="empty">Полка пока пустая. Перейди в маркет и купи первый телефон.</div>`;
  $("#profileShelf").innerHTML=state.inventory.length?state.inventory.map(phoneCard).join(""):`<div class="empty">На полке пока нет телефонов.</div>`;
  attachPhoneActions($("#shelfList"));attachPhoneActions($("#profileShelf"));
}

async function expandShelf(){
  if(!confirm("Расширить полку на +4 места за 10 000 ₴?")) return;
  try{
    const {error}=await supabase.rpc("expand_shelf");
    if(error)throw error;
    await refreshProfile();renderShelf();toast("Полка расширена на +4 места!");
  }catch(e){toast(e.message);}
}

function diagnose(id){
  const p=state.inventory.find(x=>x.id===id);if(!p)return;
  $("#phoneDialogContent").innerHTML=`<div class="eyebrow">ТЕХНИЧЕСКАЯ ПРОВЕРКА</div><h2>${escapeHtml(p.model)}</h2><div class="detail-grid">
  <div class="detail">Состояние аккумулятора<strong>${p.battery_health}%</strong></div>
  <div class="detail">Износ аккумулятора<strong>${100-p.battery_health}%</strong></div>
  <div class="detail">Дисплей<strong>${p.display_type==="original"?"Оригинальный":p.display_type==="compatible"?"Совместимый":"Неизвестно"}</strong></div>
  <div class="detail">Корпус<strong>${escapeHtml(p.condition)}</strong></div></div>
  <p class="small-note">Battery Health — сохранённое игровое значение для этого конкретного смартфона. Износ рассчитывается как 100% минус здоровье батареи.</p>`;
  $("#phoneDialog").showModal();
}

async function publishPhone(id){
  const p=state.inventory.find(x=>x.id===id);const raw=prompt(`За сколько выставить ${p.model}?`,String(Math.round(p.purchase_price*1.2)));
  if(raw===null)return;const price=parseInt(raw,10);if(!Number.isInteger(price)||price<1){toast("Введи корректную цену");return;}
  try{const {error}=await supabase.rpc("publish_phone",{p_inventory_id:id,p_price:price});if(error)throw error;await Promise.all([loadInventory(),loadMarket()]);toast("Объявление опубликовано! Боты-покупатели скоро оценят цену.");}
  catch(e){toast(e.message);}
}

async function refreshProfile(){
  const {data,error}=await supabase.from("profiles").select("*").eq("id",state.user.id).single();if(error)throw error;state.profile=data;renderBalance();renderProfile();
}

function renderProfile(){
  $("#welcomeTitle").textContent=`Привет, ${state.profile.username}!`;
  $("#profileName").textContent=state.profile.username;$("#profileEmail").textContent=state.user.email;
  $("#avatar").textContent=(state.profile.username||"P").slice(0,1).toUpperCase();
  $("#profileStats").textContent=`Баланс: ${money(state.profile.balance)} · Репутация: ${state.profile.reputation}/100 · Мест на полке: ${state.profile.shelf_limit}`;
}

async function openRepair(id){
  const p=state.inventory.find(x=>x.id===id);if(!p)return;
  state.repair={phone:p,orderId:null,quality:null};state.repairStep=0;state.repairMistakes=0;
  renderRepairIntro();$("#repairDialog").showModal();
}

function renderRepairIntro(){
  const p=state.repair.phone;
  $("#repairContent").innerHTML=`<div class="eyebrow">СЕРВИСНЫЙ ЦЕНТР</div><h2>Ремонт смартфона</h2><p class="muted">${escapeHtml(p.model)} (Батарея: ${p.battery_health}%)</p>
  <div class="detail-grid">
    <div class="detail">Оригинальный дисплей<strong>3 500 ₴</strong></div>
    <div class="detail">Совместимый дисплей<strong>1 200 ₴</strong></div>
    <div class="detail">Новый аккумулятор (100%)<strong>900 ₴</strong></div>
    <div class="detail">Текущий дисплей<strong>${p.display_type==="original"?"Оригинал":p.display_type==="compatible"?"Совместимый":"Не проверен"}</strong></div>
  </div>
  <p class="small-note">Для замены дисплея пройди мини-игру из 6 этапов. Замена аккумулятора восстанавливает ёмкость до 100% сразу.</p>
  <div class="listing-actions" style="flex-wrap:wrap">
    <button class="primary" id="orderOriginal">Дисплей оригинал — 3 500 ₴</button>
    <button class="secondary" id="orderCompat">Дисплей совместимый — 1 200 ₴</button>
    <button class="secondary" id="orderBattery" ${p.battery_health>=100?"disabled":""}>Заменить батарею — 900 ₴</button>
  </div>`;
  $("#orderOriginal").onclick=()=>orderDisplay("original");
  $("#orderCompat").onclick=()=>orderDisplay("compatible");
  $("#orderBattery").onclick=()=>doBatteryReplace();
}

async function doBatteryReplace(){
  try{
    const {error}=await supabase.rpc("replace_battery",{p_inventory_id:state.repair.phone.id});
    if(error)throw error;
    await Promise.all([refreshProfile(),loadInventory()]);
    $("#repairDialog").close();
    toast("Аккумулятор заменён! Здоровье батареи: 100%");
  }catch(e){toast(e.message);}
}

async function orderDisplay(quality){
  try{
    const {data,error}=await supabase.rpc("order_display",{p_inventory_id:state.repair.phone.id,p_quality:quality});if(error)throw error;
    state.repair.orderId=data;state.repair.quality=quality;state.repairStep=0;state.repairMistakes=0;
    await refreshProfile();renderRepairStep();toast("Деталь заказана. Начинаем установку!");
  }catch(e){toast(e.message);}
}

function renderRepairStep(){
  const s=repairSteps[state.repairStep], progress=Math.round(state.repairStep/repairSteps.length*100);
  $("#repairContent").innerHTML=`<div class="eyebrow">МИНИ-ИГРА · ЭТАП ${state.repairStep+1} ИЗ ${repairSteps.length}</div><h2>${s.title}</h2><div class="repair-stage"><div class="tool">${s.icon}</div><p>${s.text}</p><div class="pill">Ошибки: ${state.repairMistakes}</div></div><div class="repair-steps">${s.options.map((o,i)=>`<button data-step-choice="${i}">${escapeHtml(o)}</button>`).join("")}</div><div class="small-note">Прогресс: ${progress}% · ${state.repair.quality==="original"?"Оригинальная деталь":"Совместимая деталь"}</div>`;
  $("#repairContent").querySelectorAll("[data-step-choice]").forEach(b=>b.onclick=()=>chooseRepairStep(Number(b.dataset.stepChoice)));
}

async function chooseRepairStep(choice){
  const s=repairSteps[state.repairStep];
  if(choice!==s.correct){state.repairMistakes++;toast("Не совсем! Попробуй ещё раз.");return;}
  state.repairStep++;
  if(state.repairStep<repairSteps.length){renderRepairStep();return;}
  const success=state.repairMistakes<=2;
  try{
    const {data,error}=await supabase.rpc("finish_display_install",{p_order_id:state.repair.orderId,p_success:success});if(error)throw error;
    await Promise.all([refreshProfile(),loadInventory()]);
    $("#repairContent").innerHTML=`<div class="eyebrow">РЕЗУЛЬТАТ РЕМОНТА</div><h2>${success?"Готово!":"Ремонт не удался"}</h2><div class="repair-stage"><div class="tool">${success?"🎉":"⚠️"}</div><p class="${success?"success":"danger"}">${data.message}</p><p class="small-note">Ошибок во время мини-игры: ${state.repairMistakes}. ${success?"Дисплей установлен и сохранён в профиле телефона.":"Заказанная деталь повреждена и больше недоступна."}</p></div><button class="primary wide" id="finishRepair">Закрыть</button>`;
    $("#finishRepair").onclick=()=>$("#repairDialog").close();
  }catch(e){toast(e.message);}
}

async function openChatWith(other,listing){
  try{const {data,error}=await supabase.rpc("get_or_create_chat",{p_other_user:other,p_listing_id:listing});if(error)throw error;await loadChats();openConversation(data);navigate("chats");}
  catch(e){toast(e.message);}
}

function renderChatList(){
  $("#chatCount").textContent=state.chats.length?state.chats.length:"";
  $("#chatList").innerHTML=state.chats.length?state.chats.map(c=>{
    const other=c.participant_a===state.user.id?c.b?.username:c.a?.username;
    return `<div class="chat-item ${state.activeChat===c.id?"active":""}" data-chat-open="${c.id}"><strong>${escapeHtml(other||"Игрок")}</strong><small>${escapeHtml(c.listing?.title||"Диалог")}</small></div>`;
  }).join(""):`<div class="empty">Пока нет диалогов. Открой объявление другого игрока и нажми «Написать».</div>`;
  $("#chatList").querySelectorAll("[data-chat-open]").forEach(b=>b.onclick=()=>openConversation(b.dataset.chatOpen));
}

async function openConversation(id){
  state.activeChat=id;renderChatList();
  const c=state.chats.find(x=>x.id===id);const other=c?(c.participant_a===state.user.id?c.b?.username:c.a?.username):"Игрок";
  $("#chatHeader").textContent=other||"Чат";
  $("#messageInput").disabled=false;$("#sendMessageBtn").disabled=false;
  const {data,error}=await supabase.from("messages").select("*").eq("conversation_id",id).order("created_at",{ascending:true});
  if(error){toast(error.message);return;}renderMessages(data||[]);
  if(state.messageChannel)supabase.removeChannel(state.messageChannel);
  state.messageChannel=supabase.channel("messages-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:`conversation_id=eq.${id}`},payload=>{
    const list=$("#messageList");if(!list.querySelector(`[data-message-id="${payload.new.id}"]`)){appendMessage(payload.new);}
  }).subscribe();
}

function appendMessage(m){
  const list=$("#messageList");const empty=list.querySelector(".empty");if(empty)empty.remove();
  const el=document.createElement("div");el.className="bubble"+(m.sender_id===state.user.id?" mine":"");el.dataset.messageId=m.id;
  el.innerHTML=`${escapeHtml(m.body)}<small>${new Date(m.created_at).toLocaleString()}</small>`;list.appendChild(el);list.scrollTop=list.scrollHeight;
}

function renderMessages(rows){$("#messageList").innerHTML="";if(!rows.length){$("#messageList").innerHTML='<div class="empty">Напиши первое сообщение!</div>';return;}rows.forEach(appendMessage);}

$("#sendMessageForm").addEventListener("submit",async e=>{
  e.preventDefault();const body=$("#messageInput").value.trim();if(!body||!state.activeChat)return;
  $("#sendMessageBtn").disabled=true;
  const {error}=await supabase.from("messages").insert({conversation_id:state.activeChat,sender_id:state.user.id,body});
  $("#sendMessageBtn").disabled=false;
  if(error){toast(error.message);return;}$("#messageInput").value="";
});

function navigate(view){
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  ["market","shelf","chats","profile"].forEach(v=>$("#"+v+"View").classList.toggle("hidden",v!==view));
}
document.querySelectorAll(".nav-btn").forEach(b=>b.onclick=()=>navigate(b.dataset.view));
document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>navigate(b.dataset.goto));
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$("#"+b.dataset.close).close());
$("#refreshMarket").onclick=loadMarket;
$("#searchMarket").addEventListener("input",renderMarket);$("#brandFilter").addEventListener("change",renderMarket);

function subscribeRealtime(){
  if(state.chatChannel)supabase.removeChannel(state.chatChannel);
  state.chatChannel=supabase.channel("market-live").on("postgres_changes",{event:"*",schema:"public",table:"listings"},()=>loadMarket()).subscribe();
}

supabase?.auth.onAuthStateChange((_event,session)=>{if(session?.user&&!state.user){setTimeout(loadGame,0);}else if(!session){state.user=null;showAuth();}});
if(!configured){showAuth();setAuthMessage("Настрой Supabase: открой app.js и вставь Project URL и anon public key.");}
else{supabase.auth.getSession().then(({data})=>{if(data.session)loadGame();else showAuth();});}
setInterval(async () => {
  if (!state.user) return;
  await Promise.all([loadMarket(), loadChats(), refreshProfile()]);
  if (state.activeChat) {
    const { data } = await supabase.from("messages").select("*").eq("conversation_id", state.activeChat).order("created_at", { ascending: true });
    if (data) {
      const list = $("#messageList");
      data.forEach(m => { if (!list.querySelector(`[data-message-id="${m.id}"]`)) appendMessage(m); });
    }
  }
}, 4000);
