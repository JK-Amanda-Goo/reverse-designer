const workspace = document.querySelector("#workspace");

const welcome = document.querySelector("#welcome");
const restart = document.querySelector("#restart");
const progress = document.querySelectorAll(".progress li");
const cameraStatus = document.querySelector("#camera-status");
const cameraTab = document.querySelector("#camera-tab");
const garmentPreview = document.querySelector("#garment-preview");
const progressNav = document.querySelector("#progress");
const project = document.querySelector("#project");
const analyzeButton = document.querySelector("#analyze");
const slots = Object.fromEntries([...document.querySelectorAll(".capture-card")].map(card =>
  [card.dataset.side, {
    video:card.querySelector("video"), image:card.querySelector("img"),
    shutter:card.querySelector("button"), input:card.querySelector("input"),
    error:card.querySelector(".capture-error"), editing:false, processing:false, attempt:0
  }]
));
const sides = ["front", "back"];
const photos = {};
let analysis;
let ideas = [];
let selected;
let step = 0;
let request;
let returnFromMatches;
let notes = [];
let guideChat = [];
let proposals = new Set();
let projectNumber = 0;
const live = fetch("/api/status").then(response => response.json()).then(data => !!data.live).catch(() => false);
live.then(enabled => {
  document.querySelector("#photo-disclosure").hidden = !enabled;
});
let cameraStream;
let cameraAttempt = 0;
let openingCamera = false;
function renderSlots() {
  for (const side of sides) {
    const slot = slots[side];
    const saved = Boolean(photos[side] && !slot.editing);
    slot.image.hidden = !saved;
    if (saved) slot.image.src = photos[side];
    else slot.image.removeAttribute("src");
    slot.video.hidden = !cameraStream || saved;
    if (slot.video.srcObject !== (cameraStream || null)) slot.video.srcObject = cameraStream || null;
    slot.shutter.textContent = saved ? "Retake photo" : cameraStream ? "Take photo" : "Enable camera";
    slot.shutter.setAttribute("aria-label", saved ? `Retake ${side} photo` :
      cameraStream ? `Take ${side} photo` : `Enable camera for ${side}`);
  }
  analyzeButton.disabled = !sides.every(side => photos[side] && !slots[side].processing);
}

async function resumeGrantedCamera() {
  if (welcome.hidden || cameraStream || openingCamera || !navigator.permissions) return;
  try {
    const permission = await navigator.permissions.query({name:"camera"});
    if (permission.state === "granted" && !welcome.hidden) openCamera();
  } catch {
    // Some mobile browsers do not expose camera permission state.
  }
}

navigator.permissions?.query({name:"camera"}).then(permission => {
  permission.addEventListener("change", resumeGrantedCamera);
}).catch(() => {});
window.addEventListener("focus", resumeGrantedCamera);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") resumeGrantedCamera();
});

function stopCamera() {
  cameraAttempt++;
  openingCamera = false;
  cameraStream?.getTracks().forEach(track => track.stop());
  cameraStream = undefined;
  renderSlots();
}

async function openCamera() {
  if (openingCamera || cameraStream) return;
  const policy = document.permissionsPolicy || document.featurePolicy;
  if (window.top !== window && policy?.allowsFeature("camera") === false) {
    cameraStatus.textContent = "Open the app in a new tab to use the camera.";
    cameraTab.hidden = false;
    return;
  }
  cameraTab.hidden = true;
  openingCamera = true;
  const attempt = ++cameraAttempt;
  cameraStatus.textContent = "Allow camera access when your browser asks.";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } }, audio: false
    });
    if (attempt !== cameraAttempt) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    cameraStream = stream;
    cameraStatus.textContent = "";
    renderSlots();
  } catch (error) {
    if (attempt !== cameraAttempt) return;
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      if (window.top !== window) {
        cameraStatus.textContent = "Open the app in a new tab to use the camera.";
        cameraTab.hidden = false;
      } else {
        cameraStatus.textContent = "Camera blocked. Change the site’s camera permission to Allow.";
      }
    } else {
      cameraStatus.textContent = "Camera unavailable. Try again or upload a photo.";
    }
  } finally {
    if (attempt === cameraAttempt) openingCamera = false;
  }
}

for (const side of sides) {
  const slot = slots[side];
  slot.shutter.addEventListener("click", () => {
    if (photos[side] && !slot.editing) {
      slot.editing = true;
      renderSlots();
      if (!cameraStream) openCamera();
      return;
    }
    if (!cameraStream) {
      openCamera();
      return;
    }
    const video = slot.video;
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const attempt = ++slot.attempt;
    slot.processing = true;
    renderSlots();
    canvas.toBlob(photo => {
      if (attempt !== slot.attempt || welcome.hidden) return;
      if (photo) showPhoto(photo, side);
      else {
        slot.processing = false;
        slot.error.textContent = "Couldn’t capture the photo. Try again.";
        renderSlots();
      }
    }, "image/jpeg", .9);
  });
  slot.input.addEventListener("change", () => {
    const file = slot.input.files[0];
    slot.input.value = "";
    if (file) showPhoto(file, side);
  });
}

window.addEventListener("pagehide", stopCamera);
window.addEventListener("pageshow", event => {
  if (event.persisted && !welcome.hidden) openCamera();
});

const designers = [
  {id:"mina", name:"Mina Park", location:"Brooklyn", rate:32, skills:["patchwork","embroidery","hand sewing"], work:"Embroidered denim and reclaimed-fabric patchwork", portfolio:"denim.jpg"},
  {id:"jules", name:"Jules Rivera", location:"Manhattan", rate:42, skills:["alterations","machine sewing","zipper"], work:"Refitted shirts and reconstructed zip pouches", portfolio:"shirt.jpg"},
  {id:"sam", name:"Sam Ortiz", location:"Queens", rate:26, skills:["hand sewing","patchwork","bag making"], work:"Hand-stitched bags and home textiles", portfolio:"denim.jpg"}
];

const demoIdeas = [
  {title:"Visible mending", kind:"Repair", icon:"🩹", time:"25–45 min", difficulty:"Easy", skill:"patchwork", tools:["Needle and thread","Scissors","Scrap of compatible fabric"], steps:["Check that there is a small tear and the surrounding fabric is sturdy. If the garment is intact, choose another idea.","Cut a scrap that overlaps the tear by at least 1 cm on all sides.","Pin the scrap behind the tear and hand-stitch through one garment layer.","Remove the pins and gently flex the repair to check it holds."]},
  {title:"Reinforce a seam", kind:"Repair", icon:"🧵", time:"20–40 min", difficulty:"Easy", skill:"hand sewing", tools:["Needle and matching thread","Pins","Scissors"], steps:["Find an open or loose seam. Turn the garment inside out and check that the fabric itself is sound.","Align and pin the original seam allowance.","Backstitch along the existing seam line, overlapping intact stitches at each end.","Tie off the thread and check that the repaired seam lies flat."]},
  {title:"Refresh the fit", kind:"Alter", icon:"✂", time:"45–90 min", difficulty:"More involved", skill:"alterations", tools:["Pins","Measuring tape","Chalk","Sewing machine"], steps:["Try on the garment and pin the desired length or fit.","Check both sides and test your movement before marking the change.","Mark a seam allowance before cutting. Test the stitch on a scrap.","Sew along the new line and try the garment on again."]},
  {title:"Patch pocket", kind:"Upcycle", icon:"👕", time:"35–60 min", difficulty:"Easy", skill:"hand sewing", tools:["Needle and thread","Scissors","Fabric scrap","Pins"], steps:["Choose a sturdy scrap and mark a pocket shape with room to fold the edges.","Fold and stitch the top edge first.","Pin the remaining edges under and place the pocket on one layer of the garment.","Sew around the sides and bottom, leaving the top open."]},
  {title:"Soft cushion cover", kind:"Upcycle", icon:"▰", time:"60–90 min", difficulty:"Some practice", skill:"hand sewing", tools:["Needle and thread","Scissors","Measuring tape","Cushion insert"], steps:["Measure the cushion and confirm the garment has two large usable panels.","Mark both panels with seam allowance before cutting.","Place right sides together and stitch around three sides.","Turn right side out, fit the insert, and close the final edge."]},
  {title:"Drawstring pouch", kind:"Upcycle", icon:"👝", time:"40–70 min", difficulty:"Some practice", skill:"bag making", tools:["Needle and thread","Scissors","Cord","Safety pin"], steps:["Check that the fabric can hold the intended contents and mark two matching panels.","Fold and stitch a channel at the top of each panel.","Sew the sides and bottom below the channels, with right sides together.","Turn the pouch right side out and thread the cord through the channels."]}
];

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);

function showPhoto(file, side) {
  const slot = slots[side];
  const attempt = ++slot.attempt;
  slot.processing = true;
  renderSlots();
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(url);
    if (attempt !== slot.attempt || welcome.hidden) return;
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    photos[side] = canvas.toDataURL("image/jpeg", .84);
    slot.error.textContent = "";
    slot.editing = false;
    slot.processing = false;
    renderSlots();
  };
  image.onerror = () => {
    URL.revokeObjectURL(url);
    if (attempt !== slot.attempt) return;
    slot.processing = false;
    slot.error.textContent = "Try a JPG, PNG, or WebP photo.";
    renderSlots();
  };
  image.src = url;
}

function show(html, stage) {
  stopCamera();
  welcome.hidden = true;
  project.classList.add("has-garment");
  progressNav.hidden = false;
  workspace.hidden = false;
  restart.hidden = false;
  progress.forEach((item, i) => i === stage ? item.setAttribute("aria-current","step") : item.removeAttribute("aria-current"));
  garmentPreview.hidden = stage !== 1;
  workspace.innerHTML = html;
  workspace.dataset.stage = stage;
  const heading = workspace.querySelector("h2");
  heading.tabIndex = -1;
  heading.focus();
}

function showCapture(clear = false) {
  request?.abort();
  request = undefined;
  projectNumber++;
  matchAttempt++;
  for (const slot of Object.values(slots)) {
    slot.attempt++;
    slot.editing = false;
    slot.processing = false;
    slot.error.textContent = "";
  }
  if (clear) {
    for (const side of sides) delete photos[side];
    proposals.clear();
  }
  analysis = undefined;
  ideas = [];
  selected = undefined;
  notes = [];
  guideChat = [];
  welcome.hidden = false;
  workspace.hidden = true;
  garmentPreview.hidden = true;
  progressNav.hidden = true;
  restart.hidden = true;
  project.classList.remove("has-garment");
  renderSlots();
  document.querySelector("#heading").focus();
  openCamera();
}
restart.addEventListener("click", () => showCapture(true));

async function api(action, data, signal) {
  const response = await fetch("/api/" + action, {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data), signal
  });
  if (!response.ok) throw Error("Request failed");
  return response.json();
}

function loading(title, subtitle, stage) {
  show(`<div class="loading" role="status"><span class="patch loading-patch" aria-hidden="true">✦</span>
    <h2>${title}</h2><p>${subtitle}</p></div>`, stage);
}

async function run({title, subtitle, stage, work, done, retry, back}) {
  request?.abort();
  const controller = request = new AbortController();
  loading(title, subtitle, stage);
  try {
    const [result] = await Promise.all([
      work(controller.signal),
      new Promise(resolve => setTimeout(resolve, 650))
    ]);
    if (!controller.signal.aborted) done(result);
  } catch {
    if (controller.signal.aborted) return;
    show('<h2>Let’s try again</h2><p>We couldn’t finish this step. Your project is still here.</p><div class="actions"><button class="primary" data-retry>Try again</button><button data-return>Go back</button></div>', stage);
    workspace.querySelector("[data-retry]").onclick = retry;
    workspace.querySelector("[data-return]").onclick = back;
  }
}

async function analyze() {
  if (analyzeButton.disabled) return;
  garmentPreview.innerHTML = sides.map(side => `<figure><img src="${photos[side]}" alt="${side} of garment"><figcaption>${side}</figcaption></figure>`).join("");
  await run({
    title:"Analyzing your garment…", subtitle:"Checking shape, fabric, and details.", stage:1,
    work:async signal => await live ? api("analyze", {photos}, signal) : {
      title:"Your garment", demo:true, details:[
        {label:"Shape", value:"Front and back ready", note:"Tell us the garment type or anything about its fit."},
        {label:"Main fabric", value:"Needs confirmation", note:"A care label can confirm the fiber content."},
        {label:"Details", value:"Add what you can see", note:"Mention lining, fasteners, or worn areas to guide the project."}]
    },
    done:result => { analysis = result; showAnalysis(); }, retry:analyze, back:() => showCapture()
  });
}
analyzeButton.addEventListener("click", analyze);

const help = `<button class="help designer-help" data-action="designers">
  <span class="designer-help-portraits" aria-hidden="true">${designers.map(person =>
    `<img src="portraits/${person.id}.jpg" width="32" height="32" alt="">`).join("")}</span>
  <span class="designer-help-label">Need help from a fashion designer?</span>
</button>`;
function chat(scope, label, placeholder, history) {
  return `<form class="chat" data-chat="${scope}">
    <div class="chat-heading"><span class="patch" aria-hidden="true">✦</span><div>
      <label for="chat-message">${label}</label>
      <p>${scope === "analysis" ? "Tell Studio what to fix, keep, or make." : "Get help with the technique or tools."}</p>
    </div></div>
    <div class="chat-history" aria-live="polite">${history.slice(-6).map(item =>
      `<p class="chat-bubble ${item.role === "You" ? "chat-user" : "chat-studio"}"><strong>${escapeHtml(item.role)}</strong>${escapeHtml(item.text)}</p>`).join("")}</div>
    <div class="chat-input"><textarea id="chat-message" name="message" rows="2" maxlength="700" required placeholder="${placeholder}"></textarea><button type="submit" aria-label="Send message">↑</button></div>
    <p class="chat-status small" role="status"></p>
  </form>`;
}

function saveProjectNote(message) {
  const text = message.trim();
  if (text && notes.at(-1)?.text !== text) notes.push({role:"You",text});
}

function userInstructions() {
  return notes.filter(note => note.role === "You").map(note => note.text);
}

function showAnalysis() {
  show(`<button class="back" data-action="capture">← Photos</button><h2>${escapeHtml(analysis.title)}</h2>
    ${analysis.demo ? '<p class="small">Demo mode · Add details below to describe your garment.</p>' : ""}
    <div class="analysis-list">${analysis.details.map(detail => `<details class="card"><summary>
    <strong>${escapeHtml(detail.label)}</strong><span>${escapeHtml(detail.value)}</span></summary><p>${escapeHtml(detail.note)}</p></details>`).join("")}</div>
    ${chat("analysis","Correct a detail or share your goal","e.g. It’s fleece. Keep the zipper.",notes)}
    <button class="primary full" data-action="ideas">Find repair &amp; redesign ideas</button>${help}`,1);
}

function findIdeas() {
  const draft = workspace.querySelector('[data-chat="analysis"] textarea');
  if (draft && !draft.disabled) saveProjectNote(draft.value);
  run({
    title:"Designing recycling ideas…", subtitle:"Putting together repair and upcycling options.", stage:2,
    work:async signal => await live ? api("ideas",{analysis,instructions:userInstructions(),photos},signal) : [...demoIdeas].sort((a,b) => Number(a.difficulty === "More involved") - Number(b.difficulty === "More involved")),
    done:result => { ideas = result; selected = undefined; showIdeas(); },
    retry:findIdeas, back:showAnalysis
  });
}

function ideaArt(idea, index) {
  const url = idea.image;
  if (!url && !analysis.demo) {
    const label = idea.imageError ? "Preview unavailable" : "Creating preview…";
    return `<span class="concept concept-${index % 3} preview-placeholder" role="status"><span class="patch ${idea.imageError ? "" : "loading-patch"}" aria-hidden="true">✦</span><small>${label}</small></span>`;
  }
  return `<span class="concept concept-${index % 3}" aria-hidden="true">${url ? `<img src="${url}" alt="">` : `<span class="patch">${escapeHtml(idea.icon || "✦")}</span>`}</span>`;
}

function showIdeas() {
  selected = undefined;
  show(`<button class="back" data-action="analysis">← Analysis</button><h2>Pick an idea</h2>
    <p class="small">${analysis.demo ? "Demo concepts · OpenAI is not configured" : "Concept previews · Hand-sewing first"}</p>
    ${!analysis.demo && userInstructions().length ? `<p class="idea-intent small"><strong>Your latest note</strong> ${escapeHtml(userInstructions().at(-1))}</p>` : ""}
    <div class="ideas">${ideas.map((idea,index) => `<button class="idea" data-option="${index}">${ideaArt(idea,index)}
      <span class="idea-meta"><small>${escapeHtml(idea.kind)}</small><strong>${escapeHtml(idea.title)}</strong>
      <small>${escapeHtml(idea.difficulty)} · ${escapeHtml(idea.time)}</small></span></button>`).join("")}</div>${help}`,2);
  if (!analysis.demo) renderPreviews();
}

const imageDataPattern = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i;
const pendingArt = new WeakSet();
const guideArt = new WeakMap();
function renderPreviews() {
  const session = projectNumber;
  if (workspace.querySelector(".ideas")) {
    ideas.forEach((idea,index) => {
      if (idea.imageError) {
        const target = workspace.querySelector(`[data-option="${index}"] .concept`);
        if (target) target.outerHTML = ideaArt(idea,index);
      }
    });
    const failed = ideas.some(idea => idea.imageError);
    if (failed && !workspace.querySelector("[data-action='retry-art']")) {
      const button = document.createElement("button");
      button.dataset.action = "retry-art";
      button.className = "help";
      button.textContent = "Retry missing previews";
      workspace.append(button);
    }
  }
  for (const idea of ideas) {
    if (idea.image || idea.imageError || pendingArt.has(idea)) continue;
    pendingArt.add(idea);
    api("preview",{idea, analysis, photos, instructions:userInstructions()}).then(result => {
      if (session !== projectNumber || !ideas.includes(idea)) return;
      if (!imageDataPattern.test(result.image)) throw Error("Invalid image");
      idea.image = result.image;
      const index = ideas.indexOf(idea);
      const target = workspace.querySelector(`[data-option="${index}"] .concept`) ||
        (selected === idea ? workspace.querySelector(".selected-idea .concept") : null);
      if (target) target.outerHTML = ideaArt(idea,index);
    }).catch(() => {
      if (session !== projectNumber || !ideas.includes(idea)) return;
      idea.imageError = true;
      if (selected === idea) {
        const target = workspace.querySelector(".selected-idea .concept");
        if (target) target.outerHTML = ideaArt(idea,ideas.indexOf(idea));
      }
      renderPreviews();
    }).finally(() => pendingArt.delete(idea));
  }
}

function showProject() {
  show(`<button class="back" data-action="list">← Ideas</button><h2>${escapeHtml(selected.title)}</h2>
    <div class="selected-idea">${ideaArt(selected,ideas.indexOf(selected))}</div>
    <h3>What you’ll need</h3><ul class="supplies">${selected.tools.map(tool => `<li>${escapeHtml(tool)}</li>`).join("")}</ul>
    <button class="primary full" data-action="guide">Start guide</button>${help}`,3);
  prepareGuideArt(selected, 0);
}

function updateGuideArt(target, entry, index) {
  target.setAttribute("aria-busy", String(entry.state === "loading"));
  if (entry.state === "ready") {
    target.innerHTML = `<img src="${entry.image}" alt="Illustration for step ${index + 1}"><figcaption>AI illustration · Step ${index + 1}</figcaption>`;
  } else if (entry.state === "error") {
    target.innerHTML = '<p role="status">This illustration couldn’t load.</p><button data-action="retry-guide-art">Retry illustration</button>';
  } else {
    target.innerHTML = '<p role="status"><span class="patch loading-patch" aria-hidden="true">✦</span>Illustrating this step…</p>';
  }
}

function prepareGuideArt(idea, index) {
  if (analysis.demo || index >= idea.steps.length) return;
  let images = guideArt.get(idea);
  if (!images) {
    images = new Map();
    guideArt.set(idea, images);
  }
  const cached = images.get(index);
  if (cached) return cached;
  const entry = {state:"loading"};
  images.set(index, entry);
  const session = projectNumber;
  api("preview", {idea:{title:idea.title, steps:idea.steps}, analysis, photos,
    instructions:userInstructions(), stepIndex:index})
    .then(result => {
      if (!imageDataPattern.test(result.image)) throw Error("Invalid image");
      Object.assign(entry, {state:"ready",image:result.image});
    })
    .catch(() => {entry.state = "error";})
    .finally(() => {
      const visible = workspace.querySelector(".guide-art");
      if (session === projectNumber && visible && selected === idea && step === index) {
        updateGuideArt(visible, entry, index);
        if (entry.state === "ready") prepareGuideArt(idea, index + 1);
      }
    });
  return entry;
}

function renderGuideArt() {
  const target = workspace.querySelector(".guide-art");
  if (!target) return;
  const entry = prepareGuideArt(selected, step);
  if (!entry) return;
  updateGuideArt(target, entry, step);
  if (entry.state === "ready") prepareGuideArt(selected, step + 1);
}

function showGuide() {
  const finished = step === selected.steps.length;
  show(`<button class="back" data-action="project">← Supplies</button><h2>${finished ? "Project complete" : escapeHtml(selected.title)}</h2>
    ${finished ? '<p>Check the seams and fit before putting your project to use.</p>' : `<article class="card guide-card">
      <span class="patch patch-guide" aria-hidden="true">✂</span><p class="small">Step ${step+1} of ${selected.steps.length}</p>
      <p>${escapeHtml(selected.steps[step])}</p>
      ${analysis.demo ? '<p class="small guide-demo">Step illustrations are available when OpenAI is configured.</p>' : '<figure class="guide-art"></figure>'}
      </article>${chat("guide","Ask about this step","e.g. Can I sew this by hand?",guideChat)}`}
    <div class="actions">${step > 0 ? '<button data-action="previous">Back a step</button>' : ""}
    ${finished ? '<button class="primary" data-action="list">Back to ideas</button>' : `<button class="primary" data-action="next">${step+1 === selected.steps.length ? "Finish guide" : "Next step"}</button>`}</div>${help}`,3);
  renderGuideArt();
}

function showMatches() {
  const terms = [selected?.skill, analysis.title, ...analysis.details.map(detail => detail.value), ...notes.filter(note => note.role === "You").map(note=>note.text)].join(" ").toLowerCase();
  const ranked = designers.map(designer => ({...designer, relevant:designer.skills.filter(skill => terms.includes(skill))}))
    .sort((a,b) => b.relevant.length-a.relevant.length || a.rate-b.rate);
  show(`<button class="back" data-action="return">← Back to project</button><h2>NYC designers</h2><p class="small">Fictional profiles</p>
    <div id="proposal-status" role="status"></div>
    <div class="cards designer-list">${ranked.map(person => {
      const suggested = proposals.has(`${selected?.title || "garment"}:${person.id}`);
      return `<article class="card designer-card">
        <div class="creator">
          <span class="portrait-frame"><img src="portraits/${person.id}.jpg" alt=""><span class="patch profile-patch" aria-hidden="true">✦</span></span>
          <div class="designer-identity"><h3>${person.name}</h3><p>${person.location}</p></div>
          <span class="designer-rate"><strong>$${person.rate}</strong><small>/hr</small></span>
        </div>
        <ul class="designer-skills" aria-label="Design skills">${person.skills.map(skill => {
          const matched = person.relevant.includes(skill);
          return `<li${matched ? ' class="matched-skill"' : ""}>${matched ? '<span aria-hidden="true">✦ </span><span class="visually-hidden">Matched skill: </span>' : ""}${escapeHtml(skill)}</li>`;
        }).join("")}</ul>
        <div class="designer-portfolio">
          <img class="portfolio" src="${person.portfolio}" alt="Illustrative portfolio for ${person.name}" width="950" height="760">
          <p>${person.work}</p>
        </div>
        <button class="primary full" data-proposal="${person.id}" ${suggested ? "disabled" : ""}>${suggested ? "Suggested" : "Suggest work"}</button>
      </article>`;
    }).join("")}</div>`,Number(workspace.dataset.stage));
}

workspace.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.option !== undefined) {
    selected = ideas[Number(button.dataset.option)];
    step = 0;
    guideChat = [];
    showProject();
    return;
  }
  if (button.dataset.proposal) {
    proposals.add(`${selected?.title || "garment"}:${button.dataset.proposal}`);
    button.disabled = true;
    button.textContent = "Suggested";
    document.querySelector("#proposal-status").textContent = "Demo · Proposal is sent. You’ll be notified if they accept!";
    return;
  }
  const actions = {
    capture:() => showCapture(), analysis:showAnalysis, ideas:findIdeas, list:showIdeas, project:showProject,
    guide:() => {step=0; showGuide();}, previous:() => {step--; showGuide();}, next:() => {step++; showGuide();},
    designers:() => {
      const stage = Number(workspace.dataset.stage);
      returnFromMatches = stage === 1 ? showAnalysis : stage === 2 ? showIdeas :
        workspace.querySelector(".guide-card, .chat, [data-action='previous']") ? showGuide : showProject;
      loading("Finding designers…","Looking for skills that fit your project.",stage);
      const session = ++matchAttempt;
      setTimeout(() => { if (session === matchAttempt && !workspace.hidden) showMatches(); }, 350);
    },
    return:() => returnFromMatches(),
    "retry-guide-art":() => {guideArt.get(selected)?.delete(step); renderGuideArt();},
    "retry-art":() => {for (const idea of ideas) idea.imageError=false; showIdeas();}
  };
  actions[button.dataset.action]?.();
});
let matchAttempt = 0;

workspace.addEventListener("submit", async event => {
  const form = event.target.closest("form[data-chat]");
  if (!form) return;
  event.preventDefault();
  const input = form.elements.message;
  const message = input.value.trim();
  if (!message) return;
  const isGuide = form.dataset.chat === "guide";
  const history = isGuide ? guideChat : notes;
  const status = form.querySelector(".chat-status");
  const button = form.querySelector("button");
  const prior = [...history];
  if (!isGuide) saveProjectNote(message);
  input.disabled = button.disabled = true;
  status.textContent = "Thinking…";
  try {
    const result = (await live) ? await api("chat", {analysis, selected:isGuide ? {...selected, image:undefined} : null, step, history:prior, message, photos}) :
      {reply:isGuide ? "Demo tip: pin and test the stitch on a scrap before working on the garment." : "Note saved. This preview uses sample ideas until OpenAI is configured."};
    if (!form.isConnected || workspace.hidden) return;
    if (isGuide) history.push({role:"You",text:message});
    history.push({role:"Studio",text:result.reply});
    if (!isGuide && result.analysis) analysis = result.analysis;
    (isGuide ? showGuide : showAnalysis)();
    workspace.querySelector("#chat-message").focus();
  } catch {
    status.textContent = "Couldn’t send. Try again.";
    input.disabled = button.disabled = false;
  }
});

renderSlots();
openCamera();
