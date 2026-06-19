import React, { useState, useEffect, useRef } from "react";

const BRAND = {
  pink: "#E96A8A",   // softer rose
  yellow: "#E6C15A", // muted warm yellow
  blue: "#4B8FCE",   // calmer blue
};

const CATEGORIES = {
  fruits: {
    label: "Fruits",
    accent: BRAND.pink,
    emojis: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍍", "🍉", "🍒", "🥝", "🍑", "🍐", "🥭"],
  },
  desserts: {
    label: "Desserts",
    accent: BRAND.yellow,
    emojis: ["🍰", "🧁", "🍩", "🍪", "🍫", "🍬", "🍭", "🥧", "🍮", "🍦", "🎂", "🍯"],
  },
  drinks: {
    label: "Drinks",
    accent: BRAND.blue,
    emojis: ["☕", "🍵", "🧃", "🥤", "🧋", "🍷", "🥛", "🍹", "🍶", "🧉", "🍸", "🍺"],
  },
  fastfood: {
    label: "Fast Food",
    accent: BRAND.pink,
    emojis: ["🍔", "🍟", "🌭", "🍕", "🌮", "🌯", "🥪", "🍗", "🥓", "🍳", "🥨", "🍿"],
  },
};

const LEVELS = {
  easy: { label: "Easy", cols: 4, pairs: 6 },
  medium: { label: "Medium", cols: 4, pairs: 8 },
  hard: { label: "Hard", cols: 6, pairs: 12 },
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(categoryKey, levelKey) {
  const { emojis } = CATEGORIES[categoryKey];
  const { pairs } = LEVELS[levelKey];
  const chosen = shuffle(emojis).slice(0, pairs);
  return shuffle([...chosen, ...chosen]).map((emoji, i) => ({
    id: i,
    emoji,
    flipped: false,
    matched: false,
  }));
}

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

function starsFor(moves, pairs) {
  if (moves <= pairs * 1.5) return 3;
  if (moves <= pairs * 2.5) return 2;
  return 1;
}

export default function PantryPairs() {
  const [screen, setScreen] = useState("setup");
  const [categoryKey, setCategoryKey] = useState("fruits");
  const [levelKey, setLevelKey] = useState("easy");

  const [deck, setDeck] = useState([]);
  const [flippedIds, setFlippedIds] = useState([]);
  const [matchedCount, setMatchedCount] = useState(0);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef(null);

  const accent = CATEGORIES[categoryKey].accent;
  const totalPairs = LEVELS[levelKey].pairs;

  useEffect(() => {
    if (screen === "playing") {
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      return () => clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [screen]);

  function startGame() {
    setDeck(buildDeck(categoryKey, levelKey));
    setFlippedIds([]);
    setMatchedCount(0);
    setMoves(0);
    setSeconds(0);
    setLocked(false);
    setScreen("playing");
  }

  function handleCardClick(card) {
    if (locked || card.flipped || card.matched || flippedIds.length === 2) return;

    const nextDeck = deck.map((c) =>
      c.id === card.id ? { ...c, flipped: true } : c
    );

    const nextFlipped = [...flippedIds, card.id];
    setDeck(nextDeck);
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped.map((id) => nextDeck.find((c) => c.id === id));

      if (a.emoji === b.emoji) {
        setTimeout(() => {
          setDeck((d) =>
            d.map((c) =>
              c.id === a.id || c.id === b.id ? { ...c, matched: true } : c
            )
          );
          setFlippedIds([]);
          setMatchedCount((m) => {
            const next = m + 1;
            if (next === totalPairs) {
              clearInterval(timerRef.current);
              setTimeout(() => setScreen("end"), 500);
            }
            return next;
          });
        }, 450);
      } else {
        setLocked(true);
        setTimeout(() => {
          setDeck((d) =>
            d.map((c) =>
              c.id === a.id || c.id === b.id ? { ...c, flipped: false } : c
            )
          );
          setFlippedIds([]);
          setLocked(false);
        }, 800);
      }
    }
  }

  return (
    <div style={styles.page}>
      <style>{css}</style>

      <div style={styles.frame}>
        <header style={styles.header}>
          <div style={styles.brandRow}>
            <span style={{ fontSize: 26 }}></span>
            <h1 style={styles.title}>Pantry Pairs</h1>
          </div>
          <p style={styles.tagline}>A fun memory game for quick play.</p>
        </header>

        {screen === "setup" && (
          <SetupScreen
            categoryKey={categoryKey}
            setCategoryKey={setCategoryKey}
            levelKey={levelKey}
            setLevelKey={setLevelKey}
            onStart={startGame}
          />
        )}

        {screen === "playing" && (
          <PlayScreen
            deck={deck}
            cols={LEVELS[levelKey].cols}
            moves={moves}
            seconds={seconds}
            matchedCount={matchedCount}
            totalPairs={totalPairs}
            accent={accent}
            onCardClick={handleCardClick}
            onQuit={() => setScreen("setup")}
            levelLabel={LEVELS[levelKey].label}
            categoryLabel={CATEGORIES[categoryKey].label}
          />
        )}

        {screen === "end" && (
          <EndScreen
            moves={moves}
            seconds={seconds}
            stars={starsFor(moves, totalPairs)}
            accent={accent}
            onReplay={startGame}
            onNewSetup={() => setScreen("setup")}
          />
        )}
      </div>

      <footer style={styles.footnote}>
      </footer>
    </div>
  );
}

/* ---------------- UI components unchanged logic ---------------- */

function SetupScreen({ categoryKey, setCategoryKey, levelKey, setLevelKey, onStart }) {
  return (
    <div style={styles.setupCard}>
      <div style={styles.shelfLabel}>Choose your shelf</div>

      <div style={styles.categoryGrid}>
        {Object.entries(CATEGORIES).map(([key, cat]) => (
          <button
            key={key}
            onClick={() => setCategoryKey(key)}
            style={{
              ...styles.categoryButton,
              borderColor: cat.accent,
              background: categoryKey === key ? cat.accent : "#F7F4EE",
              color: categoryKey === key ? "#FFFFFF" : "#2B2B2B",
            }}
          >
            <span style={{ fontSize: 20, marginRight: 8 }}>
              {cat.emojis[0]}
            </span>
            {cat.label}
          </button>
        ))}
      </div>

      <div style={{ ...styles.shelfLabel, marginTop: 24 }}>
        Choose your level
      </div>

      <div style={styles.levelRow}>
        {Object.entries(LEVELS).map(([key, lvl]) => (
          <button
            key={key}
            onClick={() => setLevelKey(key)}
            style={{
              ...styles.levelButton,
              background: levelKey === key ? "#E6C15A" : "#F7F4EE",
              color: "#2B2B2B",
            }}
          >
            <div style={{ fontWeight: 700 }}>{lvl.label}</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>{lvl.pairs} pairs</div>
          </button>
        ))}
      </div>

      <button style={styles.startButton} onClick={onStart}>
        Start game
      </button>
    </div>
  );
}

function PlayScreen(props) {
  const {
    deck,
    cols,
    moves,
    seconds,
    matchedCount,
    totalPairs,
    accent,
    onCardClick,
    onQuit,
    levelLabel,
    categoryLabel,
  } = props;

  return (
    <div style={styles.playWrap}>
      <div style={styles.statRow}>
        <Stat label="Moves" value={moves} />
        <Stat label="Time" value={formatTime(seconds)} />
        <Stat label="Pairs" value={`${matchedCount}/${totalPairs}`} />
        <button style={styles.quitButton} onClick={onQuit}>
          ← Setup
        </button>
      </div>

      <div style={styles.contextRow}>
        {categoryLabel} · {levelLabel}
      </div>

      <div
        style={{
          ...styles.grid,
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
        }}
      >
        {deck.map((card) => (
          <button
            key={card.id}
            onClick={() => onCardClick(card)}
            style={styles.cardSlot}
          >
            <div
              className="flipCard"
              style={{
                transform:
                  card.flipped || card.matched
                    ? "rotateY(180deg)"
                    : "rotateY(0deg)",
              }}
            >
              <div className="cardFace cardBack" style={{ borderColor: accent }}>
                🥫
              </div>

              <div
                className="cardFace cardFront"
                style={{
                  borderColor: accent,
                  background: card.matched ? `${accent}22` : "#FFFFFF",
                }}
              >
                {card.emoji}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={styles.stat}>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

function EndScreen({ moves, seconds, stars, accent, onReplay, onNewSetup }) {
  return (
    <div style={styles.endCard}>
      <div style={{ fontSize: 36 }}>🎉</div>
      <h2 style={styles.endTitle}>Pantry cleared!</h2>

      <div style={styles.starsRow}>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            style={{ fontSize: 28, color: i <= stars ? accent : "#D9D9D9" }}
          >
            ★
          </span>
        ))}
      </div>

      <div style={styles.endStatsRow}>
        <Stat label="Moves" value={moves} />
        <Stat label="Time" value={formatTime(seconds)} />
      </div>

      <div style={styles.endButtonRow}>
        <button style={styles.startButton} onClick={onReplay}>
          Play again
        </button>
        <button style={styles.quitButton} onClick={onNewSetup}>
          Change setup
        </button>
      </div>
    </div>
  );
}

/* ---------------- Softer visual system ---------------- */

const styles = {
  page: {
    minHeight: "100%",
    width: "100%",
    background: "linear-gradient(160deg, #A9C7D9 0%, #BFD9E6 60%, #E6D7A8 100%)",
    fontFamily: "'Outfit', sans-serif",
    color: "#2B2B2B",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "28px 16px",
  },

 frame: {
  width: "100%",
  maxWidth: 720,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
},

  header: { textAlign: "center", marginBottom: 20 },

  brandRow: {
    display: "flex",
    justifyContent: "center",
    gap: 10,
    alignItems: "center",
  },

  title: {
    fontFamily: "'Baloo 2', sans-serif",
    fontSize: 34,
    margin: 0,
  },

  tagline: { fontSize: 14, opacity: 0.7 },

  setupCard: {
  background: "#FAF7F0",
  border: "2px solid #3A3A3A",
  borderRadius: 20,
  padding: 40,
  width: "100%",
  maxWidth: 900,
  margin: "0 auto",
  transform: "scale(1.05)",
  alignItems: "center",
  boxShadow: "0 12px 30px rgba(0,0,0,0.15)",
},

  shelfLabel: {
    fontSize: 12,
    opacity: 0.6,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 10,
  },

  categoryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: 10,
  },

  categoryButton: {
    border: "2px solid",
    borderRadius: 10,
    padding: "14px 16px",
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer",
  },

  levelRow: { display: "flex", gap: 10 },

  levelButton: {
    flex: 1,
    border: "2px solid #3A3A3A",
    borderRadius: 10,
    padding: "14px",
    fontSize: 15,
    cursor: "pointer",
  },

  startButton: {
    marginTop: 20,
    width: "100%",
    background: "#E96A8A",
    color: "#fff",
    border: "2px solid #3A3A3A",
    borderRadius: 10,
    padding: "16px",
    fontSize: 18,
    borderRadius: 14,
    fontWeight: 800,
    cursor: "pointer",
  },

  playWrap: { width: "100%" },

  statRow: {
    display: "flex",
    gap: 16,
    alignItems: "center",
    flexWrap: "wrap",
  },

  stat: { minWidth: 60 },

  statLabel: { fontSize: 11, opacity: 0.6 },

  statValue: { fontSize: 16, fontWeight: 700 },

  quitButton: {
    marginLeft: "auto",
    border: "2px solid #3A3A3A",
    background: "#F7F4EE",
    padding: "6px 10px",
    borderRadius: 8,
    cursor: "pointer",
  },

  contextRow: {
    fontSize: 12,
    opacity: 0.6,
    margin: "10px 0",
    letterSpacing: 1,
    textTransform: "uppercase",
  },

  grid: {
    display: "grid",
    gap: 10,
  },

  cardSlot: {
    aspectRatio: "1",
     maxWidth: 90,   // 👈 key change
    border: "none",
    background: "transparent",
    cursor: "pointer",
    perspective: 600,
  },

  endCard: {
    background: "#FAF7F0",
    border: "2px solid #3A3A3A",
    borderRadius: 18,
    padding: 28,
    textAlign: "center",
  },

  endTitle: { fontSize: 24, margin: "10px 0" },

  starsRow: { marginBottom: 14 },

  endStatsRow: {
    display: "flex",
    justifyContent: "center",
    gap: 24,
    marginBottom: 18,
  },

  endButtonRow: {
    display: "flex",
    gap: 10,
    justifyContent: "center",
  },

  footnote: {
    marginTop: 20,
    fontSize: 11,
    opacity: 0.5,
    textAlign: "center",
  },
};

/* softer card visuals */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700&family=Outfit:wght@400;600;700&display=swap');

.flipCard {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.35s ease;
  transform-style: preserve-3d;
}

.cardFace {
  position: absolute;
  inset: 0;
  border-radius: 10px;
  border: 2px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: clamp(18px, 4vw, 26px);
  backface-visibility: hidden;
}

.cardBack {
  background: #FFFFFF;
  background-image: linear-gradient(135deg, #A9C7D9 20%, transparent 20%),
                    linear-gradient(225deg, #A9C7D9 20%, transparent 20%);
  background-size: 14px 14px;
}

.cardFront {
  transform: rotateY(180deg);
}

button:focus-visible {
  outline: 2px solid #E96A8A;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .flipCard { transition: none; }
}
`;