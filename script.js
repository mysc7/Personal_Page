const composer = document.querySelector("#composer");
const postStack = document.querySelector("#post-stack");
const postBody = document.querySelector("#post-body");
const characterCount = document.querySelector("#character-count");
const toast = document.querySelector("#toast");
const categoryLabels = {
  review: "★",
  project: "{ }",
  life: "NEW"
};

document.querySelectorAll("[data-open-composer]").forEach((button) => {
  button.addEventListener("click", () => composer.showModal());
});

document.querySelector("[data-close-composer]").addEventListener("click", () => composer.close());

composer.addEventListener("click", (event) => {
  if (event.target === composer) composer.close();
});

postBody.addEventListener("input", () => {
  characterCount.textContent = `${postBody.value.length} / 240`;
});

document.querySelector("#composer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const title = data.get("title").trim();
  const body = data.get("body").trim();
  const category = data.get("category");

  if (!title || !body) return;

  const post = { title, body, category, date: new Date().toISOString() };
  const card = createPostCard(post, true);
  postStack.prepend(card);

  savePost(post);
  form.reset();
  characterCount.textContent = "0 / 240";
  composer.close();
  showToast("Your note is live");
});

function createPostCard(post, isFresh = false) {
  const card = document.createElement("article");
  card.className = "post-card compact";
  card.dataset.category = post.category;
  const artClass = post.category === "project" ? "code" : post.category;
  card.innerHTML = `
    <div class="compact-art art-${artClass}" aria-hidden="true"><span>${categoryLabels[post.category] || "NEW"}</span></div>
    <div class="post-content">
      <div class="post-meta"><span>${post.category}</span><span>${isFresh ? "Just now" : "Saved note"}</span></div>
      <h3></h3>
      <p></p>
      <div class="post-footer">
        <time datetime="${post.date}">${isFresh ? "Today" : new Date(post.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>
        <button class="reaction" type="button" aria-label="Like this post">♥ <span>0</span></button>
      </div>
    </div>`;
  card.querySelector("h3").textContent = post.title;
  card.querySelector("p").textContent = post.body;
  return card;
}

function savePost(post) {
  const posts = JSON.parse(localStorage.getItem("alex-notes") || "[]");
  posts.unshift(post);
  localStorage.setItem("alex-notes", JSON.stringify(posts.slice(0, 12)));
}

function loadSavedPosts() {
  const posts = JSON.parse(localStorage.getItem("alex-notes") || "[]");
  posts.forEach((post) => postStack.prepend(createPostCard(post)));
}

loadSavedPosts();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}

document.querySelectorAll(".filter").forEach((filter) => {
  filter.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((item) => item.classList.remove("active"));
    filter.classList.add("active");
    const selected = filter.dataset.filter;
    document.querySelectorAll(".post-card").forEach((card) => {
      card.hidden = selected !== "all" && card.dataset.category !== selected;
    });
  });
});

document.addEventListener("click", (event) => {
  const reaction = event.target.closest(".reaction");
  if (!reaction) return;
  const count = reaction.querySelector("span");
  const active = reaction.classList.toggle("liked");
  count.textContent = Number(count.textContent) + (active ? 1 : -1);
});

const game = document.querySelector("#reaction-game");
const gameLabel = document.querySelector("#game-label");
const gameTime = document.querySelector("#game-time");
const bestTime = document.querySelector("#best-time");
let gameState = "idle";
let startTime = 0;
let timeoutId;

const savedBest = Number(localStorage.getItem("alex-reaction-best"));
if (savedBest) bestTime.textContent = `${savedBest} ms`;

function resetGame() {
  window.clearTimeout(timeoutId);
  game.classList.remove("ready", "too-soon");
  gameState = "idle";
  gameLabel.textContent = "TAP TO START";
  gameTime.textContent = "0 ms";
}

function playGame() {
  if (gameState === "idle") {
    gameState = "waiting";
    gameLabel.textContent = "WAIT FOR GREEN";
    gameTime.textContent = "…";
    timeoutId = window.setTimeout(() => {
      gameState = "ready";
      game.classList.add("ready");
      gameLabel.textContent = "TAP!";
      startTime = performance.now();
    }, 1300 + Math.random() * 2200);
    return;
  }

  if (gameState === "waiting") {
    window.clearTimeout(timeoutId);
    gameState = "too-soon";
    game.classList.add("too-soon");
    gameLabel.textContent = "TOO SOON";
    gameTime.textContent = "TRY AGAIN";
    window.setTimeout(resetGame, 1200);
    return;
  }

  if (gameState === "ready") {
    const result = Math.round(performance.now() - startTime);
    gameState = "result";
    game.classList.remove("ready");
    gameLabel.textContent = "YOUR TIME";
    gameTime.textContent = `${result} ms`;
    const currentBest = Number(localStorage.getItem("alex-reaction-best")) || Infinity;
    if (result < currentBest) {
      localStorage.setItem("alex-reaction-best", result);
      bestTime.textContent = `${result} ms`;
      showToast("New personal best!");
    }
    window.setTimeout(resetGame, 1600);
  }
}

game.addEventListener("click", playGame);
game.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    playGame();
  }
});
