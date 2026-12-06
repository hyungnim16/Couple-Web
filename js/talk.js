/* Visual-novel style chat under the gallery: Angelo (boy chibi) & Kiarah (girl chibi).
   Click the text box -> next line. The one who talks is sharp, the other is blurred. */
(function () {
  const root = document.getElementById("talk");
  if (!root) return;
  const boyImg = document.getElementById("actorBoy"), girlImg = document.getElementById("actorGirl");
  const nameEl = document.getElementById("talkName"), onEl = document.getElementById("talkOn"), offEl = document.getElementById("talkOff");
  const box = document.getElementById("talkBox"), minBtn = document.getElementById("talkMin");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const NAMES = { b: "Angelo", g: "Kiarah" };
  // mood -> which chibi picture to show
  const FACE = {
    b: { h: "boy-hair", s: "boy-tee", t: "boy-hair", g: "boy-grumpy" },
    g: { h: "girl-smile", s: "girl-hand", t: "girl-thumb" },
  };
  // h = happy, s = shy, t = teasing, g = grumpy (boy only)
  const CONVOS = [
    [["g","h","Angelo, did you see our new photos?"],["b","s","I did. You look cute in every single one."],["g","s","Stop, you're making me blush!"],["b","h","That was the plan."]],
    [["b","h","Hey Kiarah, guess what?"],["g","t","You love me?"],["b","s","…How did you know?"],["g","h","Because you say it with your eyes every day."]],
    [["g","t","Quick question. Who loves who more?"],["b","g","That's a trap question."],["g","h","Answer anyway!"],["b","h","Me. Obviously. A little more every day."]],
    [["b","s","I saved a spot in my heart for you."],["g","s","Only one spot?"],["b","h","The whole thing. It's all yours."]],
    [["g","h","Tulips mean perfect love, you know."],["b","h","Then this garden is perfect."],["g","s","Because you're in it."]],
    [["b","g","You stole my fries again."],["g","t","I'm just sharing them with myself."],["b","h","Fine. Everything I have is yours anyway."]],
    [["g","s","Do you ever think about how we met?"],["b","h","Every time I look at these photos."],["g","h","Me too. Best day ever."]],
    [["b","h","Let's take more pictures together."],["g","h","Yes! Only if you stop making that face."],["b","g","This is my normal face."],["g","t","Then I love your normal face."]],
    [["g","t","If I get lost, what will you do?"],["b","h","Find you. Always."],["g","s","Okay… I believe you."]],
    [["b","s","Kiarah… thank you for staying."],["g","h","Thank you for asking me to."],["b","h","Best decision I ever made."]],
    [["g","h","Hey, you're staring."],["b","s","I'm admiring."],["g","s","Admire quieter. My heart is loud."]],
    [["b","g","Why are you laughing at me?"],["g","t","You get so serious when you're in love."],["b","s","I'm not… okay, maybe I am."]],
    [["g","h","Let's grow old and still take silly photos."],["b","h","Deal. I'll even wear the weird hat."],["g","t","Pinky promise?"],["b","s","Pinky promise."]],
    [["b","h","Today feels like a good memory."],["g","h","Then let's keep it. Add a photo!"],["b","h","Already on it."]],
    [["g","s","Sometimes I still can't believe you're mine."],["b","h","Believe it. I'm not going anywhere."]],
    [["b","g","Who is that guy in the background?"],["g","t","That's a tree, Angelo."],["b","s","…A very handsome tree."]],
    [["g","h","I'm hungry. Date?"],["b","h","Always."],["g","t","You're paying."],["b","g","I figured."]],
    [["b","s","I wrote you a love letter."],["g","h","Really?!"],["b","s","It just says 'I love you' fifty times."],["g","s","That's the best letter ever."]],
  ];

  let deck = [], convo = null, li = 0, timer = null, full = "", pos = 0, last = -1;
  const shuffle = Chibi.shuffle;
  function nextConvo() {
    if (!deck.length) { deck = shuffle(CONVOS.map((_, i) => i)); if (deck[0] === last) deck.push(deck.shift()); }
    last = deck.shift();
    convo = CONVOS[last]; li = 0;
  }
  function setFace(who, mood) {
    const img = who === "b" ? boyImg : girlImg;
    const want = `assets/chibi/${FACE[who][mood] || FACE[who].h}.webp`;
    if (!img.src.endsWith(want)) {
      img.src = want;
      img.classList.remove("swap"); void img.offsetWidth; img.classList.add("swap");
    }
  }
  function say() {
    const [who, mood, text] = convo[li];
    root.dataset.speaker = who === "b" ? "boy" : "girl";
    nameEl.textContent = NAMES[who];
    setFace(who, mood);
    clearInterval(timer);
    full = text; pos = 0;
    offEl.textContent = full; onEl.textContent = "";
    box.classList.add("typing");
    if (reduce) { pos = full.length; paint(); return; }
    timer = setInterval(() => { pos += 1; paint(); }, 24);
  }
  function paint() {
    onEl.textContent = full.slice(0, pos);
    offEl.textContent = full.slice(pos);
    if (pos >= full.length) { clearInterval(timer); box.classList.remove("typing"); }
  }
  function advance() {
    if (pos < full.length) { pos = full.length; paint(); return; }   // first click finishes the sentence
    li += 1;
    if (li >= convo.length) nextConvo();
    say();
  }

  // start with a random pair of chibi faces, then the first line
  nextConvo(); say();
  box.addEventListener("click", advance);

  const setMin = (m) => { root.classList.toggle("min", m); minBtn.setAttribute("aria-expanded", !m); try { localStorage.setItem("talkMin", m ? "1" : "0"); } catch (e) {} };
  minBtn.addEventListener("click", () => setMin(!root.classList.contains("min")));
  try { if (localStorage.getItem("talkMin") === "1") setMin(true); } catch (e) {}
})();
