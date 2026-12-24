const themes = ["light", "dark"];
const themeButton = document.getElementById("theme");
const themeName = document.getElementById("theme-name");
const settingsButton = document.getElementById("settings-button");
const settingsMenu = document.getElementById("settings-menu");
const highFrequencyCheckbox = document.getElementById("high-frequency-only");
const searchInput = document.getElementById("search");
const clearButton = document.getElementById("search-clear");
const resultsList = document.getElementById("results");
const wordSections = document.querySelectorAll("section.word");
const rail = document.querySelector(".rail");
const railPreview = document.getElementById("rail-preview");
const maxResults = 50;

const words = Array.from(wordSections, (section) => ({
  section,
  slug: section.id,
  name: section.querySelector("h3").textContent.split(" (")[0],
  firstMeaning: section.querySelector("li").textContent.trim(),
  text: withoutAccents(section.textContent),
}));

let visibleSections = [];
let visibleWords = [];

const deviceDarkTheme = window.matchMedia("(prefers-color-scheme: dark)");

function currentTheme() {
  return document.documentElement.dataset.theme ?? (deviceDarkTheme.matches ? "dark" : "light");
}

function showTheme() {
  const theme = currentTheme();
  themeButton.style.setProperty("--theme-index", themes.indexOf(theme));
  themeName.textContent = theme === "dark" ? "Dark mode" : "Light mode";
  themeButton.title = `Switch to ${theme === "dark" ? "light" : "dark"} mode`;
}

themeButton.addEventListener("click", () => {
  themeButton.classList.add("animated");
  document.documentElement.dataset.theme = currentTheme() === "dark" ? "light" : "dark";
  showTheme();
});

deviceDarkTheme.addEventListener("change", () => {
  delete document.documentElement.dataset.theme;
  showTheme();
});

showTheme();

function setSettingsOpen(isOpen) {
  settingsMenu.hidden = !isOpen;
  settingsButton.setAttribute("aria-expanded", isOpen);
}

settingsButton.addEventListener("click", () => setSettingsOpen(settingsMenu.hidden));

document.addEventListener("click", (event) => {
  if (!event.target.closest(".settings")) {
    setSettingsOpen(false);
  }
});

document.querySelector(".settings").addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setSettingsOpen(false);
    settingsButton.focus();
  }
});

function withoutAccents(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function findWords(query) {
  const nameStartsWith = [];
  const nameContains = [];
  const textContains = [];
  for (const word of visibleWords) {
    const name = withoutAccents(word.name);
    if (name.startsWith(query)) {
      nameStartsWith.push(word);
    } else if (name.includes(query)) {
      nameContains.push(word);
    } else if (word.text.includes(query)) {
      textContains.push(word);
    }
  }
  return [...nameStartsWith, ...nameContains, ...textContains].slice(0, maxResults);
}

function showResults(matches) {
  resultsList.replaceChildren();
  if (matches.length === 0) {
    const item = document.createElement("li");
    item.className = "no-results";
    item.textContent = "No word found.";
    resultsList.append(item);
  }
  for (const word of matches) {
    const item = document.createElement("li");
    item.setAttribute("role", "option");
    const link = document.createElement("a");
    link.href = `#${word.slug}`;
    const name = document.createElement("strong");
    name.textContent = word.name;
    const meaning = document.createElement("span");
    meaning.textContent = word.firstMeaning;
    link.append(name, meaning);
    item.append(link);
    resultsList.append(item);
  }
  setResultsOpen(true);
}

function setResultsOpen(isOpen) {
  resultsList.hidden = !isOpen;
  searchInput.setAttribute("aria-expanded", isOpen);
}

function clearSearch() {
  searchInput.value = "";
  clearButton.hidden = true;
  setResultsOpen(false);
}

function moveActiveResult(step) {
  const links = Array.from(resultsList.querySelectorAll("a"));
  const activeIndex = links.indexOf(document.activeElement);
  const nextIndex = activeIndex + step;
  if (nextIndex < 0) {
    searchInput.focus();
  } else if (nextIndex < links.length) {
    links[nextIndex].focus();
  }
}

searchInput.addEventListener("input", () => {
  const query = withoutAccents(searchInput.value.trim());
  clearButton.hidden = searchInput.value === "";
  if (query === "") {
    setResultsOpen(false);
  } else {
    showResults(findWords(query));
  }
});

searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    resultsList.querySelector("a")?.click();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    moveActiveResult(1);
  } else if (event.key === "Escape") {
    clearSearch();
  }
});

resultsList.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    moveActiveResult(event.key === "ArrowDown" ? 1 : -1);
  } else if (event.key === "Escape") {
    clearSearch();
    searchInput.focus();
  }
});

resultsList.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    clearSearch();
  }
});

clearButton.addEventListener("click", () => {
  clearSearch();
  searchInput.focus();
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".search-box")) {
    setResultsOpen(false);
  }
});

const allRailGroups = Array.from(rail.querySelectorAll(".rail-group"));
const railLetterByInitial = new Map(
  allRailGroups.map((group) => {
    const letter = group.querySelector(".rail-letter");
    return [letter.textContent, letter];
  }),
);
let railGroups = [];
let railLetters = [];
let letterMotion = [];
let zoomedCenters = null;
const maxZoom = 2.4;
const zoomReachInLetters = 3.5;
const mouseLift = 8;
const touchLift = 30;
const springStiffness = 420;
const springDamping = 26;
const settleThreshold = 0.001;

function showRailLettersFor(sections) {
  const firstSlugByInitial = new Map();
  for (const section of sections) {
    const initial = section.id[0].toUpperCase();
    if (!firstSlugByInitial.has(initial)) {
      firstSlugByInitial.set(initial, section.id);
    }
  }
  for (const group of allRailGroups) {
    const letter = group.querySelector(".rail-letter");
    const firstSlug = firstSlugByInitial.get(letter.textContent);
    group.hidden = firstSlug === undefined;
    if (firstSlug !== undefined) {
      letter.href = `#${firstSlug}`;
    }
  }
  railGroups = allRailGroups.filter((group) => !group.hidden);
  railLetters = railGroups.map((group) => group.querySelector(".rail-letter"));
  letterMotion = railLetters.map(() => ({
    zoom: { value: 1, velocity: 0, target: 1 },
    shift: { value: 0, velocity: 0, target: 0 },
    lift: { value: 0, velocity: 0, target: 0 },
  }));
}

let animationFrame = null;
let lastFrameTime = 0;

function nearestLetterIndex(pointerY, centers) {
  let nearest = 0;
  centers.forEach((center, index) => {
    if (Math.abs(center - pointerY) < Math.abs(centers[nearest] - pointerY)) {
      nearest = index;
    }
  });
  return nearest;
}

function measureRailCenters() {
  return railGroups.map((group) => {
    const box = group.getBoundingClientRect();
    return box.top + box.height / 2;
  });
}

function aimRailLetters(pointerY, maxLift) {
  const centers = measureRailCenters();
  const spacing = centers.length > 1 ? centers[1] - centers[0] : 1;
  const reach = spacing * zoomReachInLetters;
  const zooms = centers.map((center) => {
    const distance = Math.abs(center - pointerY);
    const closeness = distance < reach ? (1 + Math.cos((Math.PI * distance) / reach)) / 2 : 0;
    return 1 + (maxZoom - 1) * closeness;
  });

  const railTop = centers[0] - spacing / 2;
  const slotStarts = [];
  let slotEnd = 0;
  zooms.forEach((zoom) => {
    slotStarts.push(slotEnd);
    slotEnd += zoom * spacing;
  });

  const pointerSlots = Math.min(Math.max((pointerY - railTop) / spacing, 0), zooms.length - 1e-6);
  const pointerSlot = Math.floor(pointerSlots);
  const pointerOffset = slotStarts[pointerSlot] + (pointerSlots - pointerSlot) * zooms[pointerSlot] * spacing;
  const anchorShift = pointerSlots * spacing - pointerOffset;

  zoomedCenters = centers.map((center, index) => {
    const zoomedCenter = railTop + anchorShift + slotStarts[index] + (zooms[index] * spacing) / 2;
    letterMotion[index].zoom.target = zooms[index];
    letterMotion[index].shift.target = zoomedCenter - center;
    letterMotion[index].lift.target = ((zooms[index] - 1) / (maxZoom - 1)) * maxLift;
    return zoomedCenter;
  });
  startRailAnimation();
}

function relaxRailLetters() {
  zoomedCenters = null;
  letterMotion.forEach(({ zoom, shift, lift }) => {
    zoom.target = 1;
    shift.target = 0;
    lift.target = 0;
  });
  startRailAnimation();
}

function stepSpring(spring, seconds) {
  const acceleration = (spring.target - spring.value) * springStiffness - spring.velocity * springDamping;
  spring.velocity += acceleration * seconds;
  spring.value += spring.velocity * seconds;
}

function isSettled(spring) {
  return Math.abs(spring.target - spring.value) < settleThreshold && Math.abs(spring.velocity) < settleThreshold;
}

function drawRailLetters(time) {
  const seconds = Math.min((time - lastFrameTime) / 1000, 1 / 30);
  lastFrameTime = time;
  let settled = true;
  railLetters.forEach((letter, index) => {
    const { zoom, shift, lift } = letterMotion[index];
    for (const spring of [zoom, shift, lift]) {
      stepSpring(spring, seconds);
      settled = settled && isSettled(spring);
    }
    letter.style.setProperty("--zoom", zoom.value);
    letter.style.transform = `translate(${-lift.value}px, ${shift.value}px)`;
  });
  if (settled) {
    animationFrame = null;
    if (zoomedCenters === null) {
      railLetters.forEach((letter) => {
        letter.style.removeProperty("--zoom");
        letter.style.removeProperty("transform");
      });
    }
  } else {
    animationFrame = requestAnimationFrame(drawRailLetters);
  }
}

function startRailAnimation() {
  if (animationFrame === null) {
    lastFrameTime = performance.now();
    animationFrame = requestAnimationFrame(drawRailLetters);
  }
}

function liftFor(event) {
  return event.pointerType === "mouse" ? mouseLift : touchLift;
}

function selectNearestLetter(pointerY) {
  const nearest = nearestLetterIndex(pointerY, zoomedCenters ?? measureRailCenters());
  location.hash = railLetters[nearest].getAttribute("href");
}

const previewLingerAfterTap = 300;
const previewEdgeGap = 8;
let touchSelectionHandled = false;
let previewHideTimer;

function showRailPreview(pointerY) {
  clearTimeout(previewHideTimer);
  railPreview.textContent = railLetters[nearestLetterIndex(pointerY, zoomedCenters)].textContent;
  railPreview.hidden = false;
  const lowestTop = window.innerHeight - railPreview.offsetHeight - previewEdgeGap;
  const top = Math.min(Math.max(pointerY - railPreview.offsetHeight / 2, previewEdgeGap), lowestTop);
  railPreview.style.transform = `translateY(${top}px)`;
}

function hideRailPreview() {
  clearTimeout(previewHideTimer);
  railPreview.hidden = true;
}

function followPointer(event) {
  aimRailLetters(event.clientY, liftFor(event));
  if (event.pointerType !== "mouse") {
    showRailPreview(event.clientY);
  }
}

rail.addEventListener("pointerdown", followPointer);
rail.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" || event.buttons !== 0) {
    followPointer(event);
  }
});
rail.addEventListener("pointerleave", relaxRailLetters);
rail.addEventListener("pointercancel", () => {
  relaxRailLetters();
  hideRailPreview();
});
rail.addEventListener("pointerup", (event) => {
  if (event.pointerType !== "mouse") {
    selectNearestLetter(event.clientY);
    relaxRailLetters();
    previewHideTimer = setTimeout(hideRailPreview, previewLingerAfterTap);
    touchSelectionHandled = true;
    setTimeout(() => (touchSelectionHandled = false), 500);
  }
});

rail.addEventListener("click", (event) => {
  if (event.detail === 0) {
    return;
  }
  event.preventDefault();
  if (!touchSelectionHandled) {
    selectNearestLetter(event.clientY);
  }
});

rail.addEventListener("contextmenu", (event) => event.preventDefault());

const spyOffset = 96;
let sectionTops = [];
let activeInitial = null;
let spyScheduled = false;

function measureSections() {
  sectionTops = visibleSections.map((section) => section.offsetTop);
}

function findActiveIndex() {
  const isAtPageEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  if (isAtPageEnd) {
    return sectionTops.length - 1;
  }
  const position = window.scrollY + spyOffset;
  let low = 0;
  let high = sectionTops.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (sectionTops[middle] <= position) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  return low;
}

function updateScrollSpy() {
  spyScheduled = false;
  const initial = visibleSections[findActiveIndex()].id[0].toUpperCase();
  if (initial === activeInitial) {
    return;
  }
  railLetterByInitial.get(activeInitial)?.classList.remove("active");
  activeInitial = initial;
  railLetterByInitial.get(initial).classList.add("active");
}

function scheduleScrollSpy() {
  if (!spyScheduled) {
    spyScheduled = true;
    requestAnimationFrame(updateScrollSpy);
  }
}

window.addEventListener("scroll", scheduleScrollSpy, { passive: true });
window.addEventListener("resize", () => {
  measureSections();
  scheduleScrollSpy();
});
window.addEventListener("load", () => {
  measureSections();
  updateScrollSpy();
});

function applyFilter() {
  const highFrequencyOnly = highFrequencyCheckbox.checked;
  document.documentElement.classList.toggle("high-frequency-only", highFrequencyOnly);
  visibleWords = words.filter(({ section }) => !highFrequencyOnly || "highFrequency" in section.dataset);
  visibleSections = visibleWords.map((word) => word.section);
  showRailLettersFor(visibleSections);
  measureSections();
}

function firstVisibleFrom(section) {
  return visibleSections.find((visible) => visible === section || section.compareDocumentPosition(visible) & Node.DOCUMENT_POSITION_FOLLOWING) ?? visibleSections.at(-1);
}

highFrequencyCheckbox.addEventListener("change", () => {
  const wasAtTop = window.scrollY === 0;
  const readingSection = visibleSections[findActiveIndex()];
  applyFilter();
  if (!wasAtTop) {
    firstVisibleFrom(readingSection).scrollIntoView({ behavior: "instant" });
  }
  updateScrollSpy();
});

applyFilter();
updateScrollSpy();

const scrollbarHideDelay = 800;
const minimumThumbHeight = 24;

function showWhileScrolling(element) {
  let hideTimer;
  return () => {
    if (!element.classList.contains("scrolling")) {
      element.classList.add("scrolling");
    }
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => element.classList.remove("scrolling"), scrollbarHideDelay);
  };
}

function drawScrollThumb(scroller) {
  const overflow = scroller.scrollHeight - scroller.clientHeight;
  if (overflow <= 0) {
    return;
  }
  const thumbHeight = Math.max(minimumThumbHeight, scroller.clientHeight ** 2 / scroller.scrollHeight);
  const thumbTravel = scroller.clientHeight - thumbHeight;
  scroller.style.setProperty("--thumb-height", `${thumbHeight}px`);
  scroller.style.setProperty("--thumb-top", `${(scroller.scrollTop / overflow) * thumbTravel}px`);
}

function trackScrollbar(scroller) {
  const showScrollbar = showWhileScrolling(scroller);
  let drawScheduled = false;
  scroller.addEventListener("scroll", () => {
    showScrollbar();
    if (!drawScheduled) {
      drawScheduled = true;
      requestAnimationFrame(() => {
        drawScheduled = false;
        drawScrollThumb(scroller);
      });
    }
  });
}

trackScrollbar(resultsList);

const showPageScrollbar = showWhileScrolling(document.documentElement);
window.addEventListener("scroll", showPageScrollbar, { passive: true });
