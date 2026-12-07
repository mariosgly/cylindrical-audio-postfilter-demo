"use strict";

const references = [
  ["original", "Original", "Clean recording"],
  ["ndac", "NDAC-75", "Six-codebook codec baseline"],
  ["mp3-8k", "MP3", "8 kbps CBR · 24 kHz mono"],
];

const postfilters = [
  ["flowdec-75m", "FlowDec-75m", "Released checkpoint"],
  ["cartesian", "Cartesian", "Large CyFM"],
  ["cylindrical", "Cylindrical", "Large CyFM, unit phase loss"],
  ["disk-large", "Large disk loss (teacher model)", "Cylindrical CyFM"],
  ["disk-small", "Disk loss (small)", "Cylindrical CyFM"],
  ["distilled", "Distilled disk loss", "Student reconstruction"],
];

const manifestUrl = new URL("./audio/clips.csv", window.location.href);
const trackChoice = document.querySelector("#track-choice");
const status = document.querySelector("#audio-status");
const template = document.querySelector("#audio-row");
const comparison = document.querySelector(".comparison");
let clips = [];

function parseCsvLine(line) {
  const fields = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("Unclosed quoted CSV field");
  fields.push(field);
  return fields;
}

function parseManifest(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  const headers = parseCsvLine(lines.shift() ?? "");
  const expected = ["track_id", ...[...references, ...postfilters].map(([key]) => key)];
  if (expected.some((key) => key !== "mp3-8k" && !headers.includes(key))) {
    throw new Error("The audio manifest is missing required columns");
  }
  return lines.map((line) => {
    const fields = parseCsvLine(line);
    if (fields.length !== headers.length) throw new Error("Invalid audio manifest row");
    return Object.fromEntries(headers.map((key, index) => [key, fields[index]]));
  });
}

function unavailable(message) {
  const label = document.createElement("span");
  label.className = "placeholder";
  label.textContent = message;
  return label;
}

function renderGroup(id, methods, clip) {
  const container = document.getElementById(id);
  container.replaceChildren();
  for (const [key, title, description] of methods) {
    const row = template.content.cloneNode(true);
    row.querySelector("h4").textContent = title;
    row.querySelector(".method p").textContent = description;
    const playback = row.querySelector(".playback");
    if (clip?.[key]) {
      const player = document.createElement("audio");
      player.controls = true;
      player.preload = "none";
      player.setAttribute("aria-label", title);
      player.addEventListener("error", () => {
        playback.replaceChildren(unavailable("Audio couldn’t load"));
      });
      playback.append(player);
      player.src = new URL(clip[key], manifestUrl).href;
    } else {
      playback.append(unavailable("Audio pending"));
    }
    container.append(row);
  }
}

function showClip(clip) {
  comparison.querySelectorAll("audio").forEach((player) => player.pause());
  renderGroup("references", references, clip);
  renderGroup("postfilters", postfilters, clip);
}

comparison.addEventListener("play", (event) => {
  comparison.querySelectorAll("audio").forEach((player) => {
    if (player !== event.target && !player.paused) player.pause();
  });
}, true);

trackChoice.addEventListener("change", () => showClip(clips[Number(trackChoice.value)]));

async function loadAudio() {
  showClip();
  try {
    const response = await fetch(manifestUrl, { cache: "no-cache" });
    if (!response.ok) throw new Error("The audio manifest couldn’t load");
    clips = parseManifest(await response.text());
    if (!clips.length) {
      status.textContent = "Audio examples coming soon.";
      return;
    }
    clips.forEach((clip, index) => trackChoice.add(new Option(
      `Excerpt ${index + 1} · Track ${clip.track_id}`, String(index),
    )));
    trackChoice.closest(".track-control").hidden = false;
    status.textContent = clips.length === 1 ? "1 test excerpt" : `${clips.length} test excerpts`;
    showClip(clips[0]);
  } catch {
    status.textContent = "The audio list couldn’t load.";
  }
}

loadAudio();
