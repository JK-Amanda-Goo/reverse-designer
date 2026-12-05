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
  { name:"Mina Park", borough:"Brooklyn", rate:32, skills:["denim repair","patchwork","embroidery"] },
  { name:"Jules Rivera", borough:"Manhattan", rate:42, skills:["alterations","hand sewing","patchwork"] },
  { name:"Sam Ortiz", borough:"Queens", rate:26, skills:["hand sewing","patchwork","denim repair"] }
];

const workspace = document.querySelector("#workspace");
const garment = document.querySelector("#garment");
const caption = document.querySelector("#caption");
const note = document.querySelector("#upload-note");
let current = garments.denim;
let photoUrl;
let selected;
let step = 0;

function show(html) {
  workspace.hidden = false;
  workspace.innerHTML = html;
  const heading = workspace.querySelector("h2");
  heading.tabIndex = -1;
  heading.focus();
}

function showOptions() {
  show(`<h2>${current.name}: three ways forward</h2><p>${current.summary}</p>
    <div class="cards">${current.options.map(([name, level, time, tools, , summary], index) =>
      `<article class="card"><p class="eyebrow">${level} · ${time}</p><h3>${name}</h3><p>${summary}</p>
      <p class="small"><strong>Tools & materials</strong><br>${tools}</p><button data-option="${index}">Choose this option</button></article>`).join("")}</div>`);
}

document.querySelectorAll("[data-sample]").forEach(button => {
  button.addEventListener("click", () => {
    current = garments[button.dataset.sample];
    if (!photoUrl) {
      garment.src = current.photo;
      garment.alt = current.name;
      caption.textContent = "SAMPLE GARMENT";
    }
    showOptions();
  });
});

document.querySelector("#photo").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  const candidate = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    if (event.target.files[0] !== file) {
      URL.revokeObjectURL(candidate);
      return;
    }
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = candidate;
    garment.src = photoUrl;
    garment.alt = "Your uploaded garment";
    caption.textContent = "YOUR GARMENT";
    workspace.hidden = true;
    note.textContent = "Photo added. Choose a sample below to explore the demo. Your photo stays in this browser.";
  };
  image.onerror = () => {
    URL.revokeObjectURL(candidate);
    note.textContent = "This photo could not be opened. Try a JPG, PNG, or WebP.";
  };
  image.src = candidate;
});

function showChoice() {
  const [name, level, time, tools, , summary] = selected;
  show(`<button class="back" data-action="options">← All options</button><h2>${name}</h2>
    <p>${summary}</p><p>${level} · ${time} · ${tools}</p>
    <div class="actions"><button class="primary" data-action="guide">Do it myself</button>
    <button data-action="creators">Find a NYC creator</button></div>`);
}

function showGuide() {
  const [name, , , tools, , , steps] = selected;
  const finished = step === steps.length;
  show(`<button class="back" data-action="choice">← ${name}</button>
    <h2>${finished ? "Repair session complete" : name}</h2>
    <p>${finished ? "Check the finished garment for comfort before wearing it again." : tools}</p>
    ${finished ? "" : `<article class="card"><p class="eyebrow">Step ${step + 1} of ${steps.length}</p><p>${steps[step]}</p></article>`}
    <p class="actions">${step ? '<button data-action="previous">Previous step</button>' : ""}
    ${finished ? '<button data-action="options">Back to options</button>' : `<button class="primary" data-action="next">${step === steps.length - 1 ? "Finish guide" : "Next step"}</button>`}</p>`);
}

function showCreators() {
  const [name, , time, , skill, summary] = selected;
  const matches = creators.filter(creator => creator.skills.includes(skill)).sort((a, b) => a.rate - b.rate);
  show(`<button class="back" data-action="choice">← ${name}</button><h2>Find a NYC creator</h2>
    <p><strong>Project brief:</strong> ${current.name} · ${name} · ${time}. ${summary}</p>
    <p class="small">Fictional demo profiles, matched by technique and ordered by hourly rate.</p>
    <div class="cards">${matches.map(creator => `<article class="card"><h3>${creator.name}</h3>
      <p>${creator.borough} · $${creator.rate}/hr</p><p>Matches your project’s ${skill} requirement.</p>
      <p class="small">${creator.skills.join(" · ")}</p></article>`).join("")}</div>`);
}

workspace.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.option !== undefined) {
    selected = current.options[Number(button.dataset.option)];
    showChoice();
    return;
  }
  const actions = {
    options: showOptions,
    choice: showChoice,
    creators: showCreators,
    guide() { step = 0; showGuide(); },
    previous() { step--; showGuide(); },
    next() { step++; showGuide(); }
  };
  actions[button.dataset.action]?.();
});
