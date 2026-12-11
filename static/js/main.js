// Listening-example browser. Videos: static/videos/<Category>_<Task>/clip<K>_<N>_<Model>.mp4
// (the supplementary material's demos; tools/replace_samples.py swaps some for other benchmark clips),
// posters: static/posters/<Category>_<Task>_clip<K>.jpg.
(function () {
  "use strict";

  const CATEGORIES = [
    { id: "SFX", label: "Sound effects", color: "var(--sfx)" },
    { id: "InstrumentMusic", label: "Instrument music", color: "var(--ins)" },
    { id: "BGM", label: "Background music", color: "var(--bgm)" },
  ];
  const TASKS = [
    { id: "V2A", label: "V2A", title: "Silent video + the benchmark's generic prompt" },
    { id: "VT2A", label: "VT2A", title: "Silent video + the benchmark's scene-caption prompt" },
  ];
  const CLIPS = [{ id: "1", label: "Clip 1" }, { id: "2", label: "Clip 2" }];

  // File index and name, label, note. Order as in the paper's tables, ground truth first.
  const MODELS = [
    { n: 0, file: "GroundTruth", label: "Ground truth", note: "original soundtrack", cls: "gt" },
    { n: 1, file: "MMAudio", label: "MMAudio" },
    { n: 2, file: "HunyuanVideo-Foley", label: "HunyuanVideo-Foley" },
    { n: 3, file: "ThinkSound", label: "ThinkSound" },
    { n: 4, file: "PrismAudio", label: "PrismAudio" },
    { n: 5, file: "AudioX", label: "AudioX", note: "base model" },
    { n: 6, file: "AudioMixdown_ours", label: "AudioMixdown", note: "ours", cls: "ours" },
  ];

  // Prompts exactly as the models received them (VidAudio-Bench annotations).
  const PROMPTS = {
    SFX_V2A: { 1: "Realistic foley sound synchronized with the video.", 2: "Realistic foley sound synchronized with the video." },
    SFX_VT2A: {
      1: "A realistic foley sound of a green train passing by on railway tracks.",
      2: "Realistic foley sound of a fleet of police cars approaching.",
    },
    InstrumentMusic_V2A: {
      1: "Musical instrument performance synchronized with the video.",
      2: "Musical instrument performance synchronized with the video.",
    },
    InstrumentMusic_VT2A: {
      1: "A solo performance of a person manipulating turntables and a mixer with their hands, performing DJing in a living room.",
      2: "A solo performance of a person playing a pipe organ with both hands, pressing keys and pulling stops, situated in front of a large, ornate organ console.",
    },
    BGM_V2A: { 1: "Background music matching the video scene.", 2: "Background music matching the video scene." },
    BGM_VT2A: {
      1: "Background music fitting the scene: A person is seen from behind, operating a DJ setup under a canopy, with a large crowd visible in the background..",
      2: "Background music fitting the scene: A hand holds a yellow pencil over a drawing of a peach on a white sheet of paper, with the text \"my art after \u{1F602}\" displayed at the top..",
    },
  };

  const state = { category: "SFX", task: "V2A", clip: "1" };
  const grid = document.getElementById("demo-grid");
  const gtHost = document.getElementById("demo-gt");
  const prompt = document.getElementById("demo-prompt");
  if (!grid || !gtHost) return;

  function makeSegmented(name, options) {
    const host = document.querySelector(`.segmented[data-control="${name}"]`);
    options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.value = opt.id;
      if (opt.title) b.title = opt.title;
      if (opt.color) {
        const s = document.createElement("span");
        s.className = "swatch";
        s.style.background = opt.color;
        s.setAttribute("aria-hidden", "true");
        b.appendChild(s);
      }
      b.appendChild(document.createTextNode(opt.label));
      b.addEventListener("click", () => { state[name] = opt.id; render(); });
      host.appendChild(b);
    });
  }

  function syncButtons() {
    document.querySelectorAll(".segmented").forEach((host) => {
      const name = host.dataset.control;
      host.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === state[name])));
    });
  }

  function render() {
    syncButtons();
    const folder = `${state.category}_${state.task}`;
    const task = TASKS.find((t) => t.id === state.task);
    prompt.innerHTML = "";
    const lead = document.createElement("strong");
    lead.textContent = `${task.label} prompt: `;
    const q = document.createElement("q");
    q.textContent = PROMPTS[folder][state.clip];
    prompt.append(lead, q);

    grid.innerHTML = "";
    gtHost.innerHTML = "";
    const poster = `static/posters/${folder}_clip${state.clip}.jpg`;
    MODELS.forEach((m) => {
      const fig = document.createElement("figure");
      fig.className = "clip" + (m.cls ? " " + m.cls : "");
      const v = document.createElement("video");
      v.controls = true;
      v.preload = "none";
      v.playsInline = true;
      v.poster = poster;
      v.src = `static/videos/${folder}/clip${state.clip}_${m.n}_${m.file}.mp4`;
      v.setAttribute("aria-label", `${m.label}, ${task.label}, clip ${state.clip}`);
      const cap = document.createElement("figcaption");
      cap.textContent = m.label;
      if (m.note) {
        const small = document.createElement("small");
        small.textContent = m.note;
        cap.appendChild(small);
      }
      fig.append(v, cap);
      (m.n === 0 ? gtHost : grid).appendChild(fig);
    });
  }

  // Only one video plays at a time.
  document.addEventListener("play", (e) => {
    document.querySelectorAll("video").forEach((v) => { if (v !== e.target) v.pause(); });
  }, true);

  makeSegmented("category", CATEGORIES);
  makeSegmented("task", TASKS);
  makeSegmented("clip", CLIPS);
  render();

  // Copy buttons (the BibTeX entry). The Clipboard API needs a secure context; fall back to a text selection.
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = document.getElementById(btn.dataset.copy).textContent;
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (err) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      }
      btn.textContent = ok ? "Copied" : "Copy failed";
      setTimeout(() => { btn.textContent = "Copy"; }, 1500);
    });
  });
})();
