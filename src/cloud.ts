let cloudUser: { id: string; name: string; email: string } | null = null;
let cloudMode: "login" | "register" = "login";
let currentCloudId: string | null = null;

async function cloudRequest(path: string, options: RequestInit = {}): Promise<any> {
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "অনুরোধটি সম্পন্ন হয়নি।");
  return data;
}
function cloudStatus(message: string, error = false) {
  const el = $("cloudStatus");
  el.textContent = message;
  el.dataset.error = error ? "true" : "false";
}
function cloudModeSet(mode: "login" | "register") {
  cloudMode = mode;
  $("cloudNameField").hidden = mode !== "register";
  $("cloudSubmit").textContent = mode === "register" ? "অ্যাকাউন্ট তৈরি" : "লগইন";
  $("cloudModeToggle").textContent = mode === "register" ? "আগে থেকেই অ্যাকাউন্ট আছে? লগইন" : "নতুন অ্যাকাউন্ট তৈরি করুন";
  cloudStatus("");
}
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("ছবি পড়া যায়নি।"));
    reader.readAsDataURL(blob);
  });
}
function dataUrlToBlob(value: string) {
  const [meta, data] = value.split(",");
  const mime = (meta.match(/^data:(.*?);base64$/) || [])[1] || "image/png";
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
async function cloudRefreshDesigns() {
  const list = $("cloudDesignList");
  list.replaceChildren();
  if (!cloudUser) return;
  try {
    const { designs } = await cloudRequest("/api/designs");
    if (!designs.length) {
      const empty = document.createElement("p");
      empty.className = "cloud-empty";
      empty.textContent = "এখনো কোনো ডিজাইন সংরক্ষণ করা হয়নি।";
      list.appendChild(empty);
      return;
    }
    for (const design of designs) {
      const item = document.createElement("div");
      item.className = "cloud-design";
      const load = document.createElement("button");
      load.type = "button";
      load.className = "cloud-design-open";
      load.textContent = design.name;
      load.addEventListener("click", () => void cloudLoadDesign(design.id));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "cloud-small";
      remove.textContent = "মুছুন";
      remove.setAttribute("aria-label", design.name + " মুছুন");
      remove.addEventListener("click", () => void cloudDeleteDesign(design.id));
      item.append(load, remove);
      list.appendChild(item);
    }
  } catch (error) {
    cloudStatus((error as Error).message, true);
  }
}
async function cloudRenderUser() {
  $("cloudAuthPanel").hidden = !!cloudUser;
  $("cloudAccountPanel").hidden = !cloudUser;
  $("cloudModeToggle").hidden = !!cloudUser;
  $("cloudUserName").textContent = cloudUser ? cloudUser.name + " · " + cloudUser.email : "";
  if (cloudUser) await cloudRefreshDesigns();
}
async function cloudCheckSession() {
  try {
    const result = await cloudRequest("/api/auth/me");
    cloudUser = result.user;
  } catch { cloudUser = null; }
  await cloudRenderUser();
}
async function cloudSubmitAuth(event: SubmitEvent) {
  event.preventDefault();
  const submit = $<HTMLButtonElement>("cloudSubmit");
  submit.disabled = true;
  try {
    const payload: Record<string, string> = {
      email: $<HTMLInputElement>("cloudEmail").value.trim(),
      password: $<HTMLInputElement>("cloudPassword").value,
    };
    if (cloudMode === "register") payload.name = $<HTMLInputElement>("cloudName").value.trim();
    const result = await cloudRequest("/api/auth/" + (cloudMode === "register" ? "register" : "login"), {
      method: "POST", body: JSON.stringify(payload),
    });
    cloudUser = result.user;
    $<HTMLInputElement>("cloudPassword").value = "";
    await cloudRenderUser();
    cloudStatus("সফলভাবে লগইন হয়েছে।");
  } catch (error) {
    cloudStatus((error as Error).message, true);
  } finally { submit.disabled = false; }
}
async function cloudSaveDesign() {
  const button = $<HTMLButtonElement>("cloudSave");
  button.disabled = true;
  try {
    const name = $<HTMLInputElement>("cloudDesignName").value.trim();
    if (!name) throw new Error("ডিজাইনের একটি নাম লিখুন।");
    const photo = await photoDb.load();
    let photoDataUrl = photo ? await blobToDataUrl(photo) : null;
    if (photo && photo.size > 3 * 1024 * 1024)
      throw new Error("ছবিটি ৩ MB-এর বেশি। ছোট ছবি ব্যবহার করে আবার চেষ্টা করুন।");
    const result = await cloudRequest("/api/designs", {
      method: "POST",
      body: JSON.stringify({ id: currentCloudId, name, settings: store.data, photoDataUrl }),
    });
    currentCloudId = result.design.id;
    cloudStatus("ডিজাইন ক্লাউডে সংরক্ষিত হয়েছে।");
    await cloudRefreshDesigns();
  } catch (error) {
    cloudStatus((error as Error).message, true);
  } finally { button.disabled = false; }
}
async function cloudLoadDesign(id: string) {
  try {
    const { design } = await cloudRequest("/api/designs/" + id);
    store.load({ ...DEFAULTS, ...design.settings });
    currentCloudId = design.id;
    if (design.photoDataUrl) {
      const photo = dataUrlToBlob(design.photoDataUrl);
      photoDb.save(photo);
      usePhoto(photo, false);
    } else {
      app.img = null;
      photoDb.clear();
      syncUI();
      schedule();
      refreshThumbs();
    }
    cloudStatus("ডিজাইনটি খোলা হয়েছে।");
  } catch (error) { cloudStatus((error as Error).message, true); }
}
async function cloudDeleteDesign(id: string) {
  if (!window.confirm("এই সংরক্ষিত ডিজাইনটি মুছে ফেলবেন?")) return;
  try {
    await cloudRequest("/api/designs/" + id, { method: "DELETE" });
    if (currentCloudId === id) currentCloudId = null;
    cloudStatus("ডিজাইন মুছে ফেলা হয়েছে।");
    await cloudRefreshDesigns();
  } catch (error) { cloudStatus((error as Error).message, true); }
}
async function cloudLogout() {
  try {
    await cloudRequest("/api/auth/logout", { method: "POST", body: "{}" });
    cloudUser = null;
    currentCloudId = null;
    await cloudRenderUser();
    cloudStatus("লগআউট হয়েছে।");
  } catch (error) { cloudStatus((error as Error).message, true); }
}
function setupCloudUI() {
  $("accountBtn").addEventListener("click", () => {
    $<HTMLDialogElement>("accountDialog").showModal();
    void cloudCheckSession();
  });
  $("cloudModeToggle").addEventListener("click", () =>
    cloudModeSet(cloudMode === "login" ? "register" : "login"));
  $("cloudAuthForm").addEventListener("submit", cloudSubmitAuth);
  $("cloudSave").addEventListener("click", () => void cloudSaveDesign());
  $("cloudLogout").addEventListener("click", () => void cloudLogout());
  cloudModeSet("login");
  void cloudCheckSession();
}
