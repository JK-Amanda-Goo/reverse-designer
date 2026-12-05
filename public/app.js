const garments = {
  denim: {
    name: "Torn jeans",
    photo: "denim.jpg",
    summary: "Sample scenario: a knee tear with sturdy fabric around it. A patch can reinforce the area.",
    options: [
      ["Hidden reinforcement", "Intermediate", "45–75 min", "Denim scrap, matching thread, needle, pins", "denim repair", "Support the tear from inside with matching denim.", ["Turn the leg inside out and place a patch that extends beyond the tear.", "Pin through the patch and the damaged layer only.", "Stitch around the patch edge, then secure loose edges of the tear to the patch.", "Turn the jeans right side out and gently flex the knee to check the stitching."]],
      ["Contrast patch", "Beginner", "30–60 min", "Woven scrap, thread, needle, pins", "patchwork", "Make the repair a visible detail with a contrasting fabric.", ["Choose a sturdy woven scrap and fold its edges under.", "Pin it over the tear with overlap on all sides.", "Hand-stitch around the folded edge, avoiding the back of the leg.", "Remove the pins and check that the edges stay flat when you bend the knee."]],
      ["Embroidered patch", "Intermediate", "60–120 min", "Denim scrap, embroidery thread, needle", "embroidery", "Reinforce the tear and frame it with decorative stitches.", ["Pin a denim patch behind the tear.", "Stitch around the patch to anchor it to sound fabric.", "Mark a simple design and follow it with short running stitches.", "Tie off the thread inside and check that the knee still bends comfortably."]]
    ]
  },
  shirt: {
    name: "Intact shirt",
    photo: "shirt.jpg",
    summary: "Sample scenario: a wearable button-down ready for a fit or style update.",
    options: [
      ["Shorten the sleeves", "Intermediate", "60–90 min", "Measuring tape, chalk, pins, sewing machine", "alterations", "Turn long sleeves into a relaxed short-sleeve fit.", ["Try on the shirt and mark the desired finished length.", "Pin both sleeves to that length and check that they match.", "Mark a cut line below the finished length with enough fabric for a double-fold hem.", "Fold, press, and stitch each hem, then check the fit."]],
      ["Swap the buttons", "Beginner", "20–40 min", "Replacement buttons, needle, thread", "hand sewing", "Refresh the shirt with a set of contrasting buttons.", ["Test one replacement button in an existing buttonhole.", "Remove the old buttons and mark their original positions.", "Sew the replacements at the marks, leaving enough slack for the fabric beneath.", "Button the shirt and check that the front lies flat."]],
      ["Add a patch pocket", "Intermediate", "45–90 min", "Woven scrap, chalk, pins, thread", "patchwork", "Use leftover fabric to add a contrasting chest pocket.", ["Cut a pocket shape, allowing extra fabric for folded edges.", "Fold and stitch the top edge first.", "Press the remaining edges under and pin the pocket in place.", "Stitch the sides and bottom, leaving the top open."]]
    ]
  }
};

const creators = [
  { portrait:"mina.jpg", name:"Mina Park", borough:"Brooklyn", rate:32, skills:["denim repair","patchwork","embroidery"] },
  { portrait:"jules.jpg", name:"Jules Rivera", borough:"Manhattan", rate:42, skills:["alterations","hand sewing","patchwork"] },
  { portrait:"sam.jpg", name:"Sam Ortiz", borough:"Queens", rate:26, skills:["hand sewing","patchwork","denim repair"] }
];

const workspace = document.querySelector("#workspace");
const garment = document.querySelector("#garment");
const caption = document.querySelector("#caption");
const note = document.querySelector("#upload-note");
const welcome = document.querySelector("#welcome");
const restart = document.querySelector("#restart");
const progress = document.querySelectorAll(".progress li");
const camera = document.querySelector("#camera");
const cameraStatus = document.querySelector("#camera-status");
const shutter = document.querySelector("#shutter");
const garmentPreview = document.querySelector("#garment-preview");
const progressNav = document.querySelector("#progress");
const project = document.querySelector("#project");
const photoInput = document.querySelector("#photo");
let current = garments.denim;
let photoUrl;
let selected;
let step = 0;
let cameraStream;
let cameraAttempt = 0;
let openingCamera = false;
let photoAttempt = 0;

function stopCamera() {
  cameraAttempt++;
  openingCamera = false;
  cameraStream?.getTracks().forEach(track => track.stop());
  cameraStream = undefined;
  camera.srcObject = null;
  camera.hidden = true;
}

async function openCamera() {
  if (openingCamera || cameraStream) return;
  openingCamera = true;
  const attempt = ++cameraAttempt;
  cameraStatus.textContent = "Opening camera…";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } }, audio: false
    });
    if (attempt !== cameraAttempt) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    cameraStream = stream;
    camera.srcObject = stream;
    camera.hidden = false;
    cameraStatus.textContent = "";
  } catch (error) {
    if (attempt !== cameraAttempt) return;
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      cameraStatus.textContent = "Allow camera access in your browser settings, then tap Take photo.";
    } else {
      cameraStatus.textContent = "Camera unavailable. Try again or upload a photo.";
    }
  } finally {
    if (attempt === cameraAttempt) openingCamera = false;
  }
}

shutter.addEventListener("click", () => {
  if (!cameraStream) {
    openCamera();
    return;
  }
  if (camera.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !camera.videoWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = camera.videoWidth;
  canvas.height = camera.videoHeight;
  canvas.getContext("2d").drawImage(camera, 0, 0);
  const attempt = ++photoAttempt;
  canvas.toBlob(photo => {
    if (photo && attempt === photoAttempt && !welcome.hidden) showPhoto(photo);
  }, "image/jpeg", .9);
});

window.addEventListener("pagehide", stopCamera);
window.addEventListener("pageshow", event => {
  if (event.persisted && !welcome.hidden) openCamera();
});

function updateProgress(index) {
  progress.forEach((item, position) => {
    if (index === position) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
}

function show(html, stage = 2) {
  stopCamera();
  welcome.hidden = true;
  garmentPreview.hidden = false;
  project.classList.add("has-garment");
  progressNav.hidden = false;
  workspace.hidden = false;
  restart.hidden = false;
  updateProgress(stage);
  workspace.innerHTML = html;
  const heading = workspace.querySelector("h2");
  heading.tabIndex = -1;
  heading.focus();
}

function startOver() {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = undefined;
  photoAttempt++;
  photoInput.value = "";
  garmentPreview.hidden = true;
  project.classList.remove("has-garment");
  progressNav.hidden = true;
  note.textContent = "";
  garment.src = garments.denim.photo;
  garment.alt = "Folded denim jeans";
  caption.textContent = "Denim inspiration";
  workspace.hidden = true;
  restart.hidden = true;
  welcome.hidden = false;
  updateProgress(0);
  document.querySelector("#heading").focus();
  openCamera();
}

function ideaImage(index) {
  const kind = current === garments.denim ? "denim" : "shirt";
  return `<span class="idea-image ${kind}-${index}" aria-hidden="true"><img src="${current.photo}" alt=""><span class="detail"></span><span class="patch idea-patch">${["✦", "♥", "✿"][index]}</span></span>`;
}

function showOptions() {
  const back = photoUrl ? '<button class="back" data-action="goal">← Change goal</button>' : "";
  show(`${back}<h2>Pick an idea</h2><p class="small">Illustrated sample ideas</p>
    <div class="ideas">${current.options.map(([name, level, time], index) =>
      `<button class="idea" data-option="${index}">${ideaImage(index)}
      <span class="idea-meta"><strong>${name}</strong><small>${level} · ${time}</small></span></button>`).join("")}</div>`, 1);
}

function showGoal() {
  show(`<h2>What would you like to change?</h2>
    <p class="lede">Your photo stays in this browser. Choose a goal to see sample ideas.</p>
    <div class="cards">
      <button class="option card" data-sample="denim"><span class="option-name">Repair damage</span><span class="small">See ways to mend a tear.</span><span class="arrow" aria-hidden="true">→</span></button>
      <button class="option card" data-sample="shirt"><span class="option-name">Change the fit or style</span><span class="small">See ways to refresh an intact garment.</span><span class="arrow" aria-hidden="true">→</span></button>
    </div>`, 0);
}

function chooseSample(sample) {
  photoAttempt++;
  current = garments[sample];
  if (!photoUrl) {
    garment.src = current.photo;
    garment.alt = current.name;
    caption.textContent = current.name + " · Sample";
  }
  showOptions();
}

restart.addEventListener("click", startOver);
welcome.querySelectorAll("[data-sample]").forEach(button => {
  button.addEventListener("click", () => chooseSample(button.dataset.sample));
});

function showPhoto(file) {
  const attempt = ++photoAttempt;
  const candidate = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    if (attempt !== photoAttempt) {
      URL.revokeObjectURL(candidate);
      return;
    }
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = candidate;
    garment.src = photoUrl;
    garment.alt = "Your uploaded garment";
    caption.textContent = "Your garment";
    note.textContent = "";
    showGoal();
  };
  image.onerror = () => {
    URL.revokeObjectURL(candidate);
    if (attempt === photoAttempt) note.textContent = "Try a JPG, PNG, or WebP photo.";
  };
  image.src = candidate;
}

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  photoInput.value = "";
  if (file) showPhoto(file);
});

function showChoice() {
  const [name, level, time, tools] = selected;
  show(`<button class="back" data-action="options">← All options</button><h2>${name}</h2>
    <div class="selected-idea">${ideaImage(current.options.indexOf(selected))}</div>
    <p class="small">${level} · ${time}</p>
    <details><summary>Tools &amp; materials</summary><p>${tools}</p></details>
    <div class="actions"><button class="primary" data-action="guide"><span aria-hidden="true">✂</span> Do it myself</button>
    <button data-action="creators"><span aria-hidden="true">⌖</span> Find a NYC creator</button></div>`);
}

function showGuide() {
  const [name, , , tools, , , steps] = selected;
  const finished = step === steps.length;
  show(`<button class="back" data-action="choice">← ${name}</button>
    <h2>${finished ? "Repair session complete" : name}</h2>
    <p>${finished ? "Check the finished garment for comfort before wearing it again." : tools}</p>
    ${finished ? "" : `<article class="card guide-card"><span class="patch patch-guide" aria-hidden="true">✂</span><p class="small">Step ${step + 1} of ${steps.length}</p><p>${steps[step]}</p></article>`}
    <p class="actions">${step ? '<button data-action="previous">Previous step</button>' : ""}
    ${finished ? '<button data-action="options">Back to options</button>' : `<button class="primary" data-action="next">${step === steps.length - 1 ? "Finish guide" : "Next step"}</button>`}</p>`);
}

function showCreators() {
  const [name, , , , skill] = selected;
  const matches = creators.filter(creator => creator.skills.includes(skill)).sort((a, b) => a.rate - b.rate);
  show(`<button class="back" data-action="choice">← ${name}</button><h2>NYC designers</h2>
    <p class="small">Demo profiles · ${skill}</p>
    <div class="cards">${matches.map(creator => `<article class="card creator">
      <span class="portrait-frame"><img src="portraits/${creator.portrait}" alt=""><span class="patch profile-patch" aria-hidden="true">✦</span></span>
      <div><h3>${creator.name}</h3><p>${creator.borough} · $${creator.rate}/hr</p>
      <p class="small">${creator.skills.join(" · ")}</p></div></article>`).join("")}</div>`);
}

workspace.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.sample) {
    chooseSample(button.dataset.sample);
    return;
  }
  if (button.dataset.option !== undefined) {
    selected = current.options[Number(button.dataset.option)];
    showChoice();
    return;
  }
  const actions = {
    options: showOptions,
    goal: showGoal,
    choice: showChoice,
    creators: showCreators,
    guide() { step = 0; showGuide(); },
    previous() { step--; showGuide(); },
    next() { step++; showGuide(); }
  };
  actions[button.dataset.action]?.();
});

openCamera();
