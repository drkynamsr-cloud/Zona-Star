// 1) Buat project di Supabase, lalu isi dua nilai di bawah ini.
const SUPABASE_URL = "ISI_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "ISI_SUPABASE_ANON_KEY";

const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.startsWith("ISI_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentUser = null;
let currentChatUser = null;

const $ = (id) => document.getElementById(id);
const escapeHtml = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say = (id, message) => { $(id).textContent = message; };

function requireSetup() {
  if (!db) {
    alert("Website belum terhubung ke Supabase. Ikuti langkah di README.md dan isi URL serta anon key di app.js.");
    return false;
  }
  return true;
}
function setSignedIn(user) {
  currentUser = user;
  $("authOpen").classList.toggle("hidden", !!user);
  $("logoutBtn").classList.toggle("hidden", !user);
  $("userLabel").textContent = user ? "Masuk sebagai " + (user.user_metadata?.username || user.email) : "Kamu belum masuk.";
}
async function loadProfile() {
  if (!currentUser) return;
  const username = currentUser.user_metadata?.username || currentUser.email.split("@")[0];
  await db.from("profiles").upsert({id: currentUser.id, username}, {onConflict:"id"});
}
async function refreshSession() {
  if (!db) return;
  const {data:{session}} = await db.auth.getSession();
  setSignedIn(session?.user || null);
  if (currentUser) await loadProfile();
  await loadFeed();
}
$("authOpen").addEventListener("click", () => $("authDialog").showModal());
$("loginBtn").addEventListener("click", async () => {
  if (!requireSetup()) return;
  const {error} = await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  say("authStatus", error ? error.message : "Berhasil masuk.");
  if (!error) { $("authDialog").close(); await refreshSession(); }
});
$("signupBtn").addEventListener("click", async () => {
  if (!requireSetup()) return;
  const username = $("username").value.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return say("authStatus","Username 3–24 karakter: huruf kecil, angka, atau underscore.");
  const {error} = await db.auth.signUp({email:$("email").value.trim(),password:$("password").value,
    options:{data:{username}}});
  say("authStatus", error ? error.message : "Pendaftaran berhasil. Cek email untuk verifikasi jika diminta, lalu masuk.");
});
$("logoutBtn").addEventListener("click", async () => { if (db) { await db.auth.signOut(); setSignedIn(null); await loadFeed(); } });

$("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!requireSetup()) return;
  if (!currentUser) return say("uploadStatus","Masuk terlebih dahulu.");
  const file = $("videoFile").files[0];
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) return say("uploadStatus","Ukuran video maksimal 50 MB.");
  if (!["video/mp4","video/webm","video/quicktime"].includes(file.type)) return say("uploadStatus","Format yang didukung: MP4, WebM, atau MOV.");
  say("uploadStatus","Sedang mengunggah...");
  const path = `${currentUser.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
  const {error:uploadError} = await db.storage.from("videos").upload(path,file,{contentType:file.type,upsert:false});
  if (uploadError) return say("uploadStatus","Upload gagal: " + uploadError.message);
  const {data:{publicUrl}} = db.storage.from("videos").getPublicUrl(path);
  const {error} = await db.from("videos").insert({user_id:currentUser.id,title:$("videoTitle").value.trim(),
    category:$("videoCategory").value,video_url:publicUrl,storage_path:path});
  if (error) {
    await db.storage.from("videos").remove([path]);
    return say("uploadStatus","Gagal menyimpan video: " + error.message);
  }
  $("uploadForm").reset(); say("uploadStatus","Video berhasil diunggah!");
  await loadFeed();
});

async function loadFeed() {
  const target = $("feedList");
  if (!db) { target.innerHTML = '<div class="empty card">Hubungkan Supabase untuk menampilkan video komunitas.</div>'; return; }
  const {data:posts,error} = await db.from("videos").select("*,profiles(username)").order("created_at",{ascending:false}).limit(40);
  if (error) { target.textContent = "Gagal memuat video: " + error.message; return; }
  if (!posts?.length) { target.innerHTML = '<div class="empty card">Belum ada video. Jadilah yang pertama berbagi karya!</div>'; return; }
  const {data:likes} = currentUser ? await db.from("likes").select("video_id").eq("user_id",currentUser.id) : {data:[]};
  const liked = new Set((likes||[]).map(x=>x.video_id));
  const {data:followRows} = currentUser ? await db.from("follows").select("following_id").eq("follower_id",currentUser.id) : {data:[]};
  const following = new Set((followRows||[]).map(x=>x.following_id));
  const {data:comments} = await db.from("comments").select("id,video_id,user_id,body,created_at,profiles(username)").order("created_at",{ascending:true}).limit(150);
  target.innerHTML = posts.map(p => {
    const owner = p.profiles?.username || "pengguna";
    const own = currentUser?.id === p.user_id;
    const pc = (comments||[]).filter(c=>c.video_id===p.id);
    return `<article class="video-card card" data-id="${p.id}">
      <div class="video-top"><span class="video-user">@${escapeHtml(owner)}</span><span class="video-date">${new Date(p.created_at).toLocaleDateString("id-ID")}</span></div>
      <h3 class="video-title">${escapeHtml(p.title)}</h3><span class="video-category">${escapeHtml(p.category)}</span>
      <video class="video-player" controls playsinline preload="metadata" src="${escapeHtml(p.video_url)}"></video>
      <div class="video-actions">
        <button class="action-btn ${liked.has(p.id)?"active":""}" data-action="like">♥ ${liked.has(p.id)?"Disukai":"Suka"}</button>
        ${!own && currentUser ? `<button class="action-btn ${following.has(p.user_id)?"active":""}" data-action="follow" data-user="${p.user_id}">${following.has(p.user_id)?"✓ Mengikuti":"+ Ikuti"} @${escapeHtml(owner)}</button>` : ""}
        <button class="action-btn" data-action="share">↗ Bagikan</button>
      </div>
      <div class="comment-area"><strong style="font-size:12px">Komentar (${pc.length})</strong>
        <div class="comment-list">${pc.map(c=>`<div><b>@${escapeHtml(c.profiles?.username||"pengguna")}</b>: ${escapeHtml(c.body)}</div>`).join("")}</div>
        <form class="comment-form"><input maxlength="500" placeholder="${currentUser?"Tulis komentar...":"Masuk untuk berkomentar"}" ${currentUser?"":"disabled"} required><button class="button button-light" ${currentUser?"":"disabled"}>Kirim</button></form>
      </div></article>`;
  }).join("");
}
$("feedList").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]"); if (!btn) return;
  const card = btn.closest(".video-card"), id = card.dataset.id, action = btn.dataset.action;
  if (action==="share") {
    const shareData={title:"Zona Star",text:"Lihat video ini di Zona Star",url:location.href.split("#")[0]+"#feed"};
    if (navigator.share) await navigator.share(shareData); else { await navigator.clipboard.writeText(shareData.url); alert("Link halaman disalin."); }
    return;
  }
  if (!requireSetup() || !currentUser) return alert("Masuk terlebih dahulu.");
  if (action==="like") {
    const {data:existing} = await db.from("likes").select("id").eq("video_id",id).eq("user_id",currentUser.id).maybeSingle();
    if (existing) await db.from("likes").delete().eq("id",existing.id);
    else await db.from("likes").insert({video_id:id,user_id:currentUser.id});
  }
  if (action==="follow") {
    const uid=btn.dataset.user;
    const {data:existing} = await db.from("follows").select("follower_id").eq("follower_id",currentUser.id).eq("following_id",uid).maybeSingle();
    if (existing) await db.from("follows").delete().eq("follower_id",currentUser.id).eq("following_id",uid);
    else await db.from("follows").insert({follower_id:currentUser.id,following_id:uid});
  }
  await loadFeed();
});
$("feedList").addEventListener("submit", async (e) => {
  if (!e.target.matches(".comment-form")) return;
  e.preventDefault();
  if (!currentUser) return alert("Masuk terlebih dahulu.");
  const card=e.target.closest(".video-card"), body=e.target.querySelector("input").value.trim();
  if (!body) return;
  const {error}=await db.from("comments").insert({video_id:card.dataset.id,user_id:currentUser.id,body});
  if (error) alert(error.message); else await loadFeed();
});
$("refreshBtn").addEventListener("click",loadFeed);

$("loadDmBtn").addEventListener("click", async () => {
  if (!requireSetup() || !currentUser) return alert("Masuk terlebih dahulu.");
  const name=$("dmUsername").value.trim().toLowerCase();
  if (!name) return;
  const {data:profile,error}=await db.from("profiles").select("id,username").eq("username",name).maybeSingle();
  if (error || !profile) return say("chatWith","Username tidak ditemukan.");
  if (profile.id===currentUser.id) return say("chatWith","Kamu tidak bisa mengirim DM ke diri sendiri.");
  currentChatUser=profile;
  say("chatWith","Chat dengan @"+profile.username);
  await loadMessages();
});
async function loadMessages() {
  if (!currentChatUser) return;
  const {data,error}=await db.from("messages").select("*")
    .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${currentChatUser.id}),and(sender_id.eq.${currentChatUser.id},receiver_id.eq.${currentUser.id})`)
    .order("created_at",{ascending:true}).limit(100);
  if (error) { $("chatMessages").textContent=error.message; return; }
  $("chatMessages").innerHTML=(data||[]).map(m=>`<div class="bubble ${m.sender_id===currentUser.id?"mine":""}">${escapeHtml(m.body)}<small>${new Date(m.created_at).toLocaleString("id-ID")}</small></div>`).join("") || '<p class="muted">Belum ada pesan. Sapa dengan sopan!</p>';
  $("chatMessages").scrollTop=$("chatMessages").scrollHeight;
}
$("dmForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if (!requireSetup() || !currentUser) return alert("Masuk terlebih dahulu.");
  if (!currentChatUser) return alert("Buka chat dengan username terlebih dahulu.");
  const body=$("dmText").value.trim(); if(!body)return;
  const {error}=await db.from("messages").insert({sender_id:currentUser.id,receiver_id:currentChatUser.id,body});
  if(error) alert(error.message); else {$("dmText").value="";await loadMessages();}
});
setInterval(()=>{if(currentChatUser && currentUser)loadMessages();},7000);
refreshSession();
